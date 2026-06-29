from datetime import timedelta
from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, status, Body, Request
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.responses import JSONResponse
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, RefreshToken
from app.services.crud.auth_service import (
    authenticate_user,
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    require_superuser,
    reset_user_password,
    verify_csrf,
    generate_csrf_token, validate_refresh_token, store_refresh_token
)
from app.services.utils.rate_limiter import rate_limit
from app.deps import get_db
from app.config import get_settings
from app.schemas.user import ChangePassword
from app.services.crud.user import change_user_password, get_user

settings = get_settings()
router = APIRouter(prefix="/auth", tags=["auth"])


def _cookie_settings(max_age: int):
    return {
        "httponly": True,
        "samesite": "Lax",
        "max_age": max_age,
        "secure": False,  # غيّرها True في الإنتاج مع HTTPS
        "path": "/",      # <--- ضروري جداً
    }

# -------------------- Login -------------------- #


@router.post("/token", summary="Authenticate user and return JWT tokens")
@rate_limit(**settings.RATE_LIMIT_LOGIN)
async def login(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
    csrf: None = Depends(verify_csrf)
):
    user = await authenticate_user(form_data.username, form_data.password, db=db, request=request)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="ERROR_INVALID_PASSWORD")

    allowed_resources = await user.get_allowed_resources(db)
    client_ip = request.client.host if request.client else ""
    user_agent = request.headers.get("user-agent", "")[:512]

    access_token = create_access_token(
        data={"sub": str(user.id), "resources": list(
            allowed_resources), "ip": client_ip, "ua": user_agent},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    refresh_token = create_refresh_token(
        data={"sub": str(user.id), "ip": client_ip, "ua": user_agent},
        expires_delta=timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )

    await store_refresh_token(db, user.id, refresh_token, user_agent, client_ip)

    response = JSONResponse(content=build_user_response(
        user, access_token, list(allowed_resources)))
    response.set_cookie("access_token", access_token, **
                        _cookie_settings(settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60))
    response.set_cookie("refresh_token", refresh_token, **
                        _cookie_settings(settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600))
    return response


# -------------------- Refresh Token -------------------- #
@router.post("/refresh", summary="Refresh access token using refresh token")
@rate_limit(**settings.RATE_LIMIT_LOGIN)
async def refresh_token(request: Request, db: AsyncSession = Depends(get_db), csrf: None = Depends(verify_csrf)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="MISSING_REFRESH_TOKEN")

    client_ip = request.client.host if request.client else ""
    user_agent = request.headers.get("user-agent", "")[:512]

    user = await validate_refresh_token(db, refresh_token, user_agent, client_ip)
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="INVALID_REFRESH_TOKEN")

    allowed_resources = await user.get_allowed_resources(db)
    new_access = create_access_token(
        data={"sub": str(user.id), "resources": list(
            allowed_resources), "ip": client_ip, "ua": user_agent},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    new_refresh = create_refresh_token(
        data={"sub": str(user.id), "ip": client_ip, "ua": user_agent},
        expires_delta=timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )

    await store_refresh_token(db, user.id, new_refresh, user_agent, client_ip)

    response = JSONResponse(content=build_user_response(
        user, new_access, list(allowed_resources)))
    response.set_cookie("access_token", new_access, **
                        _cookie_settings(settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60))
    response.set_cookie("refresh_token", new_refresh, **
                        _cookie_settings(settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600))
    return response

# -------------------- Logout -------------------- #


@router.post("/logout", summary="Clear authentication cookies")
async def logout(request: Request, db: AsyncSession = Depends(get_db), csrf: None = Depends(verify_csrf)):
    token = request.cookies.get("refresh_token")
    if token:
        await db.execute(delete(RefreshToken).where(RefreshToken.token == token))
        await db.commit()

    response = JSONResponse(content={"detail": "Logged out"})
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    response.delete_cookie("csrf_token")
    return response

# -------------------- Reset Password (Superuser) -------------------- #


@router.post("/reset-password", summary="Reset a user's password (superuser)")
async def reset_password(
    user_id: int = Body(..., embed=True),
    new_password: str = Body(..., embed=True),
    current: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db),
    csrf: None = Depends(verify_csrf)
):
    result = await db.execute(select(User).where(User.id == user_id))
    user: User = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    reset_result = await reset_user_password(user, new_password, by_user=current, db=db)
    if not reset_result["success"]:
        raise HTTPException(status_code=400, detail=reset_result["message"])

    return {"detail": reset_result["message"]}

