import { motion } from "framer-motion";
import { RefreshCw, Thermometer, Wifi, Activity } from "lucide-react";
import { useDevices } from "../../context/DeviceContext";

export default function DeviceDashboard() {
  const { devices, syncDevices } = useDevices();

  const onlineCount = devices.filter(d => d.status === 'ONLINE').length;
  const offlineCount = devices.filter(d => d.status === 'OFFLINE').length;
  const avgFps = Math.round(
    devices.reduce((acc, d) => acc + (d.fps || 0), 0) / (devices.length || 1)
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="glass rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-secondary/40 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Activity className="w-5 h-5 text-primary" />
          <h2 className="font-mono text-sm text-primary tracking-widest uppercase">
            Device Dashboard
          </h2>
        </div>
        
        <button
          onClick={syncDevices}
          className="group relative px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 rounded-lg transition-all duration-200 shadow-lg hover:shadow-blue-500/25"
        >
          <div className="flex items-center gap-3">
            <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
            <span className="font-mono text-sm font-medium">
              SYNC DEVICES
            </span>
            <span className="px-2 py-0.5 bg-black/30 rounded-full text-xs font-mono">
              {onlineCount}/{devices.length}
            </span>
          </div>
        </button>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-4 gap-4 p-4 border-b border-border">
        <div className="bg-secondary/30 rounded-lg p-3">
          <div className="text-xs text-gray-500 font-mono mb-1">TOTAL</div>
          <div className="text-2xl font-bold text-white">{devices.length}</div>
        </div>
        <div className="bg-secondary/30 rounded-lg p-3">
          <div className="text-xs text-gray-500 font-mono mb-1">ONLINE</div>
          <div className="text-2xl font-bold text-green-400">{onlineCount}</div>
        </div>
        <div className="bg-secondary/30 rounded-lg p-3">
          <div className="text-xs text-gray-500 font-mono mb-1">OFFLINE</div>
          <div className="text-2xl font-bold text-red-400">{offlineCount}</div>
        </div>
        <div className="bg-secondary/30 rounded-lg p-3">
          <div className="text-xs text-gray-500 font-mono mb-1">AVG FPS</div>
          <div className="text-2xl font-bold text-blue-400">{avgFps}</div>
        </div>
      </div>

      {/* Таблица устройств */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">ID</th>
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">STATUS</th>
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">MODEL</th>
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">FPS</th>
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">TEMP</th>
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">ANDROID</th>
              <th className="px-6 py-3 text-left text-xs font-mono text-gray-400 uppercase">TASK</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device, index) => {
              const temp = device.temp || 36;
              const tempColor = temp > 40 ? 'text-red-400' : temp > 35 ? 'text-orange-400' : 'text-green-400';
              
              return (
                <motion.tr
                  key={device.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="border-b border-border/50 hover:bg-secondary/20 transition-colors"
                >
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm font-bold text-primary">
                      D{String(device.id).padStart(2, '0')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        device.status === 'ONLINE' ? 'bg-green-500 animate-pulse' : 'bg-red-500'
                      }`} />
                      <span className={`font-mono text-xs ${
                        device.status === 'ONLINE' ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {device.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm text-gray-300">
                      {device.model || device.name || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm text-blue-400 font-bold">
                      {device.fps || 30}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <Thermometer className={`w-3.5 h-3.5 ${tempColor}`} />
                      <span className={`font-mono text-sm ${tempColor}`}>
                        {temp}°C
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm text-purple-400">
                      {device.android_version || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-gray-800 rounded-full text-xs font-mono text-gray-400">
                      IDLE
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {devices.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 font-mono mb-4">No devices found</div>
          <button
            onClick={syncDevices}
            className="px-6 py-3 bg-blue-600/20 hover:bg-blue-600/30 rounded-lg text-sm font-mono transition-colors border border-blue-500/30"
          >
            CLICK TO SYNC DEVICES
          </button>
        </div>
      )}
    </motion.div>
  );
}