import React, { useState, useRef, useMemo } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Move, Info, ShieldCheck, Layers } from 'lucide-react';

export default function BPlusTreeGraph({
  treeData,
  highlightedNodeIds = [],
  highlightedKeys = [],
  highlightedLeafLinks = [],
  stepDescription = null
}) {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  const nodes = treeData?.nodes ?? [];
  const rootId = treeData?.root_id;
  const height = treeData?.height ?? 1;

  // Compute hierarchical layout: level by level
  const layout = useMemo(() => {
    if (!nodes.length) return { nodePositions: {}, connections: [], leafLinks: [], width: 800, height: 400 };

    // Group nodes by level
    const levels = {};
    const nodeMap = {};
    nodes.forEach(n => {
      nodeMap[n.id] = n;
      const lvl = n.level || 0;
      if (!levels[lvl]) levels[lvl] = [];
      levels[lvl].push(n);
    });

    const levelHeights = 120;
    const nodeWidth = 140;
    const nodeHeight = 55;
    const horizontalGap = 40;

    const nodePositions = {};
    let maxLevelWidth = 0;

    // Calculate level positions
    const sortedLevels = Object.keys(levels).map(Number).sort((a, b) => a - b);
    sortedLevels.forEach(lvl => {
      const nodeList = levels[lvl];
      const levelWidth = nodeList.length * (nodeWidth + horizontalGap) - horizontalGap;
      if (levelWidth > maxLevelWidth) maxLevelWidth = levelWidth;
    });

    const totalWidth = Math.max(900, maxLevelWidth + 200);
    const totalHeight = Math.max(450, sortedLevels.length * levelHeights + 150);

    sortedLevels.forEach(lvl => {
      const nodeList = levels[lvl];
      const totalLevelWidth = nodeList.length * (nodeWidth + horizontalGap) - horizontalGap;
      const startX = (totalWidth - totalLevelWidth) / 2;
      const y = 60 + lvl * levelHeights;

      nodeList.forEach((n, idx) => {
        const x = startX + idx * (nodeWidth + horizontalGap);
        nodePositions[n.id] = { x, y, width: nodeWidth, height: nodeHeight, node: n };
      });
    });

    // Parent-child connections
    const connections = [];
    nodes.forEach(n => {
      if (!n.is_leaf && n.children_ids) {
        const parentPos = nodePositions[n.id];
        if (parentPos) {
          n.children_ids.forEach((childId, childIdx) => {
            const childPos = nodePositions[childId];
            if (childPos) {
              // Calculate specific key segment anchor on parent
              const numChildren = n.children_ids.length;
              const parentAnchorX = parentPos.x + ((childIdx + 0.5) / numChildren) * parentPos.width;
              connections.push({
                id: `${n.id}->${childId}`,
                x1: parentAnchorX,
                y1: parentPos.y + parentPos.height,
                x2: childPos.x + childPos.width / 2,
                y2: childPos.y,
                parentId: n.id,
                childId: childId
              });
            }
          });
        }
      }
    });

    // Linked-leaf connections (leaf next pointers)
    const leafLinks = [];
    nodes.filter(n => n.is_leaf).forEach(leaf => {
      if (leaf.next_id && nodePositions[leaf.next_id]) {
        const src = nodePositions[leaf.id];
        const dst = nodePositions[leaf.next_id];
        leafLinks.push({
          id: `leaf-link-${leaf.id}->${leaf.next_id}`,
          x1: src.x + src.width,
          y1: src.y + src.height / 2,
          x2: dst.x,
          y2: dst.y + dst.height / 2,
          srcId: leaf.id,
          dstId: leaf.next_id
        });
      }
    });

    return { nodePositions, connections, leafLinks, width: totalWidth, height: totalHeight };
  }, [nodes]);

  // Pan and drag handlers
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  const resetView = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="bg-cyber-darker border border-cyber-border rounded-xl shadow-xl overflow-hidden flex flex-col h-[580px] relative">
      {/* Top Toolbar */}
      <div className="px-4 py-2.5 bg-cyber-dark/90 border-b border-cyber-border flex items-center justify-between text-xs z-10">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-semibold text-cyber-text">Interactive Live B+ Tree Topology</span>
          </div>
          <span className="text-cyber-muted font-mono hidden sm:inline">
            (Height: {height} • Nodes: {nodes.length} • Root: Node #{rootId ?? 1})
          </span>
        </div>

        {/* Zoom & Pan Controls */}
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => setScale(s => Math.min(s + 0.15, 2.2))}
            className="p-1.5 rounded-lg bg-cyber-darker border border-cyber-border hover:border-cyan-500 text-cyber-light hover:text-cyan-400"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScale(s => Math.max(s - 0.15, 0.4))}
            className="p-1.5 rounded-lg bg-cyber-darker border border-cyber-border hover:border-cyan-500 text-cyber-light hover:text-cyan-400"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={resetView}
            className="flex items-center space-x-1 px-2 py-1.5 rounded-lg bg-cyber-darker border border-cyber-border hover:border-cyan-500 text-cyber-light hover:text-cyan-400"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="text-[11px] font-mono">Reset</span>
          </button>
        </div>
      </div>

      {/* Step description banner if active */}
      {stepDescription && (
        <div className="px-4 py-2 bg-gradient-to-r from-cyan-950/90 to-teal-950/90 border-b border-cyan-800 text-xs font-mono text-cyan-300 flex items-center gap-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{stepDescription}</span>
        </div>
      )}

      {/* Legend overlay */}
      <div className="absolute bottom-3 left-3 z-10 bg-cyber-darkest/90 backdrop-blur border border-cyber-border rounded-lg p-2.5 text-[11px] font-mono space-y-1.5 pointer-events-none shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm border border-cyan-400 bg-cyan-950/80" />
          <span className="text-cyan-300">Internal Routing Node (Moves Up)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm border border-teal-400 bg-teal-950/80" />
          <span className="text-teal-300">Leaf Node (Copies Up, Linked)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 border-t-2 border-dashed border-teal-400" />
          <span className="text-teal-400">Horizontal Leaf Link (next)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm border border-amber-400 bg-amber-950" />
          <span className="text-amber-300">Active Search / Target Node</span>
        </div>
      </div>

      {/* Main Interactive Canvas */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="flex-1 w-full h-full cursor-grab active:cursor-grabbing overflow-hidden bg-cyber-darkest select-none relative"
      >
        <svg
          width="100%"
          height="100%"
          className="w-full h-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.15s ease-out'
          }}
        >
          <defs>
            {/* Arrow marker for leaf-to-leaf links */}
            <marker
              id="leaf-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#14b8a6" />
            </marker>

            {/* Glowing marker for active path */}
            <marker
              id="active-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#06b6d4" />
            </marker>
          </defs>

          {/* Level guidelines */}
          {Array.from({ length: height }).map((_, idx) => (
            <g key={`level-guideline-${idx}`}>
              <line
                x1={20}
                y1={85 + idx * 120}
                x2={layout.width - 20}
                y2={85 + idx * 120}
                stroke="#1e293b"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={30}
                y={75 + idx * 120}
                fill="#475569"
                fontSize="11"
                fontFamily="Fira Code, monospace"
              >
                Level {idx} {idx === 0 ? '(Root)' : idx === height - 1 ? '(Leaves)' : '(Internal)'}
              </text>
            </g>
          ))}

          {/* Parent-to-Child Branches */}
          {layout.connections.map((conn) => {
            const isConnActive =
              highlightedNodeIds.includes(conn.parentId) &&
              highlightedNodeIds.includes(conn.childId);

            // Smooth cubic bezier curve
            const midY = (conn.y1 + conn.y2) / 2;
            const pathData = `M ${conn.x1} ${conn.y1} C ${conn.x1} ${midY}, ${conn.x2} ${midY}, ${conn.x2} ${conn.y2}`;

            return (
              <path
                key={conn.id}
                d={pathData}
                fill="none"
                stroke={isConnActive ? '#06b6d4' : '#334155'}
                strokeWidth={isConnActive ? 3 : 1.5}
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            );
          })}

          {/* Leaf-to-Leaf Linked Connections (next pointers) */}
          {layout.leafLinks.map((link) => {
            const isHighlighted = highlightedLeafLinks.includes(link.srcId);
            return (
              <path
                key={link.id}
                d={`M ${link.x1} ${link.y1} L ${link.x2} ${link.y2}`}
                fill="none"
                stroke={isHighlighted ? '#f59e0b' : '#14b8a6'}
                strokeWidth={isHighlighted ? 2.5 : 1.8}
                strokeDasharray={isHighlighted ? 'none' : '4 3'}
                markerEnd="url(#leaf-arrow)"
                className="transition-all duration-300"
              />
            );
          })}

          {/* Tree Nodes */}
          {Object.entries(layout.nodePositions).map(([nodeIdStr, pos]) => {
            const node = pos.node;
            const isRoot = node.id === rootId;
            const isLeaf = node.is_leaf;
            const isHighlighted = highlightedNodeIds.includes(node.id);

            // Styling based on node type and active states
            const rectFill = isHighlighted
              ? '#1e293b'
              : isLeaf
              ? '#0a1d24'
              : isRoot
              ? '#0e1f38'
              : '#0f172a';

            const strokeColor = isHighlighted
              ? '#38bdf8'
              : isLeaf
              ? '#0d9488'
              : isRoot
              ? '#0284c7'
              : '#475569';

            const strokeWidth = isHighlighted ? 2.5 : isRoot ? 2 : 1.5;

            // Slots calculation for keys (Order 4 -> max 3 keys)
            const maxSlots = 3;
            const slotWidth = (pos.width - 8) / maxSlots;

            return (
              <g
                key={`node-${node.id}`}
                transform={`translate(${pos.x}, ${pos.y})`}
                className="node-shadow transition-all duration-200"
              >
                {/* Node Box Outer Container */}
                <rect
                  x="0"
                  y="0"
                  width={pos.width}
                  height={pos.height}
                  rx="8"
                  ry="8"
                  fill={rectFill}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                />

                {/* Node header bar */}
                <rect
                  x="0"
                  y="0"
                  width={pos.width}
                  height="16"
                  rx="6"
                  ry="6"
                  fill={isLeaf ? '#134e4a' : isRoot ? '#0369a1' : '#1e293b'}
                />

                {/* Node Label */}
                <text
                  x="6"
                  y="12"
                  fill="#f8fafc"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {isLeaf ? `Leaf #${node.id}` : isRoot ? `Root #${node.id}` : `Node #${node.id}`}
                </text>

                <text
                  x={pos.width - 6}
                  y="12"
                  textAnchor="end"
                  fill={isLeaf ? '#5eead4' : '#7dd3fc'}
                  fontSize="8.5"
                  fontFamily="Fira Code, monospace"
                >
                  {node.num_keys}/3 keys
                </text>

                {/* Key slots inside the node */}
                {Array.from({ length: maxSlots }).map((_, slotIdx) => {
                  const keyVal = slotIdx < node.num_keys ? node.keys[slotIdx] : null;
                  const isKeyHighlighted = keyVal !== null && highlightedKeys.includes(keyVal);
                  const slotX = 4 + slotIdx * slotWidth;
                  const slotY = 20;

                  return (
                    <g key={`slot-${node.id}-${slotIdx}`}>
                      <rect
                        x={slotX}
                        y={slotY}
                        width={slotWidth - 2}
                        height={pos.height - 24}
                        rx="4"
                        ry="4"
                        fill={
                          isKeyHighlighted
                            ? '#0284c7'
                            : keyVal !== null
                            ? '#131e36'
                            : '#090d16'
                        }
                        stroke={isKeyHighlighted ? '#38bdf8' : '#1e293b'}
                        strokeWidth="1"
                      />

                      {keyVal !== null ? (
                        <text
                          x={slotX + (slotWidth - 2) / 2}
                          y={slotY + (pos.height - 24) / 2 + 4}
                          textAnchor="middle"
                          fill={isKeyHighlighted ? '#ffffff' : '#f1f5f9'}
                          fontSize="11.5"
                          fontWeight="bold"
                          fontFamily="Fira Code, monospace"
                        >
                          {keyVal}
                        </text>
                      ) : (
                        <text
                          x={slotX + (slotWidth - 2) / 2}
                          y={slotY + (pos.height - 24) / 2 + 3}
                          textAnchor="middle"
                          fill="#334155"
                          fontSize="9"
                          fontFamily="Fira Code, monospace"
                        >
                          -
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Leaf horizontal link pointer indicator */}
                {isLeaf && (
                  <circle
                    cx={pos.width}
                    cy={pos.height / 2}
                    r="3.5"
                    fill="#14b8a6"
                    stroke="#0a0f1d"
                    strokeWidth="1"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
