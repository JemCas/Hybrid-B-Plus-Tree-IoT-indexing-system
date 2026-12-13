import React from 'react';
import {
  GraduationCap,
  Shield,
  Cpu,
  Layers,
  Network,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  HelpCircle,
  FileCode2,
  ExternalLink
} from 'lucide-react';
import PipelineDiagram from '../components/PipelineDiagram';

export default function AboutPage() {
  const vivaQuestions = [
    {
      q: "Q1. Why is an in-memory 4-key buffer beneficial for IoT time-series data?",
      a: "IoT telemetry arrives in high-frequency bursts. Writing each key directly to a disk-based B+ Tree triggers repeated node searches, random page reads, and expensive splitting cascades. By collecting 4 keys in RAM, sorting them in O(B log B) using qsort, and merging in order, the keys naturally target contiguous right-leaning leaves. This drastically reduces leaf re-reads and amortizes split costs."
    },
    {
      q: "Q2. What is the fundamental difference between a Leaf Split and an Internal Node Split?",
      a: "In a leaf split (split_leaf), leaves retain ALL data keys. The first key of the new right leaf is COPIED UP to the parent as a routing separator. In contrast, in an internal node split (split_internal), the middle key MOVES UP to the parent and is eliminated from the children, because internal nodes hold only routing separators, not raw data records."
    },
    {
      q: "Q3. What is the asymptotic time complexity of point search in this Hybrid B+ Tree?",
      a: "Point search (hybrid_search) first checks the 4-slot buffer in O(B) time. If absent, it descends the tree from the root in O(log_m n) time, where m=4. Because B=4 is a fixed compile-time constant, O(B) is O(1). Thus, the overall search time complexity is strictly O(log n)."
    },
    {
      q: "Q4. Why must range queries flush the insertion buffer before execution?",
      a: "B+ Tree range queries exploit the horizontal leaf-to-leaf 'next' linked list. If uncommitted keys remain in the buffer, they would be invisible to the leaf sweep. Flushing the buffer sorts and merges pending keys into their correct leaves first, guaranteeing that the range scan [low, high] returns a 100% complete, sorted result in O(log n + k) time."
    },
    {
      q: "Q5. How was the original interactive C program integrated with the web stack?",
      a: "The C program was refactored into a reusable shared library (hybrid_bplus_tree.dll) preserving 100% of the original algorithm, node structures, pointer math, and constants (ORDER=4, BUFFER_SIZE=4). Python's ctypes module loads the native DLL into memory, manages heap lifetimes, exports JSON topology, and exposes REST APIs to the React frontend."
    }
  ];

  return (
    <div className="space-y-6">
      {/* Student Profile Card */}
      <div className="bg-gradient-to-r from-cyber-darker via-cyber-dark to-cyber-darker border border-cyan-500/80 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center space-x-5">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-cyan-500 via-teal-500 to-emerald-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-cyan-500/20">
              <GraduationCap className="w-9 h-9" />
            </div>
            <div>
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest block font-bold">
                Academic Project Profile
              </span>
              <h2 className="text-2xl font-black text-cyber-text tracking-tight">
                Joyce Mathews
              </h2>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-cyber-light">
                <span>Register No: <strong className="text-teal-400">26MCY0021</strong></span>
                <span>•</span>
                <span>Programme: <strong className="text-cyan-300">M.Tech Cybersecurity</strong></span>
                <span>•</span>
                <span>Course: <strong className="text-amber-400">Data Structures & Algorithms</strong></span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end text-xs font-mono text-cyber-muted space-y-1">
            <span className="px-3 py-1 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-400 font-bold">
              Postgraduate Project
            </span>
            <span>Vellore Institute of Technology (VIT)</span>
          </div>
        </div>
      </div>

      {/* Project Overview & Problem Statement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-3">
          <h3 className="text-base font-bold text-cyber-text flex items-center gap-2">
            <Shield className="w-5 h-5 text-cyan-400" />
            <span>Problem Statement</span>
          </h3>
          <p className="text-xs text-cyber-light leading-relaxed">
            Internet of Things (IoT) sensors and industrial cyber-physical monitoring systems generate relentless, high-velocity streams of timestamped telemetry data. Conventional B+ Trees suffer severe performance bottlenecks under high-frequency unbuffered writes: every single key arrival triggers an immediate descent, cache misses, and localized splitting cascades on rightmost leaves.
          </p>
          <p className="text-xs text-cyber-muted leading-relaxed">
            In cybersecurity monitoring (e.g. SIEM log indexing, firewall packet streams), delayed or dropped indexing events compromise anomaly detection windows.
          </p>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-3">
          <h3 className="text-base font-bold text-cyber-text flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-teal-400" />
            <span>Proposed Hybrid Solution</span>
          </h3>
          <p className="text-xs text-cyber-light leading-relaxed">
            The <strong>Hybrid B+ Tree</strong> introduces a lightweight, in-memory 4-slot contiguous array buffer directly in front of an Order-4 B+ Tree. Keys accumulate in RAM at O(1) cost. Upon receiving the 4th key, the buffer is quickly sorted in O(B log B) via C standard <code className="text-cyan-300">qsort()</code> and merged into the tree in ascending order.
          </p>
          <p className="text-xs text-teal-400/90 font-mono text-xs leading-relaxed">
            Result: Upwards of 75% fewer tree descents, clustered contiguous page allocations, and preserved O(log n) search latency.
          </p>
        </div>
      </div>

      {/* Architecture Flow Pipeline */}
      <PipelineDiagram />

      {/* Technology Stack Grid */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-4">
        <h3 className="text-base font-bold text-cyber-text flex items-center gap-2">
          <FileCode2 className="w-5 h-5 text-cyan-400" />
          <span>Full-Stack System Architecture & Technology Stack</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-cyber-dark border border-cyan-900/60">
            <span className="font-bold text-cyan-300 font-mono block mb-1">C Engine Library</span>
            <p className="text-cyber-muted leading-relaxed">
              Native <code className="text-cyber-light">hybrid_bplus_tree.dll</code> compiled with GCC MinGW (O2 optimization). Implements all node allocations, copy-up leaf splits, and move-up internal splits.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-cyber-dark border border-teal-900/60">
            <span className="font-bold text-teal-300 font-mono block mb-1">Python ctypes Bridge</span>
            <p className="text-cyber-muted leading-relaxed">
              Zero-copy foreign function interface (FFI) invoking C pointers, structures, and memory handlers. Wraps session-isolated trees with thread safety locks.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-cyber-dark border border-amber-900/60">
            <span className="font-bold text-amber-300 font-mono block mb-1">FastAPI Backend</span>
            <p className="text-cyber-muted leading-relaxed">
              REST API endpoints for tree lifecycle, point search, range scans, benchmarks, and SQLite experiment metadata storage.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-cyber-dark border border-purple-900/60">
            <span className="font-bold text-purple-300 font-mono block mb-1">React + Vite + SVG</span>
            <p className="text-cyber-muted leading-relaxed">
              Tailwind-styled research UI with live SVG tree rendering, interactive pan/zoom, 5-step animation walkthrough, and Recharts performance graphing.
            </p>
          </div>
        </div>
      </div>

      {/* Viva Voce Defense Guide */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex items-center space-x-2">
          <HelpCircle className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-cyber-text">
            Postgraduate Viva Voce Defense Guide & Key Oral Questions
          </h3>
        </div>

        <div className="space-y-3">
          {vivaQuestions.map((vq, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-cyber-dark border border-cyber-border/70 text-xs space-y-2">
              <span className="font-bold text-cyan-300 font-mono block">
                {vq.q}
              </span>
              <p className="text-cyber-light leading-relaxed">
                {vq.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Limitations and Future Enhancements */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="p-5 rounded-xl bg-cyber-darker border border-cyber-border space-y-2">
          <div className="flex items-center space-x-2 text-amber-400 font-bold font-mono">
            <AlertTriangle className="w-4 h-4" />
            <span>Current Research Scope & Limitations</span>
          </div>
          <ul className="space-y-1.5 text-cyber-muted font-mono">
            <li>• Keys are 32-bit unique integers (representing timestamp epochs or device metrics).</li>
            <li>• Fixed buffer capacity B = 4 matching the core C specification.</li>
            <li>• In-memory storage with SQLite holding experiment configurations rather than node pages.</li>
            <li>• Node deletion / merging is intentionally excluded from the insertion-heavy research scope.</li>
          </ul>
        </div>

        <div className="p-5 rounded-xl bg-cyber-darker border border-cyber-border space-y-2">
          <div className="flex items-center space-x-2 text-teal-400 font-bold font-mono">
            <Sparkles className="w-4 h-4" />
            <span>Future Scope & Production Enhancements</span>
          </div>
          <ul className="space-y-1.5 text-cyber-muted font-mono">
            <li>• Support for composite tuples: (sensor_id, epoch_timestamp, payload_reading).</li>
            <li>• Write-Ahead Logging (WAL) for persistent crash recovery on power failure.</li>
            <li>• Dynamic adaptive buffer sizing based on real-time stream velocity.</li>
            <li>• Multi-threaded optimistic lock coupling (B-link trees) for concurrent ingestion.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
