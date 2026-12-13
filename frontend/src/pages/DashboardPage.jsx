import React from 'react';
import {
  Database,
  Layers,
  Network,
  Split,
  Activity,
  ArrowUpRight,
  Zap,
  TrendingUp,
  Cpu,
  Search,
  ArrowLeftRight
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import BufferVisualizer from '../components/BufferVisualizer';
import PipelineDiagram from '../components/PipelineDiagram';

export default function DashboardPage({ treeState, onFlush, onSelectTab, loading }) {
  const stats = treeState?.stats ?? {};
  const totalKeys = treeState?.total_keys ?? 0;
  const height = treeState?.height ?? 1;
  const leafCount = treeState?.leaf_count ?? 1;
  const internalCount = treeState?.internal_count ?? 0;
  const bufferCount = treeState?.buffer_count ?? 0;
  const bufferCap = treeState?.buffer_capacity ?? 4;

  const leafSplits = stats.leaf_splits ?? 0;
  const internalSplits = stats.internal_splits ?? 0;
  const totalSplits = leafSplits + internalSplits;
  const flushes = stats.buffer_flushes ?? 0;
  const totalOps = (stats.total_insert_ops ?? 0) + (stats.total_search_ops ?? 0) + (stats.total_range_ops ?? 0);

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-cyber-darker via-cyber-dark to-cyber-darker border border-cyber-border rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-3xl relative z-10">
          <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>Cybersecurity & Data Structures Research Prototype</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-cyber-text tracking-tight">
            IoT Data Indexing Using Hybrid B+ Trees
          </h2>
          <p className="mt-2 text-sm text-cyber-light leading-relaxed">
            An interactive web-based indexing and visualization system for high-velocity IoT streams.
            Combines an in-memory batch sorting buffer with an Order-4 B+ Tree to mitigate frequent leaf
            splits and preserve sequential disk-friendly insertion locality.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-mono">
            <span className="px-3 py-1 rounded-full bg-cyber-darkest border border-cyber-border text-teal-400">
              Architecture: Hybrid In-Memory Batching
            </span>
            <span className="px-3 py-1 rounded-full bg-cyber-darkest border border-cyber-border text-cyan-400">
              C Engine: Order 4 • Buffer Capacity 4
            </span>
            <span className="px-3 py-1 rounded-full bg-cyber-darkest border border-cyber-border text-cyber-light">
              Traversal: Leaf-Linked Sequential Chains
            </span>
          </div>
        </div>
      </div>

      {/* Primary Statistics Grid - Calculated directly from C Engine State */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Indexed Keys"
          value={totalKeys}
          subtitle="Tree + In-Flight Buffer"
          icon={Database}
          color="cyan"
          badge="Live State"
        />
        <MetricCard
          title="Tree Height"
          value={height}
          subtitle={`Levels: 0 to ${Math.max(0, height - 1)}`}
          icon={Network}
          color="teal"
          badge={`O(log₄ n)`}
        />
        <MetricCard
          title="Leaf Nodes"
          value={leafCount}
          subtitle="Chained sequentially (next)"
          icon={Layers}
          color="emerald"
          badge="Max 3 keys/leaf"
        />
        <MetricCard
          title="Internal Routing Nodes"
          value={internalCount}
          subtitle="Routing Separators"
          icon={Activity}
          color="amber"
          badge="Moves up on split"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Buffer Occupancy"
          value={`${bufferCount} / ${bufferCap}`}
          subtitle={bufferCount === 4 ? "Triggering Auto-Flush" : "Holding in RAM"}
          icon={Zap}
          color={bufferCount === 4 ? "amber" : "cyan"}
          badge="Capacity: 4"
        />
        <MetricCard
          title="Buffer Flushes"
          value={flushes}
          subtitle="Batch qsort merges into tree"
          icon={TrendingUp}
          color="teal"
          badge="O(B log B)"
        />
        <MetricCard
          title="Node Splits"
          value={totalSplits}
          subtitle={`Leaves: ${leafSplits} | Internals: ${internalSplits}`}
          icon={Split}
          color="rose"
          badge="Structural Events"
        />
        <MetricCard
          title="Total Operations"
          value={totalOps}
          subtitle={`Ins: ${stats.total_insert_ops ?? 0} | Src: ${stats.total_search_ops ?? 0}`}
          icon={Cpu}
          color="emerald"
          badge="Hardware Native"
        />
      </div>

      {/* Visual In-Memory Insertion Buffer Component */}
      <BufferVisualizer
        bufferState={treeState}
        onFlush={onFlush}
        loading={loading}
      />

      {/* Architecture Pipeline Diagram */}
      <PipelineDiagram />

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => onSelectTab('insert')}
          className="p-4 rounded-xl bg-cyber-darker border border-cyber-border hover:border-cyan-500/80 transition-all text-left group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-cyber-text group-hover:text-cyan-400 flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              Stream Data Insertion
            </span>
            <ArrowUpRight className="w-4 h-4 text-cyber-muted group-hover:text-cyan-400" />
          </div>
          <p className="mt-2 text-xs text-cyber-muted leading-relaxed">
            Enter individual keys, batches, or generate synthetic IoT streams with real-time 4-key buffer animation.
          </p>
        </button>

        <button
          onClick={() => onSelectTab('visualization')}
          className="p-4 rounded-xl bg-cyber-darker border border-cyber-border hover:border-teal-500/80 transition-all text-left group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-cyber-text group-hover:text-teal-400 flex items-center gap-2">
              <Network className="w-4 h-4 text-teal-400" />
              B+ Tree Topology
            </span>
            <ArrowUpRight className="w-4 h-4 text-cyber-muted group-hover:text-teal-400" />
          </div>
          <p className="mt-2 text-xs text-cyber-muted leading-relaxed">
            Inspect the live tree hierarchy, node IDs, routing keys, and horizontal leaf links with zoom and pan.
          </p>
        </button>

        <button
          onClick={() => onSelectTab('search')}
          className="p-4 rounded-xl bg-cyber-darker border border-cyber-border hover:border-amber-500/80 transition-all text-left group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-cyber-text group-hover:text-amber-400 flex items-center gap-2">
              <Search className="w-4 h-4 text-amber-400" />
              Point & Range Search
            </span>
            <ArrowUpRight className="w-4 h-4 text-cyber-muted group-hover:text-amber-400" />
          </div>
          <p className="mt-2 text-xs text-cyber-muted leading-relaxed">
            Test point lookups with buffer-first checking or execute range scans across horizontal leaf links.
          </p>
        </button>
      </div>
    </div>
  );
}
