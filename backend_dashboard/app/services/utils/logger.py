# app/logger_global.py
import json
import sys
import asyncio
import platform
from pathlib import Path
from datetime import datetime
import logging
from aiologger import Logger as AioLogger
from aiologger.handlers.files import AsyncTimedRotatingFileHandler
from aiologger.handlers.streams import AsyncStreamHandler
from app.config import get_settings
settings = get_settings()

# تلوين النصوص حسب المستوى
LEVEL_COLORS = {
    "DEBUG": "\033[94m",    # أزرق
    "INFO": "\033[92m",     # أخضر
    "WARNING": "\033[93m",  # أصفر
    "ERROR": "\033[91m",    # أحمر
    "CRITICAL": "\033[95m", # أرجواني
}
RESET_COLOR = "\033[0m"

def mask_sensitive(data, keys=None):
    """Recursive masking للحقول الحساسة"""
    if keys is None:
        keys = [k.strip().lower() for k in settings.SENSITIVE_KEYS.split(",")]
    if isinstance(data, dict):
        return {k: ("*****" if k.lower() in keys else mask_sensitive(v, keys)) for k, v in data.items()}
    elif isinstance(data, list):
        return [mask_sensitive(i, keys) for i in data]
    else:
        return data

class LoggerManager:
    """Async Logger Manager متوافق مع Windows و Linux مع دوال جاهزة لكل مستوى"""
    def __init__(self):
        self.logger: AioLogger = None
        self.env = platform.system().lower()  # 'windows', 'linux', 'darwin', etc.

    async def init(self, settings=None):
        self.settings = settings or get_settings()
        log_dir = Path(self.settings.LOG_DIR)
        log_dir.mkdir(parents=True, exist_ok=True)

        log_file = log_dir / f"{self.settings.LOG_FILE_NAME}{datetime.now().strftime('%Y%m%d')}.log"

        # File handler async دائمًا
        file_handler = AsyncTimedRotatingFileHandler(
            filename=log_file,
            when="midnight",
            encoding="utf-8",
            backup_count=self.settings.LOG_BACKUP_COUNT
        )
        file_handler.level = logging.DEBUG

        # Console handler
        if self.env == "windows":
            # Windows لا يدعم AsyncStreamHandler
            console_handler = logging.StreamHandler(sys.stdout)
            console_handler.setLevel(logging.DEBUG)
            self.use_async_console = False
        else:
            console_handler = AsyncStreamHandler(stream=sys.stdout)
            console_handler.level = logging.DEBUG
            self.use_async_console = True

        self.logger = AioLogger(name=self.settings.APP_NAME, level=logging.DEBUG)
        self.logger.add_handler(file_handler)

        if self.use_async_console:
            self.logger.add_handler(console_handler)
        else:
            self._windows_console = console_handler

    async def _log(self, level: str, msg: str, **kwargs):
        if self.logger is None:
            raise RuntimeError("Logger not initialized")

        # Mask sensitive info
        data = mask_sensitive(kwargs)
        log_record = {
            "timestamp": datetime.utcnow().isoformat(),
            "level": level.upper(),
            "message": msg,
            "extra": data
        }

        log_json = json.dumps(log_record, ensure_ascii=False)

        # تلوين الرسالة console
        color = LEVEL_COLORS.get(level.upper(), "")
        colored_msg = f"{color}{log_json}{RESET_COLOR}"

        if self.use_async_console:
            # Linux/Unix: async console + file
            await self.logger._log(getattr(logging, level.upper(), logging.INFO), msg, (), extra=data)
        else:
            # Windows: sync console print + async file
            print(colored_msg)
            await self.logger._log(getattr(logging, level.upper(), logging.INFO), msg, (), extra=data)

    # دوال جاهزة لكل مستوى
    async def debug(self, msg: str, **kwargs):
        await self._log("DEBUG", msg, **kwargs)

    async def info(self, msg: str, **kwargs):
        await self._log("INFO", msg, **kwargs)

    async def warning(self, msg: str, **kwargs):
        await self._log("WARNING", msg, **kwargs)

    async def error(self, msg: str, **kwargs):
        await self._log("ERROR", msg, **kwargs)

    async def critical(self, msg: str, **kwargs):
        await self._log("CRITICAL", msg, **kwargs)

# singleton
logger_manager = LoggerManager()
