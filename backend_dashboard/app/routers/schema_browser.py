from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text, select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import SQLAlchemyError

from app.deps import get_db
from app.models.database_querys import DatabaseConfig
from app.services.crud.auth_service import get_current_user
router = APIRouter(prefix="/schema", tags=["Schema Browser"])


async def get_dynamic_session(dsn: str) -> AsyncSession:
    """إنشاء جلسة AsyncSession ديناميكية حسب dsn"""
    try:
        # مهم: لو DSN ليس بصيغة async (postgresql+asyncpg://)
        # لازم نستبدل driver
        if dsn.startswith("postgresql://"):
            dsn = dsn.replace("postgresql://", "postgresql+asyncpg://", 1)

        engine = create_async_engine(dsn, echo=False, future=True)
        async_session = sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )
        return async_session()
    except SQLAlchemyError as e:
        raise HTTPException(status_code=500, detail=f"Database connection error: {str(e)}")


@router.get("/{database_id}")
async def get_schema(database_id: int, db: AsyncSession = Depends(get_db)):
    # 1. جلب DSN من جدول DatabaseConfig
    result = await db.execute(select(DatabaseConfig).where(DatabaseConfig.id == database_id))
    db_config = result.scalar_one_or_none()
    if not db_config:
        raise HTTPException(status_code=404, detail="Database not found")

    # 2. إنشاء جلسة ديناميكية
    async with await get_dynamic_session(db_config.dsn) as dyn_session:
        sql = """
        SELECT table_name, column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
        ORDER BY table_name, ordinal_position;
        """
        result = await dyn_session.execute(text(sql))
        rows = result.fetchall()

    schema = {}
    for table, col, dtype in rows:
        schema.setdefault(table, []).append({"name": col, "type": dtype})

    return schema


@router.get("/{database_id}/table/{table_name}")
async def get_table_columns(database_id: int, table_name: str, db: AsyncSession = Depends(get_db)):
    # 1. جلب DSN من جدول DatabaseConfig
    result = await db.execute(select(DatabaseConfig).where(DatabaseConfig.id == database_id))
    db_config = result.scalar_one_or_none()
    if not db_config:
        raise HTTPException(status_code=404, detail="Database not found")

    # 2. إنشاء جلسة ديناميكية
    async with await get_dynamic_session(db_config.dsn) as dyn_session:
        sql = """
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = :table_name
        ORDER BY ordinal_position
        """
        result = await dyn_session.execute(text(sql), {"table_name": table_name})
        rows = result.fetchall()

    if not rows:
        raise HTTPException(status_code=404, detail="Table not found")

    columns = [{"name": col, "type": dtype} for col, dtype in rows]
    return columns
