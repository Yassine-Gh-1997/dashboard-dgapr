# app/routers/user.py
from sqlalchemy.orm import joinedload

from typing import List, Optional,Dict
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select,func
from datetime import datetime, timedelta
from fastapi.encoders import jsonable_encoder
from app.schemas.user import UserCreate, UserUpdate, UserInDB, ChangePassword,UserRead
from app.services.crud.user import (
    create_user, get_users, get_user, update_user, delete_user, change_user_password,
)
from app.models.user import User
from app.models.resource import Group

from app.deps import get_db
from app.services.crud.auth_service import get_current_user
from app.services.utils.rate_limiter import rate_limit
from app.services.utils.logger import logger_manager
from app.services.utils.user_service import sanitize_inputs,sanitize_string
from app.config import get_settings
from app.schemas.common import PaginatedResponse
from app.services.crud.dependencies import require_permission
import traceback

settings = get_settings()
router = APIRouter(prefix="/users", tags=["Users-ERP"])

MAX_LOGIN_ATTEMPTS = settings.MAX_LOGIN_ATTEMPTS
ACCOUNT_LOCK_TIME_MINUTES = settings.ACCOUNT_LOCK_TIME_MINUTES

# ---------------- Helpers ----------------
async def log_exception(route: str, exc: Exception):
    if settings.APP_ENV == "dev":
        traceback.print_exc()
    await logger_manager.error(f"Exception in {route}: {exc}")

# ---------------- Create User ----------------
@router.post("/", response_model=UserInDB, dependencies=[Depends(require_permission)])
async def api_create_user(
    user_in: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    try:
        sanitized_user = sanitize_inputs(user_in)
        user = await create_user(db, sanitized_user)
        await db.refresh(user, attribute_names=["groups"])
        us_id = current_user['user'].id
        await logger_manager.info(f"User created by {us_id}: {user.id}")
        return UserInDB.model_validate(user)
    except HTTPException as e:
        await log_exception("/users/", e)
        raise
    except Exception as e:
        await log_exception("/users/", e)
        raise HTTPException(status_code=500, detail="Internal Server Error")


@router.get("/", response_model=PaginatedResponse[UserRead],dependencies=[Depends(require_permission)])
async def get_users(
        skip: int = Query(0, ge=0),
        limit: int = Query(50, ge=1, le=200),
        search: Optional[str] = None,
        sort_by: str = "id",
        sort_order: str = "asc",
        db: AsyncSession = Depends(get_db),
        current_user: User = Depends(get_current_user)
):
    # ----- Build query -----
    query = select(User).options(
        joinedload(User.groups)   # <<< حمّل المجموعات مع كل user
    )

    if search:
        query = query.where(User.full_name.ilike(f"%{search}%"))

    if not hasattr(User, sort_by):
        sort_by = "id"

    column = getattr(User, sort_by)
    if sort_order.lower() == "desc":
        column = column.desc()
    else:
        column = column.asc()

    query = query.order_by(column).offset(skip).limit(limit)

    # ----- Execute query -----
    result = await db.execute(query)

    # ----- Total count -----
    count_query = select(func.count(User.id))
    if search:
        count_query = count_query.where(User.full_name.ilike(f"%{search}%"))
    users_list = result.scalars().unique().all()

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    return PaginatedResponse[UserRead](
        data=[UserRead.model_validate(u) for u in users_list],
        pagination={
            "skip": skip,
            "limit": limit,
            "total_count": total_count
        }
    )

# ---------------- Read Single User ----------------
@router.get("/{user_id}", response_model=UserRead, dependencies=[Depends(require_permission)])
async def api_get_user(user_id: int, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    user = await get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="USER_NOT_FOUND")
    return UserRead.model_validate(user)


# ---------------- Update User ----------------
@router.patch("/{user_id}", response_model=UserInDB, dependencies=[Depends(require_permission)])
async def api_update_user(
    user_id: int,
    user_in: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    user = await get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="USER_NOT_FOUND")

    sanitized_user = sanitize_inputs(user_in)
    updated_user = await update_user(db, user, sanitized_user)

    us_id = current_user['user'].id
    await logger_manager.info(f"User updated by {us_id}: {user.id}")
    return UserInDB.model_validate(updated_user)

# ---------------- Delete User ----------------
@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT,dependencies=[Depends(require_permission)])
async def api_delete_user(user_id: int, db: AsyncSession = Depends(get_db), current_user:Dict = Depends(get_current_user)):
    user = await get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="USER_NOT_FOUND")
    current_user=current_user['user']
    us_id = current_user.id
    await delete_user(db, user)
    await logger_manager.info(f"User deleted by {us_id}: {user.id}")
    return

# ---------------- Change Password ----------------
@router.post("/{user_id}/change-password", response_model=UserInDB)
@rate_limit(**settings.RATE_LIMIT_LOGIN)
async def api_change_password(
    request: Request,
    user_id: int,
    passwords: ChangePassword,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    user = await get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="USER_NOT_FOUND")

    if current_user["user"].id != user.id and not current_user["user"].is_superuser:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="FORBIDDEN")

    if user.is_locked and datetime.utcnow() < user.lock_expires_at:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ACCOUNT_LOCKED"
        )

    if passwords.old_password == passwords.new_password:
        raise HTTPException(status_code=400, detail="NEW_PASSWORD_SAME_AS_OLD")

    try:
        updated_user = await change_user_password(db, user, passwords.old_password, passwords.new_password)
        updated_user.failed_login_attempts = 0
        updated_user.is_locked = False
        updated_user.lock_expires_at = None
        await db.commit()
        us_id = current_user["user"].id
        await logger_manager.info(f"Password changed for user {user.id} by {us_id}")
        return UserInDB.model_validate(updated_user)
    except ValueError as e:
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= MAX_LOGIN_ATTEMPTS:
            user.is_locked = True
            user.lock_expires_at = datetime.utcnow() + timedelta(minutes=ACCOUNT_LOCK_TIME_MINUTES)
            await logger_manager.warning(f"User account locked: {user.id}")
        await db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ERROR_INVALID_PASSWORD")
    except Exception as e:
        await log_exception(f"/users/{user_id}/change-password", e)
        raise HTTPException(status_code=500, detail="INTERNAL_SERVER_ERROR")

@router.post("/{user_id}/assign-groups", response_model=UserInDB)
async def assign_groups_to_user_router(
    user_id: int,
    group_ids: List[int],
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission)  # فقط المشرفون
):
    # جلب المستخدم
    async with db.begin():
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=404, detail="USER_NOT_FOUND")

        if not group_ids:
            raise HTTPException(status_code=400, detail="NEW_GROUP_IDS_EMPTY")

        result = await db.execute(select(Group).where(Group.id.in_(group_ids)))
        groups = result.scalars().all()
        if len(groups) != len(set(group_ids)):
            raise HTTPException(status_code=404, detail="NEW_GROUPS_NOT_FOUND")

        user.groups = groups
        db.add(user)
    await db.refresh(user)
    return UserInDB.model_validate(user)