import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Accessibility, QrCode, Route } from 'lucide-react';
import { useCampus } from '../../contexts/CampusContext';
import { computeIndoorRoute } from '../../lib/routing';

export function IndoorNavView() {
  const { state, setQrCheckpoint } = useCampus();
  const [floor, setFloor] = useState<1 | 2>(1);
  const [startId, setStartId] = useState<string>(state.qrCheckpointNodeId || 'n-cl-ent');
  const [endId, setEndId] = useState<string>('n-cl-study2a');
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  const libraryNodes = useMemo(
    () => state.navigationNodes.filter((n) => n.buildingId === 'central-library'),
    [state.navigationNodes]
  );

  const floorNodes = useMemo(() => libraryNodes.filter((n) => n.floor === floor), [libraryNodes, floor]);
  const floorEdges = useMemo(
    () =>
      state.navigationEdges.filter((e) => {
        const a = libraryNodes.find((n) => n.id === e.from);
        const b = libraryNodes.find((n) => n.id === e.to);
        return a && b && a.floor === floor && b.floor === floor;
      }),
    [state.navigationEdges, libraryNodes, floor]
  );

  const route = useMemo(
    () => computeIndoorRoute(libraryNodes, state.navigationEdges, startId, endId, { accessibleOnly }),
    [libraryNodes, state.navigationEdges, startId, endId, accessibleOnly]
  );

  const routeSegmentsOnFloor = useMemo(() => {
    if (!route) return [];
    const segs: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let i = 0; i < route.nodes.length - 1; i++) {
      const a = route.nodes[i];
      const b = route.nodes[i + 1];
      if (a.floor === floor && b.floor === floor) {
        segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    }
    return segs;
  }, [route, floor]);

  const activeNodeSet = new Set(route?.nodeIds || []);

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Left: Floor Plan & Dijkstra Overlay */}
      <div className="lg:col-span-2 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-300 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display font-semibold text-[15.5px] text-zinc-950 dark:text-white">
              DSATM Central Library · Floor Plan
            </h3>
            <p className="text-[12px] text-zinc-700 dark:text-zinc-300">
              Dijkstra shortest-path graph · Distances come from configured corridor edges
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200 dark:bg-white/[0.05]">
            {([1, 2] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFloor(lvl)}
                className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                  floor === lvl
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-sm'
                    : 'text-zinc-800 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Floor {lvl}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          key={floor}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="mt-4 rounded-xl border border-zinc-300 dark:border-white/[0.07] bg-zinc-100 dark:bg-[#080C15] p-4 campus-dot-grid"
        >
          <svg viewBox="-12 4 124 94" className="w-full h-[380px]" role="img" aria-label={`Indoor map floor ${floor}`}>
            {/* Building outer shell */}
            <rect
              x="2"
              y="10"
              width="96"
              height="80"
              rx="3"
              className="fill-white/70 dark:fill-[#101828]/80 stroke-slate-300 dark:stroke-white/[0.14]"
              strokeWidth="0.6"
            />
            {/* Base corridor edges */}
            {floorEdges.map((e) => {
              const a = libraryNodes.find((n) => n.id === e.from)!;
              const b = libraryNodes.find((n) => n.id === e.to)!;
              return (
                <line
                  key={`${e.from}-${e.to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className="stroke-slate-300 dark:stroke-slate-700"
                  strokeWidth="1.2"
                  strokeDasharray="1.8 1.4"
                />
              );
            })}
            {/* Highlighted Dijkstra Path */}
            {routeSegmentsOnFloor.map((s, idx) => (
              <motion.line
                key={idx}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55 }}
                x1={s.x1}
                y1={s.y1}
                x2={s.x2}
                y2={s.y2}
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            ))}
            {/* Floor Nodes */}
            {floorNodes.map((n) => {
              const isStart = n.id === startId;
              const isEnd = n.id === endId;
              const onPath = activeNodeSet.has(n.id);
              const labelBelow = n.kind === 'stairs' || n.kind === 'entrance' || n.id === 'n-cl-cor1';
              return (
                <g
                  key={n.id}
                  onClick={() => {
                    if (isStart) return;
                    setEndId(n.id);
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={isStart || isEnd ? 3.2 : 2.3}
                    fill={
                      isStart
                        ? '#16A34A'
                        : isEnd
                          ? '#18181B'
                          : onPath
                            ? '#3F3F46'
                            : n.kind === 'elevator'
                              ? '#52525B'
                              : n.kind === 'stairs'
                                ? '#71717A'
                                : '#27272A'
                    }
                  />
                  <text
                    x={n.x}
                    y={labelBelow ? n.y + 6.4 : n.y - 4.6}
                    textAnchor="middle"
                    className="fill-zinc-950 dark:fill-slate-200 text-[2.9px] font-medium"
                  >
                    {n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </motion.div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11.5px] text-zinc-700 dark:text-zinc-300">
          <span>Green: Start</span>
          <span>Blue: Destination / Route</span>
          <span>Purple: Elevator</span>
          <span>Amber: Stairs</span>
        </div>
      </div>

      {/* Right: Route Controls, QR Checkpoint & Steps */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-5 space-y-4">
          <div className="flex items-center gap-2 font-display font-semibold text-[14.5px] text-zinc-950 dark:text-white">
            <Route className="w-4 h-4 text-zinc-950 dark:text-white" />
            <span>Route Planner</span>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="indoor-start" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
                Starting point
              </label>
              <select
                id="indoor-start"
                value={startId}
                onChange={(e) => setStartId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-900 dark:border-white"
              >
                {libraryNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    F{n.floor} · {n.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="indoor-end" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
                Destination
              </label>
              <select
                id="indoor-end"
                value={endId}
                onChange={(e) => setEndId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-900 dark:border-white"
              >
                {libraryNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    F{n.floor} · {n.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setAccessibleOnly((v) => !v)}
              aria-pressed={accessibleOnly}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-[12.5px] font-medium transition-colors ${
                accessibleOnly
                  ? 'border-zinc-900 dark:border-white bg-zinc-200/70 dark:bg-white/12 text-zinc-950 dark:text-white'
                  : 'border-zinc-300 dark:border-white/[0.09] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Accessibility className="w-4 h-4" />
                Accessible route (avoid stairs)
              </span>
              <span>{accessibleOnly ? 'On' : 'Off'}</span>
            </button>
          </div>

          {/* Real Dijkstra Summary */}
          {route ? (
            <div className="pt-3 border-t border-zinc-300 dark:border-white/[0.08] space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-2xl font-semibold tabular-nums text-zinc-950 dark:text-white">
                  {route.totalDistanceMeters} m
                </span>
                <span className="text-[12px] text-zinc-700 dark:text-zinc-300">
                  ~{route.estimatedMinutes} min walk · {route.usedElevator ? 'Elevator' : 'Stairs/Flat'}
                </span>
              </div>
              <ol className="space-y-1.5 text-[12.5px] text-zinc-800 dark:text-zinc-200">
                {route.steps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-zinc-600 dark:text-zinc-300 shrink-0">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="text-[12.5px] text-zinc-950 dark:text-white font-semibold">No route matches the current constraints.</div>
          )}
        </div>

        {/* QR Checkpoint Positioning (honestly distinguished from live GPS) */}
        <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-5 space-y-3">
          <div className="flex items-center gap-2 font-display font-semibold text-[14px] text-zinc-950 dark:text-white">
            <QrCode className="w-4 h-4 text-zinc-950 dark:text-white" />
            <span>QR Checkpoint Position</span>
          </div>
          <p className="text-[12px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
            Simulated QR checkpoint scan updates your indoor anchor node (not continuous GPS tracking).
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['n-cl-ent', 'n-cl-elev1', 'n-cl-desk'].map((nid) => {
              const node = libraryNodes.find((n) => n.id === nid);
              if (!node) return null;
              return (
                <button
                  key={nid}
                  type="button"
                  onClick={() => {
                    setQrCheckpoint(nid);
                    setStartId(nid);
                    setFloor(node.floor as 1 | 2);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-white/[0.03] hover:bg-zinc-200 dark:hover:bg-white/[0.07] text-[11.5px] font-medium text-zinc-900 dark:text-zinc-100 transition-colors"
                >
                  Scan: {node.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
