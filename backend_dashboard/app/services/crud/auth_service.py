#app/services/crud/auth_service.py
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Callable, Any
from functools import wraps
import secrets

from fastapi import Depends, HTTPException, Request, Header, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.models.user import User,RefreshToken
from app.services.utils.user_service import (
    verify_password,
    is_user_locked,
    unlock_user,
    record_failed_login,
    set_password
)
from app.deps import get_db
from app.services.utils.rate_limiter import rate_limit
from app.services.utils.logger import logger_manager
from app.config import get_settings
from app.models.resource import Group  # تأكد من استيراد موديل المجموعات هنا

settings = get_settings()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

# -------------------- Authenticate User -------------------- #
@rate_limit(**settings.RATE_LIMIT_LOGIN)
async def authenticate_user(
    username: str, password: str, db: AsyncSession, request: Request = None
) -> Optional[User]:
    result = await db.execute(
        select(User)
        .options(
            selectinload(User.groups)
            .selectinload(Group.permissions)  # 🔥 إضافة هذا السطر لشحن الصلاحيات فور تسجيل الدخول
        )
        .where(User.email == username)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail={"message_key": "USER_NOT_FOUND"})

    if is_user_locked(user):
        raise HTTPException(status_code=403, detail={"message_key": "ACCOUNT_LOCKED"})

    if not verify_password(password, user.password):
        await record_failed_login(user,db)
        raise HTTPException(status_code=401, detail={"message_key": "ERROR_INVALID_PASSWORD"})

    if user.is_locked:
        unlock_user(user)

    user.last_login = datetime.utcnow()
    await db.commit()
    return user

# -------------------- JWT Utils -------------------- #
def create_token(data: Dict, expires_delta: timedelta, token_type: str) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode.update({"exp": expire, "type": token_type})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_access_token(data: Dict, expires_delta: timedelta | None = None) -> str:
    if expires_delta is None:
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return create_token(data, expires_delta, token_type="access")

def create_refresh_token(data: Dict, expires_delta: timedelta | None = None) -> str:
    if expires_delta is None:
        expires_delta = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    return create_token(data, expires_delta, token_type="refresh")

def decode_token(token: str, expected_type: str) -> Dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != expected_type:
            raise HTTPException(status_code=401, detail={"message_key":"INVALID_REFRESH_TOKEN"})
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail={"message_key": "INVALID_REFRESH_TOKEN"})

# -------------------- Get Current User -------------------- #
""" async def get_current_user(request: Request, db: AsyncSession = Depends(get_db)) -> Dict:
    token = request.cookies.get("access_token")

    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

    if not token:
        raise HTTPException(status_code=401, detail={"message_key": "MISSING_REFRESH_TOKEN"})

    payload = decode_token(token, expected_type="access")
    user_id: str = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail={"message_key": "USER_NOT_FOUND"})

    result = await db.execute(
        select(User).options(selectinload(User.groups)).where(User.id == int(user_id))
    )
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail={"message_key": "USER_INACTIVE"})

    return {"user": user, "access_token": token}  """
async def get_current_user(request: Request, db: AsyncSession = Depends(get_db)) -> Dict:
    token = request.cookies.get("access_token")

    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

    if not token:
        raise HTTPException(status_code=401, detail={"message_key": "MISSING_REFRESH_TOKEN"})

    payload = decode_token(token, expected_type="access")
    user_id: str = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail={"message_key": "USER_NOT_FOUND"})

    # 1. 🌟 التعديل هنا: جلب المستخدم وشحن المجموعات، ثم شحن الصلاحيات التابعة لها (Nested Selectinload)
    result = await db.execute(
        select(User)
        .options(
            selectinload(User.groups)
            .selectinload(Group.permissions)  # يشحن الـ permissions المرتبطة بالمجموعات تلقائياً
        )
        .where(User.id == int(user_id))
    )
    user = result.scalar_one_or_none()
    
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail={"message_key": "USER_INACTIVE"})

    # 2. 🌟 تجميع أسماء الصلاحيات (perm.name) بشكل فريد وديناميكي
    user_permissions = set()

    if getattr(user, "is_superuser", False):
        user_permissions.add("*")  # الرمز الشامل للأدمن
    else:
        for group in user.groups:
            for perm in group.permissions:
                if perm.name:
                    user_permissions.add(perm.name)  # نأخذ الحقل name الموجود بجدولك
                else:
                    # في حال كان حقل الـ name فارغاً لسبب ما، نعتمد توليفة الـ method والـ route كبديل احتياطي
                    user_permissions.add(f"{perm.method.lower()}:{perm.route}")

    # 3. 🌟 إرجاع القاموس شاملاً المجموعات والصلاحيات المترجمة لتسهيل عمل الفرونت إند
    return {
        "user": user, 
        "groups": [g.name for g in user.groups],
        "permissions": list(user_permissions),
        "access_token": token
    }
