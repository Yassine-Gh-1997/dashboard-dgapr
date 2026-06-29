from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

# ---------------- Base Schema ---------------- #
class SettingBase(BaseModel):
    key: str = Field(..., description="Unique key of the setting")
    value: Optional[str] = Field(None, description="Value of the setting")
    type: Optional[str] = Field("string", description="Data type of the setting, e.g., string, int, bool")
    description: Optional[str] = Field(None, description="Optional description of the setting")

# ---------------- Create Schema ---------------- #
class SettingCreate(SettingBase):
    pass

# ---------------- Update Schema ---------------- #
class SettingUpdate(BaseModel):
    value: Optional[str] = Field(None, description="New value for the setting")
    type: Optional[str] = Field(None, description="New type if updating")
    description: Optional[str] = Field(None, description="New description if updating")

# ---------------- DB / Read Schemas ---------------- #
class SettingInDB(SettingBase):
    id: int = Field(..., description="Unique ID of the setting in DB")

    model_config = ConfigDict(from_attributes=True)

class SettingRead(SettingInDB):
    pass

# ---------------- Bulk Upsert ---------------- #
class SettingsBulkUpsertItem(BaseModel):
    key: str = Field(..., description="Unique key of the setting")
    value: Optional[str] = Field(None, description="Value of the setting")
    type: Optional[str] = Field("string", description="Data type")
    description: Optional[str] = Field(None, description="Optional description")

class SettingsBulkUpsertPayload(BaseModel):
    settings: List[SettingsBulkUpsertItem] = Field(..., description="List of settings to insert or update")
