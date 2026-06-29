import asyncio
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base, AsyncSessionLocal
from app.services.utils.logger import logger_manager
from app.services.utils.rate_limiter import init_redis, close_redis
from app.services.utils.setting_loader import AppSettingsLoaderAsync
from app.services.utils.resources_manager import ensure_group_admin, ensure_superuser, ResourceSyncWatcher

from app.models.user import User
from app.models.resource import Group
from app.routers import user, setting, auth_router, group, resource, admin, database_querys, \
    schema_browser, queries, reports
from app.services.utils.query_cache_service import QueryCacheService
from app.services.utils.report_formatters_files import *
# from  sync_service import listen_notifications
app = FastAPI(title="Backend Dashboard API")

origins = ["http://localhost:3000", "http://127.0.0.1:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(setting.router)
app.include_router(user.router)
app.include_router(auth_router.router)
app.include_router(group.router)
app.include_router(resource.router)
app.include_router(admin.router)
app.include_router(database_querys.router)
app.include_router(schema_browser.router)
app.include_router(queries.router)
app.include_router(reports.router)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
SYNC_DATA_DIR = Path("D:\\Dgapr_Dashboard\\frontent_dashboard\\src\\scripts")

query_service = QueryCacheService()


@app.on_event("startup")
async def on_startup():
    # Init logger & Redis
    await logger_manager.init()
    await init_redis()

    # إنشاء جداول قاعدة البيانات
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await logger_manager._log("info", "Database tables created successfully", db="dd")

    try:
        await query_service.init()
        app.state.query_service = query_service
    except Exception as e:
        # تسجيل الخطأ والاستمرار إذا كنت تريد أن يعمل التطبيق حتى لو فشل الكاش
        print(f"⚠️ Warning: QueryCacheService failed to init: {e}")

    # إنشاء session لمرة واحدة لضبط الإعدادات والمستخدم superuser
    async with AsyncSessionLocal() as session:
        settings_loader = AppSettingsLoaderAsync(session)
        await settings_loader.load_settings()
        app.state.settings = settings_loader.settings

        group_admin = await ensure_group_admin(session, Group, group_name="group_admin")
        await ensure_superuser(session, User, group_admin,
                               email="admin@example.com",
                               password="supersecretpassword")

    # ------------------- تشغيل SyncWatcher في الخلفية -------------------
    watcher = ResourceSyncWatcher(
        session_factory=AsyncSessionLocal, data_dir=SYNC_DATA_DIR)
    app.state.sync_task = asyncio.create_task(watcher.start())
    await logger_manager._log("info", "ResourceSyncWatcher started in background")


@app.on_event("shutdown")
async def on_shutdown():
    # إيقاف SyncDaemon
    if hasattr(app.state, "sync_task"):
        app.state.sync_task.cancel()
        try:
            await app.state.sync_task
        except asyncio.CancelledError:
            pass

    # إغلاق Redis
    await close_redis()
    await logger_manager._log("info", "Application shutdown complete")
