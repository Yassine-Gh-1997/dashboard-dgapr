# backend_dashboard/app/routers/setting.py
import logging
from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.setting import (
    SettingCreate,
    SettingRead,
    SettingUpdate,
    SettingsBulkUpsertPayload,
)

from app.deps import get_db
from app.services.crud.auth_service import get_current_user, require_superuser
from app.services.crud.setting import (
    create_setting,
    update_setting,
    get_settings,
    get_setting,
    bulk_upsert_settings,
    delete_setting
)
from app.services.crud.dependencies import require_permission
logger = logging.getLogger(__name__)
router = APIRouter(prefix="/settings", tags=["Settings"])

# ---------------- List Settings ---------------- #
@router.get("/", response_model=List[SettingRead],dependencies=[Depends(require_permission)])
async def list_settings(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search key/value/description"),
    key: Optional[str] = Query(None, description="Filter by key"),
    type: Optional[str] = Query(None, description="Filter by type"),
    sort_by: str = Query("id"),
    sort_order: str = Query("asc", regex="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        settings, total_count = await get_settings(
            db, skip=skip, limit=limit, search=search, key=key, type=type, sort_by=sort_by, sort_order=sort_order
        )
        return settings
    except Exception as e:
        logger.exception("Failed to list settings")
        raise HTTPException(status_code=500, detail="Internal server error")


# ---------------- Get Single Setting ---------------- #
@router.get("/{setting_id}", response_model=SettingRead,dependencies=[Depends(require_permission)])
async def get_single_setting(
    setting_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    setting = await get_setting(db, setting_id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    return setting


# ---------------- Create Setting ---------------- #
@router.post("/", response_model=SettingRead, status_code=status.HTTP_201_CREATED,dependencies=[Depends(require_permission)])
async def create_new_setting(
    setting: SettingCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    new_setting = await create_setting(db, setting.dict())
    if not new_setting:
        raise HTTPException(status_code=500, detail="Failed to create setting")
    return new_setting


# ---------------- Update Setting ---------------- #
@router.put("/{setting_id}", response_model=SettingRead,dependencies=[Depends(require_permission)])
async def update_existing_setting(
    setting_id: int,
    setting_data: SettingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    setting = await get_setting(db, setting_id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")

    updated_setting = await update_setting(db, setting, setting_data.dict(exclude_unset=True))
    if not updated_setting:
        raise HTTPException(status_code=500, detail="Failed to update setting")
    return updated_setting


# ---------------- Delete Setting ---------------- #
@router.delete("/{setting_id}", status_code=status.HTTP_204_NO_CONTENT,dependencies=[Depends(require_permission)])
async def delete_existing_setting(
    setting_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    setting = await get_setting(db, setting_id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")

    success = await delete_setting(db, setting)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to delete setting")
    return {"detail": "Setting deleted successfully"}


# ---------------- Bulk Upsert ---------------- #
@router.post("/bulk_upsert", response_model=List[SettingRead],dependencies=[Depends(require_permission)])
async def bulk_upsert_settings_endpoint(
    payload: SettingsBulkUpsertPayload,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    items = [item.dict() for item in payload.settings]
    settings_list = await bulk_upsert_settings(db, items)
    if not settings_list:
        raise HTTPException(status_code=500, detail="Failed bulk upsert settings")
    return settings_list
