# app/services/group_service.py
import logging
from typing import List, Optional, Tuple
from sqlalchemy.orm import joinedload, selectinload
from sqlalchemy import or_, select, func, asc, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.sql.elements import UnaryExpression
from fastapi import HTTPException

from app.services.utils.logger import logger_manager
from app.schemas.group import GroupCreate
from app.models.resource import Group, Resource, Permission
from app.models.user import User


# ---------------- Input Sanitization ---------------- #
def sanitize_string(value: Optional[str]) -> Optional[str]:
    if not value or value.strip().lower() in ["undefined", "null", "none"]:
        return None
    return value.strip()


# ---------------- Helper for Sorting ---------------- #
def validate_sort_field(field_name: str) -> str:
    allowed_fields = {"id", "name", "description"}
    if field_name not in allowed_fields:
        # await logger_manager.warning(f"Invalid sort field '{field_name}', defaulting to 'id'")
        return "id"
    return field_name


def get_sort_expression(model, field_name: str, sort_order: str) -> UnaryExpression:
    field = getattr(model, field_name)
    return asc(field) if sort_order == "asc" else desc(field)


# ---------------- CRUD Operations ---------------- #
async def get_groups(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
    user_search: Optional[str] = None,
    resource_search: Optional[str] = None,  # ← البحث حسب الموارد
    sort_by: str = "id",
    sort_order: str = "asc",
) -> Tuple[List[Group], int]:
    try:
        search = sanitize_string(search)
        user_search = sanitize_string(user_search)
        resource_search = sanitize_string(resource_search)
        sort_by = validate_sort_field(sort_by)
        sort_expr = get_sort_expression(Group, sort_by, sort_order)

        query = select(Group).options(joinedload(Group.users), joinedload(Group.resources))
        count_query = select(func.count(Group.id))

        # فلترة حسب اسم أو وصف المجموعة
        if search:
            query = query.filter(
                or_(
                    Group.name.ilike(f"%{search}%"),
                    Group.description.ilike(f"%{search}%")
                )
            )
            count_query = count_query.filter(
                or_(
                    Group.name.ilike(f"%{search}%"),
                    Group.description.ilike(f"%{search}%")
                )
            )

        # فلترة حسب المستخدمين المرتبطين
        if user_search:
            query = query.join(Group.users).filter(User.full_name.ilike(f"%{user_search}%"))
            count_query = count_query.join(Group.users).filter(User.full_name.ilike(f"%{user_search}%"))

        # فلترة حسب الموارد المرتبطة
        if resource_search:
            query = query.join(Group.resources).filter(Resource.name.ilike(f"%{resource_search}%"))
            count_query = count_query.join(Group.resources).filter(Resource.name.ilike(f"%{resource_search}%"))

        # ترتيب و pagination
        query = query.order_by(sort_expr).offset(skip).limit(limit)
        
        # تنفيذ الاستعلامات
        result = await db.execute(query)
        groups = result.scalars().unique().all()

        total_result = await db.execute(count_query)
        total_count = total_result.scalar() or 0

        return groups, total_count

    except SQLAlchemyError:
        await logger_manager.error("Error fetching groups")
        raise


async def get_group(db: AsyncSession, group_id: int) -> Optional[Group]:
    try:
        # 💡 تم شحن العلاقات مسبقاً (selectinload) لكي يتمكن الـ Session من تحديث الـ Many-to-Many وإجراء الحذف بنجاح
        result = await db.execute(
            select(Group)
            .options(
                selectinload(Group.resources),
                selectinload(Group.permissions),
                selectinload(Group.users)
            )
            .where(Group.id == group_id)
        )
        return result.scalar_one_or_none()
    except SQLAlchemyError as e:
        await logger_manager.error(f"Error fetching group with id={group_id}: {str(e)}")
        raise


