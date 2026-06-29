# app/schemas/user.py
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr, field_validator, ConfigDict
import re
from app.services.utils.enums import LanguageEnum
from app.schemas.group import GroupRead
from app.models.user import AccountTypeEnum

# ---------------- Base Schemas ----------------


class UserBase(BaseModel):
    full_name: str
    email: EmailStr
    language: Optional[LanguageEnum] = LanguageEnum.en
    is_active: Optional[bool] = True
    is_superuser: Optional[bool] = False
    groups: Optional[List[int]] = []
    # الحقول الجديدة
    dashboard_path: Optional[str] = None
    account_type: AccountTypeEnum = AccountTypeEnum.CENTRAL
    etablisement_id: Optional[int] = None

    @field_validator("full_name")
    def validate_full_name(cls, v: str) -> str:
        cleaned = re.sub(r"[^A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\s\-]", "", v)
        return cleaned.strip()

    @field_validator("dashboard_path")
    def validate_dashboard_path(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.startswith("/"):
            raise ValueError("dashboard_path must start with '/'")
        return v


class UserCreate(UserBase):
    password: str

    @field_validator("account_type", mode="before")
    def validate_account_type(cls, v):
        if isinstance(v, str):
            return v.lower()
        return v


class UserUpdate(BaseModel):
    full_name: Optional[str]
    email: Optional[EmailStr]
    language: Optional[LanguageEnum]
    password: Optional[str] = None
    is_active: Optional[bool]
    is_superuser: Optional[bool]
    groups: Optional[List[int]] = []
    # الحقول الجديدة للتحديث
    dashboard_path: Optional[str] = None
    account_type: Optional[AccountTypeEnum] = None
    etablisement_id: Optional[int] = None


class UserInDB(UserBase):
    id: int
    must_change_password: bool
    last_login: Optional[datetime]
    last_password_change: Optional[datetime]
    failed_login_attempts: int
    is_locked: bool
    lock_expires_at: Optional[datetime]
    groups: List[GroupRead] = []
    last_failed_login: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


class UserRead(UserBase):
    id: int
    groups: List[GroupRead] = []

    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class ChangePassword(BaseModel):
    old_password: str
    new_password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    expires_at: datetime


class TokenRefresh(BaseModel):
    access_token: str
    expires_at: datetime


class RefreshTokenRead(BaseModel):
    id: int
    user_id: int
    token: str
    user_agent: Optional[str] = None
    ip: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class UserDashboardInfo(BaseModel):
    """المعلومات التي ترسل للفرونت أند لتحديد الصفحة الرئيسية"""
    user_id: int
    full_name: str
    dashboard_path: str
    account_type: AccountTypeEnum
    etablisement_id: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)
