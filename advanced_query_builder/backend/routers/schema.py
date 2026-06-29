from fastapi import APIRouter
import asyncpg

router = APIRouter()
DATABASE_URL = "postgresql://user:password@localhost:5432/mydb"

@router.get("/tables")
async def get_tables():
    conn = await asyncpg.connect(DATABASE_URL)
    tables = await conn.fetch("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")
    await conn.close()
    return [t['table_name'] for t in tables]

@router.get("/tables/{table}/columns")
async def get_columns(table: str):
    conn = await asyncpg.connect(DATABASE_URL)
    columns = await conn.fetch(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name='{table}'")
    await conn.close()
    return [{"name": c['column_name'], "type": c['data_type']} for c in columns]
