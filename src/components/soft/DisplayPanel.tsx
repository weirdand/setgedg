import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Zap, CheckSquare, Square, Monitor, MonitorOff } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import PhoneCard from "./PhoneCard";
import { DraggableScreen } from "./DraggableScreen";
import { useDevices } from "../../context/DeviceContext";

export default function DisplayPanel() {
  const { devices } = useDevices();
  const [fps, setFps] = useState([30]);
  const [bitrate, setBitrate] = useState([4]);
  const [hidden, setHidden] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [activeScreens, setActiveScreens] = useState<Map<number, {deviceId: string, name: string}>>(new Map());

  const onlineDevices = useMemo(() => 
    devices.filter(d => d.status === 'ONLINE'), 
    [devices]
  );

  // Автоматически выбираем онлайн устройства
  useEffect(() => {
    if (!syncEnabled) {
      setSelectedIds(new Set(onlineDevices.map(d => d.id)));
    }
  }, [onlineDevices.length, syncEnabled]);

  // Функция для запуска экрана
  const startScreen = async (deviceId: number) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device) return;

    try {
      const response = await fetch('http://localhost:8000/api/devices/screen/on', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_id: device.device_id,
          fps: fps[0],
          bitrate: bitrate[0]
        })
      });

      if (response.ok) {
        setActiveScreens(prev => new Map(prev).set(deviceId, {
          deviceId: device.device_id,
          name: device.name || device.device_id
        }));
      } else {
        alert(`❌ Failed to start screen for ${device.name}`);
      }
    } catch (error) {
      console.error('Failed to start screen:', error);
      alert('❌ Error starting screen');
    }
  };

  // Функция для остановки экрана
  const stopScreen = async (deviceId: number) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device) return;

    try {
      await fetch('http://localhost:8000/api/devices/screen/off', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_id: device.device_id
        })
      });

      setActiveScreens(prev => {
        const newMap = new Map(prev);
        newMap.delete(deviceId);
        return newMap;
      });
    } catch (error) {
      console.error('Failed to stop screen:', error);
    }
  };

  const toggleScreen = (deviceId: number) => {
    if (activeScreens.has(deviceId)) {
      stopScreen(deviceId);
    } else {
      startScreen(deviceId);
    }
  };

  // Массовое включение экранов
  const startSelectedScreens = async () => {
    const selectedArray = Array.from(selectedIds);
    for (const deviceId of selectedArray) {
      await startScreen(deviceId);
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  };

  // Остановка всех экранов
  const stopAllScreens = async () => {
    try {
      await fetch('http://localhost:8000/api/devices/screen/stop-all', {
        method: 'POST'
      });
      setActiveScreens(new Map());
    } catch (error) {
      console.error('Failed to stop all screens:', error);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === onlineDevices.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(onlineDevices.map(d => d.id)));
    }
  };

  const allSelected = onlineDevices.length > 0 && 
    onlineDevices.every(d => selectedIds.has(d.id));

  return (
    <div className="space-y-4">
      {/* Quick Stream Settings */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-secondary/40 flex justify-between items-center">
          <h2 className="font-mono text-xs text-primary tracking-widest uppercase">
            Quick Stream Settings
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={startSelectedScreens}
              disabled={selectedIds.size === 0}
              className={`
                px-3 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5
                ${selectedIds.size > 0
                  ? 'bg-green-500/20 text-green-500 hover:bg-green-500/30 border border-green-500/30' 
                  : 'bg-gray-700/50 text-gray-500 cursor-not-allowed border border-gray-600'
                }
              `}
            >
              <Monitor className="w-3 h-3" />
              START {selectedIds.size} SCREEN{selectedIds.size !== 1 ? 'S' : ''}
            </button>
            {activeScreens.size > 0 && (
              <button
                onClick={stopAllScreens}
                className="px-3 py-1 bg-red-500/20 text-red-500 rounded-lg text-xs font-mono hover:bg-red-500/30 border border-red-500/30 transition-all"
              >
                STOP ALL
              </button>
            )}
          </div>
        </div>
        <div className="p-4 flex flex-wrap items-center gap-6">
          {/* FPS Slider */}
          <div className="flex-1 min-w-[200px]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-mono text-gray-400">FPS</label>
              <span className="text-sm font-mono text-blue-400">{fps[0]}</span>
            </div>
            <Slider 
              value={fps} 
              onValueChange={setFps} 
              min={15} 
              max={60} 
              step={1} 
              className="w-full" 
            />
            <div className="flex justify-between mt-1">
              <span className="text-[9px] font-mono text-gray-500">15</span>
              <span className="text-[9px] font-mono text-gray-500">60</span>
            </div>
          </div>

          {/* Bitrate Slider */}
          <div className="flex-1 min-w-[200px]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-mono text-gray-400">BITRATE (MBPS)</label>
              <span className="text-sm font-mono text-purple-400">{bitrate[0]}</span>
            </div>
            <Slider 
              value={bitrate} 
              onValueChange={setBitrate} 
              min={1} 
              max={16} 
              step={1} 
              className="w-full" 
            />
            <div className="flex justify-between mt-1">
              <span className="text-[9px] font-mono text-gray-500">1</span>
              <span className="text-[9px] font-mono text-gray-500">16</span>
            </div>
          </div>

          {/* Hide Toggle */}
          <button
            onClick={() => setHidden(!hidden)}
            className="px-4 py-2 rounded-lg border border-gray-700 hover:border-gray-600 flex items-center gap-2 transition-colors"
          >
            {hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="text-sm font-mono">{hidden ? 'HIDDEN' : 'HIDE ALL'}</span>
          </button>

          {/* Sync Toggle */}
          <button
            onClick={() => setSyncEnabled(!syncEnabled)}
            className={`px-4 py-2 rounded-lg border flex items-center gap-2 transition-colors ${
              syncEnabled 
                ? 'border-green-500 bg-green-500/20 text-green-500' 
                : 'border-gray-700 hover:border-gray-600'
            }`}
          >
            <Zap className={`w-4 h-4 ${syncEnabled ? 'animate-pulse' : ''}`} />
            <span className="text-sm font-mono">{syncEnabled ? 'SYNC ON' : 'SYNC OFF'}</span>
          </button>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="flex items-center gap-4 px-4">
        <button
          onClick={toggleAll}
          className="flex items-center gap-2 text-sm font-mono text-gray-400 hover:text-white transition-colors"
        >
          {allSelected ? (
            <CheckSquare className="w-4 h-4 text-blue-500" />
          ) : (
            <Square className="w-4 h-4" />
          )}
          <span>{allSelected ? 'DESELECT ALL' : 'SELECT ALL'}</span>
        </button>
        <span className="text-sm font-mono text-gray-500">
          {selectedIds.size}/{onlineDevices.length} selected
        </span>
        {activeScreens.size > 0 && (
          <span className="text-xs text-green-500 animate-pulse">
            {activeScreens.size} active screen{activeScreens.size !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Live Screens */}
      <AnimatePresence>
        {!hidden && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <h3 className="text-sm font-mono text-gray-400 mb-3">
              LIVE SCREENS - {onlineDevices.length}/{devices.length} ONLINE
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {devices.map((device, index) => (
                <motion.div
                  key={device.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <PhoneCard
                    device={{
                      id: device.id,
                      name: device.name || device.device_id,
                      online: device.status === 'ONLINE',
                      fps: device.fps || 30,
                      model: device.model
                    }}
                    selected={selectedIds.has(device.id)}
                    onToggleSelect={() => toggleSelect(device.id)}
                    syncActive={syncEnabled}
                    onScreenToggle={toggleScreen}
                    screenActive={activeScreens.has(device.id)}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Активные окна scrcpy */}
      <AnimatePresence>
        {Array.from(activeScreens.entries()).map(([deviceId, screen]) => (
          <DraggableScreen
            key={deviceId}
            deviceId={screen.deviceId}
            deviceName={screen.name}
            fps={fps[0]}
            bitrate={bitrate[0]}
            onClose={() => stopScreen(deviceId)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}