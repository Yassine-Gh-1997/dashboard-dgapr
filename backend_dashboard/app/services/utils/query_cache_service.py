import asyncio
import gzip
import logging
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List, AsyncGenerator

import orjson
import asyncpg
import redis.asyncio as redis
from fastapi import HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.future import select

from app.database import AsyncSessionLocal
from app.models.database_querys import (
    DatabaseConfig,
    QueryConfig as QueryConfigORM,
)
from app.services.utils.report_formatters_files import REPORT_FORMATTERS

# إعدادات عامة
REDIS_URL = "redis://localhost:6379"
RETRY_DELAY = 5
STAGGER_DELAY = 1
PERIODIC_RELOAD_INTERVAL = 3600


@dataclass
class QueryConfig:
    id: int
    name: str
    db_id: int
    sql: str
    cache_key: str
    enable_cache: bool
    cache_ttl: int
    refresh_interval: int
    timeout_seconds: int
    param_order: Optional[List[str]] = None
    prewarm_params: Optional[List[Dict[str, Any]]] = None
    prewarm_cache_keys: Optional[Dict[Any, str]] = None


class QueryCacheService:
    """خدمة إدارة الاستعلامات والتخزين المؤقت."""

    def __init__(self):
        self.db_engines: Dict[int, asyncpg.Pool] = {}
        # 🌟 حفظ إعدادات قواعد البيانات في الذاكرة لتجنب استعلامها من الـ DB الأساسية عند انقطاع الشبكة
        self.db_configs: Dict[int, Dict[str, Any]] = {} 
        self.redis_client: Optional[redis.Redis] = None
        self.queries: Dict[str, QueryConfig] = {}
        self.cache_tasks: Dict[str, asyncio.Task] = {}
        self.query_locks: Dict[str, asyncio.Lock] = defaultdict(asyncio.Lock)
        self.query_stats = defaultdict(lambda: {
            "last_run_time": None,
            "last_elapsed": None,
            "last_rows": 0,
            "cache_size_bytes": 0,
            "status": "not ready",
        })

    # =========================================================
    # 🧩 أدوات مساعدة
    # =========================================================
    @staticmethod
    def safe_orjson_dumps(obj: Any) -> bytes:
        return orjson.dumps(obj)

    @staticmethod
    def compress_bytes(data: bytes) -> bytes:
        return gzip.compress(data)

    @staticmethod
    def decompress_bytes(data: bytes) -> bytes:
        return gzip.decompress(data)

    @staticmethod
    def make_dynamic_cache_key(base: str, params: Optional[Dict[str, Any]]) -> str:
        if not params:
            return base
        parts = [f"{k}={v}" for k, v in sorted(params.items())]
        return f"{base}:" + "&".join(parts)

    def generate_prewarm_keys(self, cfg: QueryConfig):
        """إنشاء مفاتيح prewarm cache ديناميكيًا."""
        if not cfg.enable_cache:
            cfg.prewarm_cache_keys = {}
            return
        cfg.prewarm_cache_keys = {"__default__": self.make_dynamic_cache_key(cfg.cache_key, None)}
        for params in (cfg.prewarm_params or []):
            key = self.make_dynamic_cache_key(cfg.cache_key, params)
            cfg.prewarm_cache_keys[tuple(sorted(params.items()))] = key

    def build_params(self, cfg: QueryConfig, params: Optional[Dict[str, Any]]) -> List[Any]:
        if not params:
            return []
        from datetime import datetime
        import re
        date_pattern = re.compile(r"^\d{4}-\d{2}-\d{2}$")

        for key, value in params.items():
            if isinstance(value, str) and date_pattern.match(value):
                try:
                    params[key] = datetime.strptime(value, "%Y-%m-%d").date()
                except ValueError:
                    pass

        if getattr(cfg, "param_order", None):
            order_list = [p.strip() for p in cfg.param_order.split(",") if p.strip()]
            return [params[p] for p in order_list if p in params]

        return list(params.values())

    # =========================================================
    # 🔄 إدارة الاتصال الديناميكي
    # =========================================================
    async def get_or_create_pool(self, db_id: int) -> asyncpg.Pool:
        """جلب مجمع الاتصالات من الذاكرة أو إعادة إنشائه فوراً إذا كان مفقوداً أو تالفاً."""
        async with self.query_locks[f"pool_{db_id}"]:
            if db_id in self.db_engines:
                return self.db_engines[db_id]
            
            cfg = self.db_configs.get(db_id)
            if not cfg:
                raise RuntimeError(f"No database configuration loaded for db_id={db_id}")
            
            logging.info(f"[DB] Attempting to reconnect and rebuild pool for {cfg['alias']}...")
            try:
                pool = await asyncpg.create_pool(
                    cfg["dsn"], 
                    min_size=cfg["min_size"], 
                    max_size=cfg["max_size"]
                )
                self.db_engines[db_id] = pool
                logging.info(f"[DB] Dynamic connection pool re-established successfully for {cfg['alias']}")
                return pool
            except Exception as e:
                logging.error(f"[DB] Dynamic reconnection failed for {cfg['alias']}: {e}")
                raise RuntimeError(f"Database {cfg['alias']} is still unreachable. Please try again.")

    async def run_query(self, cfg: QueryConfig, params: Optional[Dict[str, Any]] = None):
        pool = self.db_engines.get(cfg.db_id)
        
        # 🔄 إذا لم يكن الـ pool جاهزاً (بسبب فشل الـ Startup أو سقوط مؤقت)، نحاول إعادة بناءه ديناميكياً
        if not pool:
            pool = await self.get_or_create_pool(cfg.db_id)

        try:
            async with pool.acquire() as conn:
                timeout = cfg.timeout_seconds or 600
                async with asyncio.timeout(timeout):
                    start = asyncio.get_event_loop().time()
                    values = self.build_params(cfg, params or {})

                    import re
                    placeholder_pattern = re.compile(r'\$\d+|(?<!:):[A-Za-z_]\w*')
                    has_placeholders = bool(placeholder_pattern.search(cfg.sql))

                    logging.debug(f"[RUN_QUERY] {cfg.name} placeholders={has_placeholders} | values={values}")

                    if has_placeholders and values:
                        rows = await conn.fetch(cfg.sql, *values)
                    else:
                        rows = await conn.fetch(cfg.sql)

                    elapsed = asyncio.get_event_loop().time() - start
                    return rows, elapsed

        except asyncio.TimeoutError:
            logging.error(f"[TIMEOUT] Query {cfg.name} exceeded {timeout}s")
            raise
        
        # 🛠️ في حال انقطاع الاتصال المفاجئ أثناء جلب البيانات، نقوم بمسح الـ pool التالف فوراً ليتم تجديده في الطلب القادم تلقائياً
        except (asyncpg.InterfaceError, asyncpg.InternalClientError, ConnectionResetError) as e:
            logging.error(f"[DB POOL BROKEN] Removing broken pool for db_id={cfg.db_id}: {e}")
            self.db_engines.pop(cfg.db_id, None)
            raise HTTPException(
                status_code=503, 
                detail="Database connection lost. Pool has been reset, please retry your request."
            )

    # =========================================================
    # 💾 الكاش وإدارة دورة الحياة
    # =========================================================
    async def refresh_cache(self, cfg: QueryConfig, params: Optional[Dict[str, Any]] = None):
        """تحديث الكاش - يخزن الصفوف الخام دائماً بدون تنسيق."""
        if not cfg.enable_cache:
            return

        if not params:
            params = {}

        dynamic_key = self.make_dynamic_cache_key(cfg.cache_key, params)

        while True:
            try:
                async with self.query_locks[cfg.name]:
                    rows, elapsed = await self.run_query(cfg, params)

                    # ✅ تخزين الصفوف الخام فقط — التنسيق يتم في طبقة الـ API
                    data_bytes = self.compress_bytes(self.safe_orjson_dumps([dict(r) for r in rows]))
                    await self.redis_client.set(dynamic_key, data_bytes, ex=cfg.cache_ttl)

                    stats = {
                        "last_run_time": datetime.utcnow().isoformat(),
                        "last_elapsed": elapsed,
                        "last_rows": len(rows),
                        "cache_size_bytes": len(data_bytes),
                        "status": "ready",
                    }
                    self.query_stats[dynamic_key].update(stats)
                    await self.redis_client.hset(f"stats:{dynamic_key}", mapping={k: str(v) for k, v in stats.items()})
                    logging.info(f"[CACHE] {cfg.name} refreshed {len(rows)} rows in {elapsed:.2f}s [{dynamic_key}]")

            except asyncio.CancelledError:
                logging.info(f"[CANCEL] Cache task for {cfg.name} cancelled")
                raise
            except Exception as e:
                logging.error(f"[ERROR] refresh {cfg.name}: {e} [{dynamic_key}]")
                self.query_stats[dynamic_key]["status"] = f"error: {e}"
                await asyncio.sleep(10)

            await asyncio.sleep(cfg.refresh_interval)

    async def init(self):
        """تهيئة Redis + تحميل قواعد البيانات + تحميل الاستعلامات."""
        try:
            self.redis_client = redis.from_url(REDIS_URL, decode_responses=False)
            await self.redis_client.config_set('maxmemory-policy', 'allkeys-lru')
            logging.info("[Redis] Eviction policy set to allkeys-lru")

            async with AsyncSessionLocal() as session:
                db_configs = (await session.execute(select(DatabaseConfig))).scalars().all()
                await self._load_databases(db_configs)

                query_configs = (await session.execute(select(QueryConfigORM))).scalars().all()
                await self._load_queries(query_configs)

            asyncio.create_task(self.prewarm_all_queries())
            asyncio.create_task(self.periodic_reload())
            logging.info("[INIT] QueryCacheService initialized successfully")

        except Exception as e:
            logging.exception(f"[INIT ERROR] Failed to initialize QueryCacheService: {e}")
            raise

    async def _load_databases(self, db_configs: List[DatabaseConfig]):
        if not db_configs:
            logging.warning("[DB] No DatabaseConfig entries found.")
            return
        for db in db_configs:
            if not db.dsn.startswith("postgres"):
                logging.warning(f"[DB] Unsupported DSN {db.dsn}, skipping")
                continue
            
            # 🌟 تخزين الإعدادات الخام في الذاكرة لتكون جاهزة عند إعادة البناء الديناميكي
            self.db_configs[db.id] = {
                "dsn": db.dsn,
                "min_size": db.min_size,
                "max_size": db.max_size,
                "alias": db.alias
            }

            try:
                pool = await asyncpg.create_pool(db.dsn, min_size=db.min_size, max_size=db.max_size)
                self.db_engines[db.id] = pool
                logging.info(f"[DB] Connection pool established for {db.alias}")
            except Exception as e:
                # الكود لن يتعطل هنا؛ سيتم الاحتفاظ بالإعدادات في الذاكرة لتجربتها عند استدعاء التقارير
                logging.error(f"[DB] Failed to connect {db.alias} on startup: {e}")

    async def _load_queries(self, query_configs: List[QueryConfigORM]):
        if not query_configs:
            logging.warning("[QUERY] No QueryConfig entries found.")
            return
        for orm_obj in query_configs:
            data = {k: v for k, v in orm_obj.__dict__.items() if not k.startswith("_")}
            cfg = QueryConfig(**data)
            self.generate_prewarm_keys(cfg)
            self.queries[cfg.name] = cfg
            logging.info(f"[QUERY] Loaded query config: {cfg.name}")

    async def prewarm_all_queries(self):
        for cfg in self.queries.values():
            await self.prewarm_recent_dates(cfg)

    async def prewarm_recent_dates(self, cfg: QueryConfig, date_field: str = "date", days: int = 2):
        if not cfg.enable_cache:
            return
        today = datetime.today()
        cfg.prewarm_params = [{date_field: (today - timedelta(days=i)).strftime("%Y-%m-%d")} for i in range(days)]
        self.generate_prewarm_keys(cfg)
        for params in cfg.prewarm_params:
            key = cfg.prewarm_cache_keys[tuple(sorted(params.items()))]
            if key not in self.cache_tasks:
                self.cache_tasks[key] = asyncio.create_task(self.refresh_cache(cfg, params))
            await asyncio.sleep(STAGGER_DELAY)

    async def periodic_reload(self):
        while True:
            try:
                async with AsyncSessionLocal() as session:
                    rows = (await session.execute(select(QueryConfigORM))).scalars().all()
                    new_queries = {}
                    for row in rows:
                        data = {k: v for k, v in row.__dict__.items() if not k.startswith("_")}
                        cfg = QueryConfig(**data)
                        self.generate_prewarm_keys(cfg)
                        new_queries[cfg.name] = cfg

                for cfg in new_queries.values():
                    if cfg.enable_cache:
                        for _, cache_key in (cfg.prewarm_cache_keys or {}).items():
                            if cache_key not in self.cache_tasks:
                                self.cache_tasks[cache_key] = asyncio.create_task(self.refresh_cache(cfg))
                                await asyncio.sleep(STAGGER_DELAY)
                self.queries = new_queries
                logging.info("[Reload] Queries reloaded from DB")

            except Exception as e:
                logging.error(f"[ERROR] periodic_reload: {e}")

            await asyncio.sleep(PERIODIC_RELOAD_INTERVAL)

    # =========================================================
    # 🌐 واجهة الـ API العامة
    # =========================================================
    async def get_report(self, name: str, params: Optional[Dict[str, Any]] = None):
        cfg = self.queries.get(name)
        if not cfg:
            raise ValueError(f"Report {name} not found")
        return StreamingResponse(self.stream_cache_or_lazy_refresh(cfg, params), media_type="application/json")

    async def stream_cache_or_lazy_refresh(
        self,
        cfg: QueryConfig,
        params: Optional[Dict[str, Any]] = None,
    ) -> AsyncGenerator[bytes, None]:
        """يُرجع الصفوف الخام من Redis أو من قاعدة البيانات مباشرة دون تنسيق."""
        key_lookup = "__default__" if not params else tuple(sorted(params.items()))
        dynamic_key = (cfg.prewarm_cache_keys or {}).get(
            key_lookup,
            self.make_dynamic_cache_key(cfg.cache_key, params)
        )

        # 1️⃣ محاولة القراءة من Redis
        data_bytes = await self.redis_client.get(dynamic_key) if self.redis_client else None
        if data_bytes:
            yield self.decompress_bytes(data_bytes)
            return

        # 2️⃣ لا يوجد في الكاش → تنفيذ الاستعلام مباشرة
        rows, _ = await self.run_query(cfg, params)
        raw_bytes = self.safe_orjson_dumps([dict(r) for r in rows])

        # 3️⃣ تخزين الصفوف الخام في Redis
        if cfg.enable_cache and self.redis_client:
            await self.redis_client.set(
                dynamic_key,
                self.compress_bytes(raw_bytes),
                ex=cfg.cache_ttl
            )

        # 4️⃣ إرجاع الصفوف الخام للمستدعي
        yield raw_bytes