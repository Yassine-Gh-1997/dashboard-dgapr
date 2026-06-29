#app/services/crud/dependencies.py
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from app.deps import get_db
from app.models.user import User
from app.models.resource import  Permission
from app.services.crud.auth_service import get_current_user
import fnmatch
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict


# ---------------- Dependency Permission ----------------
async def require_permission(
    request: Request,
    user:Dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    route = request.url.path   # 👈 المسار الفعلي
    method = request.method.upper()

    # 🌟 تعديل للأدمن: إذا كان الحساب مدير نظام، اسمح له بالمرور فوراً دون شروط
    user_obj = user['user']
    if getattr(user_obj, "is_superuser", False):
        return True

    """ # جلب جميع الصلاحيات الخاصة بالميثود
    result = await db.execute(
        Permission.__table__.select().where(Permission.method == method)
    )
    permissions = result.fetchall() """
    # 🛠️ التعديل الجوهري هنا: جلب الصلاحية كـ ORM مع شحن المجموعات الخاصة بها
    result = await db.execute(
        select(Permission)
        .options(selectinload(Permission.groups)) # شحن مجموعات الصلاحية مسبقاً
        .where(Permission.method == method)
    )
    permissions = result.scalars().all() # استخدام .scalars().all() للحصول على كائنات Model

    matched_perm = None
    for perm in permissions:
        if fnmatch.fnmatch(route, perm.route):  # 👈 دعم wildcards
            matched_perm = perm
            break

    if not matched_perm:
        raise HTTPException(status_code=403, detail="Access denied: permission not defined")

    # superuser only permission
    user=user['user']
    if matched_perm.superuser_only:
        if not getattr(user, "is_superuser", False):
            raise HTTPException(status_code=403, detail="Access denied: superuser only")
        return True

    # superuser has access to everything
    if getattr(user, "is_superuser", False):
        return True

    # group-based permission check
    user_groups = [g.name for g in user.groups]
    perm_groups = [g.name for g in matched_perm.groups] if hasattr(matched_perm, "groups") else []
    if not any(g in user_groups for g in perm_groups):
        raise HTTPException(status_code=403, detail="Access denied: insufficient group permissions")

    return True
