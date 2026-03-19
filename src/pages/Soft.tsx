import { useState } from "react";
import { motion } from "framer-motion";
import { RefreshCw, Wifi, WifiOff, Activity } from "lucide-react";
import SoftSidebar from "../components/soft/SoftSidebar";
import DisplayPanel from "../components/soft/DisplayPanel";
import DeviceDashboard from "../components/soft/DeviceDashboard";
import ProxyPanel from "../components/soft/ProxyPanel";
import OtgPanel from "../components/soft/OtgPanel";
import LibraryPanel from "../components/soft/LibraryPanel";
import StatisticsPanel from "../components/soft/StatisticsPanel";
import ShopPanel from "../components/soft/ShopPanel";
import SettingsPanel from "../components/soft/SettingsPanel";
import { DeviceProvider, useDevices } from "../context/DeviceContext";

// Внутренний компонент с контентом
function SoftContent() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { devices, wsConnected, lastUpdate, syncDevices } = useDevices();

  const onlineCount = devices.filter(d => d.status === 'ONLINE').length;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-900 via-[#0A0A0F] to-gray-900 text-white">
      <SoftSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="flex-1 p-6 overflow-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center"
            >
              <Activity className="w-5 h-5 text-white" />
            </motion.div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              FermaZak
            </h1>
            <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ml-2 ${
              wsConnected ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
            }`}>
              {wsConnected ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <WifiOff className="w-3 h-3" />
              )}
              <span className="font-mono text-[10px]">
                {wsConnected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
            {lastUpdate && (
              <span className="text-[10px] font-mono text-gray-500">
                {lastUpdate.toLocaleTimeString()}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-secondary/30 rounded-lg">
              {onlineCount > 0 ? (
                <Wifi className="w-4 h-4 text-green-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
              <span className="text-sm font-mono">
                {onlineCount}/{devices.length} ONLINE
              </span>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={syncDevices}
              className="group relative px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 rounded-xl transition-all duration-200 shadow-lg hover:shadow-blue-500/25"
            >
              <div className="flex items-center gap-3">
                <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                <span className="font-mono text-sm font-medium">
                  SYNC DEVICES
                </span>
              </div>
            </motion.button>
          </div>
        </div>

        {/* Контент вкладок */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'display' && <DisplayPanel />}
          {activeTab === 'dashboard' && <DeviceDashboard />}
          {activeTab === 'proxy' && <ProxyPanel />}
          {activeTab === 'otg' && <OtgPanel />}
          {activeTab === 'library' && <LibraryPanel />}
          {activeTab === 'statistics' && <StatisticsPanel />}
          {activeTab === 'shop' && <ShopPanel />}
          {activeTab === 'settings' && <SettingsPanel />}
        </motion.div>
      </main>
    </div>
  );
}

// Главный компонент с провайдером
export default function SoftPage() {
  return (
    <DeviceProvider>
      <SoftContent />
    </DeviceProvider>
  );
}