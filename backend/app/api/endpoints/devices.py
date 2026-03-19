from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Request
from sqlalchemy.orm import Session
import asyncio
import json
import logging
from app.core.database import get_db
from app.models.device import Device
from app.schemas.device import DeviceResponse, DeviceCreate, DeviceUpdate
from app.services.adb_manager import adb_manager
from app.services.websocket_manager import manager
from app.api.deps import get_current_active_user
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/devices", tags=["devices"])

# ========== HTTP ЭНДПОИНТЫ ==========

@router.get("/")
async def get_devices(
    db: Session = Depends(get_db)
    # Временно убираем зависимость от пользователя для теста
):
    """Получить список всех устройств из БД"""
    logger.info("GET /api/devices/ called")
    try:
        devices = db.query(Device).all()
        # Преобразуем в список словарей для безопасного ответа
        return [{"id": d.id, "device_id": d.device_id, "name": d.name, 
                 "status": d.status, "fps": d.fps, "model": d.model} 
                for d in devices]
    except Exception as e:
        logger.error(f"Error getting devices from DB: {e}")
        return []

@router.get("/adb")
async def get_adb_devices():
    """Получить список устройств напрямую из ADB"""
    logger.info("GET /api/devices/adb called")
    try:
        devices = await adb_manager.get_devices()
        return devices
    except Exception as e:
        logger.error(f"Error getting devices from ADB: {e}")
        return []

@router.post("/sync")
async def sync_devices(
    db: Session = Depends(get_db)
):
    """Синхронизировать устройства из ADB с БД"""
    logger.info("POST /api/devices/sync called")
    try:
        adb_devices = await adb_manager.get_devices()
        
        results = {
            "added": [],
            "updated": []
        }
        
        for adb_device in adb_devices:
            db_device = db.query(Device).filter(
                Device.device_id == adb_device['device_id']
            ).first()
            
            if db_device:
                db_device.status = adb_device['status']
                db_device.fps = adb_device.get('fps', 0)
                results["updated"].append(adb_device['device_id'])
            else:
                new_device = Device(
                    device_id=adb_device['device_id'],
                    name=f"Device {adb_device['device_id']}",
                    status=adb_device['status'],
                    fps=adb_device.get('fps', 0)
                )
                db.add(new_device)
                results["added"].append(adb_device['device_id'])
        
        db.commit()
        return results
    except Exception as e:
        logger.error(f"Error syncing devices: {e}")
        return {"error": str(e)}

# ========== WEBSOCKET ==========

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    logger.info("WebSocket connected")
    try:
        while True:
            devices = await adb_manager.get_devices()
            await websocket.send_json({
                "type": "devices_list",
                "data": devices,
                "count": len(devices)
            })
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("WebSocket disconnected")

# ========== SCREEN CONTROL ENDPOINTS ==========

@router.post("/screen/on")
async def screen_on(request: Request):
    """Включить экран устройства через scrcpy"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        fps = data.get('fps', 30)
        bitrate = data.get('bitrate', 4)
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        # Здесь будет запуск scrcpy процесса
        # Возвращаем URL для потока
        return {
            "success": True,
            "message": f"Screen started for {device_id}",
            "stream_url": f"/stream/{device_id}",
            "fps": fps,
            "bitrate": bitrate
        }
    except Exception as e:
        logger.error(f"Error starting screen: {e}")
        return {"error": str(e)}, 500

@router.post("/screen/off")
async def screen_off(request: Request):
    """Выключить экран устройства"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        # Здесь будет остановка scrcpy процесса
        return {
            "success": True,
            "message": f"Screen stopped for {device_id}"
        }
    except Exception as e:
        logger.error(f"Error stopping screen: {e}")
        return {"error": str(e)}, 500

# ========== SCRCPY SCREEN CONTROL ==========

@router.post("/screen/on")
async def screen_on(request: Request):
    """Запустить scrcpy для устройства"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        fps = data.get('fps', 30)
        bitrate = data.get('bitrate', 4)
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        # Здесь реальный запуск scrcpy процесса
        # Временно возвращаем успех
        return {
            "success": True,
            "message": f"Screen started for {device_id}",
            "stream_url": f"/stream/{device_id}",
            "fps": fps,
            "bitrate": bitrate,
            "device_id": device_id
        }
    except Exception as e:
        logger.error(f"Error starting screen: {e}")
        return {"error": str(e)}, 500

@router.post("/screen/off")
async def screen_off(request: Request):
    """Остановить scrcpy для устройства"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        # Здесь остановка scrcpy процесса
        return {
            "success": True,
            "message": f"Screen stopped for {device_id}"
        }
    except Exception as e:
        logger.error(f"Error stopping screen: {e}")
        return {"error": str(e)}, 500

@router.get("/stream/{device_id}")
async def stream_device(device_id: str):
    """Получить поток с устройства (заглушка)"""
    return {
        "device_id": device_id,
        "stream_url": f"ws://localhost:8000/ws/stream/{device_id}",
        "status": "streaming"
    }

