import asyncio
import time
import hashlib
import logging
import orjson
import asyncpg
import redis.asyncio as redis
import zstandard as zstd

from collections import defaultdict, deque
from dataclasses import dataclass
from typing import Dict, Any, Optional, List, Tuple, Set

from cachetools import TTLCache
from sqlalchemy.future import select
from fastapi.responses import StreamingResponse

from backend_dashboard.app.database import AsyncSessionLocal
from backend_dashboard.app.models.database_querys import (
    DatabaseConfig,
    QueryConfig as QueryConfigORM,
)
from backend_dashboard.app.services.utils.report_formatters import REPORT_FORMATTERS


# =========================================================
# CONFIG
# =========================================================

REDIS_URL = "redis://localhost:6379"

BASE_CONCURRENCY = 80
MAX_CONCURRENCY = 200

RATE_LIMIT_PER_SEC = 300

L1_TTL_SECONDS = 20
L1_MAX_SIZE = 2000

QUERY_TIMEOUT = 20
RETRY_ATTEMPTS = 3
RETRY_DELAY = 0.2

CIRCUIT_FAIL_THRESHOLD = 5
CIRCUIT_RESET_TIMEOUT = 10

REFRESH_QUEUE_SIZE = 1000
REFRESH_WORKERS = 10
REFRESH_CONCURRENCY = 20

SW_REVALIDATE = True

JITTER_REFRESH = 0.15  # anti refresh stampede


logger = logging.getLogger("query-engine")
logging.basicConfig(level=logging.INFO)


# =========================================================
# QUERY MODEL
# =========================================================

@dataclass
class QueryConfig:
    id: int
    name: str
    db_id: int
    sql: str
    cache_key: str
    enable_cache: bool
    cache_ttl: int
    timeout_seconds: int

    param_order: Optional[List[str]] = None
    refresh_interval: Optional[int] = None
    prewarm_params: Optional[List[Dict[str, Any]]] = None


# =========================================================
# CIRCUIT BREAKER
# =========================================================

class CircuitBreaker:
    def __init__(self):
        self.failures = 0
        self.last_failure = 0
        self.open = False

    def allow(self):
        if not self.open:
            return True
        if time.time() - self.last_failure > CIRCUIT_RESET_TIMEOUT:
            self.open = False
            self.failures = 0
            return True
        return False

    def success(self):
        self.failures = 0
        self.open = False

    def fail(self):
        self.failures += 1
        self.last_failure = time.time()
        if self.failures >= CIRCUIT_FAIL_THRESHOLD:
            self.open = True


# =========================================================
# ENGINE
# =========================================================

