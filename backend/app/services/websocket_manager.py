import asyncio
import json
from typing import List, Dict, Any
from fastapi import WebSocket
import logging

logger = logging.getLogger(__name__)

class WebSocketManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.device_statuses: Dict[str, Any] = {}
        
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")
        
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")
    
    async def broadcast(self, message: dict):
        """Отправить сообщение всем подключенным клиентам"""
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting to client: {e}")
                disconnected.append(connection)
        
        # Очищаем отключившиеся соединения
        for conn in disconnected:
            self.disconnect(conn)
    
    async def update_device_status(self, device_data: dict):
        """Обновить статус устройства и разослать всем"""
        device_id = device_data.get('device_id')
        if device_id:
            self.device_statuses[device_id] = {
                **device_data,
                'timestamp': asyncio.get_event_loop().time()
            }
        
        await self.broadcast({
            'type': 'device_update',
            'data': device_data
        })
    
    async def broadcast_devices(self, devices: List[dict]):
        """Отправить список всех устройств"""
        await self.broadcast({
            'type': 'devices_list',
            'data': devices,
            'count': len(devices)
        })
    
    async def broadcast_stats(self, stats: dict):
        """Отправить статистику"""
        await self.broadcast({
            'type': 'stats',
            'data': stats
        })

# Создаем глобальный экземпляр менеджера
manager = WebSocketManager()
