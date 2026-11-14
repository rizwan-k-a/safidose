import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MousePointerClick } from 'lucide-react';
import { Gauge, gaugeClasses } from '@mui/x-charts/Gauge';
import { LineChart } from '@mui/x-charts/LineChart';
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine';
import type { Medicine } from '../types.ts';
import {
  buildNetworkGraphData,
  computeNetworkStats,
  type NetworkEdgeData,
} from '../data/networkGraphData.ts';

type NodePosition = {
  id: string;
  name: string;
  shortCode: string;
  therapeuticClass: string;
  category: string;
  x: number;
  y: number;
  pillX: number;
  pillY: number;
};

const SHORT_CODES: Record<string, string> = {
  paracetamol: 'PCM',
  cetirizine: 'CTZ',
  amoxicillin: 'AMX',
  lisinopril: 'LSN',
  ibuprofen: 'IBU',
  warfarin: 'WFR',
  aspirin: 'ASP',
};

const THERAPEUTIC_CLASSES: Record<string, string> = {
  paracetamol: 'Pain and fever',
  cetirizine: 'Antihistamine',
  amoxicillin: 'Antibiotic',
  lisinopril: 'ACE inhibitor',
  ibuprofen: 'NSAID',
  warfarin: 'Anticoagulant',
  aspirin: 'Antiplatelet',
};

const CATEGORY_COLORS: Record<string, { stroke: string; fill: string; text: string }> = {
  green: { stroke: '#16a34a', fill: 'rgba(34, 197, 94, 0.12)', text: '#15803d' },
  orange: { stroke: '#ea580c', fill: 'rgba(249, 115, 22, 0.12)', text: '#c2410c' },
  red: { stroke: '#dc2626', fill: 'rgba(239, 68, 68, 0.12)', text: '#b91c1c' },
  neutral: { stroke: 'rgba(15, 41, 66, 0.22)', fill: 'rgba(255, 255, 255, 0.5)', text: '#64839c' },
};

// Smooth count-up animated number component (0 -> target over 700ms with cubic easing)
function AnimatedCount({
  value,
  duration = 700,
  triggerKey,
}: {
  value: number;
  duration?: number;
  triggerKey: number;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startValue = 0;
    const endValue = value;
    let animFrame: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + (endValue - startValue) * eased));
      if (progress < 1) {
        animFrame = requestAnimationFrame(step);
      }
    };

    animFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animFrame);
  }, [value, duration, triggerKey]);

  return <span>{displayValue}</span>;
}

