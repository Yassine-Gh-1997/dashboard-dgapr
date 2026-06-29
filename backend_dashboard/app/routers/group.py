# app/routers/group.py
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import asc, desc
from app.services.utils.logger import logger_manager

from app.schemas.group import GroupCreate, GroupRead, GroupUpdate,ResourceRead
from app.schemas.common import PaginatedResponse
from app.schemas.user import UserRead
from app.services.crud.group import (get_group, get_groups, create_group,
                               update_group, delete_group,get_group_with_users,get_group_with_resources)
from app.deps import get_db
from app.services.crud.auth_service import get_current_user, require_superuser
from app.services.utils.rate_limiter import rate_limit as RateLimiter
from app.services.utils.user_service import sanitize_string
from app.services.crud.dependencies import require_permission
router = APIRouter(prefix="/groups", tags=["Groups"])

VALID_SORT_FIELDS = {"id", "name"}


# ---------------- Read Groups List ----------------
@router.get("/", response_model=PaginatedResponse[GroupRead],dependencies=[Depends(require_permission)])
async def list_groups(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    search: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    groups, total_count = await get_groups(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    groups_read = [GroupRead.from_orm(g) for g in groups]
    print("search================",search)
    data={
        "data": groups_read,
        "pagination": {
            "skip": skip,
            "limit": limit,
            "total_count": total_count,
        },
    }
    print("Data============",data)
    return data

# ---------------- Get Single Group ---------------- #
@router.get("/{group_id}", response_model=GroupRead)
async def get_single_group(
        request: Request,
        group_id: int,
        db: AsyncSession = Depends(get_db),
        current_user=Depends(get_current_user),
):

    try:
        group = await get_group(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="GROUP_NOT_FOUND")
        return group
    except SQLAlchemyError as e:
        logger_manager.error(f"Error getting group {group_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_LIST_ERROR")


# ---------------- Create Group ---------------- #
@router.post("/", response_model=GroupRead, status_code=status.HTTP_201_CREATED,dependencies=[Depends(require_permission)])
async def create_new_group(
        request: Request,
        group: GroupCreate,
        db: AsyncSession = Depends(get_db),
        current_user=Depends(get_current_user),
):

    group_data = {k: sanitize_string(v) for k, v in group.dict().items()}
    try:
        return await create_group(db, group_data)
    except SQLAlchemyError as e:
        await logger_manager.error(f"Error creating group: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_CREATION_ERROR")


# ---------------- Update Group ---------------- #
@router.patch("/{group_id}", response_model=GroupRead, dependencies=[Depends(require_permission)])
async def update_existing_group(
        request: Request,
        group_id: int,
        group_data: GroupUpdate,
        db: AsyncSession = Depends(get_db),
        current_user=Depends(get_current_user),
):
    # sanitization محسّن: يتعامل مع str فقط
    sanitized_data = {}
    for k, v in group_data.dict(exclude_unset=True).items():
        if isinstance(v, str):
            sanitized_data[k] = sanitize_string(v)
        else:
            sanitized_data[k] = v

    print("sanitized_data==========", sanitized_data)

    try:
        group = await get_group(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="GROUP_NOT_FOUND")
        return await update_group(db, group, sanitized_data)
    except SQLAlchemyError as e:
        logger_manager.error(f"Error updating group {group_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_UPDATE_ERROR")


# ---------------- Delete Group ---------------- #
@router.delete("/{group_id}", status_code=status.HTTP_200_OK,dependencies=[Depends(require_permission)])
async def delete_existing_group(
        request: Request,
        group_id: int,
        db: AsyncSession = Depends(get_db),
        current_user=Depends(get_current_user),
):

    try:
        group = await get_group(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="GROUP_NOT_FOUND")
        await delete_group(db, group)
        return {"detail": "GROUP_DELETE_SUCCESS"}
    except SQLAlchemyError as e:
        logger_manager.error(f"Error deleting group {group_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_DELETE_ERROR")
# ---------------- List Group Users ----------------
@router.get("/{group_id}/users", response_model=List[UserRead],dependencies=[Depends(require_permission)])
async def list_group_users(
    group_id: int, db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    try:
        group = await get_group_with_users(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="GROUP_NOT_FOUND")
        return group.users
    except SQLAlchemyError as e:
        logger_manager.error(f"Error fetching users of group {group_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_USERS_ERROR")

# ---------------- List Group Resources ----------------
@router.get("/{group_id}/resources", response_model=List[ResourceRead],dependencies=[Depends(require_permission)])
async def list_group_resources(
    group_id: int, db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    try:
        group = await get_group_with_resources(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="GROUP_NOT_FOUND")
        return group.resources
    except SQLAlchemyError as e:
        logger_manager.error(f"Error fetching resources of group {group_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="GROUP_RESOURCES_ERROR")