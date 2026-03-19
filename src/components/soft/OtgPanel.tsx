import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Usb, RotateCw, Zap, HardDrive, Search, Wifi, RefreshCw } from "lucide-react";
import { useDevices } from "../../context/DeviceContext";

export default function OtgPanel() {
  const { devices, wsConnected } = useDevices();
  const [chargeMode, setChargeMode] = useState(false);
  const [ipStart, setIpStart] = useState("192.168.1.1");
  const [port, setPort] = useState("8080");
  const [ipEnd, setIpEnd] = useState("192.168.1.254");
  const [scanning, setScanning] = useState(false);
  const [scanResults, setScanResults] = useState<any[]>([]);
  const [usbPorts, setUsbPorts] = useState<any[]>([]);

  useEffect(() => {
    const onlineDevices = devices.filter(d => d.status === 'ONLINE');
    
    const ports = Array.from({ length: 20 }, (_, index) => {
      const portNumber = index + 1;
      if (index < onlineDevices.length) {
        const device = onlineDevices[index];
        return {
          id: portNumber,
          portNumber: portNumber,
          device: device,
          active: true,
          deviceName: device.name || device.model || device.device_id || `Device ${device.id}`,
          deviceId: device.id
        };
      } else {
        return {
          id: portNumber,
          portNumber: portNumber,
          device: null,
          active: false,
          deviceName: null,
          deviceId: null
        };
      }
    });
    
    setUsbPorts(ports);
  }, [devices]);

  const activeCount = usbPorts.filter(p => p.active).length;

  const handleScan = async () => {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      const found = devices.filter(d => d.status === 'ONLINE').map(d => ({
        ip: d.ip_address || '192.168.1.' + Math.floor(Math.random() * 254 + 1)
      }));
      setScanResults(found);
    }, 2000);
  };

  const handleRebootAll = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/devices/reboot-all', {
        method: 'POST'
      });
      if (response.ok) {
        alert('✅ Reboot command sent to all devices');
      }
    } catch (error) {
      console.error("Reboot failed:", error);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }} 
      animate={{ opacity: 1, scale: 1 }} 
      transition={{ duration: 0.3 }} 
      className="glass rounded-xl overflow-hidden"
      style={{ minHeight: "calc(100vh - 7rem)" }}
    >
      <div className="px-4 py-3 border-b border-border bg-secondary/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Usb className="w-4 h-4 text-primary" />
          <h2 className="font-mono text-sm md:text-base text-primary tracking-widest uppercase">
            USB Port & Network Scanner
          </h2>
          {wsConnected && (
            <span className="text-[10px] font-mono text-green-500 ml-2">● LIVE</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] text-primary/70">
            {activeCount}/20 ACTIVE
          </span>
          <span className={`w-2 h-2 rounded-full ${activeCount > 0 ? "bg-primary animate-pulse" : "bg-destructive"}`} />
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="rounded-lg border border-border bg-secondary/20 p-4 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Wifi className="w-3.5 h-3.5 text-accent" />
            <span className="font-mono text-[10px] text-accent tracking-widest uppercase">
              Network Scanner
            </span>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <label className="font-mono text-[9px] text-muted-foreground mb-1 block">
                IP RANGE START
              </label>
              <input 
                value={ipStart} 
                onChange={e => setIpStart(e.target.value)} 
                className="w-full bg-background/80 border border-border rounded-md px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all" 
              />
            </div>

            <div className="flex-1">
              <label className="font-mono text-[9px] text-muted-foreground mb-1 block">
                IP RANGE END
              </label>
              <input 
                value={ipEnd} 
                onChange={e => setIpEnd(e.target.value)} 
                className="w-full bg-background/80 border border-border rounded-md px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all" 
              />
            </div>

            <div className="w-24">
              <label className="font-mono text-[9px] text-muted-foreground mb-1 block">
                PORT
              </label>
              <input 
                value={port} 
                onChange={e => setPort(e.target.value)} 
                placeholder="8080" 
                className="w-full bg-background/80 border border-border rounded-md px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all" 
              />
            </div>

            <div className="flex items-end">
              <button 
                onClick={handleScan} 
                disabled={scanning} 
                className={`
                  relative px-4 py-2 rounded-md font-mono text-xs tracking-wider transition-all 
                  bg-background/80 border text-accent hover:bg-accent/10
                  ${scanning 
                    ? "border-accent shadow-[0_0_12px_hsl(var(--accent)/0.4)] animate-pulse" 
                    : "border-accent/50 hover:border-accent hover:shadow-[0_0_8px_hsl(var(--accent)/0.3)]"
                  }
                `}
              >
                <Search className="w-3.5 h-3.5 inline mr-1.5" />
                {scanning ? "SCANNING..." : "SCAN"}
              </button>
            </div>
          </div>

          {scanResults.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-2 p-2 bg-accent/5 rounded-lg border border-accent/20"
            >
              <div className="text-[10px] font-mono text-accent mb-1">
                Found {scanResults.length} devices:
              </div>
              <div className="grid grid-cols-2 gap-1">
                {scanResults.map((device, i) => (
                  <div key={i} className="text-[9px] font-mono text-gray-400">
                    {device.ip}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <div className="flex items-center justify-between px-1">
          <span className="font-mono text-[10px] text-muted-foreground tracking-widest uppercase">
            Hub Mode
          </span>
          <button 
            onClick={() => setChargeMode(!chargeMode)} 
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-md font-mono text-[10px] tracking-wider border transition-all
              ${chargeMode 
                ? "bg-[hsl(35,90%,55%)]/10 text-[hsl(35,90%,55%)] border-[hsl(35,90%,55%)]/30 shadow-[0_0_10px_hsl(35,90%,55%,0.2)]" 
                : "bg-primary/10 text-primary border-primary/30 shadow-[0_0_10px_hsl(var(--primary)/0.2)]"
              }
            `}
          >
            {chargeMode ? <Zap className="w-3 h-3" /> : <HardDrive className="w-3 h-3" />}
            {chargeMode ? "CHARGE MODE" : "DATA MODE"}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {usbPorts.map((port) => (
            <motion.div
              key={port.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: port.id * 0.02 }}
              className={`
                relative aspect-square rounded-lg border p-2 flex flex-col items-center justify-center
                ${port.active 
                  ? chargeMode
                    ? "border-yellow-500/50 bg-yellow-500/5" 
                    : "border-green-500/50 bg-green-500/5"
                  : "border-gray-700/30 bg-gray-800/10 opacity-50"
                }
              `}
            >
              <div className={`
                w-8 h-8 rounded-lg border-2 flex items-center justify-center mb-1
                ${port.active 
                  ? chargeMode
                    ? "border-yellow-500/60" 
                    : "border-green-500/60"
                  : "border-gray-700"
                }
              `}>
                <Usb className={`
                  w-4 h-4
                  ${port.active 
                    ? chargeMode
                      ? "text-yellow-500" 
                      : "text-green-500"
                    : "text-gray-600"
                  }
                `} />
              </div>
              
              <span className="font-mono text-[10px] text-gray-400">
                PORT {String(port.portNumber).padStart(2, '0')}
              </span>
              
              {port.active && port.deviceName && (
                <>
                  <span className="font-mono text-[8px] text-gray-500 mt-1 truncate max-w-full">
                    {port.deviceName.length > 8 
                      ? port.deviceName.substring(0, 6) + '...' 
                      : port.deviceName
                    }
                  </span>
                  <div className={`
                    absolute top-1 right-1 w-1.5 h-1.5 rounded-full
                    ${chargeMode ? 'bg-yellow-500' : 'bg-green-500'}
                  `} />
                </>
              )}
            </motion.div>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button 
            onClick={handleRebootAll}
            className="flex items-center gap-2 px-4 py-2 rounded-md font-mono text-[10px] tracking-wider border border-red-500/40 text-red-500/80 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/60 hover:text-red-500 transition-all"
          >
            <RotateCw className="w-3.5 h-3.5" />
            REBOOT ALL
          </button>
        </div>
      </div>
    </motion.div>
  );
}