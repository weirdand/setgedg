// API клиент для связи с бэкендом Android Farm
const API_BASE_URL = 'http://localhost:8000/api';

// Типы данных устройства (подстройте под ваш фронтенд)
export interface Device {
  id: string;
  name: string;
  status: 'ONLINE' | 'OFFLINE' | 'BUSY';
  fps: number;
  model?: string;
  android_version?: string;
  battery_level?: number;
  ip_address?: string;
  current_task?: string;
  proxy?: string;
}

// Класс для работы с API
class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // Получение списка устройств
  async getDevices(): Promise<Device[]> {
    try {
      const response = await fetch(${this.baseUrl}/devices/);
      if (!response.ok) {
        throw new Error(HTTP error! status: );
      }
      const data = await response.json();
      console.log('📱 Devices received:', data);
      
      // Адаптируем данные под нужный формат (если требуется)
      // Предполагаем, что API возвращает массив устройств напрямую
      return data as Device[];
    } catch (error) {
      console.error('❌ Failed to fetch devices:', error);
      return [];
    }
  }

  // Получение статуса конкретного устройства
  async getDeviceStatus(deviceId: string): Promise<any> {
    try {
      const response = await fetch(${this.baseUrl}/devices//status);
      if (!response.ok) {
        throw new Error(HTTP error! status: );
      }
      return await response.json();
    } catch (error) {
      console.error(❌ Failed to fetch status for device :, error);
      return null;
    }
  }

  // Перезагрузка устройства
  async rebootDevice(deviceId: string): Promise<boolean> {
    try {
      const response = await fetch(${this.baseUrl}/devices//reboot, {
        method: 'POST',
      });
      return response.ok;
    } catch (error) {
      console.error(❌ Failed to reboot device :, error);
      return false;
    }
  }

  // Синхронизация устройств из ADB с базой
  async syncDevices(): Promise<any> {
    try {
      const response = await fetch(${this.baseUrl}/devices/sync, {
        method: 'POST',
      });
      return await response.json();
    } catch (error) {
      console.error('❌ Failed to sync devices:', error);
      return null;
    }
  }
}

// Создаем и экспортируем единственный экземпляр клиента
export const apiClient = new ApiClient(API_BASE_URL);

// Для React-хуков (если используется)
export const useApi = () => {
  return {
    getDevices: () => apiClient.getDevices(),
    getDeviceStatus: (id: string) => apiClient.getDeviceStatus(id),
    rebootDevice: (id: string) => apiClient.rebootDevice(id),
    syncDevices: () => apiClient.syncDevices(),
  };
};
