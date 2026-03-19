from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ProxyBase(BaseModel):
    ip: str
    port: int
    username: Optional[str] = None
    password: Optional[str] = None

class ProxyCreate(ProxyBase):
    pass

class ProxyResponse(ProxyBase):
    id: int
    status: str
    last_checked: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True
