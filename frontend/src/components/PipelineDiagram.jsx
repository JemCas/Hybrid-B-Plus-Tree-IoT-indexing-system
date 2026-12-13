import React, { useState } from 'react';
import { ArrowRight, Cpu, Layers, Network, Search, Info } from 'lucide-react';

export default function PipelineDiagram() {
  const [selectedStage, setSelectedStage] = useState(1);

  const stages = [
    {
      id: 1,
      title: 'Sensor Data Stream',
      sub: 'IoT Ingestion',
      icon: Cpu,
      color: 'teal',
      badge: 'Arrival: O(1)',
      description: 'Continuous incoming telemetry data streams, such as smart meter energy readings or industrial temperature epoch timestamps, arrive asynchronously.'
    },
    {
      id: 2,
      title: 'Insertion Buffer',
      sub: '4-Key In-Memory Batch',
      icon: Layers,
      color: 'cyan',
      badge: 'Buffer Size = 4',
      description: 'Collects incoming integer keys in a contiguous array. Upon receiving the 4th key, qsort() sorts the batch in O(B log B) so that subsequent tree inserts progress rightward.'
    },
    {
      id: 3,
      title: 'Hybrid B+ Tree',
      sub: 'Order 4 Tree Engine',
      icon: Network,
      color: 'emerald',
      badge: 'Leaf-Linked Index',
      description: 'Balanced multi-way search tree. Leaves retain all data and are chained via horizontal pointers. Internal routing keys copy-up (leaf) or move-up (internal) during overflow.'
    },
    {
      id: 4,
      title: 'Search & Range Queries',
      sub: 'Dual-Layer Lookup',
      icon: Search,
      color: 'amber',
      badge: 'O(log n) & O(log n + k)',
      description: 'Point search checks the buffer first then descends the tree. Range queries flush pending buffer items first, locate the lower-bound leaf, and sweep rightward across linked leaves.'
    }
  ];

  return (
    <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-cyber-text text-base flex items-center gap-2">
          <span>End-to-End Indexing Pipeline</span>
          <span className="text-xs font-mono text-cyan-400 font-normal">
            (Interactive Architectural Flow)
          </span>
        </h3>
        <span className="text-xs text-cyber-muted font-mono flex items-center gap-1">
          <Info className="w-3.5 h-3.5 text-cyan-400" />
          Click a block to inspect architecture details
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isSelected = selectedStage === stage.id;
          return (
            <div key={stage.id} className="relative flex flex-col">
              <button
                onClick={() => setSelectedStage(stage.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 relative ${
                  isSelected
                    ? 'bg-cyber-dark border-cyan-500 shadow-lg shadow-cyan-950/60 ring-1 ring-cyan-500/50'
                    : 'bg-cyber-darkest/60 border-cyber-border hover:border-slate-600 hover:bg-cyber-dark/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-cyan-500/20 text-cyan-300' : 'bg-cyber-darker text-cyber-muted'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyber-darker border border-cyber-border text-cyber-light">
                    Stage {stage.id}
                  </span>
                </div>

                <div className="text-sm font-bold text-cyber-text tracking-tight">
                  {stage.title}
                </div>
                <div className="text-xs font-mono text-cyan-400/90 mt-0.5">
                  {stage.sub}
                </div>

                <div className="mt-3">
                  <span className="text-[10px] font-mono text-teal-400 font-semibold px-2 py-0.5 rounded bg-teal-950/80 border border-teal-800">
                    {stage.badge}
                  </span>
                </div>
              </button>

              {/* Connecting arrow for larger screens */}
              {idx < stages.length - 1 && (
                <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-cyan-400/60 pointer-events-none">
                  <ArrowRight className="w-5 h-5" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Detail description card for selected stage */}
      {selectedStage && (
        <div className="mt-4 p-4 rounded-lg bg-cyber-dark/80 border border-cyber-border/80 flex items-start gap-3 animate-in fade-in duration-200">
          <div className="p-2 rounded bg-cyan-950 border border-cyan-800 text-cyan-400 shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold font-mono text-cyan-300 uppercase tracking-wider">
              {stages.find(s => s.id === selectedStage)?.title} Architecture Specification:
            </div>
            <p className="text-xs text-cyber-light mt-1 leading-relaxed">
              {stages.find(s => s.id === selectedStage)?.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
