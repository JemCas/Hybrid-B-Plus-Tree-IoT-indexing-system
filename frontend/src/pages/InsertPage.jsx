import React, { useState } from 'react';
import {
  PlusCircle,
  Zap,
  RotateCcw,
  Upload,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ListPlus,
  Play,
  Shuffle,
  Clock
} from 'lucide-react';
import BufferVisualizer from '../components/BufferVisualizer';
import { api } from '../services/api';

export default function InsertPage({ treeState, onRefresh, onFlush, loading }) {
  const [singleKey, setSingleKey] = useState('');
  const [multiKeys, setMultiKeys] = useState('10, 20, 5, 40');
  const [validationMsg, setValidationMsg] = useState(null);
  const [actionLogs, setActionLogs] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Single key insertion
  const handleSingleInsert = async (e) => {
    e.preventDefault();
    const val = parseInt(singleKey, 10);
    if (isNaN(val)) {
      setValidationMsg({ type: 'error', text: 'Please enter a valid integer key.' });
      return;
    }

    setIsSubmitting(true);
    setValidationMsg(null);
    try {
      const res = await api.insertKey(val);
      if (res.duplicate) {
        setValidationMsg({
          type: 'warning',
          text: `Duplicate Ignored: Key ${val} is already indexed in the tree or active buffer.`
        });
      } else {
        setValidationMsg({
          type: 'success',
          text: res.message
        });
        setSingleKey('');
      }

      if (res.events && res.events.length > 0) {
        setActionLogs(prev => [...res.events.map(ev => ({ ...ev, time: new Date().toLocaleTimeString() })), ...prev]);
      }

      await onRefresh();
    } catch (err) {
      setValidationMsg({ type: 'error', text: 'Failed to insert key into C engine.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Bulk / Multiple keys insertion
  const handleBulkInsert = async () => {
    const rawKeys = multiKeys.split(/[\s,]+/).map(k => parseInt(k.trim(), 10)).filter(k => !isNaN(k));
    if (rawKeys.length === 0) {
      setValidationMsg({ type: 'error', text: 'Please enter valid comma-separated integers.' });
      return;
    }

    setIsSubmitting(true);
    setValidationMsg(null);
    try {
      const res = await api.insertBulk(rawKeys);
      setValidationMsg({
        type: 'success',
        text: `Batch Processed: ${res.accepted} accepted, ${res.duplicates} duplicates ignored out of ${res.total_requested} keys.`
      });

      if (res.events && res.events.length > 0) {
        setActionLogs(prev => [...res.events.map(ev => ({ ...ev, time: new Date().toLocaleTimeString() })), ...prev]);
      }

      await onRefresh();
    } catch (err) {
      setValidationMsg({ type: 'error', text: 'Failed to execute bulk insertion.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Lecture sample preset: [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60]
  const handleInsertLectureSample = async () => {
    const sample = [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60];
    setMultiKeys(sample.join(', '));
    setIsSubmitting(true);
    setValidationMsg(null);
    try {
      const res = await api.insertBulk(sample);
      setValidationMsg({
        type: 'success',
        text: `Lecture 12-key stream inserted: ${res.accepted} keys accepted (${res.duplicates} duplicates).`
      });
      if (res.events && res.events.length > 0) {
        setActionLogs(prev => [...res.events.map(ev => ({ ...ev, time: new Date().toLocaleTimeString() })), ...prev]);
      }
      await onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Synthetic generator shortcuts
  const handleGenerateSequential = async () => {
    const seq = Array.from({ length: 8 }, (_, i) => 100 + i * 10);
    setMultiKeys(seq.join(', '));
  };

  const handleGenerateRandom = () => {
    const rnd = Array.from({ length: 8 }, () => Math.floor(Math.random() * 500) + 1);
    setMultiKeys(rnd.join(', '));
  };

  // CSV upload handler
  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await api.uploadCsv(file);
      if (res.keys && res.keys.length > 0) {
        setMultiKeys(res.keys.slice(0, 100).join(', '));
        setValidationMsg({
          type: 'success',
          text: `Loaded ${res.key_count} keys from "${file.name}". Ready to insert.`
        });
      }
    } catch (err) {
      setValidationMsg({ type: 'error', text: 'Failed to parse CSV file. Ensure integer column exists.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Overview */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-cyan-400" />
          <span>Stream Ingestion & 4-Key Buffer Management</span>
        </h2>
        <p className="mt-1 text-xs text-cyber-light leading-relaxed">
          Input integer keys into the indexing pipeline. Keys are held in the 4-slot buffer in RAM until the 4th key
          triggers an automatic batch sort and in-order merge into the underlying Order-4 B+ Tree.
        </p>
      </div>

      {/* Validation Message Notification */}
      {validationMsg && (
        <div
          className={`p-3.5 rounded-xl border flex items-start space-x-3 text-xs font-mono animate-in fade-in duration-200 ${
            validationMsg.type === 'error'
              ? 'bg-rose-950/80 border-rose-800 text-rose-300'
              : validationMsg.type === 'warning'
              ? 'bg-amber-950/80 border-amber-800 text-amber-300'
              : 'bg-teal-950/80 border-teal-800 text-teal-300'
          }`}
        >
          {validationMsg.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          ) : validationMsg.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{validationMsg.text}</span>
        </div>
      )}

      {/* Buffer Visualizer Component */}
      <BufferVisualizer
        bufferState={treeState}
        onFlush={onFlush}
        loading={loading || isSubmitting}
      />

      {/* Insertion Controls Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Single Key Ingestion */}
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-cyber-text text-sm flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>Single-Key Ingestion</span>
            </h3>
            <p className="text-xs text-cyber-muted mb-4">
              Enter a single integer key to observe buffer occupancy incrementing step-by-step.
            </p>

            <form onSubmit={handleSingleInsert} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-cyber-light mb-1.5">
                  Integer Key (Timestamp / Sensor Value):
                </label>
                <input
                  type="number"
                  value={singleKey}
                  onChange={(e) => setSingleKey(e.target.value)}
                  placeholder="e.g. 42"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text font-mono text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                />
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !singleKey.trim()}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-cyan-950/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Insert Key</span>
                </button>
              </div>
            </form>
          </div>

          <div className="mt-4 pt-3 border-t border-cyber-border/50 text-[11px] font-mono text-cyber-muted">
            <span className="text-cyan-400 font-semibold">Automatic Rule:</span> Inserting the 4th key triggers automatic flush into B+ Tree.
          </div>
        </div>

        {/* Batch / Multi-Key Ingestion */}
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-cyber-text text-sm flex items-center gap-2">
                <ListPlus className="w-4 h-4 text-teal-400" />
                <span>Batch / Stream Ingestion</span>
              </h3>
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={handleGenerateSequential}
                  className="px-2 py-1 rounded bg-cyber-dark border border-cyber-border text-[10px] font-mono text-cyber-light hover:text-cyan-400"
                >
                  Sequential
                </button>
                <button
                  type="button"
                  onClick={handleGenerateRandom}
                  className="px-2 py-1 rounded bg-cyber-dark border border-cyber-border text-[10px] font-mono text-cyber-light hover:text-teal-400"
                >
                  Random
                </button>
              </div>
            </div>
            <p className="text-xs text-cyber-muted mb-3">
              Comma-separated integers or preset course datasets.
            </p>

            <textarea
              rows={3}
              value={multiKeys}
              onChange={(e) => setMultiKeys(e.target.value)}
              placeholder="10, 20, 5, 40, 15, 25"
              className="w-full px-3.5 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-cyber-text font-mono text-xs focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all resize-none"
            />

            <div className="flex items-center space-x-2 mt-3">
              <button
                type="button"
                onClick={handleBulkInsert}
                disabled={isSubmitting || !multiKeys.trim()}
                className="flex-1 py-2 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-teal-950/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Execute Batch Stream</span>
              </button>

              <button
                type="button"
                onClick={handleInsertLectureSample}
                disabled={isSubmitting}
                className="py-2 px-3 rounded-lg bg-cyber-dark border border-cyan-800 text-cyan-300 hover:bg-cyan-950 text-xs font-mono transition-all flex items-center gap-1.5"
                title="Insert 12-key lecture sequence: 10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>12-Key Lecture Stream</span>
              </button>
            </div>
          </div>

          {/* CSV File Upload Section */}
          <div className="mt-4 pt-3 border-t border-cyber-border/50 flex items-center justify-between">
            <span className="text-[11px] font-mono text-cyber-muted flex items-center gap-1">
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              Upload .CSV Dataset:
            </span>
            <label className="cursor-pointer text-[11px] font-mono px-2.5 py-1 rounded bg-cyber-dark border border-cyber-border text-cyber-light hover:text-cyan-400 hover:border-cyan-700 transition-all">
              Choose File
              <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* Live Algorithm Execution Event Log */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="font-semibold text-cyber-text text-sm">
              Live C Algorithm Step Logs
            </h3>
          </div>
          <button
            onClick={() => setActionLogs([])}
            className="text-[10px] font-mono text-cyber-muted hover:text-rose-400"
          >
            Clear Log
          </button>
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
          {actionLogs.length === 0 ? (
            <div className="text-center py-6 text-xs font-mono text-cyber-muted">
              No recent algorithm events. Insert keys above to view C execution steps.
            </div>
          ) : (
            actionLogs.map((log, idx) => (
              <div
                key={idx}
                className="px-3 py-2 rounded-lg bg-cyber-darkest/80 border border-cyber-border/60 text-xs font-mono flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    log.event_type === 1
                      ? 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                      : log.event_type === 2
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : log.event_type === 4 || log.event_type === 5
                      ? 'bg-rose-950 text-rose-400 border border-rose-800'
                      : log.event_type === 6
                      ? 'bg-purple-950 text-purple-400 border border-purple-800'
                      : 'bg-teal-950 text-teal-400 border border-teal-800'
                  }`}>
                    {log.event_type === 1
                      ? 'BUFFER_APPEND'
                      : log.event_type === 2
                      ? 'BUFFER_SORT'
                      : log.event_type === 4
                      ? 'LEAF_SPLIT'
                      : log.event_type === 5
                      ? 'INTERNAL_SPLIT'
                      : log.event_type === 6
                      ? 'NEW_ROOT'
                      : log.event_type === 7
                      ? 'BUFFER_RESET'
                      : 'FIT_LEAF'}
                  </span>
                  <span className="text-cyber-light">{log.description}</span>
                </div>
                <span className="text-[10px] text-cyber-muted shrink-0">{log.time}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
