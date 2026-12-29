import React, { useEffect, useState } from 'react';
import { Gauge, Moon, Sun, Zap } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { UserRole } from '../types/campus';
import { clearAiResponseCache } from '../lib/aiCache';

interface HealthStatus {
  aiConfigured: boolean;
  mapsConfigured: boolean;
  firebaseConfigured: boolean;
}

export function SettingsPage() {
  const {
    session,
    theme,
    toggleTheme,
    liteMode,
    toggleLiteMode,
    deviceProfile,
    aiMetrics,
    resetAiMetrics,
    switchRole,
    state,
    resetDemoData,
    pushToast,
  } = useCampus();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => setHealth(null));
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h2 className="font-display font-semibold text-2xl">Profile &amp; Settings</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Manage appearance, performance Lite Mode, preview roles, and integration readiness.
        </p>
      </div>

      {/* Performance & Lite Mode */}
      <div className="rounded-2xl spatial-slab p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display font-semibold text-[15.5px] flex items-center gap-2">
              <Gauge className="w-4 h-4 text-zinc-950 dark:text-white" />
              Performance &amp; Lite Mode
            </h3>
            <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300">
              Pauses the ambient 3D WebGL backdrop and perspective tilt animations, caps 3D map resolution to 1x, and reduces frame rate for older laptops and phones.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={liteMode}
            onClick={toggleLiteMode}
            className={`h-10 px-4 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 shrink-0 border transition-colors ${
              liteMode
                ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                : 'border-zinc-300 dark:border-white/[0.12] hover:bg-zinc-200 dark:hover:bg-white/[0.06]'
            }`}
          >
            <Zap className="w-4 h-4" />
            {liteMode ? 'Lite Mode On' : 'Enable Lite Mode'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-zinc-300 dark:border-white/[0.07] text-[12px]">
          <div>
            <div className="text-zinc-600 dark:text-zinc-300">CPU Threads</div>
            <div className="font-mono font-medium mt-0.5">
              {deviceProfile.hardwareConcurrency ?? 'Unknown'}
            </div>
          </div>
          <div>
            <div className="text-zinc-600 dark:text-zinc-300">Memory</div>
            <div className="font-mono font-medium mt-0.5">
              {deviceProfile.deviceMemory ? `${deviceProfile.deviceMemory} GB` : 'Not reported'}
            </div>
          </div>
          <div>
            <div className="text-zinc-600 dark:text-zinc-300">Data Saver</div>
            <div className="font-mono font-medium mt-0.5">
              {deviceProfile.saveData ? 'Active' : 'Off'}
            </div>
          </div>
          <div>
            <div className="text-zinc-600 dark:text-zinc-300">Default 3D Cap</div>
            <div className="font-mono font-medium mt-0.5">
              {liteMode ? '1x · 30 fps' : `${deviceProfile.recommendedDpr}x · ${deviceProfile.maxFps} fps`}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-300 dark:border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
            AI efficiency this session:{' '}
            <span className="font-mono text-zinc-950 dark:text-zinc-100">
              {aiMetrics.localHits} local · {aiMetrics.cacheHits} cached · {aiMetrics.geminiCalls} Gemini calls
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAiResponseCache();
              resetAiMetrics();
              pushToast('AI response cache cleared', 'info');
            }}
            className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[12px] font-medium hover:bg-zinc-200 dark:hover:bg-white/[0.06] self-start sm:self-auto"
          >
            Clear AI cache
          </button>
        </div>
      </div>

      {/* Account Summary */}
      <div className="rounded-2xl spatial-slab p-6 space-y-4">
        <h3 className="font-display font-semibold text-[15.5px]">Active Session</h3>
        <div className="grid sm:grid-cols-2 gap-4 text-[13.5px]">
          <div>
            <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">Name</div>
            <div className="font-medium mt-0.5">{session.name}</div>
          </div>
          <div>
            <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">Email</div>
            <div className="font-mono text-[12.5px] mt-0.5">{session.email}</div>
          </div>
          <div>
            <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">Department</div>
            <div className="mt-0.5">{session.department}</div>
          </div>
          <div>
            <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">Role</div>
            <div className="mt-0.5 capitalize">{session.role}</div>
          </div>
        </div>
        <div className="pt-3 border-t border-zinc-300 dark:border-white/[0.07] flex flex-wrap gap-2">
          {(['student', 'faculty', 'staff', 'admin', 'visitor'] as UserRole[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => switchRole(role)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium capitalize border transition-colors ${
                session.role === role
                  ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                  : 'border-zinc-300 dark:border-white/[0.1] hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl spatial-slab p-6 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-semibold text-[15.5px]">Appearance</h3>
          <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300 mt-0.5">
            Currently using {theme === 'dark' ? 'Minimalist Dark Mode' : 'Crisp Light Mode'}.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="h-10 px-4 rounded-lg border border-zinc-300 dark:border-white/[0.12] hover:bg-zinc-200 dark:hover:bg-white/[0.06] text-[13px] font-medium inline-flex items-center gap-2 shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          Switch to {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>

      {/* Honest Backend Readiness */}
      <div className="rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06]">
        <div className="p-6">
          <h3 className="font-display font-semibold text-[15.5px]">Data &amp; Integration Status</h3>
          <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300 mt-0.5">
            CampusConnect clearly separates local demo storage from live cloud integrations.
          </p>
        </div>
        {[
          {
            label: 'CampusConnect AI (Gemini Server Proxy)',
            status: health?.aiConfigured ? 'Connected via server secret' : 'Key missing in environment',
          },
          {
            label: 'Firebase Auth & Cloud Firestore',
            status: health?.firebaseConfigured ? 'Configured' : 'Using local Demo Adapter (localStorage)',
          },
          {
            label: 'Active Campus Dataset',
            status: `${state.profile.name} (${state.buildings.length} buildings)`,
          },
        ].map((row) => (
          <div key={row.label} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
            <span className="font-medium">{row.label}</span>
            <span className="text-zinc-700 dark:text-zinc-300">{row.status}</span>
          </div>
        ))}
        <div className="p-6">
          <button
            type="button"
            onClick={resetDemoData}
            className="h-9 px-4 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[12.5px] font-medium hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
          >
            Restore default demo dataset
          </button>
        </div>
      </div>
    </div>
  );
}