# -------------------- Current User -------------------- #
""" @router.get("/current-user", summary="Get current user info")
@rate_limit(**settings.RATE_LIMIT_CURRENT_USER)
async def read_current_user(request: Request, current: Dict = Depends(get_current_user), csrf: None = Depends(verify_csrf)):
    user: User = current["user"]
    token = current["access_token"]
    allowed_resources = user.get_allowed_resources()
    return build_user_response(user, token, list(allowed_resources)) """


@router.get("/current-user", summary="Get current user info")
@rate_limit(**settings.RATE_LIMIT_CURRENT_USER)
async def read_current_user(
    request: Request,
    current: Dict = Depends(get_current_user),
    csrf: None = Depends(verify_csrf),
    db: AsyncSession = Depends(get_db)
):
    user: User = current["user"]
    token = current["access_token"]

    # 1. جلب المجموعات والصلاحيات المجهزة من الـ Dependency
    user_permissions = current.get("permissions", [])
    user_groups = current.get("groups", [])

    # 2. استدعاء دالتك الأصلية بشكل طبيعي لمنع الـ TypeError
    allowed_resources = await user.get_allowed_resources(db=db)
    response_data = build_user_response(user, token, list(allowed_resources))

    # 3. 🌟 تحويل الاستجابة إلى قاموس وحقن البيانات ديناميكياً
    # إذا كانت الاستجابة كائن Pydantic Model نقوم بتحويلها بـ .dict() أو .model_dump()
    if hasattr(response_data, "dict"):
        final_response = response_data.dict()
    elif hasattr(response_data, "model_dump"):
        final_response = response_data.model_dump()
    else:
        # إذا كانت دالة البناء تعيد dict من الأساس
        final_response = dict(response_data)

    # دمج البيانات الجديدة التي ينتظرها الفرونت إند
    final_response["groups"] = user_groups
    final_response["permissions"] = user_permissions

    return final_response
# -------------------- Change Password First Login -------------------- #


@router.post("/change-password-first-login")
async def change_password_first_login(
    passwords: ChangePassword,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
    csrf: None = Depends(verify_csrf)
):
    user = await get_user(db, current_user["user"].id)
    if not user.must_change_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="PASSWORD_CHANGE_NOT_REQUIRED"
        )

    try:
        updated_user = await change_user_password(db, user, passwords.old_password, passwords.new_password)
        updated_user.must_change_password = False
        await db.commit()
        return {"detail_key": "PASSWORD_CHANGE_SUCCESS"}  #
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e) or "PASSWORD_CHANGE_ERROR"
        )


# -------------------- CSRF Token Endpoint -------------------- #
@router.get("/csrf")
async def get_csrf():
    token = generate_csrf_token()
    response = JSONResponse({"csrf_token": token})
    response.set_cookie("csrf_token", token, httponly=False)
    return response

# -------------------- Helpers -------------------- #


def build_user_response(user: User, token: str, allowed_resources: list) -> Dict:
    # 🌟 حساب الصلاحيات ديناميكياً لكل مسارات الاستجابة (Login / Refresh / Current User)
    user_permissions = set()

    if getattr(user, "is_superuser", False):
        user_permissions.add("*")  # الرمز الشامل للأدمن
    else:
        # تأكد من أن العلاقات تم عمل selectinload لها في الدوال المستدعية
        for group in getattr(user, "groups", []):
            for perm in getattr(group, "permissions", []):
                if perm.name:
                    user_permissions.add(perm.name)
                else:
                    user_permissions.add(f"{perm.method.lower()}:{perm.route}")

    return {
        "id": user.id,
        "email": user.email,
        "is_active": user.is_active,
        "is_superuser": user.is_superuser,
        "groups": [group.name for group in user.groups],
        # 👈 الحقل الذهبي الناقص الذي يحل مشكلة الفرونت إند!
        "permissions": list(user_permissions),
        "access_token": token,
        "allowed_resources": allowed_resources,
        "must_change_password": user.must_change_password,
        "language": user.language,
        # ========== الحقول الجديدة ==========
        "dashboard_path": user.dashboard_path,
        "account_type": user.account_type,
        "etablisement_id": user.etablisement_id,
        # =====================================
    }