# ========== SCRCPY SCREEN CONTROL ==========
import subprocess
import psutil
import os
import signal
from typing import Dict

# Хранилище запущенных процессов scrcpy
scrcpy_processes: Dict[str, subprocess.Popen] = {}

@router.post("/screen/on")
async def screen_on(request: Request):
    """Запустить scrcpy для устройства"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        fps = data.get('fps', 30)
        bitrate = data.get('bitrate', 4)
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        # Если уже запущен, не запускаем повторно
        if device_id in scrcpy_processes:
            process = scrcpy_processes[device_id]
            if process.poll() is None:  # Процесс еще работает
                return {
                    "success": True,
                    "message": f"Screen already running for {device_id}",
                    "stream_url": f"/stream/{device_id}",
                    "fps": fps,
                    "bitrate": bitrate,
                    "device_id": device_id
                }
        
        # Формируем команду scrcpy с параметрами
        cmd = [
            'scrcpy',
            '-s', device_id,  # Указываем устройство
            '--max-fps', str(fps),  # Ограничиваем FPS
            '--bit-rate', f'{bitrate}M',  # Битрейт
            '--window-title', f'FermaZak - {device_id}',  # Заголовок окна
            '--window-borderless',  # Без рамки для красоты
            '--always-on-top',  # Поверх всех окон
            '--turn-screen-off',  # Выключаем экран телефона
            '--show-touches',  # Показываем касания
            '--prefer-text'  # Предпочитаем текст
        ]
        
        # Запускаем процесс
        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            creationflags=subprocess.CREATE_NO_WINDOW  # Скрываем окно консоли
        )
        
        scrcpy_processes[device_id] = process
        
        logger.info(f"Started scrcpy for device {device_id} with PID {process.pid}")
        
        return {
            "success": True,
            "message": f"Screen started for {device_id}",
            "stream_url": f"/stream/{device_id}",
            "fps": fps,
            "bitrate": bitrate,
            "device_id": device_id,
            "pid": process.pid
        }
    except FileNotFoundError:
        logger.error("scrcpy not found. Please install scrcpy first.")
        return {"error": "scrcpy not installed. Run: winget install scrcpy"}, 500
    except Exception as e:
        logger.error(f"Error starting screen: {e}")
        return {"error": str(e)}, 500

@router.post("/screen/off")
async def screen_off(request: Request):
    """Остановить scrcpy для устройства"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        if device_id in scrcpy_processes:
            process = scrcpy_processes[device_id]
            
            # Пытаемся завершить процесс gracefully
            if os.name == 'nt':  # Windows
                process.terminate()
                # Если не завершился за 3 секунды, убиваем
                try:
                    process.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    process.kill()
            else:  # Linux/Mac
                os.killpg(os.getpgid(process.pid), signal.SIGTERM)
            
            # Удаляем из словаря
            del scrcpy_processes[device_id]
            logger.info(f"Stopped scrcpy for device {device_id}")
        
        return {
            "success": True,
            "message": f"Screen stopped for {device_id}"
        }
    except Exception as e:
        logger.error(f"Error stopping screen: {e}")
        return {"error": str(e)}, 500

@router.post("/screen/stop-all")
async def screen_stop_all():
    """Остановить все процессы scrcpy"""
    stopped = []
    for device_id in list(scrcpy_processes.keys()):
        try:
            process = scrcpy_processes[device_id]
            process.terminate()
            try:
                process.wait(timeout=3)
            except subprocess.TimeoutExpired:
                process.kill()
            del scrcpy_processes[device_id]
            stopped.append(device_id)
        except Exception as e:
            logger.error(f"Error stopping {device_id}: {e}")
    
    return {
        "success": True,
        "message": f"Stopped {len(stopped)} screens",
        "stopped": stopped
    }

@router.get("/stream/{device_id}")
async def stream_device(device_id: str):
    """Проверить статус потока устройства"""
    is_running = device_id in scrcpy_processes and scrcpy_processes[device_id].poll() is None
    
    return {
        "device_id": device_id,
        "status": "streaming" if is_running else "stopped",
        "message": f"scrcpy window should be open for {device_id}" if is_running else f"No active stream for {device_id}"
    }

# ========== WEBSOCKET ДЛЯ СТРИМИНГА ЭКРАНА ==========
import asyncio
import subprocess
import threading
import queue
import time

# Хранилище активных стримов
active_streams = {}

