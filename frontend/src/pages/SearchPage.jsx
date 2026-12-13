import React, { useState } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Network,
  Activity,
  ArrowRight,
  Info
} from 'lucide-react';
import BPlusTreeGraph from '../components/BPlusTreeGraph';
import { api } from '../services/api';

export default function SearchPage({ treeState, onRefresh }) {
  const [searchKey, setSearchKey] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    const val = parseInt(searchKey, 10);
    if (isNaN(val)) return;

    setIsSearching(true);
    try {
      const res = await api.searchKey(val);
      setSearchResult(res);
      await onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Header and Input */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
          <Search className="w-5 h-5 text-cyan-400" />
          <span>Point Search with Dual-Layer Inspection</span>
        </h2>
        <p className="mt-1 text-xs text-cyber-light leading-relaxed">
          Executes hybrid point lookups against both the in-flight RAM buffer and the multi-way B+ Tree index.
        </p>

        <form onSubmit={handleSearch} className="mt-4 flex flex-wrap gap-3">
          <input
            type="number"
            value={searchKey}
            onChange={(e) => setSearchKey(e.target.value)}
            placeholder="Enter integer key to locate (e.g. 20, 25, 99)..."
            className="flex-1 min-w-[240px] px-4 py-2.5 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text font-mono text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
          />
          <button
            type="submit"
            disabled={isSearching || !searchKey.trim()}
            className="px-6 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-cyan-950/40 disabled:opacity-50 flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>Search Key</span>
          </button>
        </form>
      </div>

      {/* Search Result Diagnostic Dashboard */}
      {searchResult && (
        <div className={`p-5 rounded-xl border shadow-xl animate-in fade-in duration-300 ${
          searchResult.found
            ? 'bg-gradient-to-r from-teal-950/70 via-cyber-dark to-cyber-darker border-teal-500/80 glow-teal'
            : 'bg-gradient-to-r from-rose-950/70 via-cyber-dark to-cyber-darker border-rose-500/80'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center space-x-3">
              {searchResult.found ? (
                <div className="p-2.5 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/40">
                  <CheckCircle2 className="w-6 h-6 text-teal-400" />
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  <XCircle className="w-6 h-6 text-rose-400" />
                </div>
              )}

              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-cyber-muted block">
                  Search Verdict
                </span>
                <span className="text-xl font-extrabold font-mono text-cyber-text flex items-center gap-2">
                  Key {searchResult.key}:{' '}
                  <span className={searchResult.found ? 'text-teal-400' : 'text-rose-400'}>
                    {searchResult.found ? 'FOUND' : 'NOT FOUND'}
                  </span>
                </span>
              </div>
            </div>

            <div className="text-right font-mono text-xs text-cyber-muted">
              <div>Execution Time: <span className="text-cyan-400 font-bold">{searchResult.latency_us} µs</span></div>
              <div className="text-[11px] text-teal-400">Native C Shared DLL execution</div>
            </div>
          </div>

          {/* Metrics breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 my-4">
            <div className="p-3 rounded-lg bg-cyber-darkest/70 border border-cyber-border text-xs font-mono">
              <span className="text-cyber-muted block mb-1">Found Location:</span>
              <span className="text-cyber-light font-bold">
                {searchResult.in_buffer
                  ? 'Active 4-Key Buffer (RAM)'
                  : searchResult.found
                  ? `Leaf Node #${searchResult.target_leaf_id}`
                  : 'Absent from Index'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-cyber-darkest/70 border border-cyber-border text-xs font-mono">
              <span className="text-cyber-muted block mb-1">Nodes Visited:</span>
              <span className="text-cyan-400 font-bold text-sm">
                {searchResult.visited_count} node{searchResult.visited_count !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-cyber-darkest/70 border border-cyber-border text-xs font-mono">
              <span className="text-cyber-muted block mb-1">Key Comparisons:</span>
              <span className="text-teal-400 font-bold text-sm">
                {searchResult.comparisons} comparisons
              </span>
            </div>

            <div className="p-3 rounded-lg bg-cyber-darkest/70 border border-cyber-border text-xs font-mono">
              <span className="text-cyber-muted block mb-1">Search Path:</span>
              <span className="text-amber-400 font-bold truncate">
                {searchResult.visited_node_ids?.length > 0
                  ? searchResult.visited_node_ids.map(id => `#${id}`).join(' → ')
                  : 'Buffer Scan Only'}
              </span>
            </div>
          </div>

          {/* Complexity Explanation Card */}
          <div className="p-3.5 rounded-lg bg-cyber-dark/80 border border-cyber-border/80 text-xs text-cyber-light leading-relaxed">
            <span className="font-bold font-mono text-cyan-300 block mb-1">
              Theoretical Time Complexity: O(B + log n)
            </span>
            <p>
              Where <strong>B</strong> is the buffer capacity (4 keys) and <strong>n</strong> is the number of indexed keys in the B+ Tree.
              Because the buffer capacity is a fixed small constant (B = 4), buffer scan takes O(1) time. The subsequent hierarchical tree descent takes O(log₄ n) key comparisons.
              Thus, asymptotic point search is strictly <strong>O(log n)</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Visual Graph with Highlighted Search Path */}
      <BPlusTreeGraph
        treeData={treeState}
        highlightedNodeIds={searchResult?.visited_node_ids ?? []}
        highlightedKeys={searchResult?.found ? [searchResult.key] : []}
        stepDescription={
          searchResult
            ? `Highlighting Search Path for Key ${searchResult.key}: ${searchResult.visited_node_ids?.map(id => `Node #${id}`).join(' → ') || 'Buffer Check'}`
            : null
        }
      />
    </div>
  );
}
