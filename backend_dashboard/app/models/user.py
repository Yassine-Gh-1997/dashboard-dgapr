# app/models/user.py
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Table, Enum, DateTime
from sqlalchemy.orm import relationship, declarative_base
from app.services.utils.enums import LanguageEnum
from app.database import Base
from app.config import get_settings
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import Set
from app.models.resource import Group
from sqlalchemy.ext.asyncio import AsyncSession
import enum  # 1️⃣ إضافة استيراد مكتبة enum الافتراضية لبايثون
settings = get_settings()

# ---------------- Login lockout settings ----------------
MAX_LOGIN_ATTEMPTS = settings.MAX_LOGIN_ATTEMPTS
LOCK_DURATION = settings.ACCOUNT_LOCK_TIME_MINUTES  # minutes
# ---------------- تعريف AccountTypeEnum قبل استخدامه ----------------


class AccountTypeEnum(str, enum.Enum):
    CENTRAL = "central"
    ETABLISMENT = "etablisment"


# ---------------- Many-to-Many relationships ----------------
user_group = Table(
    "user_group",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE")),
    Column("group_id", Integer, ForeignKey("groups.id", ondelete="CASCADE")),
)

# ---------------- User Model ----------------


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password = Column(String, nullable=False)
    language = Column(Enum(LanguageEnum), default=LanguageEnum.en)
    must_change_password = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    last_login = Column(DateTime, nullable=True)
    last_password_change = Column(DateTime, default=datetime.utcnow)

    # ---------- تتبع المحاولات الفاشلة ----------
    failed_login_attempts = Column(Integer, default=0)
    last_failed_login = Column(DateTime, nullable=True)
    is_locked = Column(Boolean, default=False)
    lock_expires_at = Column(DateTime, nullable=True)
    # ========== الأعمدة الجديدة ==========
    # مسار الصفحة الرئيسية للمستخدم بعد تسجيل الدخول
    dashboard_path = Column(String(255), nullable=True)

    # نوع الحساب: "central" (مركزية) أو "institution" (مؤسسة)
    account_type = Column(
        String(50), default=AccountTypeEnum.CENTRAL, nullable=False)

    # ID المؤسسة الأم (يستخدم فقط إذا كان account_type = "institution")
    etablisement_id = Column(Integer, nullable=True)
    # ======================================

    # ---------------- Relationships ----------------
    groups = relationship("Group", secondary=user_group,
                          back_populates="users")
    refresh_tokens = relationship(
        "RefreshToken",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    # ---------------- Methods ----------------
    async def get_allowed_resources(self, db: AsyncSession) -> set[str]:
        """Return set of allowed resource UUIDs for this user (as strings)."""
        if self.is_superuser:
            return {"*"}

        result = await db.execute(
            select(Group)
            .options(selectinload(Group.resources))
            .join(user_group)
            .where(user_group.c.user_id == self.id)
        )
        groups = result.scalars().all()

        resources: set[str] = set()
        for g in groups:
            for r in g.resources:
                resources.add(str(r.uuid))  # تحويل UUID إلى str
        return resources

    def __repr__(self) -> str:
        lang = self.language.name if self.language else None
        return (
            f"<User(id={self.id}, full_name='{self.full_name}', email='{self.email}', "
            f"language='{lang}', is_active={self.is_active}, is_superuser={self.is_superuser})>"
        )

# ---------------- RefreshToken Model ----------------


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey(
        "users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String, unique=True, index=True, nullable=False)
    user_agent = Column(String, nullable=True)
    ip = Column(String, nullable=True)

    user = relationship("User", back_populates="refresh_tokens")
