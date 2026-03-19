import asyncio
import subprocess
import threading
import queue
import logging
import os
import shutil
from typing import Dict, Optional
from fastapi import WebSocket

logger = logging.getLogger(__name__)

class StreamManager:
    def __init__(self):
        self.active_streams: Dict[str, 'DeviceStream'] = {}
    
    async def start_stream(self, device_id: str, websocket: WebSocket, fps: int = 30, bitrate: int = 4):
        """Запустить стрим для устройства"""
        if device_id in self.active_streams:
            await self.stop_stream(device_id)
        
        stream = DeviceStream(device_id, fps, bitrate)
        self.active_streams[device_id] = stream
        
        await stream.start(websocket)
        
        return stream
    
    async def stop_stream(self, device_id: str):
        """Остановить стрим устройства"""
        if device_id in self.active_streams:
            await self.active_streams[device_id].stop()
            del self.active_streams[device_id]
    
    def get_stream(self, device_id: str) -> Optional['DeviceStream']:
        """Получить стрим устройства"""
        return self.active_streams.get(device_id)

class DeviceStream:
    def __init__(self, device_id: str, fps: int = 30, bitrate: int = 4):
        self.device_id = device_id
        self.fps = fps
        self.bitrate = bitrate
        self.process: Optional[subprocess.Popen] = None
        self.websocket: Optional[WebSocket] = None
        self.running = False
        self.frame_queue = queue.Queue(maxsize=30)
        self.reader_thread: Optional[threading.Thread] = None
        
        # Ищем scrcpy в разных местах
        self.scrcpy_path = self._find_scrcpy()
    
    def _find_scrcpy(self) -> str:
        """Найти исполняемый файл scrcpy"""
        # Проверяем в PATH
        scrcpy_in_path = shutil.which('scrcpy')
        if scrcpy_in_path:
            return scrcpy_in_path
        
        # Проверяем в стандартных местах
        possible_paths = [
            r"C:\Program Files\scrcpy\scrcpy.exe",
            r"C:\Program Files (x86)\scrcpy\scrcpy.exe",
            os.path.expanduser(r"~\AppData\Local\Programs\scrcpy\scrcpy.exe"),
            r"C:\scrcpy\scrcpy.exe"
        ]
        
        for path in possible_paths:
            if os.path.exists(path):
                return path
        
        return 'scrcpy'  # Надеемся что в PATH
    
    async def start(self, websocket: WebSocket):
        """Запустить процесс scrcpy"""
        self.websocket = websocket
        self.running = True
        
        try:
            # Проверяем доступность устройства через ADB
            result = subprocess.run(['adb', 'devices'], capture_output=True, text=True)
            if self.device_id not in result.stdout:
                logger.error(f"Device {self.device_id} not found in ADB")
                await websocket.close(code=1011, reason="Device not found in ADB")
                return
            
            # Команда scrcpy для получения видеопотока
            cmd = [
                self.scrcpy_path,
                '-s', self.device_id,
                '--max-fps', str(self.fps),
                '--bit-rate', f'{self.bitrate}M',
                '--output-file', '-',  # Вывод в stdout
                '--no-playback',  # Не показывать окно
                '--no-window',  # Без окна
                '--lock-video-orientation', '0',  # Фиксируем ориентацию
                '--turn-screen-off',  # Выключаем экран телефона
                '--show-touches',  # Показываем касания
                '--prefer-text',  # Предпочитаем текст
                '--print-fps'  # Показываем FPS в логах
            ]
            
            logger.info(f"Starting scrcpy for {self.device_id} with cmd: {' '.join(cmd)}")
            
            self.process = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                bufsize=0
            )
            
            # Поток для чтения данных
            def read_output():
                while self.running and self.process:
                    try:
                        # Читаем заголовок кадра (4 байта - размер)
                        header = self.process.stdout.read(4)
                        if not header:
                            break
                        
                        frame_size = int.from_bytes(header, byteorder='little')
                        if frame_size > 0 and frame_size < 10_000_000:  # Максимум 10MB
                            # Читаем сам кадр
                            frame_data = self.process.stdout.read(frame_size)
                            if frame_data:
                                try:
                                    self.frame_queue.put_nowait(frame_data)
                                except queue.Full:
                                    # Если очередь переполнена, пропускаем кадр
                                    pass
                    except Exception as e:
                        logger.error(f"Error reading scrcpy output: {e}")
                        break
            
            self.reader_thread = threading.Thread(target=read_output)
            self.reader_thread.daemon = True
            self.reader_thread.start()
            
            # Запускаем отправку кадров
            await self._send_frames()
            
        except FileNotFoundError:
            logger.error("scrcpy not found. Please install scrcpy first.")
            await websocket.close(code=1011, reason="scrcpy not installed. Run: winget install Genymobile.scrcpy")
        except Exception as e:
            logger.error(f"Error starting stream: {e}")
            await websocket.close(code=1011, reason=str(e))
    
    async def _send_frames(self):
        """Отправлять кадры через WebSocket"""
        try:
            while self.running and self.websocket:
                try:
                    # Получаем кадр из очереди (с таймаутом)
                    frame = await asyncio.get_event_loop().run_in_executor(
                        None, self.frame_queue.get, True, 0.03
                    )
                    if frame:
                        await self.websocket.send_bytes(frame)
                except queue.Empty:
                    # Если нет кадров, отправляем keepalive
                    await asyncio.sleep(0.01)
                except Exception as e:
                    logger.error(f"Error sending frame: {e}")
                    break
        except asyncio.CancelledError:
            pass
        finally:
            await self.stop()
    
    async def stop(self):
        """Остановить стрим"""
        logger.info(f"Stopping stream for {self.device_id}")
        self.running = False
        
        if self.process:
            try:
                self.process.terminate()
                await asyncio.get_event_loop().run_in_executor(None, self.process.wait, 3)
            except:
                self.process.kill()
            self.process = None
        
        if self.websocket:
            try:
                await self.websocket.close()
            except:
                pass
            self.websocket = None

# Глобальный экземпляр менеджера стримов
stream_manager = StreamManager()
