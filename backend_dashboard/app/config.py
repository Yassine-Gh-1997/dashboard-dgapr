# app/config.py
from enum import Enum
from functools import lru_cache
from pathlib import Path
from typing import Dict, Any
from pydantic import BaseModel, Field, field_validator
from pydantic_settings import BaseSettings
from datetime import timedelta
import redis.asyncio as redis
import json


# ---------------- Environments ----------------
class AppEnv(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


# ---------------- Resource Sync Config ----------------
class ResourceSyncConfig(BaseModel):
    max_file_size_mb: int = Field(5, env="RESOURCE_SYNC_MAX_FILE_SIZE_MB")
    batch_size: int = Field(100, env="RESOURCE_SYNC_BATCH_SIZE")
    chunk_size: int = Field(50, env="RESOURCE_SYNC_CHUNK_SIZE")
    auto_json_output_dir: Path = Field(Path("./generated_json"), env="RESOURCE_SYNC_AUTO_JSON_OUTPUT_DIR")
    dos_file_threshold: int = Field(5000, env="RESOURCE_SYNC_DOS_FILE_THRESHOLD")
    rate_limit_delay: float = Field(0.01, env="RESOURCE_SYNC_RATE_LIMIT_DELAY")
    max_name_len: int = Field(128, env="RESOURCE_SYNC_MAX_NAME_LEN")


# ---------------- Main Settings ----------------
class Settings(BaseSettings):
    # ---------- Database ----------
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_DB: str
    POSTGRES_HOST: str
    POSTGRES_PORT: int

    # ---------- SQLAlchemy ----------
    SQLALCHEMY_FUTURE: bool = True
    SQLALCHEMY_POOL_PRE_PING: bool = True
    SQLALCHEMY_EXPIRE_ON_COMMIT: bool = False
    SQLALCHEMY_AUTOFLUSH: bool = False
    SQLALCHEMY_POOL_SIZE: int = 30
    SQLALCHEMY_MAX_OVERFLOW: int = 100

    # ---------- JWT ----------
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    ACCESS_TOKEN_REFRESH_THRESHOLD_MINUTES: int = 5
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ---------- User Security ----------
    MAX_LOGIN_ATTEMPTS: int = 5
    ACCOUNT_LOCK_TIME_MINUTES: int = 15  # مدة غلق الحساب بعد المحاولات الفاشلة
    USER_DEFAULT_ROLE: str = "user"
    USER_ADMIN_EMAIL: str
    USER_ADMIN_PASSWORD: str

    # ---------- Redis ----------
    REDIS_URL: str
    RATE_LIMIT_LOGIN: Dict[str, int] = Field(default_factory=dict)
    RATE_LIMIT_CURRENT_USER: Dict[str, int] = Field(default_factory=dict)

    # ---------- Logging ----------
    LOG_LEVEL: str = "INFO"
    PRODUCTION_CONSOLE_LEVEL: str = "WARNING"
    PRODUCTION_FILE_LEVEL: str = "INFO"
    DEV_CONSOLE_LEVEL: str = "DEBUG"
    DEV_FILE_LEVEL: str = "DEBUG"
    LOG_DIR: str = "./logs"
    LOG_BACKUP_COUNT: int = 15
    LOG_USE_UTC: bool = False
    LOG_DATETIME_FORMAT: str = "%d-%m-%Y %H:%M:%S"
    SENSITIVE_KEYS: str = "password,secret,token,api_key,key,ssn"
    LOG_FILE_NAME: str = "log_"

    # ---------- App ----------
    APP_NAME: str = "Judicial Dashboard"
    FRONTEND_PATH: str
    APP_ENV: AppEnv = AppEnv.PRODUCTION
    APP_DEBUG: bool = False

    # ---------- Resource Sync ----------
    RESOURCE_SYNC: ResourceSyncConfig = ResourceSyncConfig()

    # ---------- Computed Properties ----------
    @property
    def DATABASE_URL(self) -> str:
        return (
            f"postgresql+asyncpg://{self.POSTGRES_USER}:"
            f"{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:"
            f"{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    @property
    def DEBUG(self) -> bool:
        return False if self.APP_ENV == AppEnv.PRODUCTION else self.APP_DEBUG

    @property
    def ACCESS_TOKEN_EXPIRE(self) -> timedelta:
        return timedelta(minutes=self.ACCESS_TOKEN_EXPIRE_MINUTES)

    @property
    def redis_client(self) -> redis.Redis:
        return redis.from_url(self.REDIS_URL, decode_responses=True)

    # ---------- Validators ----------
    @field_validator("RATE_LIMIT_LOGIN", "RATE_LIMIT_CURRENT_USER", mode="before")
    @classmethod
    def parse_dict_env(cls, v):
        if isinstance(v, str):
            return json.loads(v)
        return v

    class Config:
        env_file = Path(__file__).resolve().parent.parent / ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "allow"


# ---------------- Init ----------------
@lru_cache()
def get_settings() -> Settings:
    return Settings()


async def init_settings() -> Settings:
    return get_settings()
