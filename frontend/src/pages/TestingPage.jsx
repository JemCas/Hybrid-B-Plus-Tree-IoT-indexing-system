import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Play,
  Download,
  Clock,
  ShieldCheck,
  RefreshCw,
  Search,
  FileJson
} from 'lucide-react';
import { api } from '../services/api';

export default function TestingPage() {
  const [tests, setTests] = useState([]);
  const [testSummary, setTestSummary] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [filterCategory, setFilterCategory] = useState('ALL');

  useEffect(() => {
    executeTests();
  }, []);

  const executeTests = async () => {
    setIsRunning(true);
    try {
      const res = await api.runTests();
      setTests(res.tests);
      setTestSummary({
        total: res.total,
        passed: res.passed,
        failed: res.failed,
        passRate: res.pass_rate_pct
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunning(false);
    }
  };

  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tests, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `hybrid_bplus_test_results_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const categories = ['ALL', ...new Set(tests.map(t => t.category))];

  const filteredTests = filterCategory === 'ALL'
    ? tests
    : tests.filter(t => t.category === filterCategory);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-400" />
            <span>Automated Test Verification & Assertion Suite</span>
          </h2>
          <p className="mt-1 text-xs text-cyber-light">
            Real test assertions executing against fresh C library allocations. Verifies algorithmic correctness across all 15 edge scenarios.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={executeTests}
            disabled={isRunning}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold text-xs shadow-md shadow-teal-950/40 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Executing Tests...' : 'Re-Run All 15 Tests'}</span>
          </button>

          <button
            onClick={handleExportJson}
            disabled={tests.length === 0}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-cyber-dark border border-cyber-border text-cyan-300 hover:bg-cyber-darkest text-xs font-mono"
            title="Export test results to JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Summary Scorecard */}
      {testSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-cyber-darker border border-cyber-border rounded-xl p-4">
            <span className="text-xs font-mono text-cyber-muted block mb-1">Total Test Cases:</span>
            <span className="text-2xl font-bold font-mono text-cyber-text">{testSummary.total}</span>
          </div>

          <div className="bg-cyber-darker border border-teal-800/80 rounded-xl p-4 glow-teal">
            <span className="text-xs font-mono text-teal-400 block mb-1">Tests Passed:</span>
            <span className="text-2xl font-bold font-mono text-teal-300">{testSummary.passed}</span>
          </div>

          <div className="bg-cyber-darker border border-cyber-border rounded-xl p-4">
            <span className="text-xs font-mono text-cyber-muted block mb-1">Tests Failed:</span>
            <span className={`text-2xl font-bold font-mono ${testSummary.failed > 0 ? 'text-rose-400' : 'text-cyber-muted'}`}>
              {testSummary.failed}
            </span>
          </div>

          <div className="bg-cyber-darker border border-cyan-800/80 rounded-xl p-4 glow-cyan">
            <span className="text-xs font-mono text-cyan-400 block mb-1">Assertion Pass Rate:</span>
            <span className="text-2xl font-bold font-mono text-cyan-300">{testSummary.passRate}%</span>
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-mono text-cyber-muted mr-1">Filter by Module:</span>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-3 py-1 rounded-lg text-xs font-mono transition-all ${
              filterCategory === cat
                ? 'bg-cyan-950 border border-cyan-700 text-cyan-300 font-bold'
                : 'bg-cyber-dark border border-cyber-border text-cyber-muted hover:text-cyber-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Test Cases Table */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg overflow-x-auto">
        <table className="w-full text-left text-xs font-mono border-collapse">
          <thead>
            <tr className="border-b border-cyber-border bg-cyber-dark">
              <th className="py-2.5 px-3 text-cyan-400 font-bold">Status</th>
              <th className="py-2.5 px-3 text-cyber-light font-bold"># ID & Test Name</th>
              <th className="py-2.5 px-3 text-teal-400 font-bold">Category</th>
              <th className="py-2.5 px-3 text-cyber-muted font-bold">Expected Behavior</th>
              <th className="py-2.5 px-3 text-cyber-text font-bold">Actual C Output</th>
              <th className="py-2.5 px-3 text-right text-cyber-muted font-bold">Latency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyber-border/60">
            {filteredTests.map((test) => (
              <tr key={test.id} className="hover:bg-cyber-dark/40">
                <td className="py-3 px-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 ${
                    test.status === 'PASS'
                      ? 'bg-teal-950 border border-teal-800 text-teal-400'
                      : 'bg-rose-950 border border-rose-800 text-rose-400'
                  }`}>
                    {test.status === 'PASS' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    {test.status}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-cyber-text">
                    Test #{test.id}: {test.name}
                  </div>
                  <div className="text-[11px] text-cyber-muted mt-0.5 font-sans">
                    {test.description}
                  </div>
                </td>
                <td className="py-3 px-3 text-teal-300 font-semibold">{test.category}</td>
                <td className="py-3 px-3 text-cyber-muted font-mono">{test.expected}</td>
                <td className="py-3 px-3 text-cyan-300 font-mono font-semibold">{test.actual}</td>
                <td className="py-3 px-3 text-right text-cyber-light">{test.duration_us} µs</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
