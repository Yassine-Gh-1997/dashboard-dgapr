from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base


# ---------------- DatabaseConfig Model ----------------
class DatabaseConfig(Base):
    __tablename__ = "databases"

    id = Column(Integer, primary_key=True, index=True)
    alias = Column(String, unique=True, nullable=False, index=True)   #
    dsn = Column(String, nullable=False)                             # connection string
    min_size = Column(Integer, default=5)
    max_size = Column(Integer, default=20)

    # علاقة: Database ↔ Queries
    queries = relationship("QueryConfig", back_populates="database", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<DatabaseConfig(id={self.id}, alias='{self.alias}', dsn='{self.dsn}')>"


# ---------------- QueryConfig Model ----------------
class QueryConfig(Base):
    __tablename__ = "query_config"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False, index=True)   # اسم التقرير
    cache_key = Column(String, nullable=False)                       # مفتاح الكاش
    sql = Column(Text, nullable=False)                               # الاستعلام SQL
    refresh_interval = Column(Integer, nullable=False)               # بالثواني
    cache_ttl = Column(Integer, nullable=False)                      # TTL بالثواني
    enable_cache = Column(Boolean, default=True)                     # تفعيل الكاش
    timeout_seconds = Column(Integer, default=600)
    param_order = Column(String, nullable=True)  # مثال: "date,date,date,date,date,date,date,date"


    # علاقة مع DatabaseConfiga
    db_id = Column(Integer, ForeignKey("databases.id", ondelete="CASCADE"), nullable=False)
    database = relationship("DatabaseConfig", back_populates="queries")

    def __repr__(self) -> str:
        return (
            f"<QueryConfig(id={self.id}, name='{self.name}', db_id={self.db_id}, "
            f"enable_cache={self.enable_cache})>"
        )