# -------------------- Superuser Check -------------------- #
async def require_superuser(current: Dict = Depends(get_current_user)) -> User:
    user = current["user"]
    if not user.is_superuser:
        raise HTTPException(status_code=403, detail="Requires superuser")
    return user

# -------------------- Scopes / Groups Check -------------------- #
async def require_scopes(required_scopes: List[str]):
    def decorator(func: Callable[..., Any]):
        @wraps(func)
        async def wrapper(current: Dict = Depends(get_current_user), *args, **kwargs):
            user = current["user"]
            user_scopes = [group.name for group in user.groups]
            if not any(scope in user_scopes for scope in required_scopes):
                raise HTTPException(status_code=403, detail="Insufficient permissions")
            return await func(*args, **kwargs)
        return wrapper
    return decorator

# -------------------- Reset Password -------------------- #
async def reset_user_password(user: User, new_password: str, by_user: User, db: AsyncSession) -> dict:
    result = await set_password(user, new_password)
    if not result["success"]:
        raise HTTPException(status_code=400, detail={"message_key": "PASSWORD_CHANGE_ERROR"})

    user.must_change_password = True
    user.last_password_change = datetime.utcnow()
    user.last_login = datetime.utcnow()
    db.add(user)
    await db.commit()
    logger_manager._log("info", f"Password for user {user.id} reset by {by_user.id}")
    return {"success": True, "message_key": "PASSWORD_CHANGE_SUCCESS"}

# -------------------- Resource Check -------------------- #
def require_resource():
    async def wrapper(request: Request, current=Depends(get_current_user)):
        user = current["user"]
        allowed = user.get_allowed_resources()
        resource_name = request.scope.get("route").path
        if "*" in allowed or resource_name in allowed:
            return user
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية للوصول إلى هذا المورد")
    return wrapper

# -------------------- CSRF -------------------- #
""" async def verify_csrf(request: Request, x_csrf_token: str = Header(default=None)):
    csrf_cookie = request.cookies.get("csrf_token")
    if not csrf_cookie or not x_csrf_token or x_csrf_token != csrf_cookie:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF validation failed"
        )
 """
async def verify_csrf(request: Request, x_csrf_token: str = Header(default=None)):
    # 1. استثناء طلبات GET والطلبات الآمنة
    if request.method in ["GET", "HEAD", "OPTIONS"]:
        return

    # 2. جلب التوكن من الكوكيز
    csrf_cookie = request.cookies.get("csrf_token")

     # 3. منطق Swagger UI ووضع التطوير (تعديل لضمان السماح بالـ Header)
    if settings.APP_ENV == "dev":
        # إذا كان هناك توكن وصول في الهيدر أو الكوكيز، اسمح بالطلب في وضع التطوير
        auth_header = request.headers.get("Authorization")
        if (auth_header and auth_header.startswith("Bearer ")) or request.cookies.get("access_token"):
            return  
    # 4. التحقق الصارم (للمتصفح والإنتاج)
    if not csrf_cookie or not x_csrf_token or x_csrf_token != csrf_cookie:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF validation failed. Please ensure x-csrf-token header matches csrf_token cookie."
        )
    
def generate_csrf_token() -> str:
    """Generate secure random CSRF token"""
    return secrets.token_urlsafe(32)
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from fastapi import HTTPException


async def store_refresh_token(db: AsyncSession, user_id: int, token: str, user_agent: str, ip: str):
    """خزن refresh token جديد وامسح القديم (rotation)"""
    try:
        await db.execute(delete(RefreshToken).where(RefreshToken.user_id == user_id))
        db.add(RefreshToken(user_id=user_id, token=token, user_agent=user_agent, ip=ip))
        await db.commit()
    except Exception:
        raise HTTPException(status_code=500, detail={"message_key": "INTERNAL_SERVER_ERROR"})


async def validate_refresh_token(db: AsyncSession, token: str, user_agent: str, ip: str) -> Optional[User]:
    try:
        payload = decode_token(token, expected_type="refresh")
    except HTTPException:
        raise HTTPException(status_code=401, detail={"message_key": "INVALID_REFRESH_TOKEN"})

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail={"message_key": "INVALID_REFRESH_TOKEN"})

    result = await db.execute(
        select(RefreshToken).where(RefreshToken.user_id == int(user_id), RefreshToken.token == token)
    )
    stored = result.scalar_one_or_none()
    if not stored or stored.ip != ip or stored.user_agent != user_agent:
        raise HTTPException(status_code=401, detail={"message_key": "INVALID_REFRESH_TOKEN"})

    result = await db.execute(select(User).options(selectinload(User.groups).selectinload(Group.permissions)).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail={"message_key": "USER_INACTIVE"})

    return user