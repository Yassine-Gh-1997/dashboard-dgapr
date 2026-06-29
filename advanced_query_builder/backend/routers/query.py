from fastapi import APIRouter, Body
import asyncpg

router = APIRouter()
DATABASE_URL = "postgresql://user:password@localhost:5432/mydb"

@router.post("/run")
async def run_query(payload: dict = Body(...)):
    sql = payload.get("sql")
    conn = await asyncpg.connect(DATABASE_URL)
    try:
        result = await conn.fetch(sql)
        return [dict(r) for r in result]
    finally:
        await conn.close()
