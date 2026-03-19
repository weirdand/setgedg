from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

class Device(Base):
    __tablename__ = "devices"
    
    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    ip_address = Column(String)
    model = Column(String)
    android_version = Column(String)
    status = Column(String, default="OFFLINE")
    fps = Column(Float, default=0.0)
    current_task = Column(String, default="IDLE")
    last_seen = Column(DateTime(timezone=True))
    proxy_id = Column(Integer, ForeignKey("proxies.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    proxy = relationship("Proxy", back_populates="devices")
    tasks = relationship("Task", back_populates="device")

class Proxy(Base):
    __tablename__ = "proxies"
    
    id = Column(Integer, primary_key=True, index=True)
    ip = Column(String, nullable=False)
    port = Column(Integer, nullable=False)
    username = Column(String, nullable=True)
    password = Column(String, nullable=True)
    status = Column(String, default="UNKNOWN")
    last_checked = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    devices = relationship("Device", back_populates="proxy")

class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"))
    type = Column(String)
    status = Column(String)
    progress = Column(Integer, default=0)
    message = Column(String)
    apk_name = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
    
    device = relationship("Device", back_populates="tasks")
