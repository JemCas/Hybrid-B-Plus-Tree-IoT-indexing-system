import React from 'react';
import { Database, RefreshCw, Cpu, Zap, Shield, Sparkles } from 'lucide-react';

export default function Navbar({ treeStats, onReset, onFlush, loading }) {
  const bufferCount = treeStats?.buffer_count ?? 0;
  const bufferCap = treeStats?.buffer_capacity ?? 4;
  const totalKeys = treeStats?.total_keys ?? 0;
  const height = treeStats?.height ?? 1;

  return (
    <header className="bg-cyber-darker/90 backdrop-blur border-b border-cyber-border sticky top-0 z-50 px-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Title and student info */}
        <div className="flex items-center space-x-4">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center text-black font-bold shadow-lg shadow-cyan-500/20">
            <Cpu className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-cyber-text tracking-tight flex items-center gap-2">
                Hybrid B+ Tree Indexing System
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 font-mono">
                  Order 4 • Buffer 4
                </span>
              </h1>
            </div>
            <p className="text-xs text-cyber-muted font-mono flex items-center gap-2">
              <span className="text-teal-400">High-Velocity IoT Telemetry Indexing</span>
              <span>•</span>
              <span className="text-cyber-light">Native C Engine Core</span>
            </p>
          </div>
        </div>

        {/* Live Index Status Pills & Actions */}
        <div className="flex items-center space-x-3">
          {/* Buffer pill */}
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-cyber-dark border border-cyber-border text-xs">
            <span className="text-cyber-muted">Buffer:</span>
            <div className="flex items-center space-x-1">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-2.5 h-3.5 rounded-sm transition-all duration-300 ${
                    idx < bufferCount
                      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]'
                      : 'bg-cyber-border'
                  }`}
                  title={`Slot ${idx}: ${idx < bufferCount ? 'Occupied' : 'Empty'}`}
                />
              ))}
            </div>
            <span className="font-mono text-cyan-400 font-semibold ml-1">
              {bufferCount}/{bufferCap}
            </span>
          </div>

          {/* Quick Metrics */}
          <div className="hidden md:flex items-center space-x-4 px-3 py-1.5 rounded-lg bg-cyber-dark border border-cyber-border text-xs font-mono">
            <div>
              <span className="text-cyber-muted">Keys: </span>
              <span className="text-teal-400 font-semibold">{totalKeys}</span>
            </div>
            <div className="w-px h-3 bg-cyber-border" />
            <div>
              <span className="text-cyber-muted">Height: </span>
              <span className="text-cyan-400 font-semibold">{height}</span>
            </div>
          </div>

          {/* Action buttons */}
          <button
            onClick={onFlush}
            disabled={loading || bufferCount === 0}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              bufferCount > 0
                ? 'bg-teal-950/60 border-teal-700/80 text-teal-300 hover:bg-teal-900 shadow-sm shadow-teal-500/20'
                : 'bg-cyber-dark/40 border-cyber-border/40 text-cyber-muted cursor-not-allowed'
            }`}
            title="Manually flush pending keys in buffer into B+ Tree"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Flush Buffer</span>
          </button>

          <button
            onClick={onReset}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-950/40 border border-rose-800/60 text-rose-300 hover:bg-rose-900/60 transition-all shadow-sm"
            title="Reset Hybrid B+ Tree to empty state"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reset Tree</span>
          </button>
        </div>
      </div>
    </header>
  );
}