class QueryCacheService:

    def __init__(self):

        self.db_pools: Dict[int, asyncpg.Pool] = {}
        self.redis: Optional[redis.Redis] = None
        self.queries: Dict[str, QueryConfig] = {}
        self.last_refresh: Dict[str, float] = {}

        self.semaphore = asyncio.Semaphore(BASE_CONCURRENCY)

        self.rate_script = None

        # single-flight (FIXED safe lifecycle)
        self.in_flight: Dict[str, asyncio.Future] = {}

        self.locks = defaultdict(asyncio.Lock)

        self.l1 = TTLCache(maxsize=L1_MAX_SIZE, ttl=L1_TTL_SECONDS)

        self.refresh_queue = asyncio.Queue(maxsize=REFRESH_QUEUE_SIZE)
        self.refresh_keys: Set[str] = set()
        self.refresh_semaphore = asyncio.Semaphore(REFRESH_CONCURRENCY)

        self.circuits = defaultdict(CircuitBreaker)

        self.stats = defaultdict(lambda: {
            "hits": 0,
            "misses": 0,
            "latency": deque(maxlen=50),
        })

        self.zstd_c = zstd.ZstdCompressor(level=3)
        self.zstd_d = zstd.ZstdDecompressor()

    # =========================================================
    # SAFE REDIS
    # =========================================================

    async def rget(self, key):
        try:
            return await self.redis.get(key)
        except Exception:
            return None

    async def rset(self, key, value, ttl):
        try:
            await self.redis.set(key, value, ex=ttl)
        except Exception:
            pass

    # =========================================================
    # INIT
    # =========================================================

    async def init(self):

        self.redis = redis.from_url(REDIS_URL, decode_responses=False)

        RATE_LUA = """
        local c = redis.call('incr', KEYS[1])
        if c == 1 then redis.call('expire', KEYS[1], 1) end
        if c > tonumber(ARGV[1]) then return 0 end
        return 1
        """

        self.rate_script = self.redis.register_script(RATE_LUA)

        async with AsyncSessionLocal() as s:
            dbs = (await s.execute(select(DatabaseConfig))).scalars().all()
            qs = (await s.execute(select(QueryConfigORM))).scalars().all()

        for db in dbs:
            self.db_pools[db.id] = await asyncpg.create_pool(
                db.dsn,
                min_size=10,
                max_size=50,
                max_queries=50000
            )

        self.queries = {
            q.name: QueryConfig(**{k: v for k, v in q.__dict__.items() if not k.startswith("_")})
            for q in qs
        }

        for _ in range(REFRESH_WORKERS):
            asyncio.create_task(self._refresh_worker())

        asyncio.create_task(self._prewarm_worker())

    # =========================================================
    # CACHE KEY
    # =========================================================

    def make_key(self, cfg, params):
        raw = orjson.dumps(params or {}, option=orjson.OPT_SORT_KEYS)
        return f"{cfg.cache_key}:{hashlib.blake2b(raw).hexdigest()}"

    # =========================================================
    # RATE LIMIT
    # =========================================================

    async def rate_limit(self):
        ok = await self.rate_script(keys=["rl"], args=[RATE_LIMIT_PER_SEC])
        if not ok:
            await asyncio.sleep(0.01)

    # =========================================================
    # CIRCUIT SAFE RUN
    # =========================================================

    async def run_query(self, cfg, params):

        pool = self.db_pools[cfg.db_id]
        circuit = self.circuits[f"{cfg.db_id}:{cfg.name}"]

        if not circuit.allow():
            raise Exception("Circuit OPEN")

        for i in range(RETRY_ATTEMPTS):
            try:
                async with pool.acquire() as conn:

                    start = time.perf_counter()

                    values = (
                        [params.get(p) for p in cfg.param_order]
                        if cfg.param_order else list((params or {}).values())
                    )

                    rows = await asyncio.wait_for(
                        conn.fetch(cfg.sql, *values),
                        timeout=cfg.timeout_seconds or QUERY_TIMEOUT
                    )

                    circuit.success()

                    return [dict(r) for r in rows], time.perf_counter() - start

            except Exception:
                circuit.fail()
                await asyncio.sleep(RETRY_DELAY * (i + 1))

        raise Exception("Query failed")

    # =========================================================
    # FORMAT
    # =========================================================

    async def format(self, cfg, data):
        fmt = REPORT_FORMATTERS.get(cfg.name)
        if not fmt:
            return data

        if asyncio.iscoroutinefunction(fmt):
            return await fmt(data)

        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(None, fmt, data)

    # =========================================================
    # CACHE GET
    # =========================================================

    async def get_cached(self, key):

        if key in self.l1:
            return self.l1[key], True

        raw = await self.rget(key)
        if not raw:
            return None, False

        try:
            data = orjson.loads(self.zstd_d.decompress(raw))
            self.l1[key] = data
            return data, True
        except Exception:
            return None, False

    # =========================================================
    # EXECUTE (FIXED SINGLE-FLIGHT)
    # =========================================================

    async def execute(self, cfg, params=None):

        await self.rate_limit()

        key = self.make_key(cfg, params)

        # ---------------------------------
        # SINGLE-FLIGHT (clean & safe)
        # ---------------------------------
        async with self.locks[key]:
            if key in self.in_flight:
                return await self.in_flight[key]

            loop = asyncio.get_running_loop()
            fut = loop.create_future()
            self.in_flight[key] = fut

        try:
            # ---------------------------------
            # CACHE READ
            # ---------------------------------
            cached, hit = await self.get_cached(key)

            if hit:
                self.stats[cfg.name]["hits"] += 1
                fut.set_result(cached)

                # ---------------------------------
                # SMART REFRESH (per-key throttled)
                # ---------------------------------
                if cfg.refresh_interval:
                    now = time.time()
                    last = self.last_refresh.get(key, 0)

                    if (now - last) > cfg.refresh_interval:
                        self.last_refresh[key] = now
                        await self._schedule_refresh(cfg, params, key)

                return cached

            # ---------------------------------
            # CACHE MISS
            # ---------------------------------
            self.stats[cfg.name]["misses"] += 1

            async with self.semaphore:
                data, latency = await self.run_query(cfg, params)
                data = await self.format(cfg, data)

                packed = self.zstd_c.compress(orjson.dumps(data))

                await self.rset(key, packed, cfg.cache_ttl)
                self.l1[key] = data

                self.stats[cfg.name]["latency"].append(latency)

                fut.set_result(data)

                # ---------------------------------
                # REFRESH SCHEDULING (MISS)
                # ---------------------------------
                if cfg.refresh_interval:
                    self.last_refresh[key] = time.time()
                    await self._schedule_refresh(cfg, params, key)

                return data

        except Exception as e:
            if not fut.done():
                fut.set_exception(e)
            raise

        finally:
            self.in_flight.pop(key, None)
    # =========================================================
    # REFRESH SCHEDULER (ANTI STORM)
    # =========================================================

    async def _schedule_refresh(self, cfg, params, key):

        if key in self.refresh_keys:
            return

        self.refresh_keys.add(key)

        delay = 0
        if cfg.refresh_interval:
            delay = cfg.refresh_interval * (1 + (JITTER_REFRESH * (2 * (time.time() % 1) - 1)))

        await self.refresh_queue.put((cfg, params, key, time.time() + delay))

    # =========================================================
    # REFRESH WORKER
    # =========================================================

    async def _refresh_worker(self):

        while True:
            cfg, params, key, run_at = await self.refresh_queue.get()

            try:
                if run_at > time.time():
                    await asyncio.sleep(run_at - time.time())

                async with self.refresh_semaphore:
                    data, _ = await self.run_query(cfg, params)
                    data = await self.format(cfg, data)

                    packed = self.zstd_c.compress(orjson.dumps(data))

                    await self.rset(key, packed, cfg.cache_ttl)
                    self.l1[key] = data

            except Exception as e:
                logger.error(f"[REFRESH ERROR] {cfg.name}: {e}")

            finally:
                self.refresh_keys.discard(key)
                self.refresh_queue.task_done()

    # =========================================================
    # PREWARM SYSTEM
    # =========================================================

    async def _prewarm_worker(self):

        await asyncio.sleep(2)

        for cfg in self.queries.values():
            if not cfg.prewarm_params:
                continue

            for p in cfg.prewarm_params:
                try:
                    await self.execute(cfg, p)
                except Exception as e:
                    logger.error(f"[PREWARM ERROR] {cfg.name}: {e}")

    # =========================================================
    # STREAMING
    # =========================================================

    async def stream(self, cfg, params):

        async def generator():
            data = await self.execute(cfg, params)

            yield b"["
            for i, row in enumerate(data):
                if i:
                    yield b","
                yield orjson.dumps(row)
            yield b"]"

        return StreamingResponse(generator(), media_type="application/json")

# Event-driven updates
# PostgreSQL NOTIFY/LISTEN
# → تحديث فوري بدل polling
# تقليل عدد queries
# 200 query = كثير
# → حاول:
# materialized views
# aggregation queries
# WebSocket أو SSE
# بدل polling من frontend