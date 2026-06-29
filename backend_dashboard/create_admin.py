import os
import sys
import asyncio

# إضافة المسار لضمان أن بايثون تجد مجلد app
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import sessionmaker
from passlib.context import CryptContext

# استيراد المكونات اللازمة من مشروعك
from app.database import engine  # سنستخدم الـ engine لإنشاء الجلسة مباشرة
from app.models.user import User

# إعداد تشفير كلمة المرور
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def add_user_directly():
    # بيانات الإدمن الجديد
    email = "akram@example.com"
    raw_password = "akram"
    
    # إنشاء مصنع الجلسات (Session Factory)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as db:
        try:
            # 1. تشفير كلمة المرور
            hashed_pwd = pwd_context.hash(raw_password)
            
            # 2. إنشاء كائن المستخدم بناءً على الموديل الخاص بك
            new_user = User(
                full_name="System Admin",
                email=email,
                password=hashed_pwd,           # الاسم الصحيح للعمود هو password
                is_active=True,
                is_superuser=True,            # منحه صلاحيات كاملة
                must_change_password=True     # لن يطلب منه التغيير فوراً
            )
            
            # 3. الحفظ في قاعدة البيانات
            db.add(new_user)
            await db.commit()
            print(f"✅ SUCCESS: Admin user '{email}' has been created.")
            print(f"🔑 Password is: {raw_password}")
            
        except Exception as e:
            await db.rollback()
            if "UniqueViolationError" in str(e) or "already exists" in str(e):
                print(f"⚠️  INFO: User '{email}' already exists in database.")
            else:
                print(f"❌ ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(add_user_directly())