import React, { createContext, useContext, useEffect, useState } from 'react';
import { wsService } from '../services/websocket';

export interface Device {
  id: number;
  device_id: string;
  name: string;
  status: string;
  fps: number;
  model?: string;
  android_version?: string;
  proxy?: string;
  ip_address?: string;
  battery?: number;
  temp?: number;
}

interface DeviceContextType {
  devices: Device[];
  wsConnected: boolean;
  lastUpdate: Date | null;
  syncDevices: () => Promise<void>;
}

const DeviceContext = createContext<DeviceContextType | undefined>(undefined);

export const useDevices = () => {
  const context = useContext(DeviceContext);
  if (!context) {
    throw new Error('useDevices must be used within a DeviceProvider');
  }
  return context;
};

export const DeviceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    wsService.connect();

    wsService.on('connected', () => {
      console.log('🌐 Global WebSocket connected');
      setWsConnected(true);
    });

    wsService.on('disconnected', () => {
      console.log('🌐 Global WebSocket disconnected');
      setWsConnected(false);
    });

    wsService.on('devices_list', (newDevices: Device[]) => {
      console.log('📱 Global devices update:', newDevices.length);
      setDevices(newDevices);
      setLastUpdate(new Date());
    });

    wsService.on('device_update', (updatedDevice: Device) => {
      console.log('🔄 Global device updated:', updatedDevice.device_id);
      setDevices(prev => 
        prev.map(d => d.id === updatedDevice.id ? { ...d, ...updatedDevice } : d)
      );
    });

    fetchInitialDevices();

    return () => {
      // Не отключаем WebSocket при размонтировании
    };
  }, []);

  const fetchInitialDevices = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/devices/');
      const data = await response.json();
      setDevices(data || []);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Failed to fetch initial devices:', error);
    }
  };

  const syncDevices = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/devices/sync', {
        method: 'POST'
      });
      const result = await response.json();
      console.log('Sync result:', result);
      await fetchInitialDevices();
    } catch (error) {
      console.error('Sync failed:', error);
    }
  };

  return (
    <DeviceContext.Provider value={{ devices, wsConnected, lastUpdate, syncDevices }}>
      {children}
    </DeviceContext.Provider>
  );
};