async def create_group(db: AsyncSession, group_in: dict):
    new_group = Group(name=group_in['name'], description=group_in['description'])

    # ربط الموارد
    if group_in.get('resources'):
        result = await db.execute(select(Resource).where(Resource.id.in_(group_in['resources'])))
        new_group.resources = result.scalars().all()

    # ربط المستخدمين
    if group_in.get('users'):
        result = await db.execute(select(User).where(User.id.in_(group_in['users'])))
        new_group.users = result.scalars().all()

    # ربط الصلاحيات
    if group_in.get('permissions'):
        result = await db.execute(select(Permission).where(Permission.id.in_(group_in['permissions'])))
        new_group.permissions = result.scalars().all()

    db.add(new_group)
    await db.commit()
    await db.refresh(new_group)
    return new_group


async def update_group(db: AsyncSession, group: Group, update_data: dict) -> Group:
    try:
        # تحديث النصوص
        if "name" in update_data:
            group.name = sanitize_string(update_data["name"])
        if "description" in update_data:
            group.description = sanitize_string(update_data["description"])

        # 💡 تحديث الموارد (resources) - يدعم الإضافة، الحذف الجزئي، والتفريغ التام
        if "resources" in update_data:
            resource_ids = update_data["resources"]
            if resource_ids:  
                stmt = select(Resource).filter(Resource.id.in_(resource_ids))
                result = await db.execute(stmt)
                group.resources = list(result.scalars().all())
            else:  
                group.resources = []

        # 💡 تحديث الصلاحيات (permissions) - يدعم الإضافة، الحذف الجزئي، والتفريغ التام
        if "permissions" in update_data:
            permission_ids = update_data["permissions"]
            if permission_ids:
                stmt = select(Permission).filter(Permission.id.in_(permission_ids))
                result = await db.execute(stmt)
                group.permissions = list(result.scalars().all())
            else:
                group.permissions = []

        # 💡 تحديث المستخدمين (users) - يدعم الإضافة، الحذف الجزئي، والتفريغ التام
        if "users" in update_data:
            user_ids = update_data["users"]
            if user_ids:
                stmt = select(User).filter(User.id.in_(user_ids))
                result = await db.execute(stmt)
                group.users = list(result.scalars().all())
            else:
                group.users = []

        db.add(group)
        await db.commit()
        await db.refresh(group)
        await logger_manager.info(f"✅ Updated group id={group.id}")
        return group

    except SQLAlchemyError as e:
        await db.rollback()
        await logger_manager.error(f"❌ Error updating group id={group.id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_UPDATE_ERROR")


async def delete_group(db: AsyncSession, group: Group):
    try:
        await db.delete(group)
        await db.commit()
        await logger_manager.info(f"Deleted group id={group.id}")
    except SQLAlchemyError as e:
        await db.rollback()
        await logger_manager.error(f"Error deleting group id={group.id}: {str(e)}")
        raise


# ---------------- Get Users of a Group ---------------- #
async def get_group_with_users(db: AsyncSession, group_id: int) -> Group | None:
    """
    استرجاع مجموعة مع المستخدمين المرتبطين بها
    """
    try:
        result = await db.execute(
            select(Group)
            .options(selectinload(Group.users))
            .filter(Group.id == group_id)
        )
        return result.scalars().first()
    except SQLAlchemyError as e:
        await logger_manager.error(f"Error fetching group with users id={group_id}: {str(e)}")
        return None


# ---------------- Get Resources of a Group ---------------- #
async def get_group_with_resources(db: AsyncSession, group_id: int) -> Group | None:
    """
    استرجاع مجموعة مع الموارد المرتبطة بها
    """
    try:
        result = await db.execute(
            select(Group)
            .options(selectinload(Group.resources))
            .filter(Group.id == group_id)
        )
        return result.scalars().first()
    except SQLAlchemyError as e:
        await logger_manager.error(f"Error fetching group with resources id={group_id}: {str(e)}")
        return None