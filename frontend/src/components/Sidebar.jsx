import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Network,
  Search,
  ArrowLeftRight,
  BookOpen,
  BarChart3
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: '1. Dashboard', icon: LayoutDashboard },
  { id: 'insert', label: '2. Insert Data', icon: PlusCircle },
  { id: 'visualization', label: '3. Tree Visualization', icon: Network, highlight: true },
  { id: 'search', label: '4. Point Search', icon: Search },
  { id: 'range', label: '5. Range Query', icon: ArrowLeftRight },
  { id: 'algorithm', label: '6. Algorithm & Complexity', icon: BookOpen },
  { id: 'performance', label: '7. Performance Analysis', icon: BarChart3 },
];

export default function Sidebar({ activeTab, onSelectTab }) {
  return (
    <aside className="w-64 bg-cyber-darker border-r border-cyber-border flex flex-col shrink-0 min-h-[calc(100vh-65px)]">
      <div className="p-4 border-b border-cyber-border/60">
        <span className="text-[11px] font-mono tracking-wider uppercase text-cyber-muted font-semibold block">
          Navigation Modules
        </span>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left group ${
                isActive
                  ? 'bg-cyan-950/70 border border-cyan-700/80 text-cyan-300 shadow-md shadow-cyan-950/50'
                  : 'text-cyber-light hover:bg-cyber-dark hover:text-cyber-text'
              }`}
            >
              <Icon
                className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                  isActive ? 'text-cyan-400' : item.highlight ? 'text-teal-400' : 'text-cyber-muted'
                }`}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.highlight && !isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer metadata */}
      <div className="p-4 border-t border-cyber-border/60 bg-cyber-darkest/40">
        <div className="text-[11px] font-mono text-cyber-muted space-y-1">
          <div className="flex justify-between">
            <span>Engine:</span>
            <span className="text-teal-400">C Native Shared DLL</span>
          </div>
          <div className="flex justify-between">
            <span>Bridge:</span>
            <span className="text-cyan-400">Python ctypes</span>
          </div>
          <div className="flex justify-between">
            <span>Frontend:</span>
            <span className="text-cyber-light">React + Vite + SVG</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
