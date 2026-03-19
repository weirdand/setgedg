import { motion } from "framer-motion";
import { CheckSquare, Square, Smartphone, Wifi, WifiOff, Monitor, MonitorOff } from "lucide-react";

interface PhoneCardProps {
  device: {
    id: number;
    name: string;
    online: boolean;
    fps: number;
    model?: string;
    battery?: number;
    temp?: number;
  };
  selected: boolean;
  onToggleSelect: () => void;
  syncActive: boolean;
  onScreenToggle?: (deviceId: number) => void;
  screenActive?: boolean;
}

export default function PhoneCard({ 
  device, 
  selected, 
  onToggleSelect, 
  syncActive,
  onScreenToggle,
  screenActive = false 
}: PhoneCardProps) {
  
  const handleScreenToggle = (e: React.MouseEvent) => {
    e.stopPropagation(); // Предотвращаем всплытие события
    if (onScreenToggle) {
      onScreenToggle(device.id);
    }
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onToggleSelect}
      className={`
        relative p-3 rounded-xl border-2 cursor-pointer transition-all
        ${device.online 
          ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 hover:border-blue-500/50' 
          : 'bg-gray-900/50 border-gray-800 opacity-60'
        }
        ${selected ? 'ring-2 ring-blue-500 border-blue-500' : ''}
        ${syncActive && selected ? 'animate-pulse' : ''}
      `}
    >
      {/* Selection checkbox */}
      <div className="absolute top-2 right-2">
        {selected ? (
          <CheckSquare className="w-4 h-4 text-blue-500" />
        ) : (
          <Square className="w-4 h-4 text-gray-600" />
        )}
      </div>

      {/* Screen control button - только для онлайн устройств */}
      {device.online && (
        <button
          onClick={handleScreenToggle}
          className={`
            absolute bottom-2 right-2 p-1.5 rounded-lg transition-all z-10
            ${screenActive 
              ? 'bg-green-500/20 text-green-500 hover:bg-green-500/30 border border-green-500/30' 
              : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 border border-gray-600'
            }
          `}
          title={screenActive ? "Turn off screen" : "Turn on screen"}
        >
          {screenActive ? (
            <Monitor className="w-3.5 h-3.5" />
          ) : (
            <MonitorOff className="w-3.5 h-3.5" />
          )}
        </button>
      )}

      {/* Device icon and status */}
      <div className="flex items-center gap-2 mb-2">
        <Smartphone className={`w-4 h-4 ${device.online ? 'text-green-500' : 'text-red-500'}`} />
        <span className={`text-xs font-mono ${device.online ? 'text-green-500' : 'text-red-500'}`}>
          ● {device.online ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>

      {/* Device name/ID */}
      <div className="font-mono text-sm font-bold truncate mb-2 text-white">
        {device.name || `Device ${device.id}`}
      </div>

      {/* Device stats grid */}
      <div className="grid grid-cols-2 gap-1 text-[10px] font-mono">
        <span className="text-gray-500">FPS:</span>
        <span className="text-right text-green-400">{device.fps || 30}</span>
        
        {device.model && (
          <>
            <span className="text-gray-500">Model:</span>
            <span className="text-right text-blue-400 truncate">{device.model}</span>
          </>
        )}
        
        {device.battery && (
          <>
            <span className="text-gray-500">Battery:</span>
            <span className="text-right text-yellow-400">{device.battery}%</span>
          </>
        )}
        
        {device.temp && (
          <>
            <span className="text-gray-500">Temp:</span>
            <span className="text-right text-orange-400">{device.temp}°C</span>
          </>
        )}
      </div>

      {/* Screen status indicator */}
      {screenActive && (
        <div className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
      )}
    </motion.div>
  );
}