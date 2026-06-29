# app/services/user_service.py
from datetime import datetime, timedelta
import re
from typing import Optional
import bleach
from passlib.context import CryptContext
from email_validator import validate_email, EmailNotValidError
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.services.utils.logger import logger_manager
from app.config import get_settings

settings = get_settings()

# ---------------- Password Hashing Setup ----------------
pwd_context = CryptContext(schemes=["bcrypt"], bcrypt__rounds=14, deprecated="auto")
print(pwd_context.hash("System@2026"))
# ---------------- Common Weak Passwords ----------------
COMMON_PASSWORDS = {"password", "123456", "12345678", "qwerty", "abc123", "111111", "123123"}

# ---------------- Password Methods ----------------
def is_strong_password(password: str) -> bool:
    """تحقق من قوة كلمة المرور"""
    if len(password) < 12:
        return False
    if password.lower() in COMMON_PASSWORDS:
        return False
    if not re.search(r"[A-Z]", password):
        return False
    if not re.search(r"[a-z]", password):
        return False
    if not re.search(r"\d", password):
        return False
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        return False
    return True

def hash_password(password: str) -> str:
    """توليد هاش لكلمة المرور"""
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """التحقق من كلمة المرور"""
    return pwd_context.verify(plain_password, hashed_password)

async def set_password(user, password: str, enforce_strong: bool = True):
    password = password.strip()
    if enforce_strong and not is_strong_password(password):
        await logger_manager._log("warning", f"Weak password attempt for user {getattr(user, 'email', 'N/A')}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="PASSWORD_REQUIRED"
        )

    user.password = hash_password(password)
    user.must_change_password = getattr(user, "must_change_password", True)
    user.last_password_change = datetime.utcnow()
    await logger_manager._log("info", f"Password changed successfully for user {getattr(user, 'email', 'N/A')}")
    return user

# ---------------- Email Methods ----------------
def is_valid_email(email: str) -> bool:
    try:
        validate_email(email)
        return True
    except EmailNotValidError:
        return False

def sanitize_email(email: str) -> str:
    email = email.strip()
    try:
        v = validate_email(email)
        return v.email
    except EmailNotValidError as e:
        raise ValueError(f"Invalid email: {str(e)}")

# ---------------- Name Methods ----------------
def sanitize_name(name: str) -> str:
    cleaned = bleach.clean(name)
    cleaned = re.sub(r"[^A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\s\-]", "", cleaned)
    return cleaned.strip()

# ---------------- User Lockout Methods ----------------
def is_user_locked(user) -> bool:
    """التحقق مما إذا كان المستخدم مقفل"""
    if getattr(user, "is_locked", False):
        lock_expires = getattr(user, "lock_expires_at", None)
        if lock_expires and datetime.utcnow() >= lock_expires:
            user.is_locked = False
            user.failed_login_attempts = 0
            user.lock_expires_at = None
            return False
        return True
    return False

async def record_failed_login(user, session: AsyncSession):
    """تسجيل محاولة دخول فاشلة وزيادة العد"""
    user.failed_login_attempts = getattr(user, "failed_login_attempts", 0) + 1
    user.last_failed_login = datetime.utcnow()

    if user.failed_login_attempts >= settings.MAX_LOGIN_ATTEMPTS:
        user.is_locked = True
        user.lock_expires_at = datetime.utcnow() + timedelta(minutes=settings.ACCOUNT_LOCK_TIME_MINUTES)
        await logger_manager._log(
            "warning",
            f"User {getattr(user, 'email', 'N/A')} locked due to {user.failed_login_attempts} failed login attempts."
        )
    else:
        await logger_manager._log(
            "info",
            f"Failed login attempt {user.failed_login_attempts} for user {getattr(user, 'email', 'N/A')}"
        )

    session.add(user)
    await session.commit()

def unlock_user(user):
    """إلغاء القفل وإعادة العدّ إلى صفر"""
    user.is_locked = False
    user.failed_login_attempts = 0
    user.lock_expires_at = None

# ---------------- Input Sanitization ----------------
def sanitize_user_inputs(user):
    if getattr(user, "full_name", None):
        user.full_name = sanitize_name(user.full_name)
    if getattr(user, "email", None):
        user.email = sanitize_email(user.email)
    if getattr(user, "language", None):
        user.language = bleach.clean(str(user.language).strip())

def sanitize_inputs(obj):
    if hasattr(obj, "full_name") and obj.full_name:
        obj.full_name = sanitize_name(obj.full_name)
    if hasattr(obj, "email") and obj.email:
        obj.email = sanitize_email(obj.email)
    if hasattr(obj, "language") and obj.language:
        obj.language = str(obj.language.value) if not isinstance(obj.language, str) else bleach.clean(obj.language.strip())
    return obj

def sanitize_text(text: str) -> str:
    return bleach.clean(text.strip())

def sanitize_string(value):
    if isinstance(value, str):
        return value.strip()
    elif isinstance(value, list):
        # تطبق sanitize_string على كل عنصر داخل القائمة
        return [sanitize_string(v) for v in value]
    return value