#app/deps.py
from contextlib import asynccontextmanager
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import AsyncSessionLocal

# @asynccontextmanager
# async def get_db(commit: bool = True) -> AsyncGenerator[AsyncSession, None]:
#     async with AsyncSessionLocal() as db:
#         try:
#             yield db
#             if commit:
#                 await db.commit()
#         except:
#             await db.rollback()
#             raise
#         finally:
#             await db.close()
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as db:
        try:
            yield db
        finally:
            await db.close()