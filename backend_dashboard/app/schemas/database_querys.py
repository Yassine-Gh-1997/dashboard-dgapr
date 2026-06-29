# app/schemas/v2_query.py
from __future__ import annotations
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict, field_validator, model_validator
from pydantic.types import PositiveInt


# ---------------------------
# نموذج مبسّط للـ Query (لإدراجه داخل DatabaseOut)
# ---------------------------
class QueryReadSimple(BaseModel):
    id: int = Field(..., description="Query ID")
    name: str = Field(..., description="Report/query name")
    cache_key: str = Field(..., description="Cache key prefix")

    # نسمح بالتحويل من ORM objects مباشرة
    model_config = ConfigDict(from_attributes=True)


# ---------------------------
# Database (Pydantic V2) - الأساسيات والتحققات
# ---------------------------
class DatabaseBaseV2(BaseModel):
    """
    Shared fields for create/update DB config.
    """
    alias: str = Field(..., min_length=1, max_length=64, description="Short alias, e.g. 'sales_db'", example="sales_db")
    dsn: str = Field(..., description="Postgres DSN, e.g. postgresql://user:pass@host:5432/dbname",
                     example="postgresql://user:password@db-host:5432/mydb")
    min_size: int = Field(5, ge=1, le=200, description="Minimum pool size")
    max_size: int = Field(20, ge=1, le=1000, description="Maximum pool size")


    # اضبط السياسات: لا تسمح بحقول غير متوقعة
    model_config = ConfigDict(extra="forbid")

    @field_validator("dsn", mode="before")
    @classmethod
    def strip_dsn(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip()
        return v

    @model_validator(mode="after")
    def check_sizes(self):
        if self.min_size > self.max_size:
            raise ValueError("min_size must be <= max_size")
        return self


class DatabaseCreateV2(DatabaseBaseV2):
    """Schema لإنشاء قاعدة بيانات جديدة (موروثة من Base)."""
    pass


class DatabaseUpdateV2(BaseModel):
    """Schema للتحديث: جميع الحقول اختيارية (partial update)."""
    alias: Optional[str] = Field(None, min_length=1, max_length=64)
    dsn: Optional[str] = Field(None)
    min_size: Optional[int] = Field(None, ge=1, le=200)
    max_size: Optional[int] = Field(None, ge=1, le=1000)

    model_config = ConfigDict(extra="forbid")

    @model_validator(mode="after")
    def check_sizes_if_provided(self):
        # لو كلاهما موجودان، نتحقّق من الترتيب
        if (self.min_size is not None) and (self.max_size is not None):
            if self.min_size > self.max_size:
                raise ValueError("min_size must be <= max_size")
        return self


class DatabaseOutV2(DatabaseBaseV2):
    id: int = Field(..., description="Database ID")
    # قائمة مبسطة بالـ queries المرتبطة (لتجنّب دوائر مرجعية كبيرة)
    queries: Optional[List[QueryReadSimple]] = Field(None, description="Optional minimal list of queries for this DB")
    query_count: int = Field(0, description="Number of queries referencing this DB (cached/stat)")

    # تمكين التحويل من ORM (SQLAlchemy model instances)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


# ---------------------------
# Query (Pydantic V2) - الأساسيات والتحققات
# ---------------------------
class QueryBaseV2(BaseModel):
    name: str = Field(..., min_length=1, max_length=128, description="Unique report/query name", example="sales_by_region")
    cache_key: str = Field(..., min_length=1, max_length=128,
                          description="Redis cache key prefix (allowed: letters, numbers, _ - : )",
                          example="sales:by_region")
    sql: str = Field(..., min_length=3, description="SQL to execute (use parameter placeholders for values)")
    refresh_interval: PositiveInt = Field(..., description="Seconds between automatic refreshes (>=1)")
    cache_ttl: PositiveInt = Field(..., description="Redis TTL in seconds (>=1)")
    enable_cache: bool = Field(True, description="Whether to use Redis cache for this query")
    db_id: int = Field(..., ge=1, description="Foreign key -> databases.id")
    timeout_seconds: Optional[PositiveInt] = Field(
        None,
        description="Maximum time (in seconds) allowed for this query before timeout"
    )

    model_config = ConfigDict(extra="forbid")

    @field_validator("cache_key")
    @classmethod
    def validate_cache_key(cls, v: str) -> str:
        v = v.strip()
        import re
        if not re.match(r"^[A-Za-z0-9_\-:]+$", v):
            raise ValueError("cache_key contains invalid characters; allowed: letters, digits, underscore, hyphen, colon")
        return v

    @field_validator("sql")
    @classmethod
    def sanitize_sql(cls, v: str) -> str:
        # فقط تنقية بسيطة: ازالة مسافات زائدة من الطرفين
        if isinstance(v, str):
            return v.strip()
        return v


class QueryCreateV2(QueryBaseV2):
    """Create schema (same as base)."""
    pass


class QueryUpdateV2(BaseModel):
    """Partial update for queries (all fields optional)."""
    name: Optional[str] = Field(None, min_length=1, max_length=128)
    cache_key: Optional[str] = Field(None, min_length=1, max_length=128)
    sql: Optional[str] = Field(None, min_length=3)
    refresh_interval: Optional[PositiveInt] = None
    cache_ttl: Optional[PositiveInt] = None
    enable_cache: Optional[bool] = None
    db_id: Optional[int] = Field(None, ge=1)
    timeout_seconds: Optional[PositiveInt] = Field(
        None, description="Max time allowed (seconds) for query execution"
    )
    model_config = ConfigDict(extra="forbid")

    @model_validator(mode="after")
    def ensure_non_empty(self):
        # تأكد أنه على الأقل بيت واحد موجود عند الإرسال (اختياري، يمكن التعطيل إذا تحب)
        if not any(getattr(self, f) is not None for f in self.__fields__):
            raise ValueError("At least one field must be provided for update")
        return self


class QueryOutV2(QueryBaseV2):
    id: int = Field(..., description="Query id")
    # تضمن مرجع مبسّط لقاعدة البيانات المرتبطة (DatabaseOutV2 بدون دوائر مرجعية كاملة)
    # database: Optional[DatabaseOutV2] = None

    model_config = ConfigDict(from_attributes=True, extra="ignore")


# ---------------------------
# نماذج مساعدة للقوائم/الواجهات
# ---------------------------
class QueryListOutV2(BaseModel):
    queries: List[QueryReadSimple]
    total: int

    model_config = ConfigDict(from_attributes=True)
class PaginatedResponseDict(BaseModel):
    total: int
    items: List[DatabaseOutV2]