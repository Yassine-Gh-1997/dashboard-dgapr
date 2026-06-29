# backend_dashboard/app/services/utils/rate_limiter/tests.py
from backend_dashboard.app.services.utils.rate_limiter import redis_client
from backend_dashboard.app.services.utils.logger import logger_manager

async def test_redis() -> bool:
    """
    تحقق سريع من اتصال Redis.
    يعيد True إذا كان Redis جاهزاً.
    """
    try:
        if not redis_client:
            raise RuntimeError("Redis client not initialized")
        pong = await redis_client.ping()
        if pong:
            return True
        raise RuntimeError("Redis ping failed")
    except Exception as e:
        await logger_manager._log("error", f"Redis healthcheck failed: {e}")
        raise
