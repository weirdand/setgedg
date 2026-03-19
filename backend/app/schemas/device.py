from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class DeviceBase(BaseModel):
    device_id: str
    name: str
    ip_address: Optional[str] = None
    model: Optional[str] = None
    android_version: Optional[str] = None

class DeviceCreate(DeviceBase):
    pass

class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    proxy_id: Optional[int] = None

class DeviceResponse(DeviceBase):
    id: int
    status: str
    fps: float
    current_task: str
    last_seen: Optional[datetime] = None
    proxy_id: Optional[int] = None
    
    class Config:
        from_attributes = True

class DeviceStatusUpdate(BaseModel):
    device_id: str
    status: str
    fps: float
    current_task: str
