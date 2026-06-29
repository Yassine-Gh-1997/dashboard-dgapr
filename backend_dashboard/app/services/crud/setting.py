# backend_dashboard/app/services/setting_service.py
import logging
from typing import List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, asc, desc, func
from sqlalchemy.exc import SQLAlchemyError

from app.models.setting import Setting

logger = logging.getLogger(__name__)

# ---------------- CRUD Operations ---------------- #

async def get_setting(db: AsyncSession, setting_id: int) -> Optional[Setting]:
    try:
        result = await db.execute(select(Setting).where(Setting.id == setting_id))
        return result.scalar_one_or_none()
    except SQLAlchemyError as e:
        logger.exception(f"Failed to fetch setting with id={setting_id}")
        return None


async def get_settings(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
    key: Optional[str] = None,
    type: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
) -> Tuple[List[Setting], int]:
    """
    Fetch settings with optional filters, search, pagination, and sorting.
    Returns list of settings and total count.
    """
    try:
        query = select(Setting)

        if search:
            query = query.where(
                or_(
                    Setting.key.ilike(f"%{search}%"),
                    Setting.value.ilike(f"%{search}%"),
                    Setting.description.ilike(f"%{search}%")
                )
            )

        if key:
            query = query.where(Setting.key == key)
        if type:
            query = query.where(Setting.type == type)

        # Total count using func.count for better performance
        total_result = await db.execute(select(func.count()).select_from(query.subquery()))
        total_count = total_result.scalar() or 0

        # Sorting
        if hasattr(Setting, sort_by):
            order = asc(getattr(Setting, sort_by)) if sort_order.lower() == "asc" else desc(getattr(Setting, sort_by))
            query = query.order_by(order)

        # Pagination
        query = query.offset(skip).limit(limit)

        result = await db.execute(query)
        settings = result.scalars().all()
        return settings, total_count

    except SQLAlchemyError as e:
        logger.exception("Failed to fetch settings")
        return [], 0


async def create_setting(db: AsyncSession, data: dict) -> Optional[Setting]:
    try:
        setting = Setting(**data)
        db.add(setting)
        await db.commit()
        await db.refresh(setting)
        return setting
    except SQLAlchemyError:
        await db.rollback()
        logger.exception("Failed to create setting")
        return None


async def update_setting(db: AsyncSession, setting: Setting, data: dict) -> Optional[Setting]:
    try:
        for key, value in data.items():
            setattr(setting, key, value)
        db.add(setting)
        await db.commit()
        await db.refresh(setting)
        return setting
    except SQLAlchemyError:
        await db.rollback()
        logger.exception(f"Failed to update setting id={setting.id}")
        return None


async def delete_setting(db: AsyncSession, setting: Setting) -> bool:
    try:
        await db.delete(setting)
        await db.commit()
        return True
    except SQLAlchemyError:
        await db.rollback()
        logger.exception(f"Failed to delete setting id={setting.id}")
        return False


# ---------------- Bulk Upsert ---------------- #
async def bulk_upsert_settings(db: AsyncSession, items: List[dict]) -> List[Setting]:
    settings_list = []
    try:
        for item in items:
            key = item.get("key")
            if not key:
                continue  # Skip invalid items

            result = await db.execute(select(Setting).where(Setting.key == key))
            existing = result.scalar_one_or_none()
            if existing:
                # Update
                for k, v in item.items():
                    setattr(existing, k, v)
                db.add(existing)
                settings_list.append(existing)
            else:
                # Create new
                new_setting = Setting(**item)
                db.add(new_setting)
                settings_list.append(new_setting)

        await db.commit()
        for s in settings_list:
            await db.refresh(s)
        return settings_list
    except SQLAlchemyError:
        await db.rollback()
        logger.exception("Failed bulk upsert settings")
        return []
