from typing import List, Optional
from pydantic import BaseModel, ConfigDict,field_validator,Field
from uuid import UUID

# ---------------- Group Schemas ----------------
class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None


class GroupCreate(GroupBase):
    resources: Optional[List[int]] = []
    users: Optional[List[int]] = []
    permissions: Optional[List[int]] = []
class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    resources: Optional[List[int]] = []
    permissions: Optional[List[int]] = []
    users: Optional[List[int]] = []
class ResourceReadLight(BaseModel):
    id: int
    parent: Optional['ResourceReadParent'] = None
    children: List['ResourceReadChild'] = []
    components: List['ResourceReadChild'] = []
    model_config = ConfigDict(from_attributes=True)
class ResourceBase(BaseModel):
    uuid: UUID
    name: str
    types: str
    path: Optional[str] = None
    is_public: bool = False
    resource_order: Optional[int] = 0
    parent_id: Optional[int] = None

# ---------------- Permission Schemas ----------------
class PermissionBase(BaseModel):
    name: str
    route: str
    method: str = "GET"
    superuser_only: bool = False

class PermissionCreate(PermissionBase):
    groups: Optional[List[int]] = []

class PermissionUpdate(BaseModel):
    name: Optional[str] = None
    route:Optional[str] = None
    method:Optional[str] = None
    groups: Optional[List[int]] = []
class GroupReadLight(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)

class GroupReadLightPer(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)
class PermissionOut(PermissionBase):
    id: int
    # groups: Optional[List[GroupReadLightPer]] = None
    model_config = ConfigDict(from_attributes=True)
class ResourceOut(ResourceBase):
    id: int
    model_config = ConfigDict(from_attributes=True)
class GroupRead(GroupBase):
    id: int
    resources: list[ResourceOut] = []
    permissions: list[PermissionOut] = []
    model_config = ConfigDict(from_attributes=True)


class PaginatedGroups(BaseModel):
    items: List[GroupRead]
    total: int
# ---------------- Resource Read (Enhanced with Relations) ----------------
class ResourceRead(ResourceBase):
    id: int
    parent: Optional['ResourceReadParent'] = None
    children: List['ResourceReadChild'] = []
    groups: List[GroupReadLight] = []
    components: List['ResourceReadChild'] = []

    model_config = ConfigDict(from_attributes=True)

# ---------------- Parent Resource Schema ----------------
class ResourceReadParent(BaseModel):
    id: int
    name: str
    types: str

    model_config = ConfigDict(from_attributes=True)

# ---------------- Child / Component Resource Schema ----------------
class ResourceReadChild(BaseModel):
    id: int
    name: str
    types: str

    model_config = ConfigDict(from_attributes=True)

# ---------------- حل مشكلة الـ forward references ----------------
ResourceRead.model_rebuild()

