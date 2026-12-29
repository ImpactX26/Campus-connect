import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { Building, BuildingCategory } from '../../types/campus';

interface Campus2DViewProps {
  buildings: Building[];
  selectedBuildingId: string | null;
  categoryFilter: BuildingCategory | 'all';
  onSelectBuilding: (id: string) => void;
  routeTargetId: string | null;
}

export function Campus2DView({
  buildings,
  selectedBuildingId,
  categoryFilter,
  onSelectBuilding,
  routeTargetId,
}: Campus2DViewProps) {
  const [zoom, setZoom] = useState(1);

  const selected = buildings.find((b) => b.id === selectedBuildingId);
  const routeTarget = buildings.find((b) => b.id === routeTargetId);

  return (
    <div className="relative h-[540px] lg:h-[600px] w-full rounded-2xl overflow-hidden border border-zinc-300 dark:border-white/[0.08] bg-[#F1F5FA] dark:bg-[#0A101D] campus-dot-grid">
      {/* SVG Interactive Map Canvas */}
      <div className="w-full h-full overflow-auto flex items-center justify-center p-4">
        <svg
          viewBox="0 0 1000 640"
          className="w-full h-full max-w-[1000px] select-none transition-transform duration-200 origin-center"
          style={{ transform: `scale(${zoom})` }}
          role="img"
          aria-label="Interactive 2D demo campus map"
        >
          {/* Walkways & Central Quad */}
          <g className="stroke-zinc-400 dark:stroke-white/[0.08]" fill="none">
            <rect x="70" y="90" width="880" height="420" rx="28" strokeWidth="1.5" strokeDasharray="6 6" />
          </g>
          {/* Main Horizontal Walkway */}
          <rect
            x="90"
            y="290"
            width="840"
            height="28"
            rx="14"
            className="fill-white/80 dark:fill-white/[0.05] stroke-[#E2E8F0] dark:stroke-white/[0.07]"
            strokeWidth="1"
          />
          {/* DSATM Open-Air Amphitheatre & Green Quad */}
          <rect
            x="400"
            y="270"
            width="220"
            height="64"
            rx="32"
            className="fill-zinc-200 dark:fill-zinc-800 stroke-zinc-500 dark:stroke-zinc-500"
            strokeWidth="1.5"
          />
          <text
            x="510"
            y="293"
            textAnchor="middle"
            className="fill-[#166534] dark:fill-[#6EE7B7] text-[11px] font-medium tracking-wide"
          >
            Open-Air Amphitheatre
          </text>

          {/* Vertical connector paths */}
          <rect x="255" y="265" width="22" height="80" className="fill-white/70 dark:fill-white/[0.04]" />
          <rect x="499" y="250" width="22" height="100" className="fill-white/70 dark:fill-white/[0.04]" />
          <rect x="720" y="265" width="22" height="90" className="fill-white/70 dark:fill-white/[0.04]" />

          {/* Kanakapura Road (NH-948) */}
          <rect x="40" y="592" width="920" height="32" rx="8" className="fill-slate-300/60 dark:fill-white/[0.06]" />
          <text x="500" y="612" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11.5px] font-medium tracking-wide">
            Kanakapura Road (NH-948) · Opp. Art of Living · Vajarahalli Metro →
          </text>
          <path d="M 500 592 L 500 505" className="stroke-zinc-600 dark:stroke-slate-600" strokeWidth="3" strokeDasharray="5 5" />

          {/* Active Walking Route Overlay */}
          {routeTarget && (
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              d={`M 500 545 L 500 314 L ${routeTarget.mapX + routeTarget.mapW / 2} 314 L ${routeTarget.mapX + routeTarget.mapW / 2} ${routeTarget.mapY + routeTarget.mapH / 2}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="10 6"
            />
          )}

          {/* Buildings */}
          {buildings.map((b) => {
            const matches = categoryFilter === 'all' || b.category === categoryFilter;
            const isSelected = selectedBuildingId === b.id;
            return (
              <g
                key={b.id}
                onClick={() => onSelectBuilding(b.id)}
                role="button"
                tabIndex={0}
                aria-label={`Select ${b.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBuilding(b.id);
                  }
                }}
                className="cursor-pointer transition-opacity duration-200 focus:outline-none"
                style={{ opacity: matches ? 1 : 0.25 }}
              >
                {/* Selection glow ring */}
                {isSelected && (
                  <rect
                    x={b.mapX - 6}
                    y={b.mapY - 6}
                    width={b.mapW + 12}
                    height={b.mapH + 12}
                    rx="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    opacity="0.9"
                  />
                )}
                {/* Building footprint */}
                <rect
                  x={b.mapX}
                  y={b.mapY}
                  width={b.mapW}
                  height={b.mapH}
                  rx="13"
                  className={
                    isSelected
                      ? 'fill-zinc-900 dark:fill-white stroke-zinc-950 dark:stroke-white'
                      : 'fill-white dark:fill-zinc-900 stroke-zinc-400 dark:stroke-white/[0.12] hover:stroke-zinc-950 dark:hover:stroke-white'
                  }
                  strokeWidth={isSelected ? 2 : 1.25}
                />
                {/* Accent roof strip */}
                <rect
                  x={b.mapX + 12}
                  y={b.mapY + 12}
                  width={28}
                  height={4}
                  rx="2"
                  className={isSelected ? 'fill-white dark:fill-zinc-950' : 'fill-zinc-900 dark:fill-white'}
                />
                {/* Code & Name */}
                <text
                  x={b.mapX + 14}
                  y={b.mapY + 38}
                  className={`text-[11px] font-mono font-semibold ${
                    isSelected ? 'fill-zinc-200 dark:fill-zinc-700' : 'fill-zinc-600 dark:fill-zinc-300'
                  }`}
                >
                  {b.code}
                </text>
                <text
                  x={b.mapX + 14}
                  y={b.mapY + 58}
                  className={`text-[13.5px] font-semibold ${
                    isSelected ? 'fill-white dark:fill-zinc-950' : 'fill-zinc-950 dark:fill-white'
                  }`}
                >
                  {b.shortName}
                </text>
                <text
                  x={b.mapX + 14}
                  y={b.mapY + 76}
                  className={`text-[11px] ${
                    isSelected ? 'fill-zinc-200 dark:fill-zinc-700' : 'fill-zinc-700 dark:fill-zinc-300'
                  }`}
                >
                  {b.floors.length} {b.floors.length === 1 ? 'floor' : 'floors'} · {b.hours.split(' ')[0]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Top-Left Legend */}
      <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-zinc-300 dark:border-white/[0.08] text-[12px] text-zinc-800 dark:text-zinc-200">
        {selected ? `Selected: ${selected.shortName}` : 'DSATM Kanakapura Rd · Click any block'}
      </div>

      {/* Zoom Controls */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-zinc-900/95 border border-zinc-300 dark:border-white/[0.08] shadow-lg">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
          aria-label="Zoom out map"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
        >
          <Minus className="w-4 h-4" />
        </button>
        <span className="px-2 text-[12px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.75, +(z + 0.15).toFixed(2)))}
          aria-label="Zoom in map"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          aria-label="Reset zoom"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
