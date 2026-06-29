from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Table
from sqlalchemy.orm import relationship, backref
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from app.database import Base
import uuid
from typing import List


group_permissions = Table(
    "group_permissions", Base.metadata,
    Column("group_id", Integer, ForeignKey("groups.id",ondelete="CASCADE")),
    Column("permission_id", Integer, ForeignKey("permissions.id",ondelete="CASCADE"))
)
# ---------------- Association Table: Page ↔ Components ----------------
resource_page_rel = Table(
    "resource_page_rel",
    Base.metadata,
    Column("parent_id", Integer, ForeignKey("resources.id"), primary_key=True),
    Column("component_id", Integer, ForeignKey("resources.id"), primary_key=True),
)

# ---------------- Association Table: Group ↔ Resource ----------------
group_resource = Table(
    "group_resource",
    Base.metadata,
    Column("group_id", Integer, ForeignKey("groups.id"), primary_key=True),
    Column("resource_id", Integer, ForeignKey("resources.id"), primary_key=True),
)

# ---------------- Resource Model ----------------
class Resource(Base):
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True)
    uuid = Column(PG_UUID(as_uuid=True), unique=True, nullable=False, default=uuid.uuid4)

    name = Column(String(150), nullable=False, unique=True)
    types = Column(String, nullable=False)
    path = Column(String(255), nullable=True)
    is_public = Column(Boolean, default=False)
    resource_order = Column(Integer, default=0)  # ترتيب داخل الصفحة أو المكون

    # شجرة داخلية لكل مورد (parent-child)
    parent_id = Column(Integer, ForeignKey("resources.id"), nullable=True)
    parent = relationship(
        "Resource",
        remote_side=[id],
        backref=backref("children", cascade="all, delete-orphan")
    )

    # علاقة Many-to-Many مع Groups
    groups = relationship(
        "Group",
        secondary=group_resource,
        back_populates="resources",lazy="selectin"
    )

    # علاقة Many-to-Many مع Pages / Components
    pages = relationship(
        "Resource",
        secondary=resource_page_rel,
        primaryjoin=id == resource_page_rel.c.parent_id,
        secondaryjoin=id == resource_page_rel.c.component_id,
        backref=backref("components", lazy="select")
    )

    # ---------------- Methods ----------------
    def __repr__(self) -> str:
        return f"<Resource(id={self.id}, name='{self.name}', types='{self.types}')>"

    def get_types(self) -> List[str]:
        return [self.types] if self.types else []

# ---------------- Group Model ----------------
class Group(Base):
    __tablename__ = "groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255), nullable=True)

    # علاقة Many-to-Many مع Resource
    resources = relationship(
        "Resource",
        secondary=group_resource,
        back_populates="groups",lazy="selectin"
    )

    # علاقة Many-to-Many مع Users (افتراضي)
    users = relationship("User", secondary="user_group", back_populates="groups")
    permissions = relationship("Permission", secondary=group_permissions, back_populates="groups",lazy="selectin")


    # ---------------- Methods ----------------
    def __repr__(self) -> str:
        return f"<Group(id={self.id}, name='{self.name}')>"
class Permission(Base):
    __tablename__ = "permissions"
    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True)
    route = Column(String)
    method = Column(String, default="GET")
    superuser_only = Column(Boolean, default=False)  # إذا True → لا يمكن منح صلاحية لأي مجموعة
    groups = relationship("Group", secondary=group_permissions, back_populates="permissions",lazy="selectin"
                          )