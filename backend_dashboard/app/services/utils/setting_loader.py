# backend_dashboard/app/services/settings_loader.py
from app.config import get_settings
from app.models.setting import Setting
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select


def settings_to_dict(settings) -> dict:
    """تحويل Settings إلى dict نظيف (بدون دوال وخصائص خاصة)"""
    data = {}
    for attr in dir(settings):
        if attr.startswith("_"):  # نتجاهل الخصائص الخاصة
            continue
        value = getattr(settings, attr)
        if callable(value):  # نتجاهل الدوال
            continue
        data[attr] = value
    return data


def cast_value(value: str, default_type):
    """تحويل النص من DB إلى نفس نوع default"""
    try:
        if default_type is bool:
            return value.lower() in ("true", "1", "yes")
        elif default_type is int:
            return int(value)
        elif default_type is float:
            return float(value)
        else:
            return value  # string أو أي نوع آخر
    except Exception:
        return value  # fallback بدون crash


def python_type_to_db_type(py_val) -> str:
    """تحديد النوع المناسب لتخزينه في DB"""
    if isinstance(py_val, bool):
        return "bool"
    elif isinstance(py_val, int):
        return "int"
    elif isinstance(py_val, float):
        return "float"
    elif isinstance(py_val, (dict, list)):
        return "json"
    else:
        return "string"


class AppSettingsLoaderAsync:
    def __init__(self, db: AsyncSession):
        self.db = db
        self._settings = {}

    @property
    def settings(self):
        return self._settings

    async def load_settings(self):
        """تحميل الإعدادات من DB أو bootstrap من config.py"""
        try:
            # نجيب من DB
            result = await self.db.execute(select(Setting))
            rows = result.scalars().all()

            # القيم من config.py (الذي يقرأ من .env)
            defaults = settings_to_dict(get_settings())

            if not rows:  # 🚨 DB فارغ → bootstrap كامل
                for key, value in defaults.items():
                    self.db.add(
                        Setting(
                            key=key,
                            value=str(value),
                            type=python_type_to_db_type(value),
                        )
                    )
                await self.db.commit()
                self._settings = defaults
                print("⚡ Bootstrapped defaults from config.py → DB")

            else:
                # مؤقت: القيم كما في DB (strings)
                db_settings = {row.key: row for row in rows}

                # نعيد القيم مع type casting
                self._settings = {}
                for key, default_val in defaults.items():
                    if key in db_settings:
                        db_obj = db_settings[key]
                        self._settings[key] = cast_value(db_obj.value, type(default_val))

                        # نتأكد أن type محفوظ صحيح
                        correct_type = python_type_to_db_type(default_val)
                        if db_obj.type != correct_type:
                            db_obj.type = correct_type
                            self.db.add(db_obj)

                    else:
                        # مفتاح جديد غير موجود في DB → نضيفه مع type
                        self.db.add(
                            Setting(
                                key=key,
                                value=str(default_val),
                                type=python_type_to_db_type(default_val),
                            )
                        )
                        self._settings[key] = default_val

                await self.db.commit()
                print("✅ Loaded settings from DB with type casting")

        except Exception as e:
            print(f"❌ Failed to load settings: {e}")
            self._settings = {}