class ScrcpyStream:
    def __init__(self, device_id, fps=30, bitrate=4):
        self.device_id = device_id
        self.fps = fps
        self.bitrate = bitrate
        self.process = None
        self.queue = queue.Queue()
        self.running = False
        self.thread = None
    
    def start(self):
        """Запускает scrcpy и читает вывод"""
        try:
            # Команда для получения видеопотока через scrcpy
            cmd = [
                'scrcpy',
                '-s', self.device_id,
                '--max-fps', str(self.fps),
                '--bit-rate', f'{self.bitrate}M',
                '--output-file', '-',  # Вывод в stdout
                '--no-playback',  # Не показывать окно
                '--no-window'  # Без окна
            ]
            
            self.process = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                bufsize=0
            )
            self.running = True
            
            # Поток для чтения данных
            def read_output():
                while self.running and self.process:
                    try:
                        data = self.process.stdout.read(4096)
                        if data:
                            self.queue.put(data)
                        else:
                            time.sleep(0.01)
                    except Exception as e:
                        logger.error(f"Error reading scrcpy output: {e}")
                        break
            
            self.thread = threading.Thread(target=read_output)
            self.thread.daemon = True
            self.thread.start()
            
            logger.info(f"Started scrcpy stream for {self.device_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to start scrcpy stream: {e}")
            return False
    
    def stop(self):
        """Останавливает scrcpy"""
        self.running = False
        if self.process:
            self.process.terminate()
            try:
                self.process.wait(timeout=5)
            except:
                self.process.kill()
        logger.info(f"Stopped scrcpy stream for {self.device_id}")
    
    def get_frame(self):
        """Получает кадр из очереди"""
        try:
            return self.queue.get_nowait()
        except queue.Empty:
            return None

@router.websocket("/ws/stream/{device_id}")
async def websocket_stream(websocket: WebSocket, device_id: str):
    """WebSocket для стриминга экрана устройства"""
    await websocket.accept()
    logger.info(f"WebSocket stream connected for device {device_id}")
    
    # Получаем параметры из query string
    fps = int(websocket.query_params.get('fps', 30))
    bitrate = int(websocket.query_params.get('bitrate', 4))
    
    stream = None
    
    try:
        # Создаем или получаем существующий стрим
        if device_id in active_streams:
            stream = active_streams[device_id]
        else:
            stream = ScrcpyStream(device_id, fps, bitrate)
            if stream.start():
                active_streams[device_id] = stream
            else:
                await websocket.close(code=1011, reason="Failed to start scrcpy")
                return
        
        # Отправляем кадры клиенту
        while True:
            frame = stream.get_frame()
            if frame:
                await websocket.send_bytes(frame)
            else:
                # Если нет кадров, отправляем keepalive
                await asyncio.sleep(0.01)
                
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for device {device_id}")
    except Exception as e:
        logger.error(f"WebSocket error for device {device_id}: {e}")
    finally:
        # Останавливаем стрим при отключении
        if device_id in active_streams:
            stream = active_streams[device_id]
            stream.stop()
            del active_streams[device_id]

# ========== SCRCPY STREAMING ==========
from app.services.stream_manager import stream_manager

@router.websocket("/ws/stream/{device_id}")
async def stream_device(websocket: WebSocket, device_id: str):
    """WebSocket endpoint для стриминга экрана устройства"""
    await websocket.accept()
    
    # Получаем параметры из query string
    fps = int(websocket.query_params.get('fps', 30))
    bitrate = int(websocket.query_params.get('bitrate', 4))
    
    try:
        await stream_manager.start_stream(device_id, websocket, fps, bitrate)
    except Exception as e:
        logger.error(f"Stream error for {device_id}: {e}")
        await websocket.close(code=1011, reason=str(e))

@router.post("/screen/on")
async def screen_on(request: Request):
    """Запустить стрим экрана"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        fps = data.get('fps', 30)
        bitrate = data.get('bitrate', 4)
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        # Проверяем доступность устройства через ADB
        import subprocess
        result = subprocess.run(['adb', 'devices'], capture_output=True, text=True)
        if device_id not in result.stdout:
            return {"error": "Device not found"}, 404
        
        # Просто возвращаем успех, WebSocket подключится отдельно
        return {
            "success": True,
            "message": f"Screen stream ready for {device_id}",
            "device_id": device_id,
            "fps": fps,
            "bitrate": bitrate,
            "websocket_url": f"ws://localhost:8000/api/devices/ws/stream/{device_id}"
        }
    except Exception as e:
        logger.error(f"Error starting screen: {e}")
        return {"error": str(e)}, 500

@router.post("/screen/off")
async def screen_off(request: Request):
    """Остановить стрим экрана"""
    try:
        data = await request.json()
        device_id = data.get('device_id')
        
        if not device_id:
            return {"error": "device_id required"}, 400
        
        await stream_manager.stop_stream(device_id)
        
        return {
            "success": True,
            "message": f"Screen stream stopped for {device_id}"
        }
    except Exception as e:
        logger.error(f"Error stopping screen: {e}")
        return {"error": str(e)}, 500

@router.get("/stream/status/{device_id}")
async def stream_status(device_id: str):
    """Проверить статус стрима"""
    stream = stream_manager.get_stream(device_id)
    return {
        "device_id": device_id,
        "is_active": stream is not None,
        "fps": stream.fps if stream else None,
        "bitrate": stream.bitrate if stream else None
    }
