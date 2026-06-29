# backend_dashboard/app/models/setting.py
from sqlalchemy import Column, Integer, String, Text, DateTime, func
from app.database import Base

# ---------------- Setting Model ----------------
class Setting(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(255), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=True)
    type = Column(String(50), default="string")  # string, int, bool, json
    description = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    def __repr__(self) -> str:
        return f"<Setting(id={self.id}, key='{self.key}', type='{self.type}')>"
