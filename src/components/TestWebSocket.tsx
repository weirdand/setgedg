import React, { useEffect, useState } from 'react';
import { wsService } from '../services/websocket';

export const TestWebSocket = () => {
  const [connected, setConnected] = useState(false);
  const [devices, setDevices] = useState([]);
  const [lastMessage, setLastMessage] = useState('');

  useEffect(() => {
    wsService.on('connected', () => setConnected(true));
    wsService.on('disconnected', () => setConnected(false));
    wsService.on('devices_list', (data) => {
      setDevices(data);
      setLastMessage(new Date().toLocaleTimeString());
    });

    wsService.connect();

    return () => wsService.disconnect();
  }, []);

  return (
    <div style={{ padding: '20px', background: '#1a1a1a', color: 'white' }}>
      <h2>WebSocket Test</h2>
      <div>Status: {connected ? '🟢 Connected' : '🔴 Disconnected'}</div>
      <div>Last update: {lastMessage}</div>
      <div>Devices: {devices.length}</div>
    </div>
  );
};
