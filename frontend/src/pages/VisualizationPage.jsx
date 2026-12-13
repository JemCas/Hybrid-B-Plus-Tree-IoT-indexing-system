import React, { useState } from 'react';
import {
  Network,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  ArrowRight,
  Info,
  CheckCircle2,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import BPlusTreeGraph from '../components/BPlusTreeGraph';
import { api } from '../services/api';

export default function VisualizationPage({ treeState, onRefresh, onReset, loading }) {
  const [stepMode, setStepMode] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepRunning, setStepRunning] = useState(false);

  // 5 Step Execution Walkthrough for [10, 20, 5, 40]
  const executionSteps = [
    {
      step: 1,
      title: "Step 1: Ingestion of Keys [10, 20, 5, 40] into 4-Slot Buffer",
      description: "Keys 10, 20, 5, and 40 enter the in-memory array buffer sequentially. At the 4th key, the buffer reaches its maximum capacity (BUFFER_SIZE = 4).",
      bufferPreview: [10, 20, 5, 40],
      highlightedKeys: [10, 20, 5, 40],
      highlightedNodeIds: [1],
      explanation: "Arrival is O(1) per key. The B+ Tree on disk or main index has not yet been modified."
    },
    {
      step: 2,
      title: "Step 2: Buffer Sorting via qsort()",
      description: "Before merging into the B+ Tree, qsort() sorts the buffer in ascending order into [5, 10, 20, 40].",
      bufferPreview: [5, 10, 20, 40],
      highlightedKeys: [5, 10, 20, 40],
      highlightedNodeIds: [1],
      explanation: "Sorting first in O(B log B) ensures subsequent tree inserts land progressively to the right, minimizing page re-reads."
    },
    {
      step: 3,
      title: "Step 3: Keys 5, 10, 20 Fit into the Single Leaf",
      description: "Tree begins as an empty leaf (Node #1). Order is 4 (MAX_KEYS = 3). Keys 5, 10, and 20 fit directly into Node #1 without exceeding capacity.",
      bufferPreview: [40],
      highlightedKeys: [5, 10, 20],
      highlightedNodeIds: [1],
      explanation: "Leaf Node #1 now holds [5, 10, 20] and num_keys = 3 (Full, but not yet overflowing)."
    },
    {
      step: 4,
      title: "Step 4: Insertion of Key 40 Causes Leaf Splitting (COPY UP)",
      description: "Key 40 causes overflow (4 keys: 5, 10, 20, 40). Leaf #1 is split at split_point = (3+1)/2 = 2. Left leaf keeps [5, 10]; new right leaf #2 gets [20, 40].",
      bufferPreview: [],
      highlightedKeys: [20],
      highlightedNodeIds: [1, 2],
      explanation: "Leaves retain all values! The first key of the right leaf (20) is COPIED UP as a separator into the parent."
    },
    {
      step: 5,
      title: "Step 5: New Root Created (Node #3 with Routing Key [20])",
      description: "Because Leaf #1 had no parent (parent == NULL), a new internal root Node #3 is allocated with routing key [20] and children pointing to Leaf #1 and Leaf #2.",
      bufferPreview: [],
      highlightedKeys: [20],
      highlightedNodeIds: [3, 1, 2],
      explanation: "Tree height increases from 1 to 2! Leaf #1 points horizontally to Leaf #2 via leaf->next pointer for fast sequential range scans."
    }
  ];

  // Run the 5-step automated sequence on the live C engine
  const startStepByStepDemo = async () => {
    setStepRunning(true);
    setStepMode(true);
    setCurrentStep(0);

    try {
      // 1. Reset tree to clean state
      await api.resetTree();
      await onRefresh();
      setCurrentStep(1);
    } catch (e) {
      console.error(e);
    } finally {
      setStepRunning(false);
    }
  };

  const advanceStep = async (stepNum) => {
    if (stepNum < 1 || stepNum > 5) return;
    setStepRunning(true);
    try {
      if (stepNum === 1) {
        // Reset and show initial buffer
        await api.resetTree();
        await onRefresh();
      } else if (stepNum === 3) {
        // Insert 5, 10, 20 directly or manually
        await api.resetTree();
        // Insert first 3
        await api.insertKey(5);
        await api.insertKey(10);
        await api.insertKey(20);
        await api.flushBuffer();
        await onRefresh();
      } else if (stepNum >= 4) {
        // Insert the full 4 keys triggering split & root creation
        await api.resetTree();
        await api.insertKey(10);
        await api.insertKey(20);
        await api.insertKey(5);
        await api.insertKey(40); // 4th key flushes and splits
        await onRefresh();
      }
      setCurrentStep(stepNum);
    } finally {
      setStepRunning(false);
    }
  };

  const currentStepObj = executionSteps[currentStep - 1];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
            <Network className="w-5 h-5 text-cyan-400" />
            <span>Live Hybrid B+ Tree Topological Visualizer</span>
          </h2>
          <p className="mt-1 text-xs text-cyber-light">
            Dynamic, real-time node topology generated directly from memory pointers in the compiled C library.
          </p>
        </div>

        {/* Step-by-Step execution launcher */}
        <div className="flex items-center space-x-2">
          {!stepMode ? (
            <button
              onClick={startStepByStepDemo}
              disabled={stepRunning || loading}
              className="flex items-center space-x-2 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-cyan-950/40"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Step-by-Step Walkthrough [10, 20, 5, 40]</span>
            </button>
          ) : (
            <button
              onClick={() => { setStepMode(false); setCurrentStep(0); onRefresh(); }}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-cyber-dark border border-cyber-border text-cyber-light hover:text-cyan-400 text-xs font-mono"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Exit Walkthrough</span>
            </button>
          )}
        </div>
      </div>

      {/* Step-by-step controller widget */}
      {stepMode && (
        <div className="bg-gradient-to-r from-cyber-darker via-cyber-dark to-cyber-darker border border-cyan-500/50 rounded-xl p-5 shadow-xl glow-cyan animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-md bg-cyan-950 border border-cyan-800 text-cyan-400 text-xs font-mono font-bold">
                Step {currentStep} of 5
              </span>
              <h3 className="text-sm font-bold text-cyber-text">
                {currentStepObj?.title}
              </h3>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => advanceStep(currentStep - 1)}
                disabled={currentStep <= 1 || stepRunning}
                className="p-1.5 rounded-lg bg-cyber-darkest border border-cyber-border hover:border-cyan-500 text-cyber-light disabled:opacity-40"
                title="Previous Step"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => advanceStep(currentStep + 1)}
                disabled={currentStep >= 5 || stepRunning}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs disabled:opacity-40"
                title="Next Step"
              >
                <span>Next Step</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs text-cyber-light leading-relaxed">
            {currentStepObj?.description}
          </p>

          <div className="mt-3 p-3 rounded-lg bg-cyber-darkest/80 border border-cyber-border/70 flex items-start gap-2 text-xs font-mono">
            <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <span className="text-teal-300">{currentStepObj?.explanation}</span>
          </div>

          {/* ASCII Tree schema preview matching project prompt */}
          {currentStep >= 4 && (
            <div className="mt-3 p-3 rounded-lg bg-black/60 border border-cyber-border/60 text-center font-mono text-xs text-cyan-300">
              <pre className="inline-block text-left text-[11px] leading-tight">
{`             [20]         <-- New Root Node #3 (Copied up separator)
            /    \\
       [5, 10]  [20, 40]   <-- Leaf #1 -> Leaf #2 (Leaves keep all data)`}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Main Graph Component */}
      <BPlusTreeGraph
        treeData={treeState}
        highlightedNodeIds={currentStepObj ? currentStepObj.highlightedNodeIds : []}
        highlightedKeys={currentStepObj ? currentStepObj.highlightedKeys : []}
        stepDescription={currentStepObj ? currentStepObj.title : null}
      />

      {/* Detailed Architecture Notes & Rules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-xl bg-cyber-darker border border-cyber-border">
          <span className="font-bold text-cyan-400 font-mono block mb-1">
            Leaf Node Splitting (COPY UP):
          </span>
          <p className="text-cyber-muted leading-relaxed">
            When a leaf reaches 4 keys, it splits at midpoint 2. The left leaf keeps the lower keys, the right leaf receives the remainder, and the first key of the right leaf is <strong>COPIED UP</strong> into the parent. Leaf data is permanently retained.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-cyber-darker border border-cyber-border">
          <span className="font-bold text-teal-400 font-mono block mb-1">
            Internal Node Splitting (MOVE UP):
          </span>
          <p className="text-cyber-muted leading-relaxed">
            When an internal routing node overflows, the middle routing key <strong>MOVES UP</strong> to the parent (not copied), because internal nodes hold only branch dividers, not stored data records.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-cyber-darker border border-cyber-border">
          <span className="font-bold text-amber-400 font-mono block mb-1">
            Horizontal Leaf Chaining (next pointer):
          </span>
          <p className="text-cyber-muted leading-relaxed">
            Leaves form an intrusive singly-linked list via the <code className="text-cyan-300">next</code> pointer. This enables range queries to avoid traversing back up to parent nodes after finding the initial leaf.
          </p>
        </div>
      </div>
    </div>
  );
}
