import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { motion, useReducedMotion, useInView } from 'framer-motion';
import {
  Database,
  Share2,
  PenTool,
  Workflow,
  Target,
  Calendar,
  BarChart3,
  FileText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

// Company logo for the Intelligence Core
const COMPANY_LOGO = '/logo.png';

/**
 * SystemArchitecture Section - Premium Animated Architecture Diagram
 *
 * A visually stunning, SVG-based architecture visualization showing data flow
 * through the IvertonAI platform with:
 * - Animated comet-trail dots traveling precise SVG paths
 * - Pulsing central intelligence core with emanating rings
 * - Glowing node highlights triggered by dot arrivals
 * - Continuous feedback loop visualization
 * - Background particle effects and tech grid
 *
 * Technical: Uses requestAnimationFrame + getPointAtLength() for 60fps animation
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface ArchNode {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ElementType;
  x: number;
  y: number;
  layer: 'input' | 'core' | 'execution' | 'output';
}

interface AnimatedDot {
  id: string;
  pathId: string;
  progress: number;
  speed: number;
  color: string;
  trailLength: number;
}

interface PathConnection {
  id: string;
  from: string;
  to: string;
  d: string;
  color: string;
  gradient: string;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  speed: number;
}

// ============================================================================
// ARCHITECTURE CONFIGURATION
// ============================================================================

// SVG viewBox dimensions
const SVG_WIDTH = 1000;
const SVG_HEIGHT = 600;

// Node positions (optimized for visual balance)
const nodes: ArchNode[] = [
  // Input Layer (left side) - staggered vertically
  { id: 'input-1', label: 'Client Data', sublabel: 'Onboarding & CRM', icon: Database, x: 100, y: 150, layer: 'input' },
  { id: 'input-2', label: 'Platforms', sublabel: 'Ads, Email, Social', icon: Share2, x: 100, y: 300, layer: 'input' },
  { id: 'input-3', label: 'Manual Input', sublabel: 'Strategy & Goals', icon: PenTool, x: 100, y: 450, layer: 'input' },

  // Intelligence Core (center) - prominent position (uses company logo, icon is placeholder)
  { id: 'core', label: 'IvertonAI', sublabel: 'Intelligence Core', icon: Sparkles, x: 500, y: 300, layer: 'core' },

  // Execution Layer (right side)
  { id: 'exec-1', label: 'Workflows', sublabel: 'n8n Automation', icon: Workflow, x: 900, y: 120, layer: 'execution' },
  { id: 'exec-2', label: 'Campaigns', sublabel: 'Multi-Channel', icon: Target, x: 900, y: 280, layer: 'execution' },
  { id: 'exec-3', label: 'Scheduling', sublabel: 'Smart Triggers', icon: Calendar, x: 900, y: 440, layer: 'execution' },

  // Output Layer (bottom) - feeds back to core
  { id: 'output-1', label: 'Analytics', sublabel: 'Live Dashboards', icon: BarChart3, x: 720, y: 520, layer: 'output' },
  { id: 'output-2', label: 'Reports', sublabel: 'Auto Insights', icon: FileText, x: 500, y: 520, layer: 'output' },
  { id: 'output-3', label: 'Optimize', sublabel: 'Feedback Loop', icon: RefreshCw, x: 280, y: 520, layer: 'output' },
];

// Generate smooth cubic bezier path between two points
const createPath = (
  x1: number, y1: number,
  x2: number, y2: number,
  curvature: number = 0.5,
  direction: 'horizontal' | 'vertical' | 'auto' = 'auto'
): string => {
  const dx = x2 - x1;
  const dy = y2 - y1;

  let cp1x: number, cp1y: number, cp2x: number, cp2y: number;

  if (direction === 'horizontal' || (direction === 'auto' && Math.abs(dx) > Math.abs(dy))) {
    const offset = Math.abs(dx) * curvature;
    cp1x = x1 + offset;
    cp1y = y1;
    cp2x = x2 - offset;
    cp2y = y2;
  } else {
    const offset = Math.abs(dy) * curvature;
    cp1x = x1;
    cp1y = y1 + (dy > 0 ? offset : -offset);
    cp2x = x2;
    cp2y = y2 - (dy > 0 ? offset : -offset);
  }

  return `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`;
};

// Path connections with precise endpoints
const pathConnections: PathConnection[] = [
  // Input to Core (violet/purple gradient)
  {
    id: 'path-in1-core',
    from: 'input-1',
    to: 'core',
    d: createPath(160, 150, 420, 280, 0.5),
    color: '#a78bfa',
    gradient: 'gradientViolet'
  },
  {
    id: 'path-in2-core',
    from: 'input-2',
    to: 'core',
    d: createPath(160, 300, 420, 300, 0.4),
    color: '#8b5cf6',
    gradient: 'gradientPurple'
  },
  {
    id: 'path-in3-core',
    from: 'input-3',
    to: 'core',
    d: createPath(160, 450, 420, 320, 0.5),
    color: '#7c3aed',
    gradient: 'gradientPurpleDark'
  },

  // Core to Execution (indigo/blue gradient)
  {
    id: 'path-core-ex1',
    from: 'core',
    to: 'exec-1',
    d: createPath(580, 280, 840, 120, 0.4),
    color: '#818cf8',
    gradient: 'gradientIndigo'
  },
  {
    id: 'path-core-ex2',
    from: 'core',
    to: 'exec-2',
    d: createPath(580, 300, 840, 280, 0.35),
    color: '#6366f1',
    gradient: 'gradientIndigoMid'
  },
  {
    id: 'path-core-ex3',
    from: 'core',
    to: 'exec-3',
    d: createPath(580, 320, 840, 440, 0.4),
    color: '#4f46e5',
    gradient: 'gradientIndigoDark'
  },

  // Execution to Output (cyan/teal)
  {
    id: 'path-ex2-out1',
    from: 'exec-2',
    to: 'output-1',
    d: createPath(840, 310, 780, 490, 0.6, 'vertical'),
    color: '#22d3ee',
    gradient: 'gradientCyan'
  },

  // Output chain (teal/emerald)
  {
    id: 'path-out1-out2',
    from: 'output-1',
    to: 'output-2',
    d: createPath(660, 520, 560, 520, 0.3),
    color: '#2dd4bf',
    gradient: 'gradientTeal'
  },
  {
    id: 'path-out2-out3',
    from: 'output-2',
    to: 'output-3',
    d: createPath(440, 520, 340, 520, 0.3),
    color: '#34d399',
    gradient: 'gradientEmerald'
  },

  // Feedback loop - curves back up to core (pink/rose)
  {
    id: 'path-feedback',
    from: 'output-3',
    to: 'core',
    d: 'M 280 490 Q 180 490 180 400 Q 180 300 280 250 Q 350 220 420 260',
    color: '#f472b6',
    gradient: 'gradientPink'
  },
];

// Node dimensions
const NODE_SIZE = { width: 130, height: 80 };
const CORE_SIZE = { width: 160, height: 160 };

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const SystemArchitecture = () => {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<Map<string, SVGPathElement>>(new Map());
  const isInView = useInView(containerRef, { once: false, margin: '-100px' });

  const [dots, setDots] = useState<AnimatedDot[]>([]);
  const [glowingNodes, setGlowingNodes] = useState<Set<string>>(new Set());
  const [particles, setParticles] = useState<Particle[]>([]);
  const animationRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  // Initialize dots with staggered positions
  const initializeDots = useCallback(() => {
    const initialDots: AnimatedDot[] = [
      // Input paths - multiple dots per path for density
      { id: 'dot-1a', pathId: 'path-in1-core', progress: 0, speed: 0.18, color: '#a78bfa', trailLength: 0.15 },
      { id: 'dot-1b', pathId: 'path-in1-core', progress: 0.5, speed: 0.18, color: '#a78bfa', trailLength: 0.15 },
      { id: 'dot-2a', pathId: 'path-in2-core', progress: 0.2, speed: 0.15, color: '#8b5cf6', trailLength: 0.18 },
      { id: 'dot-2b', pathId: 'path-in2-core', progress: 0.7, speed: 0.15, color: '#8b5cf6', trailLength: 0.18 },
      { id: 'dot-3a', pathId: 'path-in3-core', progress: 0.35, speed: 0.16, color: '#7c3aed', trailLength: 0.15 },

      // Core to execution paths
      { id: 'dot-4a', pathId: 'path-core-ex1', progress: 0.1, speed: 0.2, color: '#818cf8', trailLength: 0.12 },
      { id: 'dot-4b', pathId: 'path-core-ex1', progress: 0.6, speed: 0.2, color: '#818cf8', trailLength: 0.12 },
      { id: 'dot-5a', pathId: 'path-core-ex2', progress: 0.3, speed: 0.17, color: '#6366f1', trailLength: 0.15 },
      { id: 'dot-5b', pathId: 'path-core-ex2', progress: 0.8, speed: 0.17, color: '#6366f1', trailLength: 0.15 },
      { id: 'dot-6a', pathId: 'path-core-ex3', progress: 0.45, speed: 0.19, color: '#4f46e5', trailLength: 0.12 },

      // Output paths
      { id: 'dot-7', pathId: 'path-ex2-out1', progress: 0.15, speed: 0.22, color: '#22d3ee', trailLength: 0.18 },
      { id: 'dot-8', pathId: 'path-out1-out2', progress: 0.4, speed: 0.25, color: '#2dd4bf', trailLength: 0.2 },
      { id: 'dot-9', pathId: 'path-out2-out3', progress: 0.25, speed: 0.25, color: '#34d399', trailLength: 0.2 },

      // Feedback loop - slower, more prominent
      { id: 'dot-fb1', pathId: 'path-feedback', progress: 0, speed: 0.1, color: '#f472b6', trailLength: 0.25 },
      { id: 'dot-fb2', pathId: 'path-feedback', progress: 0.5, speed: 0.1, color: '#ec4899', trailLength: 0.25 },
    ];
    setDots(initialDots);
  }, []);

  // Initialize background particles
  useEffect(() => {
    const newParticles: Particle[] = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: Math.random() * SVG_WIDTH,
      y: Math.random() * SVG_HEIGHT,
      size: Math.random() * 3 + 1,
      opacity: Math.random() * 0.5 + 0.1,
      speed: Math.random() * 0.3 + 0.1,
    }));
    setParticles(newParticles);
  }, []);

  // Get target node for a path
  const getTargetNode = useCallback((pathId: string): string | null => {
    const connection = pathConnections.find(p => p.id === pathId);
    return connection?.to ?? null;
  }, []);

  // Animation loop
  const animate = useCallback((timestamp: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const deltaTime = (timestamp - lastTimeRef.current) / 1000;
    lastTimeRef.current = timestamp;

    // Update dots
    setDots(prevDots => {
      const newGlowing = new Set<string>();

      const updatedDots = prevDots.map(dot => {
        let newProgress = dot.progress + (dot.speed * deltaTime);
        if (newProgress >= 1) newProgress = 0;

        // Check if dot is near target node (80-95% = arriving)
        if (newProgress > 0.80 && newProgress < 0.95) {
          const targetNode = getTargetNode(dot.pathId);
          if (targetNode) newGlowing.add(targetNode);
        }

        return { ...dot, progress: newProgress };
      });

      setGlowingNodes(prev => {
        if (prev.size !== newGlowing.size || ![...prev].every(n => newGlowing.has(n))) {
          return newGlowing;
        }
        return prev;
      });

      return updatedDots;
    });

    // Update particles (subtle floating motion)
    setParticles(prev => prev.map(p => ({
      ...p,
      y: p.y - p.speed,
      x: p.x + Math.sin(timestamp / 1000 + p.id) * 0.2,
      // Reset when off screen
      ...(p.y < -10 ? { y: SVG_HEIGHT + 10, x: Math.random() * SVG_WIDTH } : {})
    })));

    animationRef.current = requestAnimationFrame(animate);
  }, [getTargetNode]);

  // Start/stop animation
  useEffect(() => {
    if (prefersReducedMotion || !isInView) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      // Show static state for reduced motion
      if (prefersReducedMotion) {
        const staticDots = pathConnections.map((path, i) => ({
          id: `static-${i}`,
          pathId: path.id,
          progress: 0.5,
          speed: 0,
          color: path.color,
          trailLength: 0.1,
        }));
        setDots(staticDots);
      }
      return;
    }

    initializeDots();
    lastTimeRef.current = 0;
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [prefersReducedMotion, isInView, initializeDots, animate]);

  // Get point on path at progress
  const getPointOnPath = useCallback((pathId: string, progress: number): DOMPoint | null => {
    const path = pathRefs.current.get(pathId);
    if (!path) return null;
    const length = path.getTotalLength();
    return path.getPointAtLength(length * Math.max(0, Math.min(1, progress)));
  }, []);

  // Get multiple points for trail effect
  const getTrailPoints = useCallback((pathId: string, progress: number, trailLength: number): DOMPoint[] => {
    const points: DOMPoint[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const p = progress - (trailLength * i / steps);
      const point = getPointOnPath(pathId, p < 0 ? p + 1 : p);
      if (point) points.push(point);
    }
    return points;
  }, [getPointOnPath]);

  // Render comet-trail dot
  const renderDot = useCallback((dot: AnimatedDot) => {
    const headPoint = getPointOnPath(dot.pathId, dot.progress);
    if (!headPoint) return null;

    const trailPoints = getTrailPoints(dot.pathId, dot.progress, dot.trailLength);

    return (
      <g key={dot.id}>
        {/* Trail segments with fading opacity */}
        {trailPoints.slice(1).map((point, i) => {
          const opacity = 1 - (i / trailPoints.length);
          const size = 6 - (i * 0.5);
          return (
            <circle
              key={`${dot.id}-trail-${i}`}
              cx={point.x}
              cy={point.y}
              r={Math.max(1, size)}
              fill={dot.color}
              opacity={opacity * 0.4}
            />
          );
        })}

        {/* Outer glow */}
        <circle
          cx={headPoint.x}
          cy={headPoint.y}
          r={12}
          fill={dot.color}
          opacity={0.3}
          filter="url(#dotGlow)"
        />

        {/* Main dot body */}
        <circle
          cx={headPoint.x}
          cy={headPoint.y}
          r={6}
          fill={dot.color}
        />

        {/* Bright center */}
        <circle
          cx={headPoint.x}
          cy={headPoint.y}
          r={3}
          fill="white"
          opacity={0.9}
        />
      </g>
    );
  }, [getPointOnPath, getTrailPoints]);

  // Render node
  const renderNode = useCallback((node: ArchNode) => {
    const isCore = node.layer === 'core';
    const isGlowing = glowingNodes.has(node.id);
    const Icon = node.icon;

    const size = isCore ? CORE_SIZE : NODE_SIZE;
    const x = node.x - size.width / 2;
    const y = node.y - size.height / 2;

    // Layer colors
    const colors: Record<string, { bg: string; border: string; iconBg: string; glow: string }> = {
      input: {
        bg: 'rgba(139, 92, 246, 0.15)',
        border: 'rgba(167, 139, 250, 0.4)',
        iconBg: 'rgba(139, 92, 246, 0.3)',
        glow: 'rgba(139, 92, 246, 0.6)'
      },
      core: {
        bg: 'rgba(124, 58, 237, 0.25)',
        border: 'rgba(167, 139, 250, 0.6)',
        iconBg: 'rgba(139, 92, 246, 0.4)',
        glow: 'rgba(168, 85, 247, 0.8)'
      },
      execution: {
        bg: 'rgba(99, 102, 241, 0.15)',
        border: 'rgba(129, 140, 248, 0.4)',
        iconBg: 'rgba(99, 102, 241, 0.3)',
        glow: 'rgba(99, 102, 241, 0.6)'
      },
      output: {
        bg: 'rgba(34, 211, 238, 0.12)',
        border: 'rgba(45, 212, 191, 0.4)',
        iconBg: 'rgba(34, 211, 238, 0.25)',
        glow: 'rgba(34, 211, 238, 0.6)'
      },
    };

    const c = colors[node.layer];

    return (
      <g key={node.id}>
        {/* Glow effect when active */}
        {isGlowing && (
          <ellipse
            cx={node.x}
            cy={node.y}
            rx={size.width / 2 + 20}
            ry={size.height / 2 + 20}
            fill={c.glow}
            opacity={0.4}
            filter="url(#nodeGlow)"
          />
        )}

        {/* Core pulsing rings - using SVG SMIL animation for reliability */}
        {isCore && !prefersReducedMotion && (
          <>
            <circle
              cx={node.x}
              cy={node.y}
              r={80}
              fill="none"
              stroke="rgba(139, 92, 246, 0.3)"
              strokeWidth={2}
            >
              <animate
                attributeName="r"
                from="80"
                to="120"
                dur="3s"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                from="0.4"
                to="0"
                dur="3s"
                repeatCount="indefinite"
              />
            </circle>
            <circle
              cx={node.x}
              cy={node.y}
              r={80}
              fill="none"
              stroke="rgba(139, 92, 246, 0.2)"
              strokeWidth={1.5}
            >
              <animate
                attributeName="r"
                from="80"
                to="140"
                dur="4s"
                begin="1s"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                from="0.3"
                to="0"
                dur="4s"
                begin="1s"
                repeatCount="indefinite"
              />
            </circle>
            <circle
              cx={node.x}
              cy={node.y}
              r={80}
              fill="none"
              stroke="rgba(168, 85, 247, 0.15)"
              strokeWidth={1}
            >
              <animate
                attributeName="r"
                from="80"
                to="160"
                dur="5s"
                begin="2s"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                from="0.2"
                to="0"
                dur="5s"
                begin="2s"
                repeatCount="indefinite"
              />
            </circle>
          </>
        )}

        {/* Main node container */}
        <foreignObject
          x={x}
          y={y}
          width={size.width}
          height={size.height}
          className="overflow-visible"
        >
          <div
            className={`
              w-full h-full flex flex-col items-center justify-center
              rounded-2xl backdrop-blur-md
              transition-all duration-300 ease-out
              ${isGlowing ? 'scale-110' : 'scale-100'}
              ${isCore ? 'rounded-full' : ''}
            `}
            style={{
              background: c.bg,
              border: `1px solid ${isGlowing ? c.glow : c.border}`,
              boxShadow: isGlowing
                ? `0 0 40px ${c.glow}, inset 0 0 20px rgba(255,255,255,0.1)`
                : `0 4px 20px rgba(0,0,0,0.3), inset 0 0 20px rgba(255,255,255,0.05)`,
            }}
          >
            {/* Icon container - Logo for core, icons for others */}
            {isCore ? (
              <div className="w-20 h-20 mb-2 flex items-center justify-center">
                <img
                  src={COMPANY_LOGO}
                  alt="IvertonAI"
                  className={`
                    w-16 h-16 object-contain
                    ${isGlowing ? 'brightness-125' : 'brightness-100'}
                    transition-all duration-300
                  `}
                />
              </div>
            ) : (
              <div
                className="flex items-center justify-center rounded-full mb-1 w-8 h-8"
                style={{ background: c.iconBg }}
              >
                <Icon
                  className={`
                    w-4 h-4
                    ${isGlowing ? 'text-white' : 'text-gray-200'}
                    transition-colors duration-300
                  `}
                />
              </div>
            )}

            {/* Labels */}
            <span className={`
              font-semibold text-white text-center leading-tight
              ${isCore ? 'text-base' : 'text-xs'}
            `}>
              {node.label}
            </span>
            <span className={`
              text-gray-400 text-center leading-tight
              ${isCore ? 'text-xs mt-0.5' : 'text-[10px]'}
            `}>
              {node.sublabel}
            </span>
          </div>
        </foreignObject>
      </g>
    );
  }, [glowingNodes, prefersReducedMotion]);

  // Memoize SVG definitions
  const svgDefs = useMemo(() => (
    <defs>
      {/* Gradient definitions for paths */}
      <linearGradient id="gradientViolet" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientPurple" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientPurpleDark" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientIndigo" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#6366f1" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientIndigoMid" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientIndigoDark" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#4338ca" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientCyan" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientTeal" x1="100%" y1="0%" x2="0%" y2="0%">
        <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientEmerald" x1="100%" y1="0%" x2="0%" y2="0%">
        <stop offset="0%" stopColor="#34d399" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="gradientPink" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f472b6" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#ec4899" stopOpacity="0.8" />
      </linearGradient>

      {/* Glow filters */}
      <filter id="pathGlow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="dotGlow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="6" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="nodeGlow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="15" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
        </feMerge>
      </filter>

      {/* Grid pattern */}
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(139, 92, 246, 0.08)" strokeWidth="0.5" />
      </pattern>
    </defs>
  ), []);

  return (
    <section id="architecture" className="py-24 md:py-36 relative overflow-hidden">
      {/* Background ambient effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-violet-600/5 rounded-full blur-3xl" />
      </div>

      <div className="section-container relative z-10" ref={containerRef}>
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-purple-600/20 border border-purple-500/30 text-purple-300 rounded-full text-sm font-medium mb-6"
          >
            <Sparkles className="w-4 h-4" />
            <span>Platform Architecture</span>
          </motion.div>

          <h2 className="text-section-title mb-6 text-white">
            How Your Data{' '}
            <span className="gradient-text">Comes to Life</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            Watch intelligence flow through IvertonAI in real-time—from raw signals
            to strategic execution, with continuous optimization loops that learn and adapt.
          </p>
        </motion.div>

        {/* Architecture Diagram */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative max-w-6xl mx-auto"
        >
          {/* Outer glow container */}
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/20 via-indigo-600/15 to-cyan-600/20 rounded-3xl blur-2xl opacity-60" />

          {/* Main container */}
          <div className="relative bg-gray-900/60 backdrop-blur-xl rounded-2xl border border-purple-500/30 p-2 sm:p-4 md:p-6 overflow-hidden">
            {/* Layer legend */}
            <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap gap-2 text-[10px] sm:text-xs font-medium z-20">
              <span className="px-2 py-1 bg-violet-500/20 border border-violet-500/40 rounded-md text-violet-300 backdrop-blur-sm">
                Inputs
              </span>
              <span className="px-2 py-1 bg-purple-500/20 border border-purple-500/40 rounded-md text-purple-300 backdrop-blur-sm">
                AI Core
              </span>
              <span className="px-2 py-1 bg-indigo-500/20 border border-indigo-500/40 rounded-md text-indigo-300 backdrop-blur-sm">
                Execution
              </span>
              <span className="px-2 py-1 bg-cyan-500/20 border border-cyan-500/40 rounded-md text-cyan-300 backdrop-blur-sm">
                Outputs
              </span>
              <span className="px-2 py-1 bg-pink-500/20 border border-pink-500/40 rounded-md text-pink-300 backdrop-blur-sm">
                Feedback
              </span>
            </div>

            {/* SVG Diagram */}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              className="w-full h-auto"
              style={{ minHeight: '350px', maxHeight: '650px' }}
              preserveAspectRatio="xMidYMid meet"
            >
              {svgDefs}

              {/* Background grid */}
              <rect width="100%" height="100%" fill="url(#grid)" opacity="0.5" />

              {/* Floating particles */}
              <g className="particles">
                {particles.map(p => (
                  <circle
                    key={p.id}
                    cx={p.x}
                    cy={p.y}
                    r={p.size}
                    fill="#a78bfa"
                    opacity={p.opacity}
                  />
                ))}
              </g>

              {/* Connection paths */}
              <g className="paths">
                {pathConnections.map(path => (
                  <g key={path.id}>
                    {/* Glow layer */}
                    <path
                      d={path.d}
                      fill="none"
                      stroke={path.color}
                      strokeWidth={6}
                      strokeLinecap="round"
                      opacity={0.2}
                      filter="url(#pathGlow)"
                    />
                    {/* Main path */}
                    <path
                      ref={el => { if (el) pathRefs.current.set(path.id, el); }}
                      d={path.d}
                      fill="none"
                      stroke={`url(#${path.gradient})`}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>

              {/* Animated dots */}
              <g className="dots">
                {dots.map(renderDot)}
              </g>

              {/* Nodes (rendered last to be on top) */}
              <g className="nodes">
                {nodes.map(renderNode)}
              </g>

              {/* Feedback loop label */}
              <g transform="translate(140, 350)">
                <rect x="-25" y="-10" width="50" height="20" rx="4" fill="rgba(244, 114, 182, 0.2)" />
                <text textAnchor="middle" y="4" fontSize="10" fill="#f472b6" fontWeight="500">
                  LOOP
                </text>
              </g>
            </svg>

            {/* Direction indicator */}
            <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-2 text-xs text-gray-500">
              <span className="hidden sm:inline">Data Flow Direction</span>
              <svg width="50" height="12" viewBox="0 0 50 12">
                <defs>
                  <marker id="arrowEnd" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
                    <path d="M 0 0 L 8 4 L 0 8 Z" fill="#6b7280" />
                  </marker>
                </defs>
                <line x1="0" y1="6" x2="42" y2="6" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrowEnd)" />
              </svg>
            </div>
          </div>
        </motion.div>

        {/* Key insights */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
        >
          {[
            {
              icon: '01',
              title: 'Intelligent Ingestion',
              description: 'Client data, platform connections, and manual inputs converge at our AI core for unified processing.',
              gradient: 'from-violet-500 to-purple-500',
            },
            {
              icon: '02',
              title: 'Strategic Processing',
              description: 'Our Intelligence Core analyzes, decides, and orchestrates actions across all connected execution engines.',
              gradient: 'from-purple-500 to-indigo-500',
            },
            {
              icon: '03',
              title: 'Continuous Learning',
              description: 'Outputs flow back as feedback signals, enabling adaptive optimization that improves over time.',
              gradient: 'from-cyan-500 to-emerald-500',
            },
          ].map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.5 + index * 0.1 }}
              className="relative group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 to-transparent rounded-xl blur-xl group-hover:from-purple-600/20 transition-all duration-500" />
              <div className="relative bg-gray-800/40 backdrop-blur-sm rounded-xl border border-purple-500/20 p-6 hover:border-purple-500/40 transition-all duration-300">
                <div className={`inline-block text-3xl font-black bg-gradient-to-r ${item.gradient} bg-clip-text text-transparent mb-3`}>
                  {item.icon}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{item.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default SystemArchitecture;
