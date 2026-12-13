import React, { useState, useEffect } from 'react';
import {
  Database,
  Upload,
  Download,
  Save,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Clock,
  Play,
  Info
} from 'lucide-react';
import { api } from '../services/api';

export default function DatasetPage({ onRefresh, onReset }) {
  const [generatorType, setGeneratorType] = useState('iot_timestamp');
  const [count, setCount] = useState(20);
  const [startVal, setStartVal] = useState(1710000000);
  const [interval, setInterval] = useState(15);
  const [minVal, setMinVal] = useState(1);
  const [maxVal, setMaxVal] = useState(1000);

  const [generatedKeys, setGeneratedKeys] = useState([]);
  const [datasetName, setDatasetName] = useState('');
  const [datasetDesc, setDatasetDesc] = useState('');
  const [savedDatasets, setSavedDatasets] = useState([]);
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSavedDatasets();
  }, []);

  const loadSavedDatasets = async () => {
    try {
      const data = await api.getSavedDatasets();
      setSavedDatasets(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await api.generateDataset({
        generator_type: generatorType,
        count: parseInt(count, 10),
        start_val: parseInt(startVal, 10),
        interval_or_step: parseInt(interval, 10),
        min_val: parseInt(minVal, 10),
        max_val: parseInt(maxVal, 10)
      });
      setGeneratedKeys(res.keys);
      setDatasetName(`Synthetic ${generatorType.toUpperCase()} (${res.keys.length} keys)`);
      setNotification({ type: 'success', text: `Generated ${res.keys.length} synthetic integer keys.` });
    } catch (err) {
      setNotification({ type: 'error', text: 'Failed to generate dataset.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadIntoTree = async (keysToLoad) => {
    if (!keysToLoad || keysToLoad.length === 0) return;
    setLoading(true);
    try {
      await api.resetTree();
      const res = await api.insertBulk(keysToLoad);
      await onRefresh();
      setNotification({
        type: 'success',
        text: `Loaded ${res.accepted} keys into Hybrid B+ Tree (${res.duplicates} duplicates ignored).`
      });
    } catch (err) {
      setNotification({ type: 'error', text: 'Failed to load keys into C tree.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToDatabase = async () => {
    if (!datasetName.trim() || generatedKeys.length === 0) {
      setNotification({ type: 'error', text: 'Enter a dataset name and generate keys first.' });
      return;
    }

    try {
      const res = await api.saveDataset({
        name: datasetName,
        description: datasetDesc || 'Saved synthetic experiment dataset.',
        data_type: generatorType,
        keys: generatedKeys
      });
      setNotification({ type: 'success', text: `Saved "${res.name}" to SQLite database (ID: ${res.id}).` });
      await loadSavedDatasets();
    } catch (err) {
      setNotification({ type: 'error', text: 'Failed to persist dataset to SQLite.' });
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await api.uploadCsv(file);
      if (res.keys && res.keys.length > 0) {
        setGeneratedKeys(res.keys);
        setDatasetName(file.name.replace('.csv', ''));
        setNotification({
          type: 'success',
          text: `Loaded ${res.key_count} integer keys from CSV.`
        });
      }
    } catch (err) {
      setNotification({ type: 'error', text: 'Failed to parse CSV.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
          <Database className="w-5 h-5 text-cyan-400" />
          <span>IoT Dataset Management & SQLite Persistence</span>
        </h2>
        <p className="mt-1 text-xs text-cyber-light leading-relaxed">
          Create synthetic IoT timestamp sequences, parse custom CSV files, preview payload keys, and store benchmark datasets in SQLite for experimental reproducibility.
        </p>

        {/* Academic clarification alert */}
        <div className="mt-3 p-3 rounded-lg bg-cyber-darkest border border-cyber-border text-xs font-mono text-cyan-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <strong>Index Engine Scope:</strong> The active C shared library indexes <strong>32-bit integer keys</strong> (representing timestamps or reading metrics). Full triple tuples (sensor_id, timestamp, reading) are designed as an optional future telemetry extension and are not fabricated.
          </span>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className={`p-3.5 rounded-xl border flex items-center space-x-2 text-xs font-mono animate-in fade-in duration-200 ${
          notification.type === 'error' ? 'bg-rose-950/80 border-rose-800 text-rose-300' : 'bg-teal-950/80 border-teal-800 text-teal-300'
        }`}>
          {notification.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-400" /> : <CheckCircle2 className="w-4 h-4 text-teal-400" />}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Generator & CSV Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Synthetic Generator */}
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-4">
          <h3 className="font-semibold text-cyber-text text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Synthetic Stream Generator</span>
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div>
              <label className="block text-cyber-muted mb-1">Generator Pattern:</label>
              <select
                value={generatorType}
                onChange={(e) => setGeneratorType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
              >
                <option value="iot_timestamp">IoT Chronological Epoch</option>
                <option value="sequential">Sequential Integers</option>
                <option value="random">Randomized Integers</option>
              </select>
            </div>

            <div>
              <label className="block text-cyber-muted mb-1">Key Count (n):</label>
              <input
                type="number"
                min={1}
                max={5000}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
              />
            </div>

            {generatorType === 'iot_timestamp' ? (
              <>
                <div>
                  <label className="block text-cyber-muted mb-1">Start Epoch:</label>
                  <input
                    type="number"
                    value={startVal}
                    onChange={(e) => setStartVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
                  />
                </div>
                <div>
                  <label className="block text-cyber-muted mb-1">Interval (Sec):</label>
                  <input
                    type="number"
                    value={interval}
                    onChange={(e) => setInterval(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
                  />
                </div>
              </>
            ) : generatorType === 'sequential' ? (
              <>
                <div>
                  <label className="block text-cyber-muted mb-1">Start Value:</label>
                  <input
                    type="number"
                    value={startVal}
                    onChange={(e) => setStartVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
                  />
                </div>
                <div>
                  <label className="block text-cyber-muted mb-1">Step Delta:</label>
                  <input
                    type="number"
                    value={interval}
                    onChange={(e) => setInterval(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-cyber-muted mb-1">Min Value:</label>
                  <input
                    type="number"
                    value={minVal}
                    onChange={(e) => setMinVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
                  />
                </div>
                <div>
                  <label className="block text-cyber-muted mb-1">Max Value:</label>
                  <input
                    type="number"
                    value={maxVal}
                    onChange={(e) => setMaxVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text"
                  />
                </div>
              </>
            )}
          </div>

          <div className="pt-2 flex items-center space-x-2">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="flex-1 py-2 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Keys</span>
            </button>
          </div>
        </div>

        {/* CSV Upload & Preset Shortcuts */}
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-cyber-text text-sm flex items-center gap-2 mb-2">
              <Upload className="w-4 h-4 text-teal-400" />
              <span>CSV File Upload & Presets</span>
            </h3>
            <p className="text-xs text-cyber-muted mb-4">
              Import external IoT sensor telemetry streams from a CSV file.
            </p>

            <div className="p-4 rounded-xl border border-dashed border-cyber-border bg-cyber-darkest text-center">
              <FileSpreadsheet className="w-8 h-8 text-cyber-muted mx-auto mb-2" />
              <label className="cursor-pointer text-xs font-mono px-3 py-1.5 rounded-lg bg-cyber-dark border border-cyan-800 text-cyan-300 hover:bg-cyan-950 transition-all inline-block">
                Select CSV File
                <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
              </label>
              <p className="text-[11px] text-cyber-muted mt-2">Supports column headers or single-column integer lists</p>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="mt-4 pt-3 border-t border-cyber-border/50 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-cyber-muted">Presets:</span>
            <button
              onClick={() => handleLoadIntoTree([10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60])}
              className="text-[10px] font-mono px-2.5 py-1 rounded bg-cyber-dark border border-cyber-border text-cyan-300 hover:text-cyan-200"
            >
              12-Key Lecture Standard
            </button>
            <button
              onClick={() => handleLoadIntoTree([1710000015, 1710000030, 1710000045, 1710000060, 1710000075, 1710000090])}
              className="text-[10px] font-mono px-2.5 py-1 rounded bg-cyber-dark border border-cyber-border text-teal-300 hover:text-teal-200"
            >
              Smart Factory 15s Stream
            </button>
          </div>
        </div>
      </div>

      {/* Dataset Preview & Save Actions */}
      {generatedKeys.length > 0 && (
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-cyber-text text-sm flex items-center gap-2">
                <span>Active Dataset Preview: {generatedKeys.length} Keys</span>
              </h3>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleLoadIntoTree(generatedKeys)}
                disabled={loading}
                className="py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Index Directly into Tree</span>
              </button>
            </div>
          </div>

          {/* Keys scroll container */}
          <div className="max-h-40 overflow-y-auto p-3 rounded-xl bg-cyber-darkest border border-cyber-border flex flex-wrap gap-1.5">
            {generatedKeys.map((k, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded bg-cyber-dark border border-cyber-border text-xs font-mono text-cyan-300"
              >
                {k}
              </span>
            ))}
          </div>

          {/* Save to SQLite DB Form */}
          <div className="pt-3 border-t border-cyber-border/60 flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={datasetName}
              onChange={(e) => setDatasetName(e.target.value)}
              placeholder="Dataset Name..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text text-xs font-mono"
            />
            <input
              type="text"
              value={datasetDesc}
              onChange={(e) => setDatasetDesc(e.target.value)}
              placeholder="Description (optional)..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text text-xs font-mono"
            />
            <button
              onClick={handleSaveToDatabase}
              className="py-2 px-4 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs font-mono flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Save to SQLite</span>
            </button>
          </div>
        </div>
      )}

      {/* Saved Datasets Table from SQLite */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <h3 className="font-semibold text-cyber-text text-sm mb-3 flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-400" />
          <span>Saved Datasets Library (SQLite Database)</span>
        </h3>

        {savedDatasets.length === 0 ? (
          <div className="text-center py-6 text-xs font-mono text-cyber-muted">
            No saved datasets yet in SQLite. Generate or upload keys above to save experiments.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-cyber-border bg-cyber-dark">
                  <th className="py-2.5 px-3 text-cyan-400">ID</th>
                  <th className="py-2.5 px-3 text-cyber-light">Name</th>
                  <th className="py-2.5 px-3 text-teal-400">Type</th>
                  <th className="py-2.5 px-3 text-cyber-light">Keys</th>
                  <th className="py-2.5 px-3 text-cyber-muted">Created At</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border/60">
                {savedDatasets.map((ds) => (
                  <tr key={ds.id} className="hover:bg-cyber-dark/40">
                    <td className="py-2 px-3 text-cyan-400 font-bold">#{ds.id}</td>
                    <td className="py-2 px-3 text-cyber-text font-semibold">{ds.name}</td>
                    <td className="py-2 px-3 text-teal-300">{ds.data_type}</td>
                    <td className="py-2 px-3 font-bold text-cyan-300">{ds.key_count} keys</td>
                    <td className="py-2 px-3 text-cyber-muted">{ds.created_at.replace('T', ' ').substring(0, 19)}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        onClick={() => handleLoadIntoTree(ds.keys)}
                        className="px-2.5 py-1 rounded bg-teal-950 border border-teal-800 text-teal-300 hover:bg-teal-900 text-[11px]"
                      >
                        Load Into Tree
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
