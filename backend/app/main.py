from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import logging
from app.api.endpoints import auth, devices
from app.core.database import engine, Base
from app.services.adb_manager import adb_manager

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Создаем таблицы в базе данных
Base.metadata.create_all(bind=engine)

# Создаем приложение
app = FastAPI(
    title="Android Farm API",
    description="API для управления фермой Android устройств",
    version="1.0.0"
)

# Настройка CORS - разрешаем всё для разработки
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ПОДКЛЮЧАЕМ РОУТЕРЫ - ЭТО САМОЕ ВАЖНОЕ!
app.include_router(auth.router, prefix="/api")
app.include_router(devices.router, prefix="/api")

# Корневой эндпоинт
@app.get("/")
async def root():
    return {
        "message": "Android Farm API",
        "status": "running",
        "version": "1.0.0"
    }

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# Фоновая задача для мониторинга устройств
async def device_monitor():
    """Мониторинг устройств"""
    logger.info("Starting device monitor...")
    while True:
        try:
            devices = await adb_manager.get_devices()
            online = sum(1 for d in devices if d['status'] == 'ONLINE')
            logger.info(f"Devices: {online}/{len(devices)} online")
        except Exception as e:
            logger.error(f"Monitor error: {e}")
        await asyncio.sleep(5)

@app.on_event("startup")
async def startup_event():
    logger.info("Starting up Android Farm API...")
    asyncio.create_task(device_monitor())

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down Android Farm API...")
