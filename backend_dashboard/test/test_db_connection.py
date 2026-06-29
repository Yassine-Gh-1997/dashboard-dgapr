# database/tests.py
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
# from backend_dashboard.app.services.utils.logger import logger_manager

async def test_db_connection(db: AsyncSession) -> bool:
    """
    تحقق سريع من اتصال قاعدة البيانات.
    يعيد True إذا كان الاتصال ناجحًا.
    """
    try:
        # تنفيذ استعلام بسيط جداً
        await db.execute(text("SELECT 1"))
        return True
    except Exception as e:
        print("aaaaaaaaaaaaaaaaaaa")
        # await logger_manager.log("error", f"DB healthcheck failed: {e}")
        raise
