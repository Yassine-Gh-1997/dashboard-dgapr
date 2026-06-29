import asyncio
from pathlib import Path
from app.database import AsyncSessionLocal
from app.services.utils.logger import logger_manager
from app.services.utils.resources_manager import ResourceSyncWatcher
from app.services.utils.setting_loader import AppSettingsLoaderAsync

async def main():
    # 1️⃣ تهيئة Logger
    await logger_manager.init()

    # 2️⃣ تحميل الإعدادات
    async with AsyncSessionLocal() as session:
        settings_loader = AppSettingsLoaderAsync(session)
        await settings_loader.load_settings()
        settings = settings_loader.settings

    # 3️⃣ تحديد مجلد JSON
    data_dir = Path("D:\\Dgapr_Dashboard\\frontent_dashboard\\src\\scripts")

    # 4️⃣ إنشاء وتشغيل Watcher
    watcher = ResourceSyncWatcher(AsyncSessionLocal, data_dir)
    try:
        await watcher.start()
    except Exception as e:
        import traceback
        print("error===",e)
        traceback.print_exc()
        await watcher.stop()
    finally:
        await logger_manager._log("info", "ResourceSync stopped")

if __name__ == "__main__":
    asyncio.run(main())
