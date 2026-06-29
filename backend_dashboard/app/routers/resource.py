from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from app.deps import get_db
from app.schemas.group import ResourceRead, ResourceBase
from app.services.crud import resource as crud_resource
from app.services.crud.dependencies import require_permission
router = APIRouter(prefix="/resources", tags=["Resources"])

# ---------------- GET list with pagination, filters, order, and relations ----------------
@router.get("/", response_model=List[ResourceRead],dependencies=[Depends(require_permission)])
async def list_resources(
    skip: int = Query(0, ge=0),
    limit: int = Query(1000, ge=1, le=4000),
    types: Optional[str] = Query(None, description="Filter by resource type"),
    is_public: Optional[bool] = Query(None, description="Filter by public/private resources"),
    order_by: str = Query("id", description="Column to order by"),
    order_dir: str = Query("asc", description="Order direction: asc or desc"),
    db: AsyncSession = Depends(get_db)
):
    resources = await crud_resource.get_resources(
        db=db,
        skip=skip,
        limit=limit,
        types=types,
        is_public=is_public,
        order_by=order_by,
        order_dir=order_dir
    )
    return resources

# ---------------- GET single resource with relations ----------------
@router.get("/{resource_id}", response_model=ResourceRead,dependencies=[Depends(require_permission)])
async def get_resource(resource_id: int, db: AsyncSession = Depends(get_db)):
    resource = await crud_resource.get_resource(db, resource_id)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource
