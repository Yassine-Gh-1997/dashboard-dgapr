#app/routers/database_querys.py
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, Dict

from app.schemas.database_querys import (
    DatabaseCreateV2, DatabaseUpdateV2, DatabaseOutV2,
    QueryCreateV2, QueryUpdateV2, QueryOutV2,
    QueryListOutV2
)
from app.services.crud import database_querys as crud
from app.deps import get_db
from app.services.crud.auth_service import get_current_user
from app.services.utils.logger import logger_manager
from app.schemas.common import PaginatedResponse
from app.services.crud.dependencies import require_permission


router = APIRouter(prefix="/databases", tags=["Databases"])


# ---------------- Database CRUD ----------------
@router.post("/", response_model=DatabaseOutV2 , dependencies=[Depends(require_permission)])
#@router.post("/", response_model=DatabaseOutV2 )
async def api_create_database(
    db_in: DatabaseCreateV2,
    db: AsyncSession = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    db_dict = await crud.create_database(db, db_in)
    await logger_manager.info(f"Database created by {current_user['user'].id}: {db_dict['id']}")
    return DatabaseOutV2.model_validate(db_dict)



@router.get("/", response_model=PaginatedResponse[DatabaseOutV2], dependencies=[Depends(require_permission)])
async def api_get_databases(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    search: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    items, total_count = await crud.get_databases(db, skip, limit, search, sort_by, sort_order)

    data = [
        DatabaseOutV2.model_validate(item).model_copy(update={"query_count": len(item.queries or [])})
        for item in items
    ]

    return PaginatedResponse[DatabaseOutV2](
        data=data,
        pagination={"skip": skip, "limit": limit, "total_count": total_count}
    )



from app.schemas.database_querys import DatabaseOutV2

@router.get("/{db_id}", response_model=DatabaseOutV2, dependencies=[Depends(require_permission)])
async def api_get_database(
    db_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_obj = await crud.get_database(db, db_id)
    if not db_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="DATABASE_NOT_FOUND")

    # استخراج الحقول من db_obj باستخدام model_validate
    db_data = DatabaseOutV2.model_validate(db_obj)
    # إنشاء نسخة مع تحديث query_count
    return db_data.model_copy(update={"query_count": len(db_obj.queries)})



@router.patch("/{db_id}", response_model=DatabaseOutV2, dependencies=[Depends(require_permission)])
async def api_update_database(
    db_id: int,
    db_in: DatabaseUpdateV2,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # جلب قاعدة البيانات
    db_obj = await crud.get_database(db, db_id)
    if not db_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="DATABASE_NOT_FOUND")

    # تحديث الحقول
    updated = await crud.update_database(db, db_obj, db_in)

    # تسجيل العملية
    await logger_manager.info(f"Database updated by {current_user['user'].id}: {updated.id}")

    # تحويل كائن SQLAlchemy إلى Pydantic
    db_data = DatabaseOutV2.model_validate(updated, from_attributes=True)

    # إنشاء نسخة مع تحديث query_count
    return db_data.model_copy(update={"query_count": len(updated.queries)})


@router.delete("/{db_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_permission)])
async def api_delete_database(db_id: int, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    db_obj = await crud.get_database(db, db_id)
    if not db_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="DATABASE_NOT_FOUND")
    await crud.delete_database(db, db_obj)
    await logger_manager.info(f"Database deleted by {current_user['user'].id}: {db_id}")
    return


