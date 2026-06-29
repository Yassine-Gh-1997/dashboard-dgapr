#app/services/database_querys.py
from app.services.utils.logger import logger_manager
from app.models.database_querys import DatabaseConfig, QueryConfig
from sqlalchemy.orm import joinedload
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

# --------- Database CRUD ---------
from sqlalchemy import select, func
from app.models.database_querys import QueryConfig as Query

from sqlalchemy import select, func
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

async def create_database(db: AsyncSession, db_in):
    # تحقق من وجود alias مسبقًا
    result = await db.execute(select(DatabaseConfig).where(DatabaseConfig.alias == db_in.alias))
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Alias '{db_in.alias}' موجود بالفعل."
        )

    db_obj = DatabaseConfig(**db_in.model_dump())
    db.add(db_obj)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Alias '{db_in.alias}' موجود بالفعل."
        )

    await db.refresh(db_obj)

    # حساب عدد الاستعلامات بطريقة آمنة للـ async
    result = await db.execute(
        select(func.count(Query.id)).where(Query.db_id == db_obj.id)
    )
    query_count = result.scalar() or 0

    # تحويل كائن ORM إلى dict يدوياً مع إضافة الحقل المحسوب
    db_dict = {
        "id": db_obj.id,
        "alias": db_obj.alias,
        "dsn": db_obj.dsn,
        "min_size": db_obj.min_size,
        "max_size": db_obj.max_size,
        "query_count": query_count
    }
    return db_dict


async def get_database(db: AsyncSession, db_id: int):
    result = await db.execute(
        select(DatabaseConfig).options(joinedload(DatabaseConfig.queries)).where(DatabaseConfig.id == db_id)
    )
    return result.unique().scalar_one_or_none()



async def get_databases(db: AsyncSession, skip: int = 0, limit: int = 50, search: str = None, sort_by: str = "id", sort_order: str = "asc"):
    query = select(DatabaseConfig).options(joinedload(DatabaseConfig.queries))

    if search:
        query = query.where(DatabaseConfig.alias.ilike(f"%{search}%"))

    if not hasattr(DatabaseConfig, sort_by):
        sort_by = "id"
    column = getattr(DatabaseConfig, sort_by)
    column = column.desc() if sort_order.lower() == "desc" else column.asc()

    query = query.order_by(column).offset(skip).limit(limit)
    result = await db.execute(query)

    count_query = select(func.count(DatabaseConfig.id))
    if search:
        count_query = count_query.where(DatabaseConfig.alias.ilike(f"%{search}%"))
    total_count = (await db.execute(count_query)).scalar() or 0

    return result.scalars().unique().all(), total_count


async def update_database(db: AsyncSession, db_obj: DatabaseConfig, db_in):
    for field, value in db_in.model_dump(exclude_unset=True).items():
        setattr(db_obj, field, value)
    db.add(db_obj)
    await db.commit()
    await db.refresh(db_obj)
    return db_obj


async def delete_database(db: AsyncSession, db_obj: DatabaseConfig):

    try:
        await db.delete(db_obj)
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger_manager._log("Error", f"delete_database exception: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="DATABASE_DELETE_ERROR")  # جديد



# --------- Query CRUD ---------
async def create_query(db: AsyncSession, query_in):
    query_obj = QueryConfig(**query_in.model_dump())
    db.add(query_obj)
    await db.commit()
    await db.refresh(query_obj)
    return query_obj



async def get_query(db: AsyncSession, query_id: int):
    result = await db.execute(select(QueryConfig).options(joinedload(QueryConfig.database)).where(QueryConfig.id == query_id))
    return result.scalar_one_or_none()




async def get_queries(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
    db_id: Optional[int] = None,
):
    query = select(QueryConfig).options(joinedload(QueryConfig.database))

    # فلترة بالـ db_id
    if db_id:
        query = query.where(QueryConfig.db_id == db_id)

    # فلترة بالبحث
    if search:
        query = query.where(QueryConfig.name.ilike(f"%{search}%"))

    # ترتيب
    if not hasattr(QueryConfig, sort_by):
        sort_by = "id"
    column = getattr(QueryConfig, sort_by)
    column = column.desc() if sort_order.lower() == "desc" else column.asc()
    query = query.order_by(column).offset(skip).limit(limit)

    # تنفيذ
    result = await db.execute(query)

    # عدّاد
    count_query = select(func.count(QueryConfig.id))
    if db_id:
        count_query = count_query.where(QueryConfig.db_id == db_id)
    if search:
        count_query = count_query.where(QueryConfig.name.ilike(f"%{search}%"))

    total_count = (await db.execute(count_query)).scalar() or 0

    return result.scalars().unique().all(), total_count



async def update_query(db: AsyncSession, query_obj: QueryConfig, query_in):
    for field, value in query_in.model_dump(exclude_unset=True).items():
        setattr(query_obj, field, value)
    db.add(query_obj)
    await db.commit()
    await db.refresh(query_obj)
    return query_obj


async def delete_query(db: AsyncSession, query_obj: QueryConfig):
    await db.delete(query_obj)
    await db.commit()
    return True