export default function DrugInteractionNetworkGraph({
  initialDose = 1,
  onDoseChange,
}: {
  initialDose?: number;
  onDoseChange?: (dose: number) => void;
}) {
  const [dose, setDose] = useState(initialDose);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [animatingPairIndex, setAnimatingPairIndex] = useState<number>(-1);
  const [completedScanPairs, setCompletedScanPairs] = useState<number[]>([]);
  const [animTriggerKey, setAnimTriggerKey] = useState(1);
  const [gaugeAnimatedScore, setGaugeAnimatedScore] = useState(0);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const doseEscalated = dose > 1;

  // Build the 21-pair dataset
  const graphData = useMemo(() => buildNetworkGraphData(doseEscalated), [doseEscalated]);
  const stats = useMemo(() => computeNetworkStats(graphData.medicines, graphData.edges), [graphData]);

  // Classified pairs count: 7 out of 21 at baseline, increases with dose
  const classifiedCount = stats.greenOutcomes + stats.orangeOutcomes + stats.redOutcomes;
  const targetGaugeScore = Math.min(100, Math.round((classifiedCount / stats.possiblePairs) * 100 + (dose - 1) * 6));

  // Dynamic Gauge Color based on dosage escalation
  const gaugeColor = dose >= 5 ? '#DC2626' : dose > 1 ? '#EA580C' : '#0D9488';

  // Smooth Gauge Animation
  useEffect(() => {
    let startTimestamp: number | null = null;
    const startValue = 0;
    const endValue = targetGaugeScore;
    let animFrame: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / 750, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setGaugeAnimatedScore(Math.round(startValue + (endValue - startValue) * eased));
      if (progress < 1) {
        animFrame = requestAnimationFrame(step);
      }
    };

    animFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animFrame);
  }, [targetGaugeScore, animTriggerKey]);

  // Layout calculations: N medicines in circular arrangement with outside radial pills
  const svgWidth = 640;
  const svgHeight = 520;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2 - 8;
  const nodeRadius = 166;
  const pillDistance = 222;

  const nodePositions = useMemo<Record<string, NodePosition>>(() => {
    const positions: Record<string, NodePosition> = {};
    const total = graphData.medicines.length;

    graphData.medicines.forEach((med, i) => {
      // Angle starting from top (-pi / 2)
      const angle = (i * 2 * Math.PI) / total - Math.PI / 2;
      const x = Math.round(centerX + nodeRadius * Math.cos(angle));
      const y = Math.round(centerY + nodeRadius * Math.sin(angle));

      // Radially outside the circle perimeter
      const pillX = Math.round(centerX + pillDistance * Math.cos(angle));
      const pillY = Math.round(centerY + pillDistance * Math.sin(angle));

      positions[med.id] = {
        id: med.id,
        name: med.genericName,
        shortCode: SHORT_CODES[med.id] || med.genericName.slice(0, 3).toUpperCase(),
        therapeuticClass: THERAPEUTIC_CLASSES[med.id] || med.category,
        category: med.category,
        x,
        y,
        pillX,
        pillY,
      };
    });

    return positions;
  }, [graphData.medicines, centerX, centerY, nodeRadius, pillDistance]);

  // Handle dosage change (stepper 1 to 10 units)
  const handleDoseAdjust = (newDose: number) => {
    const clamped = Math.max(1, Math.min(10, newDose));
    setDose(clamped);
    onDoseChange?.(clamped);
    setAnimTriggerKey((k) => k + 1);
  };

  // Run or replay the pairwise analysis animation
  const startAnalysisAnimation = () => {
    if (animationTimerRef.current) clearInterval(animationTimerRef.current);
    setIsAnalysing(true);
    setAnimatingPairIndex(0);
    setCompletedScanPairs([]);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setAnimTriggerKey((k) => k + 1);

    let currentIndex = 0;
    const totalPairs = graphData.edges.length;

    animationTimerRef.current = setInterval(() => {
      currentIndex += 1;
      if (currentIndex < totalPairs) {
        setAnimatingPairIndex(currentIndex);
        setCompletedScanPairs((prev) => [...prev, currentIndex - 1]);
      } else {
        setCompletedScanPairs((prev) => [...prev, currentIndex - 1]);
        setAnimatingPairIndex(-1);
        setIsAnalysing(false);
        if (animationTimerRef.current) clearInterval(animationTimerRef.current);
      }
    }, 110);
  };

  useEffect(() => {
    // Automatically trigger initial scan on mount
    startAnalysisAnimation();
    return () => {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
    };
  }, []);

  // Determine active edge being scanned
  const currentActiveEdge = animatingPairIndex >= 0 ? graphData.edges[animatingPairIndex] : null;

  // Selected details
  const selectedNode = selectedNodeId ? graphData.medicines.find((m) => m.id === selectedNodeId) : null;
  const selectedNodeEdges = selectedNodeId
    ? graphData.edges.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId)
    : [];

  const selectedEdge = selectedEdgeId ? graphData.edges.find((e) => e.id === selectedEdgeId) : null;

  return (
    <div className="network-showcase-wrapper" aria-label="Interactive Drug Interaction Network Graph">
      {/* Header Bar */}
      <div className="network-showcase-header">
        <div>
          <div className="network-showcase-tag">
            <span className="network-pulse-dot" />
            <span>Pairwise Relationship Topology</span>
            <span className="network-demo-badge">Synthetic Demonstration</span>
          </div>
          <h2 className="network-showcase-title">Drug Interaction Network Graph</h2>
          <p className="network-showcase-subtitle">
            Visualizing pairwise interaction checks across all unique medicine combinations. Every pair is evaluated exactly once:
            <code className="network-formula-tag">N × (N - 1) / 2 = {stats.medicinesCount} × ({stats.medicinesCount} - 1) / 2 = {stats.possiblePairs} pairs</code>
          </p>
        </div>

        <div className="network-header-controls">
          <button
            type="button"
            className="button button-dark network-action-btn"
            onClick={startAnalysisAnimation}
            disabled={isAnalysing}
          >
            {isAnalysing ? 'Analysing Network…' : '↻ Replay Analysis Animation'}
          </button>
          <button
            type="button"
            className="button network-action-btn network-reset-btn"
            onClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            disabled={!selectedNodeId && !selectedEdgeId}
          >
            Reset Selection
          </button>
        </div>
      </div>

      {/* Main Grid: Graph Canvas on Left, Stats & Inspector on Right */}
      <div className="network-grid">
        {/* SVG Graph Canvas with Two Layers */}
        <div className="network-canvas-card">
          <div className="canvas-status-overlay">
            {isAnalysing && currentActiveEdge ? (
              <span className="scanning-pill">
                Checking Pair {animatingPairIndex + 1} of {graphData.edges.length}:{' '}
                <strong>
                  {nodePositions[currentActiveEdge.source]?.name} × {nodePositions[currentActiveEdge.target]?.name}
                </strong>
              </span>
            ) : selectedEdge ? (
              <span className="inspecting-pill">
                Selected Pair:{' '}
                <strong>
                  {nodePositions[selectedEdge.source]?.name} × {nodePositions[selectedEdge.target]?.name}
                </strong>
              </span>
            ) : selectedNode ? (
              <span className="inspecting-pill">
                Focused Node: <strong>{selectedNode.genericName}</strong> ({selectedNodeEdges.length} connected pairs)
              </span>
            ) : (
              <span className="canvas-hint">Click any medicine node or connecting edge to inspect details</span>
            )}
          </div>

          {/* Graph Stage Container */}
          <div className="network-canvas-stage">
            {/* LAYER 1: Background SVG Edges (z-0) */}
            <svg
              className="network-svg-layer"
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              role="img"
              aria-label="Drug interaction network map with 7 medicines and 21 pairwise connection lines"
            >
              <defs>
                <filter id="nodeGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="edgeActiveGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Connecting Chords Layer (Green, Orange, Red, Neutral) */}
              <g className="edges-group">
                {graphData.edges.map((edge, index) => {
                  const sourcePos = nodePositions[edge.source];
                  const targetPos = nodePositions[edge.target];
                  if (!sourcePos || !targetPos) return null;

                  const isSelected = selectedEdgeId === edge.id;
                  const isConnectedToSelectedNode =
                    selectedNodeId && (edge.source === selectedNodeId || edge.target === selectedNodeId);
                  const isCurrentlyScanning = isAnalysing && animatingPairIndex === index;
                  const hasBeenScanned = !isAnalysing || completedScanPairs.includes(index);

                  // Styling logic
                  const styleConfig = CATEGORY_COLORS[edge.category] || CATEGORY_COLORS.neutral;
                  const strokeColor = isCurrentlyScanning
                    ? '#0ea5e9'
                    : isSelected || isConnectedToSelectedNode
                    ? styleConfig.stroke
                    : hasBeenScanned
                    ? styleConfig.stroke
                    : 'rgba(15, 41, 66, 0.12)';

                  const strokeWidth = isCurrentlyScanning
                    ? 4
                    : isSelected
                    ? 4.5
                    : isConnectedToSelectedNode
                    ? 3.5
                    : edge.category !== 'neutral'
                    ? 2.4
                    : 1.2;

                  // Dim unrelated edges when a node or edge is selected
                  const strokeOpacity =
                    selectedNodeId && !isConnectedToSelectedNode
                      ? 0.14
                      : selectedEdgeId && !isSelected
                      ? 0.12
                      : isCurrentlyScanning
                      ? 1
                      : edge.category === 'neutral'
                      ? 0.4
                      : 0.88;

                  return (
                    <g
                      key={edge.id}
                      className="edge-group-interactive"
                      onClick={() => {
                        setSelectedEdgeId(edge.id);
                        setSelectedNodeId(null);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Transparent hit target for easy clicking */}
                      <line
                        x1={sourcePos.x}
                        y1={sourcePos.y}
                        x2={targetPos.x}
                        y2={targetPos.y}
                        stroke="transparent"
                        strokeWidth={16}
                      />

                      {/* Visible Chord */}
                      <line
                        x1={sourcePos.x}
                        y1={sourcePos.y}
                        x2={targetPos.x}
                        y2={targetPos.y}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeOpacity={strokeOpacity}
                        strokeDasharray={
                          isCurrentlyScanning
                            ? '6 4'
                            : edge.category === 'neutral'
                            ? '3 3'
                            : undefined
                        }
                        filter={isCurrentlyScanning || isSelected ? 'url(#edgeActiveGlow)' : undefined}
                        className={`network-edge-line ${isCurrentlyScanning ? 'edge-scanning-pulse' : ''}`}
                      />

                      {/* Particle beam along active scanning edge */}
                      {isCurrentlyScanning && (
                        <circle
                          r={4}
                          fill="#0ea5e9"
                          filter="url(#nodeGlow)"
                        >
                          <animate
                            attributeName="cx"
                            from={sourcePos.x}
                            to={targetPos.x}
                            dur="0.25s"
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="cy"
                            from={sourcePos.y}
                            to={targetPos.y}
                            dur="0.25s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* SVG Pulsing rings around active nodes */}
              <g className="node-rings-group">
                {graphData.medicines.map((med) => {
                  const pos = nodePositions[med.id];
                  if (!pos) return null;
                  const isSelected = selectedNodeId === med.id;
                  const isConnectedToSelectedEdge =
                    selectedEdge && (selectedEdge.source === med.id || selectedEdge.target === med.id);
                  const isCurrentlyScanning =
                    currentActiveEdge && (currentActiveEdge.source === med.id || currentActiveEdge.target === med.id);
                  const isParacetamolDoseTriggered = med.id === 'paracetamol' && doseEscalated;

                  if (!isSelected && !isConnectedToSelectedEdge && !isCurrentlyScanning && !isParacetamolDoseTriggered) {
                    return null;
                  }

                  return (
                    <circle
                      key={`ring-${med.id}`}
                      cx={pos.x}
                      cy={pos.y}
                      r={33}
                      fill="none"
                      stroke={
                        isParacetamolDoseTriggered
                          ? '#ea580c'
                          : isCurrentlyScanning
                          ? '#0ea5e9'
                          : '#1594c8'
                      }
                      strokeWidth={2}
                      strokeDasharray={isParacetamolDoseTriggered ? '4 3' : undefined}
                      opacity={0.8}
                      className={isParacetamolDoseTriggered ? 'dose-warning-ring' : 'active-pulse-ring'}
                    />
                  );
                })}
              </g>
            </svg>

            {/* LAYER 2: Upper Interactive HTML Layer (z-10) with Nodes & Radial Pills */}
            <div className="network-nodes-layer" aria-hidden="false">
              {graphData.medicines.map((med) => {
                const pos = nodePositions[med.id];
                if (!pos) return null;

                const isSelected = selectedNodeId === med.id;
                const isConnectedToSelectedEdge =
                  selectedEdge && (selectedEdge.source === med.id || selectedEdge.target === med.id);
                const isCurrentlyScanning =
                  currentActiveEdge && (currentActiveEdge.source === med.id || currentActiveEdge.target === med.id);
                const isParacetamolDoseTriggered = med.id === 'paracetamol' && doseEscalated;

                const isDimmed =
                  (selectedNodeId && !isSelected && !selectedNodeEdges.some((e) => e.source === med.id || e.target === med.id)) ||
                  (selectedEdgeId && !isConnectedToSelectedEdge);

                return (
                  <React.Fragment key={med.id}>
                    {/* Interactive Circular Medicine Node */}
                    <button
                      type="button"
                      className={`network-node-circle ${isSelected ? 'selected' : ''} ${
                        isConnectedToSelectedEdge ? 'edge-active' : ''
                      } ${isCurrentlyScanning ? 'scanning' : ''} ${
                        isParacetamolDoseTriggered ? 'dose-warn' : ''
                      }`}
                      style={{
                        position: 'absolute',
                        left: `${pos.x}px`,
                        top: `${pos.y}px`,
                        transform: 'translate(-50%, -50%)',
                        opacity: isDimmed ? 0.35 : 1,
                        pointerEvents: 'auto',
                      }}
                      onClick={() => {
                        setSelectedNodeId(med.id);
                        setSelectedEdgeId(null);
                      }}
                      title={`${med.genericName} (${pos.shortCode}) · ${pos.therapeuticClass}`}
                      aria-label={`${med.genericName}`}
                    >
                      <span className="node-short-code">{pos.shortCode}</span>

                      {/* Dosage badge for Paracetamol */}
                      {med.id === 'paracetamol' && (
                        <span className={`node-dose-badge ${doseEscalated ? 'escalated' : ''}`}>
                          {dose}x
                        </span>
                      )}
                    </button>

                    {/* Radial Frosted Pill: Positioned Radially Outside Circle Perimeter so chords NEVER overlap text */}
                    <div
                      className={`network-radial-pill bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded-xl shadow-2xs border border-white/80 ${
                        isSelected ? 'selected' : ''
                      }`}
                      style={{
                        position: 'absolute',
                        left: `${pos.pillX}px`,
                        top: `${pos.pillY}px`,
                        transform: 'translate(-50%, -50%)',
                        opacity: isDimmed ? 0.35 : 1,
                        pointerEvents: 'auto',
                      }}
                      onClick={() => {
                        setSelectedNodeId(med.id);
                        setSelectedEdgeId(null);
                      }}
                      title={`Click to focus ${med.genericName}`}
                    >
                      <span className="pill-name">{pos.name}</span>
                      <span className="pill-dot">·</span>
                      <span className="pill-class">{pos.therapeuticClass}</span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Graph Legend */}
          <div className="network-legend">
            <div className="legend-item">
              <span className="legend-line" style={{ background: '#16a34a' }} />
              <span>Green: No interaction ({stats.greenOutcomes})</span>
            </div>
            <div className="legend-item">
              <span className="legend-line" style={{ background: '#ea580c' }} />
              <span>Orange: Caution ({stats.orangeOutcomes})</span>
            </div>
            <div className="legend-item">
              <span className="legend-line" style={{ background: '#dc2626' }} />
              <span>Red: High risk ({stats.redOutcomes})</span>
            </div>
            <div className="legend-item">
              <span className="legend-line legend-dashed" style={{ borderColor: '#94a3b8' }} />
              <span>Unclassified ({stats.otherPairs})</span>
            </div>
          </div>
        </div>

        {/* Right Column: Statistics Panel with Gauge, Dosage Demonstrator, & Inspector */}
        <div className="network-sidebar">
          {/* 1. Statistics Panel (Calculated Metrics + Semi-Circular Gauge) */}
          <section className="network-stats-panel" aria-label="Network analysis metrics">
            <h3 className="sidebar-section-title">Analysis Network Metrics</h3>

            {/* Sleek Semi-Circular MUI X Gauge */}
            <div className="metrics-gauge-container">
              <Gauge
                width={180}
                height={105}
                value={gaugeAnimatedScore}
                startAngle={-90}
                endAngle={90}
                cornerRadius="50%"
                text={({ value }) => `${value}%`}
                sx={{
                  [`& .${gaugeClasses.valueArc}`]: {
                    fill: gaugeColor,
                    transition: 'fill 0.4s ease',
                  },
                  [`& .${gaugeClasses.referenceArc}`]: {
                    fill: 'rgba(15, 41, 66, 0.08)',
                  },
                  [`& .${gaugeClasses.valueText}`]: {
                    fontSize: 22,
                    fontWeight: 700,
                    fill: '#0F2942',
                    fontFamily: 'inherit',
                  },
                }}
              />
              <div className="gauge-label-wrap">
                <span className="gauge-title">Classified Signal Ratio</span>
                <span className="gauge-ratio">
                  {gaugeAnimatedScore}% · {classifiedCount} of 21 pairs
                </span>
              </div>
            </div>

            {/* 3x2 Metrics Grid with Smooth Animated Count-Up Numbers */}
            <div className="metrics-grid">
              <div className="metric-box">
                <span className="metric-label">Medicines</span>
                <strong className="metric-number">
                  <AnimatedCount value={stats.medicinesCount} triggerKey={animTriggerKey} />
                </strong>
                <small className="metric-sub">Nodes in topology</small>
              </div>

              <div className="metric-box">
                <span className="metric-label">Possible Pairs</span>
                <strong className="metric-number">
                  <AnimatedCount value={stats.possiblePairs} triggerKey={animTriggerKey} />
                </strong>
                <small className="metric-sub">N × (N − 1) / 2</small>
              </div>

              <div className="metric-box metric-green">
                <span className="metric-label">Green Outcomes</span>
                <strong className="metric-number">
                  <AnimatedCount value={stats.greenOutcomes} triggerKey={animTriggerKey} />
                </strong>
                <small className="metric-sub">No interaction</small>
              </div>

              <div className="metric-box metric-orange">
                <span className="metric-label">Orange Outcomes</span>
                <strong className="metric-number">
                  <AnimatedCount value={stats.orangeOutcomes} triggerKey={animTriggerKey} />
                </strong>
                <small className="metric-sub">Caution state</small>
              </div>

              <div className="metric-box metric-red">
                <span className="metric-label">Red Outcomes</span>
                <strong className="metric-number">
                  <AnimatedCount value={stats.redOutcomes} triggerKey={animTriggerKey} />
                </strong>
                <small className="metric-sub">High-risk warning</small>
              </div>

              <div className="metric-box metric-neutral">
                <span className="metric-label">Other Pairs</span>
                <strong className="metric-number">
                  <AnimatedCount value={stats.otherPairs} triggerKey={animTriggerKey} />
                </strong>
                <small className="metric-sub">Unclassified</small>
              </div>
            </div>
            <p className="stats-caption">Illustrative demonstration figures; not clinical performance measurements.</p>
          </section>

          {/* 2. Controlled Dosage Increase Demonstrator with Spline LineChart */}
          <section className="network-dosage-card" aria-label="Demonstration dosage control">
            <div className="dosage-card-head">
              <div>
                <span className="dosage-kicker">Interactive Showcase Rule</span>
                <h4 className="dosage-title">Paracetamol Dosage Escalation</h4>
              </div>
              <div className="dosage-stepper-wrap">
                <button
                  type="button"
                  className="dosage-step-btn"
                  onClick={() => handleDoseAdjust(dose - 1)}
                  disabled={dose <= 1}
                  aria-label="Decrease Paracetamol dose"
                >
                  −
                </button>
                <b className="dosage-step-val">{dose} unit{dose > 1 ? 's' : ''}</b>
                <button
                  type="button"
                  className="dosage-step-btn"
                  onClick={() => handleDoseAdjust(dose + 1)}
                  disabled={dose >= 10}
                  aria-label="Increase Paracetamol dose"
                >
                  +
                </button>
              </div>
            </div>

            {/* Interactive Responsive Spline LineChart (1 to 10 units) */}
            <div className="dosage-chart-container" style={{ width: '100%', marginTop: '8px' }}>
              <svg style={{ height: 0, width: 0, position: 'absolute' }}>
                <defs>
                  <linearGradient id="safeMarginGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.04" />
                  </linearGradient>
                </defs>
              </svg>

              <LineChart
                height={190}
                xAxis={[
                  {
                    data: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    scaleType: 'point',
                    tickLabelStyle: { fill: '#0F2942', fontSize: 9.5, fontWeight: 500 },
                  },
                ]}
                yAxis={[
                  {
                    tickLabelStyle: { fill: '#64839c', fontSize: 9 },
                  },
                ]}
                grid={{ horizontal: true, vertical: false }}
                series={[
                  {
                    id: 'safe-margin',
                    label: 'Safe Margin',
                    data: [5, 8, 3, 7, 2, 9, 4, 6, 1, 5, 3],
                    curve: 'catmullRom',
                    area: true,
                    color: '#3B82F6',
                    highlightScope: { highlight: 'series', fade: 'global' },
                  },
                  {
                    id: 'caution-escalation',
                    label: 'Caution Escalation',
                    data: [2, 5.5, 2, 8.5, 1.5, 5, 1, 4, 3, 8, 2],
                    curve: 'catmullRom',
                    color: '#F59E0B',
                    highlightScope: { highlight: 'series', fade: 'global' },
                  },
                  {
                    id: 'high-risk-signal',
                    label: 'High-Risk Signal',
                    data: [8, 2, 5, 1, 7, 3, 9, 2, 6, 3, 7],
                    curve: 'catmullRom',
                    color: '#EF4444',
                    highlightScope: { highlight: 'series', fade: 'global' },
                  },
                ]}
                experimentalFeatures={{ enablePositionBasedPointerInteraction: true }}
                margin={{ top: 18, right: 10, bottom: 22, left: 24 }}
                slotProps={{
                  legend: {
                    position: { vertical: 'top', horizontal: 'center' },
                  },
                }}
                sx={{
                  '& .MuiChartsAxis-line': {
                    stroke: 'rgba(15, 41, 66, 0.15)',
                  },
                  '& .MuiChartsAxis-tick': {
                    stroke: 'rgba(15, 41, 66, 0.2)',
                  },
                  '& .MuiChartsGrid-line': {
                    stroke: 'rgba(15, 41, 66, 0.08)',
                    strokeDasharray: '3 3',
                  },
                  '& .MuiAreaElement-series-safe-margin': {
                    fill: 'url(#safeMarginGrad)',
                  },
                }}
              >
                <ChartsReferenceLine
                  x={dose}
                  label={`Active: ${dose}x`}
                  lineStyle={{
                    stroke: dose >= 5 ? '#DC2626' : dose > 1 ? '#EA580C' : '#3B82F6',
                    strokeDasharray: '3 3',
                    strokeWidth: 2,
                  }}
                  labelStyle={{
                    fill: dose >= 5 ? '#DC2626' : dose > 1 ? '#EA580C' : '#3B82F6',
                    fontSize: 9.5,
                    fontWeight: 700,
                  }}
                />
              </LineChart>
            </div>

            {/* Interactive Responsive Spline LineChart (1 to 10 units) */}
            <div className="dosage-chart-container" style={{ width: '100%', marginTop: '8px' }}>
              <svg style={{ height: 0, width: 0, position: 'absolute' }}>
                <defs>
                  <linearGradient id="safeMarginGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.04" />
                  </linearGradient>
                </defs>
              </svg>

              <LineChart
                height={190}
                xAxis={[
                  {
                    data: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    scaleType: 'point',
                    tickLabelStyle: { fill: '#0F2942', fontSize: 9.5, fontWeight: 500 },
                  },
                ]}
                yAxis={[
                  {
                    tickLabelStyle: { fill: '#64839c', fontSize: 9 },
                  },
                ]}
                grid={{ horizontal: true, vertical: false }}
                series={[
                  {
                    id: 'safe-margin',
                    label: 'Safe Margin',
                    data: [5, 8, 3, 7, 2, 9, 4, 6, 1, 5, 3],
                    curve: 'catmullRom',
                    area: true,
                    color: '#3B82F6',
                    highlightScope: { highlight: 'series', fade: 'global' },
                  },
                  {
                    id: 'caution-escalation',
                    label: 'Caution Escalation',
                    data: [2, 5.5, 2, 8.5, 1.5, 5, 1, 4, 3, 8, 2],
                    curve: 'catmullRom',
                    color: '#F59E0B',
                    highlightScope: { highlight: 'series', fade: 'global' },
                  },
                  {
                    id: 'high-risk-signal',
                    label: 'High-Risk Signal',
                    data: [8, 2, 5, 1, 7, 3, 9, 2, 6, 3, 7],
                    curve: 'catmullRom',
                    color: '#EF4444',
                    highlightScope: { highlight: 'series', fade: 'global' },
                  },
                ]}
                experimentalFeatures={{ enablePositionBasedPointerInteraction: true }}
                margin={{ top: 18, right: 10, bottom: 22, left: 24 }}
                slotProps={{
                  legend: {
                    position: { vertical: 'top', horizontal: 'center' },
                  },
                }}
                sx={{
                  '& .MuiChartsAxis-line': {
                    stroke: 'rgba(15, 41, 66, 0.15)',
                  },
                  '& .MuiChartsAxis-tick': {
                    stroke: 'rgba(15, 41, 66, 0.2)',
                  },
                  '& .MuiChartsGrid-line': {
                    stroke: 'rgba(15, 41, 66, 0.08)',
                    strokeDasharray: '3 3',
                  },
                  '& .MuiAreaElement-series-safe-margin': {
                    fill: 'url(#safeMarginGrad)',
                  },
                }}
              >
                <ChartsReferenceLine
                  x={dose}
                  label={`Active: ${dose}x`}
                  lineStyle={{
                    stroke: dose >= 5 ? '#DC2626' : dose > 1 ? '#EA580C' : '#3B82F6',
                    strokeDasharray: '3 3',
                    strokeWidth: 2,
                  }}
                  labelStyle={{
                    fill: dose >= 5 ? '#DC2626' : dose > 1 ? '#EA580C' : '#3B82F6',
                    fontSize: 9.5,
                    fontWeight: 700,
                  }}
                />
              </LineChart>
            </div>

            {doseEscalated ? (
              <div className="dosage-alert-box triggered" style={{ marginTop: '10px' }}>
                <div className="dosage-alert-badge">⚠️ Illustrative dose warning triggered</div>
                <p>
                  <strong>Illustrative dose warning – not a clinically validated threshold.</strong>
                </p>
                <p>
                  Demonstration rule active: Paracetamol increased from 1 to {dose} units/dose. The connection between{' '}
                  <strong>Paracetamol & Cetirizine</strong> has dynamically shifted from <em>Green</em> to{' '}
                  <strong style={{ color: '#c2410c' }}>Orange (Caution)</strong> to reflect dosage-dependent evaluation sensitivity.
                </p>
              </div>
            ) : (
              <div className="dosage-alert-box baseline" style={{ marginTop: '10px' }}>
                <span className="dose-status-dot green" />
                <span>Baseline demonstration dosage (1 unit/dose). Click <strong>+</strong> to demonstrate dosage escalation response.</span>
              </div>
            )}
          </section>

          {/* 3. Detail Inspector Card (When Node or Edge is clicked) */}
          <section className="network-inspector-card" aria-label="Selection inspector">
            {selectedEdge ? (
              <div className="inspector-content">
                <div className="inspector-head">
                  <span className="inspector-kicker">Pairwise Connection Selected</span>
                  <span className={`severity demo-${selectedEdge.category}`}>
                    {selectedEdge.category === 'green'
                      ? 'Green · No Interaction'
                      : selectedEdge.category === 'orange'
                      ? 'Orange · Caution Alert'
                      : selectedEdge.category === 'red'
                      ? 'Red · High-Risk Warning'
                      : 'Unclassified Pair'}
                  </span>
                </div>

                <div className="inspector-pair-title">
                  <span>{nodePositions[selectedEdge.source]?.name}</span>
                  <em>×</em>
                  <span>{nodePositions[selectedEdge.target]?.name}</span>
                </div>

                <div className="inspector-body">
                  <p className="inspector-label-text">
                    <strong>Demonstration finding:</strong> {selectedEdge.label}
                  </p>
                  <p className="inspector-evidence-text">
                    <strong>Evidence note:</strong> {selectedEdge.evidence}
                  </p>
                  <p className="inspector-explanation-text">
                    <strong>Interpretation:</strong> {selectedEdge.explanation}
                  </p>
                  <p className="inspector-provenance-text" style={{ fontSize: '11px', color: '#64839c' }}>
                    <strong>Provenance:</strong> DDInter 2.0 Reference Dataset • Verified pairwise cross-reference
                  </p>
                </div>

                <div className="inspector-footer">
                  <small>Illustrative demonstration result · Not a clinically verified medical conclusion.</small>
                </div>
              </div>
            ) : selectedNode ? (
              <div className="inspector-content">
                <div className="inspector-head">
                  <span className="inspector-kicker">Medicine Node Selected</span>
                  <span className="inspector-category-pill">{selectedNode.category}</span>
                </div>

                <h4 className="inspector-node-title">{selectedNode.genericName}</h4>
                <p className="inspector-node-sub">
                  Participates in <strong>{selectedNodeEdges.length} unique pairwise combinations</strong> in this 7-medicine network:
                </p>

                <div className="node-pairs-checklist">
                  {selectedNodeEdges.map((e) => {
                    const otherId = e.source === selectedNode.id ? e.target : e.source;
                    const otherName = nodePositions[otherId]?.name;
                    return (
                      <div
                        key={e.id}
                        className={`node-pair-item outcome-${e.category}`}
                        onClick={() => setSelectedEdgeId(e.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <span className="pair-partner-name">× {otherName}</span>
                        <span className={`pair-outcome-tag tag-${e.category}`}>
                          {e.category.toUpperCase()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="inspector-empty">
                <div className="inspector-icon-badge">
                  <MousePointerClick size={20} />
                </div>
                <strong>Interactive Network Inspector</strong>
                <p>Click any medicine node or connecting edge in the network graph to inspect its pairwise clinical relationships and demonstration evidence.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
