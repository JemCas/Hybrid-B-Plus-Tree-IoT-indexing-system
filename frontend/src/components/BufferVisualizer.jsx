import React from 'react';
import { Layers, ArrowRight, Zap, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function BufferVisualizer({ bufferState, onFlush, loading }) {
  const count = bufferState?.buffer_count ?? 0;
  const capacity = bufferState?.buffer_capacity ?? 4;
  const keys = bufferState?.buffer ?? [];

  return (
    <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <Layers className="w-5 h-5 text-cyan-400" />
          <h3 className="font-semibold text-cyber-text text-base">
            In-Memory Insertion Buffer
          </h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-400 font-mono">
            Capacity: {capacity} Keys
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs font-mono text-cyber-muted">
            Status:{' '}
            <strong className={count === 4 ? 'text-amber-400 animate-pulse' : count > 0 ? 'text-teal-400' : 'text-cyber-muted'}>
              {count === 4 ? 'FULL (Flushing...)' : count > 0 ? `COLLECTING (${count}/${capacity})` : 'EMPTY (0/4)'}
            </strong>
          </span>

          <button
            onClick={onFlush}
            disabled={loading || count === 0}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              count > 0
                ? 'bg-teal-950 border-teal-700 text-teal-300 hover:bg-teal-900 shadow-sm shadow-teal-500/20'
                : 'bg-cyber-dark/40 border-cyber-border text-cyber-muted cursor-not-allowed'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Manual Flush</span>
          </button>
        </div>
      </div>

      {/* Buffer slots representation */}
      <div className="grid grid-cols-4 gap-3 my-4">
        {[0, 1, 2, 3].map((slotIdx) => {
          const hasKey = slotIdx < count;
          const keyVal = hasKey ? keys[slotIdx] : null;

          return (
            <div
              key={slotIdx}
              className={`relative rounded-xl border-2 p-3 flex flex-col items-center justify-center min-h-[90px] transition-all duration-300 ${
                hasKey
                  ? 'border-cyan-500/80 bg-gradient-to-b from-cyan-950/60 to-cyber-dark shadow-md shadow-cyan-950/40 glow-cyan'
                  : 'border-dashed border-cyber-border/70 bg-cyber-darkest/40 text-cyber-muted'
              }`}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyber-muted absolute top-2 left-2">
                Slot {slotIdx}
              </span>

              {hasKey ? (
                <div className="text-center mt-2 animate-in fade-in zoom-in-95 duration-200">
                  <span className="text-xl font-bold font-mono text-cyan-300">
                    {keyVal}
                  </span>
                  <span className="block text-[10px] font-mono text-teal-400 mt-0.5">
                    PENDING MERGE
                  </span>
                </div>
              ) : (
                <div className="text-center mt-2">
                  <span className="text-sm font-mono text-cyber-muted/60">
                    [Empty]
                  </span>
                  <span className="block text-[10px] font-mono text-cyber-muted/40 mt-0.5">
                    Awaiting Key
                  </span>
                </div>
              )}

              {slotIdx === 3 && (
                <span className="absolute bottom-1 right-2 text-[9px] font-mono text-amber-400/90">
                  AUTO-TRIGGER
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* 7-Step Lifecycle Pipeline */}
      <div className="mt-4 pt-4 border-t border-cyber-border/60 bg-cyber-dark/40 rounded-lg p-3">
        <span className="text-xs font-semibold text-cyber-light flex items-center gap-1.5 mb-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
          Execution Lifecycle of the 4-Key Hybrid Buffer:
        </span>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-[11px] font-mono text-cyber-muted">
          <div className="p-2 rounded bg-cyber-darker border border-cyber-border/50">
            <span className="text-cyan-400 font-bold block mb-0.5">Steps 1-2:</span>
            Key enters buffer; occupancy increments O(1).
          </div>
          <div className="p-2 rounded bg-cyber-darker border border-cyber-border/50">
            <span className="text-cyan-400 font-bold block mb-0.5">Steps 3-4:</span>
            4th key triggers automatic flush; buffer sorted via qsort.
          </div>
          <div className="p-2 rounded bg-cyber-darker border border-cyber-border/50">
            <span className="text-cyan-400 font-bold block mb-0.5">Steps 5-6:</span>
            Keys pushed in-order into B+ Tree; leaf/internal splits triggered.
          </div>
          <div className="p-2 rounded bg-cyber-darker border border-cyber-border/50">
            <span className="text-cyan-400 font-bold block mb-0.5">Step 7:</span>
            Buffer counter resets to 0/4; ready for next stream batch.
          </div>
        </div>
      </div>
    </div>
  );
}
