from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import asc, desc
from sqlalchemy.orm import selectinload
from app.models.resource import Resource

# ---------------- Get list of resources with relations, filters, pagination, order ----------------
async def get_resources(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 100,
    types: Optional[str] = None,
    is_public: Optional[bool] = None,
    order_by: str = "id",
    order_dir: str = "asc"
) -> List[Resource]:

    query = select(Resource).options(
        selectinload(Resource.parent),
        selectinload(Resource.children),
        selectinload(Resource.groups),
        selectinload(Resource.components)
    )

    # ---------------- Filtering ----------------
    if types:
        query = query.where(Resource.types == types)
    if is_public is not None:
        query = query.where(Resource.is_public == is_public)

    # ---------------- Ordering ----------------
    if hasattr(Resource, order_by):
        column = getattr(Resource, order_by)
        if order_dir.lower() == "desc":
            query = query.order_by(desc(column))
        else:
            query = query.order_by(asc(column))
    else:
        query = query.order_by(Resource.id)

    # ---------------- Pagination ----------------
    query = query.offset(skip).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


# ---------------- Get single resource ----------------
async def get_resource(db: AsyncSession, resource_id: int) -> Resource | None:
    result = await db.execute(
        select(Resource)
        .where(Resource.id == resource_id)
        .options(
            selectinload(Resource.parent),
            selectinload(Resource.children),
            selectinload(Resource.groups),
            selectinload(Resource.components)
        )
    )
    return result.scalar_one_or_none()
