# backend_dashboard/app/services/utils/rate_limiter.py
import asyncio
from functools import wraps
from typing import Callable, Optional, Awaitable
from fastapi import HTTPException, Request, status
import redis.asyncio as redis

from app.config import get_settings
from app.services.utils.logger import logger_manager

settings = get_settings()

# ---------------- إعداد Redis ----------------
redis_client: Optional[redis.Redis] = None

async def init_redis(retries: int = 3, timeout: int = 3) -> None:
    """
    Initialize Redis client with retry & timeout
    """
    global redis_client
    if redis_client is not None:
        return

    for attempt in range(1, retries + 1):
        try:
            redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
            await asyncio.wait_for(redis_client.ping(), timeout=timeout)
            await logger_manager._log("info", f"Redis initialized ({settings.REDIS_URL})")
            return
        except Exception as e:
            await logger_manager._log("warning", f"Redis init attempt {attempt}/{retries} failed: {e}")
            if attempt == retries:
                raise
            await asyncio.sleep(1)  # backoff

async def close_redis() -> None:
    global redis_client
    if redis_client is not None:
        await redis_client.close()
        redis_client = None
        await logger_manager._log("info", "Redis connection closed")

async def get_redis() -> redis.Redis | None:
    if redis_client is None:
        await init_redis()
    return redis_client


# ---------------- Rate limiter ----------------
def rate_limit(limit: int = 5, minutes: int = 1, key_func: Optional[Callable[[Request], str]] = None) -> Callable:
    """
    Decorator لتقييد عدد المحاولات باستخدام Redis مع Logging.
    """
    window_seconds = minutes * 60

    def decorator(func: Callable[..., Awaitable]):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            request: Optional[Request] = kwargs.get("request")
            if request is None:
                for arg in args:
                    if isinstance(arg, Request):
                        request = arg
                        break
            if request is None:
                await logger_manager._log("error", "Request object required for rate limiting")
                raise HTTPException(status_code=500, detail="Request object required")

            key = (
                f"rate_limit:{key_func(request)}"
                if key_func
                else f"rate_limit:{(request.headers.get('X-Forwarded-For') or request.client.host).split(',')[0].strip()}:{request.url.path}"
            )

            try:
                redis_conn = await get_redis()
                async with redis_conn.pipeline(transaction=True) as pipe:
                    pipe.incr(key)
                    pipe.expire(key, window_seconds)
                    attempts, _ = await pipe.execute()

                if int(attempts) > limit:
                    ttl = await redis_conn.ttl(key)
                    retry_after = ttl if ttl and ttl > 0 else window_seconds
                    await logger_manager._log("warning", f"Rate limit exceeded for {key}")
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail={"error": "Rate limit exceeded", "retry_after": retry_after},
                    )
                await logger_manager._log("debug", f"Rate limit OK for {key} (attempt {attempts}/{limit})")

            except Exception as e:
                await logger_manager._log("warning", f"Redis unavailable ({e}), allowing request: {key}")

            return await func(*args, **kwargs)
        return wrapper
    return decorator
