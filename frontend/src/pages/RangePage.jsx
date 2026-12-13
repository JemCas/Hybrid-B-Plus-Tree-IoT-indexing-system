import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Zap,
  ListFilter,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  Network,
  Info
} from 'lucide-react';
import BPlusTreeGraph from '../components/BPlusTreeGraph';
import { api } from '../services/api';

export default function RangePage({ treeState, onRefresh }) {
  const [lowerBound, setLowerBound] = useState('15');
  const [upperBound, setUpperBound] = useState('45');
  const [rangeResult, setRangeResult] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleRangeQuery = async (e) => {
    e.preventDefault();
    const low = parseInt(lowerBound, 10);
    const high = parseInt(upperBound, 10);

    if (isNaN(low) || isNaN(high)) {
      setErrorMsg('Please enter valid integer bounds.');
      return;
    }
    if (low > high) {
      setErrorMsg('Lower bound cannot exceed upper bound.');
      return;
    }

    setErrorMsg(null);
    setIsExecuting(true);
    try {
      const res = await api.rangeQuery(low, high);
      setRangeResult(res);
      await onRefresh();
    } catch (err) {
      setErrorMsg('Failed to execute range query.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleLoadSampleStream = async () => {
    const sample = [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60];
    try {
      await api.resetTree();
      await api.insertBulk(sample);
      setLowerBound('15');
      setUpperBound('45');
      await onRefresh();
      // Auto run range query
      const res = await api.rangeQuery(15, 45);
      setRangeResult(res);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Range Query Header & Form */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-teal-400" />
            <span>Range Query & Horizontal Leaf Traversal</span>
          </h2>

          <button
            onClick={handleLoadSampleStream}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyber-dark border border-cyan-800 text-cyan-300 hover:bg-cyan-950 text-xs font-mono transition-all"
            title="Load the 12-key lecture sample and query [15, 45]"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Load Lecture Preset [15, 45]</span>
          </button>
        </div>

        <p className="text-xs text-cyber-light leading-relaxed">
          Flushes any pending buffer keys, locates the lower bound leaf node in O(log n), then walks horizontal leaf links (<code className="text-teal-400 font-mono">next</code> pointers) sequentially to collect matching keys.
        </p>

        <form onSubmit={handleRangeQuery} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-mono text-cyber-muted mb-1">
              Lower Bound [A]:
            </label>
            <input
              type="number"
              value={lowerBound}
              onChange={(e) => setLowerBound(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text font-mono text-sm focus:outline-none focus:border-teal-500"
              placeholder="e.g. 15"
            />
          </div>

          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-mono text-cyber-muted mb-1">
              Upper Bound [B]:
            </label>
            <input
              type="number"
              value={upperBound}
              onChange={(e) => setUpperBound(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text font-mono text-sm focus:outline-none focus:border-teal-500"
              placeholder="e.g. 45"
            />
          </div>

          <button
            type="submit"
            disabled={isExecuting}
            className="px-6 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-teal-950/40 disabled:opacity-50 flex items-center gap-2"
          >
            <ListFilter className="w-4 h-4" />
            <span>Execute Range Scan</span>
          </button>
        </form>

        {errorMsg && (
          <div className="mt-3 text-xs font-mono text-rose-400">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Range Result Card */}
      {rangeResult && (
        <div className="bg-gradient-to-r from-cyber-darker via-cyber-dark to-cyber-darker border border-teal-500/80 rounded-xl p-5 shadow-xl glow-teal animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-xs font-mono text-cyber-muted uppercase tracking-wider block">
                Interval [{rangeResult.low}, {rangeResult.high}] Result Set:
              </span>
              <div className="text-lg font-bold font-mono text-teal-300 flex items-center gap-2 mt-0.5">
                <span>{rangeResult.count} matching key{rangeResult.count !== 1 ? 's' : ''} retrieved</span>
              </div>
            </div>

            <div className="text-right font-mono text-xs text-cyber-muted">
              <div>Latency: <span className="text-teal-400 font-bold">{rangeResult.latency_us} µs</span></div>
              <div className="text-[11px] text-cyan-400">Sequential leaf pointer scan</div>
            </div>
          </div>

          {/* Sorted Keys Display */}
          <div className="my-4 p-4 rounded-xl bg-cyber-darkest/90 border border-cyber-border">
            <span className="text-xs font-mono text-cyber-muted block mb-2">
              Keys in Sorted Sequence:
            </span>
            {rangeResult.keys?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {rangeResult.keys.map((k, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-lg bg-teal-950 border border-teal-700 text-teal-300 font-mono text-sm font-bold shadow-sm"
                  >
                    {k}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs font-mono text-cyber-muted italic">
                (none found in specified interval)
              </span>
            )}
          </div>

          {/* Leaves Visited Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-cyber-darkest/70 border border-cyber-border">
              <span className="text-cyber-muted block mb-1">Visited Leaf Nodes:</span>
              <span className="text-cyan-400 font-bold">
                {rangeResult.visited_leaf_ids?.length > 0
                  ? rangeResult.visited_leaf_ids.map(id => `Leaf #${id}`).join(' → ')
                  : 'None'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-cyber-darkest/70 border border-cyber-border">
              <span className="text-cyber-muted block mb-1">Leaves Traversed:</span>
              <span className="text-teal-400 font-bold">
                {rangeResult.visited_leaves_count} leaf nodes linked
              </span>
            </div>
          </div>

          {/* Complexity Explanation */}
          <div className="mt-4 p-3.5 rounded-lg bg-cyber-dark/80 border border-cyber-border/80 text-xs text-cyber-light leading-relaxed">
            <span className="font-bold font-mono text-teal-300 block mb-1">
              Theoretical Time Complexity: O(B log B + B log n + log n + k)
            </span>
            <p>
              1. <strong>Flush step:</strong> Sorts the 4-key buffer in O(B log B) and merges each into the tree in O(B log n).<br />
              2. <strong>Search step:</strong> Finds the initial leaf containing the lower bound in O(log n).<br />
              3. <strong>Scan step:</strong> Sweeps rightward across contiguous horizontal leaf links until the upper bound is exceeded, visiting <strong>k</strong> keys in O(k) time.<br />
              With constant B = 4, this simplifies asymptotically to <strong>O(log n + k)</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Visual Tree with Highlighted Range Keys and Leaf Links */}
      <BPlusTreeGraph
        treeData={treeState}
        highlightedNodeIds={rangeResult?.visited_leaf_ids ?? []}
        highlightedKeys={rangeResult?.keys ?? []}
        highlightedLeafLinks={rangeResult?.visited_leaf_ids ?? []}
        stepDescription={
          rangeResult
            ? `Range Query [${rangeResult.low}, ${rangeResult.high}]: Highlighting ${rangeResult.count} keys across ${rangeResult.visited_leaves_count} leaf nodes`
            : null
        }
      />
    </div>
  );
}
