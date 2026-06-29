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
router = APIRouter(prefix="/queries", tags=["Queries"])

# ---------------- Query CRUD ----------------
@router.post(
    "/",
    response_model=QueryOutV2,
    dependencies=[Depends(require_permission)],
)
async def api_create_query(
    query_in: QueryCreateV2,
    db: AsyncSession = Depends(get_db),
    current_user: Dict = Depends(get_current_user),
):
    query_obj = await crud.create_query(db, query_in)
    await logger_manager.info(
        f"Query created by {current_user['user'].id}: {query_obj.id}"
    )

    # ✅ الحل: فعّل from_attributes
    return QueryOutV2.model_validate(query_obj, from_attributes=True)

@router.get(
    "/",
    response_model=PaginatedResponse[QueryOutV2],
    dependencies=[Depends(require_permission)]
)
async def api_get_queries(
    db_id: Optional[int] = Query(None, ge=1),   # 👈 إضافة db_id
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    search: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user)
):
    items, total_count = await crud.get_queries(
        db, skip, limit, search, sort_by, sort_order, db_id=db_id
    )
    return PaginatedResponse[QueryOutV2](
        data=[
            QueryOutV2.model_validate(item, from_attributes=True)
            for item in items
        ],
        pagination={
            "skip": skip,
            "limit": limit,
            "total_count": total_count
        }
    )



@router.get("/{query_id}", response_model=QueryOutV2, dependencies=[Depends(require_permission)])
async def api_get_query(query_id: int, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    query_obj = await crud.get_query(db, query_id)
    if not query_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="QUERY_NOT_FOUND")
    return QueryOutV2.model_validate(query_obj)


@router.patch("/{query_id}", response_model=QueryOutV2, dependencies=[Depends(require_permission)])
async def api_update_query(query_id: int, query_in: QueryUpdateV2, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    query_obj = await crud.get_query(db, query_id)
    if not query_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="QUERY_NOT_FOUND")
    updated = await crud.update_query(db, query_obj, query_in)
    await logger_manager.info(f"Query updated by {current_user['user'].id}: {updated.id}")
    return QueryOutV2.model_validate(updated)


@router.delete("/{query_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_permission)])
async def api_delete_query(query_id: int, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    query_obj = await crud.get_query(db, query_id)
    if not query_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="QUERY_NOT_FOUND")
    await crud.delete_query(db, query_obj)
    await logger_manager.info(f"Query deleted by {current_user['user'].id}: {query_id}")
    return
