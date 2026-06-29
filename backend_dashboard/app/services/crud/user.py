# backend_dashboard/app/services/crud/user.py
from typing import Optional, List
from datetime import datetime
from sqlalchemy import select, or_, asc, desc, delete
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from sqlalchemy.orm import selectinload
from app.models.user import User, RefreshToken
from app.models.resource import Group
from app.schemas.user import UserCreate, UserUpdate
from app.services.utils.user_service import (
    set_password,
    verify_password,
    sanitize_inputs,
    hash_password
)
from app.services.utils.logger import logger_manager
# ---------------- Create User ----------------


async def create_user(db: AsyncSession, user_in):
    groups = []
    if user_in.groups:
        result = await db.execute(select(Group).where(Group.id.in_(user_in.groups)))
        groups = result.scalars().all()
    print("Selected groups:", groups)
    user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        password=hash_password(user_in.password),  # لاحقاً يمكن hash
        language=user_in.language,
        is_active=user_in.is_active if user_in.is_active is not None else True,
        is_superuser=user_in.is_superuser if user_in.is_superuser is not None else False,
        groups=groups,
        dashboard_path=user_in.dashboard_path,  # يرسله Frontend مباشرة
        account_type=user_in.account_type.value if hasattr(
            user_in.account_type, 'value') else user_in.account_type,
        etablisement_id=user_in.etablisement_id


    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user

# ---------------- Read Users ----------------


async def get_users(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 50,
        search: Optional[str] = None,
        sort_by: str = "id",
        sort_order: str = "asc"
) -> List[User]:
    query = select(User)
    if search:
        query = query.where(
            or_(
                User.full_name.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%")
            )
        )
    if hasattr(User, sort_by):
        column = getattr(User, sort_by)
        query = query.order_by(
            asc(column) if sort_order == "asc" else desc(column))
    else:
        query = query.order_by(User.id)
    result = await db.execute(query.offset(skip).limit(limit))
    return result.scalars().all()


async def get_user(db: AsyncSession, user_id: int) -> Optional[User]:
    print("GET USER----->", user_id)
    result = await db.execute(
        select(User)
        .options(selectinload(User.groups))  # تحميل العلاقة مسبقًا
        .where(User.id == user_id)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="USER_NOT_FOUND")
    return user
# ---------------- Update User ----------------


async def update_user(db: AsyncSession, user: User, user_in: UserUpdate) -> User:
    updates = user_in.dict(exclude_unset=True)
    print("Incoming payload:", updates)

    # تحديث الحقول العادية
    for field, value in updates.items():
        if field == "password" and value:
            res = await set_password(user, value)
            if not res["success"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST, detail=res["message"])
        elif field != "groups":
            setattr(user, field, value)

    # تحديث المجموعات مرة واحدة
    if "groups" in updates and updates["groups"] is not None:
        from app.models.resource import Group
        group_ids = [int(g) for g in updates["groups"]]
        result = await db.execute(select(Group).where(Group.id.in_(group_ids)))
        user.groups = result.scalars().all()  # ORM سيحدث جدول الربط

    try:
        db.add(user)
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        logger_manager._log("Error", f"update_user exception: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="USER_UPDATE_ERROR"
        )

    return user


# ---------------- Delete User ----------------
async def delete_user(db: AsyncSession, user: User):
    try:
        await db.delete(user)
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger_manager._log("Error", f"delete_user exception: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="USER_DELETE_ERROR")  # جديد

# ---------------- Change User Password ----------------


async def change_user_password(
        db: AsyncSession,
        user: User,
        old_password: str,
        new_password: str
) -> User:
    if not verify_password(old_password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="OLD_PASSWORD_INCORRECT")

    await set_password(user, new_password)

    user.must_change_password = False
    user.last_password_change = datetime.utcnow()
    await db.commit()
    await db.refresh(user)
    return user

# ---------------- Assign Groups ----------------


async def assign_groups_to_user(db: AsyncSession, user: User, group_ids: List[int]):
    result = await db.execute(select(Group).where(Group.id.in_(group_ids)))
    groups = result.scalars().all()
    if not groups:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="GROUP_NOT_FOUND")  # جديد

    user.groups = groups
    db.add(user)
    try:
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        logger_manager._log("Error", f"assign_groups_to_user exception: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="GROUP_UPDATE_ERROR")  # جديد

# ---------------- Revoke Refresh Token ----------------


async def revoke_refresh_token(db: AsyncSession, token: str):
    try:
        result = await db.execute(delete(RefreshToken).where(RefreshToken.token == token))
        if result.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="INVALID_REFRESH_TOKEN")
        await db.commit()
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger_manager._log("Error", f"revoke_refresh_token exception: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="INTERNAL_SERVER_ERROR")
