import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, CheckSquare, Square, Globe, Wifi, WifiOff } from "lucide-react";
import { useDevices } from "../../context/DeviceContext";

export default function ProxyPanel() {
  const { devices, wsConnected } = useDevices();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [ip, setIp] = useState("");
  const [userPass, setUserPass] = useState("");
  const [applying, setApplying] = useState(false);
  const [proxyList, setProxyList] = useState<Array<{ip: string, port: string, user?: string, pass?: string}>>([]);

  useEffect(() => {
    fetchProxies();
  }, []);

  const onlineDevices = useMemo(() => 
    devices.filter(d => d.status === 'ONLINE'), 
    [devices]
  );

  const fetchProxies = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/proxy/');
      const data = await response.json();
      if (data && Array.isArray(data)) {
        setProxyList(data);
      }
    } catch (error) {
      console.error("Failed to load proxies:", error);
    }
  };

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allSelected = onlineDevices.length > 0 && 
    onlineDevices.every(d => selected.has(d.id));
  
  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(onlineDevices.map(d => d.id)));
    }
  };

  const applyProxy = async () => {
    if (selected.size === 0 || !ip) return;
    
    setApplying(true);
    try {
      const [proxyIp, proxyPort] = ip.split(':');
      
      let username, password;
      if (userPass) {
        [username, password] = userPass.split(':');
      }

      const response = await fetch('http://localhost:8000/api/proxy/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          device_ids: Array.from(selected),
          proxy: {
            ip: proxyIp,
            port: proxyPort || '8080',
            username,
            password
          }
        })
      });

      if (response.ok) {
        alert(`✅ Proxy applied to ${selected.size} device(s)`);
        setSelected(new Set());
        setIp("");
        setUserPass("");
        fetchProxies();
      } else {
        alert('❌ Failed to apply proxy');
      }
    } catch (error) {
      console.error("Error applying proxy:", error);
      alert('❌ Error applying proxy');
    } finally {
      setApplying(false);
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
          <Globe className="w-4 h-4 text-primary" />
          <h2 className="font-mono text-sm md:text-base text-primary tracking-widest uppercase">
            Proxy Manager
          </h2>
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
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <Wifi className="w-3.5 h-3.5 text-green-500" />
          <span className="text-green-500">{onlineDevices.length}</span>
          <span className="text-gray-500">/</span>
          <span className="text-gray-400">{devices.length}</span>
          <WifiOff className="w-3.5 h-3.5 text-red-500 ml-2" />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row h-full">
        <div className="lg:w-1/2 border-r border-border overflow-y-auto" style={{ maxHeight: "calc(100vh - 11rem)" }}>
          <table className="w-full text-[10px] md:text-xs font-mono">
            <thead className="sticky top-0 bg-background/90 backdrop-blur-sm z-10">
              <tr className="text-muted-foreground border-b border-border">
                <th className="px-3 py-2 text-left w-8">
                  <button 
                    onClick={toggleAll} 
                    className="flex items-center justify-center transition-colors hover:text-accent"
                    disabled={onlineDevices.length === 0}
                  >
                    {allSelected ? (
                      <CheckSquare className="w-3.5 h-3.5 text-accent" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-2 text-left">ID</th>
                <th className="px-3 py-2 text-left">Current IP</th>
                <th className="px-3 py-2 text-left">Proxy</th>
                <th className="px-3 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr 
                  key={d.id} 
                  onClick={() => d.status === 'ONLINE' && toggle(d.id)} 
                  className={`
                    border-b border-border/50 transition-colors cursor-pointer
                    ${selected.has(d.id) ? "bg-primary/5" : "hover:bg-secondary/30"}
                    ${d.status !== 'ONLINE' ? "opacity-30 pointer-events-none" : ""}
                  `}
                >
                  <td className="px-3 py-1.5">
                    <span className={`
                      w-4 h-4 rounded border flex items-center justify-center transition-all duration-200
                      ${selected.has(d.id) 
                        ? "bg-primary border-primary shadow-[0_0_6px_hsl(var(--primary)/0.5)]" 
                        : "border-muted-foreground"
                      }
                    `}>
                      {selected.has(d.id) && <Check className="w-3 h-3 text-primary-foreground" />}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-foreground">
                    D{String(d.id).padStart(2, '0')}
                  </td>
                  <td className="px-3 py-1.5 text-muted-foreground">
                    {d.ip_address || 'Unknown'}
                  </td>
                  <td className="px-3 py-1.5 text-muted-foreground">
                    {d.proxy || 'None'}
                  </td>
                  <td className="px-3 py-1.5">
                    <span className={d.status === 'ONLINE' ? "text-green-500" : "text-red-500"}>
                      ●
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {devices.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No devices found. Sync devices first.
            </div>
          )}
        </div>

        <div className="lg:w-1/2 p-4 flex flex-col gap-4">
          <div className="bg-secondary/20 rounded-lg p-4">
            <h3 className="text-xs font-mono text-gray-400 mb-3">Proxy Configuration</h3>
            
            <div className="mb-4 p-3 bg-secondary/30 rounded-lg border border-border">
              <div className="text-[10px] font-mono text-gray-500 mb-1">Example:</div>
              <div className="text-xs font-mono text-blue-400">185.123.45.67:8888</div>
              <div className="text-xs font-mono text-purple-400 mt-1">user:password</div>
            </div>

            <div className="mb-3">
              <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block mb-1">
                IP:Port
              </label>
              <input 
                value={ip} 
                onChange={(e) => setIp(e.target.value)} 
                placeholder="185.123.45.67:8080" 
                className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none transition-colors"
              />
            </div>

            <div className="mb-3">
              <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block mb-1">
                User:Pass (optional)
              </label>
              <input 
                value={userPass} 
                onChange={(e) => setUserPass(e.target.value)} 
                placeholder="admin:password123" 
                className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-3 text-[10px] font-mono text-muted-foreground mb-3">
              <span className="text-primary font-bold text-sm">{selected.size}</span> 
              device(s) selected
            </div>

            <button 
              disabled={selected.size === 0 || !ip || applying} 
              onClick={applyProxy}
              className={`
                w-full py-2.5 rounded-lg font-mono text-xs tracking-widest uppercase transition-all
                ${selected.size > 0 && ip && !applying
                  ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-lg hover:shadow-blue-500/25" 
                  : "bg-secondary text-muted-foreground cursor-not-allowed"
                }
              `}
            >
              {applying ? 'APPLYING...' : 'APPLY PROXY'}
            </button>
          </div>

          <div className="bg-secondary/20 rounded-lg p-4">
            <h3 className="text-xs font-mono text-gray-400 mb-2">Saved Proxies</h3>
            {proxyList.length > 0 ? (
              <div className="space-y-2">
                {proxyList.map((proxy, index) => (
                  <div key={index} className="p-2 bg-secondary/30 rounded-lg border border-border text-[10px] font-mono">
                    <div className="text-blue-400">{proxy.ip}:{proxy.port}</div>
                    {proxy.user && <div className="text-purple-400">{proxy.user}:{proxy.pass}</div>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[10px] font-mono text-gray-500 text-center py-2">
                No saved proxies
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}