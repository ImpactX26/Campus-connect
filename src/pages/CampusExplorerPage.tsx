import React, { Suspense, lazy, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Box, Clock, Layers, Map, Navigation, User, X } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { BuildingCategory } from '../types/campus';
import { Campus2DView } from '../components/explorer/Campus2DView';

const Campus3DView = lazy(() =>
  import('../components/explorer/Campus3DView').then((m) => ({ default: m.Campus3DView }))
);
const IndoorNavView = lazy(() =>
  import('../components/explorer/IndoorNavView').then((m) => ({ default: m.IndoorNavView }))
);

type ExplorerMode = '2d' | '3d' | 'indoor';

const FILTER_CATS: Array<{ id: BuildingCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'academic', label: 'Academic' },
  { id: 'library', label: 'Library' },
  { id: 'lab', label: 'Labs' },
  { id: 'admin', label: 'Admin' },
  { id: 'dining', label: 'Dining' },
  { id: 'emergency', label: 'Safety' },
];

export function CampusExplorerPage() {
  const { state, theme, liteMode, selectedBuildingId, setSelectedBuildingId, setActiveRoute } = useCampus();
  const [mode, setMode] = useState<ExplorerMode>('2d');
  const [categoryFilter, setCategoryFilter] = useState<BuildingCategory | 'all'>('all');
  const [routeTargetId, setRouteTargetId] = useState<string | null>(null);

  const selectedBuilding = state.buildings.find((b) => b.id === selectedBuildingId) || null;
  const buildingRooms = selectedBuilding
    ? state.rooms.filter((r) => r.buildingId === selectedBuilding.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Header + Segmented View Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-2xl tracking-tight text-zinc-950 dark:text-white">
            DSATM Campus Explorer
          </h2>
          <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
            {state.profile.address} · 3D Twin, 2D Map &amp; Indoor Library Graph
          </p>
        </div>

        {/* 3D Floating Mode Switcher with Framer Motion layoutId */}
        <div className="inline-flex items-center p-1 rounded-2xl spatial-slab self-start">
          {(
            [
              { id: '2d', label: '2D Map', icon: Map },
              { id: '3d', label: '3D Campus', icon: Box },
              { id: 'indoor', label: 'Indoor Floor', icon: Layers },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`relative px-3.5 py-1.5 rounded-xl text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active ? 'text-white dark:text-zinc-950' : 'text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="explorer-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl spatial-btn-primary"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Filter Strip (2D mode) */}
      {mode === '2d' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_CATS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap transition-colors border ${
                categoryFilter === cat.id
                  ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                  : 'border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Canvas + Contextual Drawer */}
      <div className="relative">
        {mode === '2d' && (
          <Campus2DView
            buildings={state.buildings}
            selectedBuildingId={selectedBuildingId}
            categoryFilter={categoryFilter}
            onSelectBuilding={(id) => setSelectedBuildingId(id)}
            routeTargetId={routeTargetId}
          />
        )}
        {mode === '3d' && (
          <Suspense
            fallback={
              <div className="h-[560px] lg:h-[620px] w-full rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-zinc-200 dark:bg-zinc-950 flex flex-col items-center justify-center gap-2 text-center p-6">
                <Box className="w-7 h-7 text-zinc-950 dark:text-white animate-pulse" />
                <div className="text-[14px] font-medium text-zinc-950 dark:text-white">
                  Loading 3D campus engine…
                </div>
                <p className="text-[12px] text-zinc-700 dark:text-zinc-300">
                  Loaded on demand to keep startup fast on laptops &amp; mobile.
                </p>
              </div>
            }
          >
            <Campus3DView
              buildings={state.buildings}
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={(id) => setSelectedBuildingId(id)}
              theme={theme}
              liteMode={liteMode}
            />
          </Suspense>
        )}
        {mode === 'indoor' && (
          <Suspense
            fallback={
              <div className="h-[460px] w-full rounded-2xl bg-zinc-200 dark:bg-zinc-950 animate-pulse" />
            }
          >
            <IndoorNavView />
          </Suspense>
        )}

        {/* Smooth Sliding Building Info Panel */}
        <AnimatePresence>
          {selectedBuilding && mode !== 'indoor' && (
            <motion.aside
              key={selectedBuilding.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 lg:mt-0 lg:absolute lg:top-4 lg:right-4 lg:w-[330px] rounded-2xl spatial-slab overflow-hidden z-20"
            >
              {selectedBuilding.imageUrl && (
                <div className="relative h-32 w-full overflow-hidden">
                  <img
                    src={selectedBuilding.imageUrl}
                    alt={selectedBuilding.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                </div>
              )}
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-zinc-950 dark:text-white">
                      {selectedBuilding.code} · {selectedBuilding.category}
                    </div>
                    <h3 className="font-display font-semibold text-[16px] text-zinc-950 dark:text-white mt-0.5">
                      {selectedBuilding.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId(null)}
                    aria-label="Close building info"
                    className="p-1 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-[12.5px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {selectedBuilding.description}
                </p>

                <div className="space-y-1.5 text-[12px] text-zinc-700 dark:text-zinc-300">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedBuilding.hours}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>In-charge: {selectedBuilding.inCharge}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-300 dark:border-white/[0.08]">
                  <div className="text-[11.5px] font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Facilities ({selectedBuilding.floors.length} floors)
                  </div>
                  <div className="text-[12.5px] text-zinc-800 dark:text-zinc-200">
                    {selectedBuilding.facilities.join(' · ')}
                  </div>
                </div>

                {buildingRooms.length > 0 && (
                  <div className="pt-2 border-t border-zinc-300 dark:border-white/[0.08]">
                    <div className="text-[11.5px] font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Key spaces</div>
                    <div className="space-y-1 max-h-28 overflow-y-auto">
                      {buildingRooms.slice(0, 4).map((rm) => (
                        <div key={rm.id} className="flex items-center justify-between text-[12px]">
                          <span className="text-zinc-900 dark:text-zinc-100 truncate">
                            {rm.code} · {rm.name}
                          </span>
                          <span className="text-zinc-600 dark:text-zinc-300 font-mono shrink-0 ml-2">F{rm.floor}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRouteTargetId(selectedBuilding.id);
                      if (mode === '3d') setMode('2d');
                    }}
                    className="flex-1 h-9 rounded-xl spatial-btn-primary text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Walk here
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      selectedBuilding.id === 'central-library'
                        ? setMode('indoor')
                        : setActiveRoute('bookings')
                    }
                    className="flex-1 h-9 rounded-lg border border-zinc-300 dark:border-white/[0.1] hover:bg-zinc-100 dark:hover:bg-white/[0.05] text-[12.5px] font-medium text-zinc-950 dark:text-zinc-100 inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <span>{selectedBuilding.id === 'central-library' ? 'Indoor map' : 'Book room'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Building Quick Directory Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {state.buildings.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setSelectedBuildingId(b.id)}
            className={`text-left p-3.5 rounded-2xl spatial-slab spatial-slab-interactive ${
              selectedBuildingId === b.id
                ? 'ring-2 ring-zinc-950 dark:ring-white'
                : ''
            }`}
          >
            <div className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300">{b.code}</div>
            <div className="text-[13.5px] font-medium text-zinc-950 dark:text-white truncate mt-0.5">
              {b.shortName}
            </div>
            <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300 truncate mt-0.5">
              {b.floors.length} {b.floors.length === 1 ? 'floor' : 'floors'} · {b.hours}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
