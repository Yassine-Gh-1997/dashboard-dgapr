from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.deps import get_db
from app.models.resource import Permission, Group
from app.schemas.group import PermissionCreate, PermissionOut, PermissionUpdate,GroupReadLightPer
from app.services.crud.dependencies import require_permission
from app.schemas.common import PaginatedResponse
from typing import Optional,List
from sqlalchemy.orm import selectinload

router = APIRouter(prefix="/permissions", tags=["Permissions"])

# ---------------- List Permissions ----------------
from app.schemas.group import GroupReadLight

@router.get("/", response_model=PaginatedResponse[PermissionOut])
async def list_permissions(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    method: Optional[str] = None,
    superuser_only: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Permission).options(selectinload(Permission.groups))

    if search:
        query = query.filter(Permission.name.ilike(f"%{search}%") | Permission.route.ilike(f"%{search}%"))
    if method:
        query = query.filter(Permission.method == method)
    if superuser_only is not None:
        query = query.filter(Permission.superuser_only == superuser_only)

    total_result = await db.execute(select(func.count(Permission.id)))
    total = total_result.scalar_one()

    result = await db.execute(query.offset(skip).limit(limit))
    permissions = result.scalars().all()

    # تحويل العلاقات groups إلى قائمة عادية
    permissions_out = []
    for p in permissions:
        permissions_out.append(
            PermissionOut(
                id=p.id,
                name=p.name,
                route=p.route,
                method=p.method,
                superuser_only=p.superuser_only,
                groups=[GroupReadLightPer.from_orm(g) for g in p.groups]   # ✅ preloaded
            )
        )

    return {
        "data": permissions_out,
        "pagination": {"skip": skip, "limit": limit, "total_count": total},
    }

# ---------------- Create Permission ----------------
@router.post("/", response_model=PermissionOut, dependencies=[Depends(require_permission)])
async def create_permission(payload: PermissionCreate, db: AsyncSession = Depends(get_db)):
    perm = Permission(
        name=payload.name,
        route=payload.route,
        method=payload.method,
        superuser_only=payload.superuser_only,
    )

    if payload.groups:
        group_result = await db.execute(select(Group).where(Group.id.in_(payload.groups)))
        groups = group_result.scalars().all()
        perm.groups = groups

    db.add(perm)
    await db.commit()
    await db.refresh(perm)
    return perm

# ---------------- Update Permission ----------------
@router.patch("/{permission_id}", response_model=PermissionOut, dependencies=[Depends(require_permission)])
async def update_permission(permission_id: int, payload: PermissionUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Permission).where(Permission.id == permission_id))
    perm = result.scalar_one_or_none()
    if not perm:
        raise HTTPException(status_code=404, detail="Permission not found")

    update_data = payload.dict(exclude_unset=True)
    group_ids = update_data.pop("groups", None)

    for key, value in update_data.items():
        setattr(perm, key, value)

    if group_ids is not None:
        group_result = await db.execute(select(Group).where(Group.id.in_(group_ids)))
        groups = group_result.scalars().all()
        perm.groups = groups

    await db.commit()
    await db.refresh(perm)
    return perm

# ---------------- Delete Permission ----------------


@router.delete("/{permission_id}", response_model=dict, dependencies=[Depends(require_permission)])
async def delete_permission(permission_id: int, db: AsyncSession = Depends(get_db)):
    # جلب الـ Permission بدون تحميل العلاقات لتجنب مشاكل flush
    perm = await db.get(Permission, permission_id)
    if not perm:
        raise HTTPException(status_code=404, detail="Permission not found")

    await db.delete(perm)
    await db.commit()
    return {"id": permission_id, "detail": "Permission deleted successfully"}



# ---------------- Assign Permission to Group ----------------
@router.get("/{permission_id}/groups", response_model=List[GroupReadLight])
async def get_permission_groups(permission_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Permission)
        .options(selectinload(Permission.groups))
        .where(Permission.id == permission_id)
    )
    perm = result.scalars().first()
    if not perm:
        raise HTTPException(status_code=404, detail="Permission not found")

    # نحولهم إلى Pydantic models هنا قبل ما session يتقفل
    groups = [GroupReadLight.from_orm(g) for g in perm.groups]
    return groups
