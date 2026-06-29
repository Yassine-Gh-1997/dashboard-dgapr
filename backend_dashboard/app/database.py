# database.py
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from contextlib import asynccontextmanager
from app.config import get_settings,AppEnv
from app.services.utils.logger import logger_manager
from typing import AsyncGenerator

settings = get_settings()

# Engine Async
DATABASE_URL = settings.DATABASE_URL.replace("psycopg2", "asyncpg")
engine = create_async_engine(
    DATABASE_URL,
    echo=True,
    future=True,
    pool_pre_ping=True,
    pool_size=settings.SQLALCHEMY_POOL_SIZE,
    max_overflow=settings.SQLALCHEMY_MAX_OVERFLOW,
)

# Session Async (SQLAlchemy 2.x لا تدعم autocommit بعد الآن)
AsyncSessionLocal = sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=settings.SQLALCHEMY_EXPIRE_ON_COMMIT,
    autoflush=settings.SQLALCHEMY_AUTOFLUSH,
)

# Declarative Base
Base = declarative_base()


async def init_db():
    await logger_manager._log("info", "Async SQLAlchemy Engine and Session configured successfully")
