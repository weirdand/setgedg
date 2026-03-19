import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  Eye, 
  Network, 
  Cable, 
  Library, 
  BarChart3, 
  ShoppingCart, 
  Settings,
  Github
} from "lucide-react";

interface Props {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function SoftSidebar({ activeTab, onTabChange }: Props) {
  const menuItems = [
    { id: 'display', label: 'DISPLAY', icon: Eye },
    { id: 'dashboard', label: 'DASHBOARD', icon: LayoutDashboard },
    { id: 'proxy', label: 'PROXY', icon: Network },
    { id: 'otg', label: 'OTG', icon: Cable },
    { id: 'library', label: 'LIBRARY', icon: Library },
    { id: 'statistics', label: 'STATS', icon: BarChart3 },
    { id: 'shop', label: 'SHOP', icon: ShoppingCart },
    { id: 'settings', label: 'SETTINGS', icon: Settings },
  ];

  return (
    <motion.div 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="w-20 bg-[#0B0F1A] border-r border-gray-800 flex flex-col items-center py-6"
    >
      {/* Logo */}
      <div className="mb-8">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
          <span className="text-white font-bold text-lg">FZ</span>
        </div>
      </div>

      {/* Menu Items */}
      <nav className="flex-1 w-full">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.id}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onTabChange(item.id)}
              className={`
                w-full py-4 flex flex-col items-center gap-1 transition-all relative
                ${activeTab === item.id 
                  ? 'text-blue-400' 
                  : 'text-gray-500 hover:text-gray-300'
                }
              `}
            >
              {activeTab === item.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute left-0 w-1 h-8 bg-blue-500 rounded-r-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-mono tracking-wider">
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="mt-auto pt-6">
        <a 
          href="https://github.com/weirdand/rwedr3er" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-gray-600 hover:text-gray-400 transition-colors"
        >
          <Github className="w-5 h-5" />
        </a>
      </div>
    </motion.div>
  );
}