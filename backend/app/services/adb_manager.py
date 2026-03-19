import asyncio
import subprocess
import re
from typing import List, Dict, Any, Optional
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

class ADBManager:
    def __init__(self):
        self.devices_cache = {}
        self.last_update = None
        
    def _run_adb_command(self, args: List[str], device_id: Optional[str] = None) -> str:
        """Выполнить ADB команду и вернуть результат"""
        try:
            cmd = ['adb']
            if device_id:
                cmd.extend(['-s', device_id])
            cmd.extend(args)
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=10,
                encoding='utf-8'
            )
            return result.stdout.strip()
        except subprocess.TimeoutExpired:
            logger.warning(f"ADB command timeout: {cmd}")
            return ""
        except Exception as e:
            logger.error(f"ADB command error: {e}")
            return ""
    
    async def get_devices(self) -> List[Dict[str, Any]]:
        """Получить список всех подключенных устройств"""
        try:
            # Запускаем ADB сервер
            subprocess.run(['adb', 'start-server'], capture_output=True)
            
            # Получаем список устройств
            output = self._run_adb_command(['devices'])
            lines = output.strip().split('\n')[1:]
            
            devices = []
            for line in lines:
                if line.strip() and 'device' in line:
                    device_id = line.split()[0]
                    device_info = await self.get_device_info(device_id)
                    devices.append({
                        'device_id': device_id,
                        'status': 'ONLINE',
                        'last_seen': datetime.now().isoformat(),
                        **device_info
                    })
            
            self.devices_cache = {d['device_id']: d for d in devices}
            self.last_update = datetime.now()
            
            return devices
        except Exception as e:
            logger.error(f"Error getting devices: {e}")
            return []
    
    async def get_device_info(self, device_id: str) -> Dict[str, Any]:
        """Получить подробную информацию об устройстве"""
        info = {
            'model': 'Unknown',
            'android_version': 'Unknown',
            'manufacturer': 'Unknown',
            'battery_level': 0,
            'ip_address': None,
            'fps': 0.0
        }
        
        try:
            info['model'] = self._run_adb_command(['shell', 'getprop', 'ro.product.model'], device_id)
            info['manufacturer'] = self._run_adb_command(['shell', 'getprop', 'ro.product.manufacturer'], device_id)
            info['android_version'] = self._run_adb_command(['shell', 'getprop', 'ro.build.version.release'], device_id)
            
            battery = self._run_adb_command(['shell', 'dumpsys', 'battery'], device_id)
            battery_match = re.search(r'level: (\d+)', battery)
            if battery_match:
                info['battery_level'] = int(battery_match.group(1))
            
            ip = self._run_adb_command(['shell', 'ip', 'addr', 'show', 'wlan0'], device_id)
            ip_match = re.search(r'inet (\d+\.\d+\.\d+\.\d+)', ip)
            if ip_match:
                info['ip_address'] = ip_match.group(1)
            
            info['fps'] = await self.get_fps(device_id)
            
        except Exception as e:
            logger.error(f"Error getting device info for {device_id}: {e}")
        
        return info
    
    async def get_fps(self, device_id: str) -> float:
        """Получить FPS устройства"""
        try:
            output = self._run_adb_command(['shell', 'dumpsys', 'gfxinfo', 'androidx.preference:androidx.preference'], device_id)
            fps_match = re.search(r'([0-9.]+)fps', output, re.IGNORECASE)
            if fps_match:
                return float(fps_match.group(1))
            return 60.0
        except:
            return 0.0
    
    async def ping_device(self, device_id: str) -> bool:
        """Проверить доступность устройства"""
        try:
            result = self._run_adb_command(['shell', 'echo', 'ping'], device_id)
            return bool(result)
        except:
            return False
    
    async def reboot_device(self, device_id: str) -> bool:
        """Перезагрузить устройство"""
        try:
            self._run_adb_command(['reboot'], device_id)
            return True
        except:
            return False
    
    async def install_apk(self, device_id: str, apk_path: str) -> bool:
        """Установить APK на устройство"""
        try:
            result = self._run_adb_command(['install', '-r', apk_path], device_id)
            return 'Success' in result
        except Exception as e:
            logger.error(f"Error installing APK on {device_id}: {e}")
            return False

adb_manager = ADBManager()
