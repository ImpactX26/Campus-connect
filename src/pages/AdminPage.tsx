import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, CheckCircle2, FileJson, Plus, RotateCcw } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { Building } from '../types/campus';
import { validateBuildingImportJson } from '../lib/search';

const SAMPLE_JSON = JSON.stringify(
  [
    { name: 'Biotech Research Annex', code: 'BRA', category: 'lab', hours: '08:00 – 20:00' },
    { name: 'Alumni Innovation Pavilion', code: 'AIP', category: 'academic', hours: '09:00 – 19:00' },
  ],
  null,
  2
);

export function AdminPage() {
  const { state, session, addBuilding, updateCampusProfile, resetDemoData } = useCampus();
  const [tab, setTab] = useState<'buildings' | 'profile' | 'import'>('buildings');

  // Building form
  const [bName, setBName] = useState('');
  const [bCode, setBCode] = useState('');
  const [bCategory, setBCategory] = useState<Building['category']>('academic');
  const [bHours, setBHours] = useState('08:00 – 20:00');
  const [bDesc, setBDesc] = useState('');

  // College Profile
  const [collegeName, setCollegeName] = useState(state.profile.name);
  const [address, setAddress] = useState(state.profile.address);
  const [hours, setHours] = useState(state.profile.hours);

  // Bulk JSON Import
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON);
  const [validation, setValidation] = useState<ReturnType<typeof validateBuildingImportJson> | null>(null);

  if (session.role !== 'admin') {
    return (
      <div className="rounded-2xl spatial-slab p-12 text-center space-y-2">
        <Building2 className="w-8 h-8 text-zinc-600 dark:text-zinc-300 mx-auto" />
        <h3 className="font-display font-semibold text-lg">Administrator Access Required</h3>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 max-w-md mx-auto">
          Switch the role selector in the top bar to <strong>Admin</strong> to preview the dynamic campus setup wizard and bulk import tools.
        </p>
      </div>
    );
  }

  const handleAddBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim() || !bCode.trim()) return;
    addBuilding({ name: bName.trim(), code: bCode.trim(), category: bCategory, hours: bHours, description: bDesc.trim() });
    setBName('');
    setBCode('');
    setBDesc('');
  };

  const handleValidate = () => {
    setValidation(validateBuildingImportJson(jsonInput));
  };

  const handleCommitImport = () => {
    if (!validation || validation.parsedBuildings.length === 0) return;
    validation.parsedBuildings.forEach((b) => {
      addBuilding({
        name: b.name,
        code: b.code,
        category: (['academic', 'library', 'lab', 'admin', 'auditorium', 'dining', 'parking', 'emergency', 'entrance'].includes(b.category)
          ? b.category
          : 'academic') as Building['category'],
        hours: b.hours,
        description: 'Imported via Admin JSON wizard.',
      });
    });
    setValidation(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-2xl">Admin Setup Wizard</h2>
          <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
            Configure buildings, institutional profile, and validated JSON imports. Changes sync live to 2D & 3D maps.
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="h-9 px-3.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-zinc-200 dark:hover:bg-white/[0.06] self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset demo data
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-900">
        {(
          [
            { id: 'buildings', label: 'Buildings' },
            { id: 'profile', label: 'College Profile' },
            { id: 'import', label: 'Bulk JSON Import' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`relative px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
              tab === t.id ? 'text-white' : 'text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {tab === t.id && (
              <motion.span
                layoutId="admin-tab"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-white"
              />
            )}
            <span className="relative z-10">{t.label}</span>
          </button>
        ))}
      </div>

      {tab === 'buildings' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddBuilding} className="rounded-2xl spatial-slab p-6 space-y-3 h-fit">
            <div className="flex items-center gap-2 font-display font-semibold text-[15px]">
              <Plus className="w-4 h-4 text-zinc-950 dark:text-white" />
              Add Building
            </div>
            <input required value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Building name" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
            <div className="grid grid-cols-2 gap-2">
              <input required value={bCode} onChange={(e) => setBCode(e.target.value)} placeholder="Code (e.g. EC)" className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
              <select value={bCategory} onChange={(e) => setBCategory(e.target.value as Building['category'])} className="h-10 px-2 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]">
                <option value="academic">Academic</option>
                <option value="library">Library</option>
                <option value="lab">Lab</option>
                <option value="admin">Admin</option>
                <option value="dining">Dining</option>
              </select>
            </div>
            <input value={bHours} onChange={(e) => setBHours(e.target.value)} placeholder="Operating hours" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
            <textarea rows={2} value={bDesc} onChange={(e) => setBDesc(e.target.value)} placeholder="Brief description" className="w-full p-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] resize-none" />
            <button type="submit" className="w-full h-10 rounded-lg spatial-btn-primary text-[13.5px] font-medium">
              Add to Campus Maps
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06] h-fit">
            {state.buildings.map((b) => (
              <div key={b.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[14px] font-medium">
                    <span className="font-mono text-zinc-950 dark:text-white mr-2">{b.code}</span>
                    {b.name}
                  </div>
                  <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                    {b.category} · {b.floors.length} floors · {b.hours} · In-charge: {b.inCharge}
                  </div>
                </div>
                <span className="text-[11.5px] text-zinc-600 dark:text-zinc-300">Active</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateCampusProfile({ name: collegeName, address, hours });
          }}
          className="max-w-xl rounded-2xl spatial-slab p-6 space-y-4"
        >
          <div>
            <label className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">Institution display name</label>
            <input value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13.5px]" />
          </div>
          <div>
            <label className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">Campus address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13.5px]" />
          </div>
          <div>
            <label className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">Operating hours</label>
            <input value={hours} onChange={(e) => setHours(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13.5px]" />
          </div>
          <button type="submit" className="h-10 px-5 rounded-lg spatial-btn-primary text-[13.5px] font-medium">
            Save Profile
          </button>
        </form>
      )}

      {tab === 'import' && (
        <div className="rounded-2xl spatial-slab p-6 space-y-4 max-w-3xl">
          <div className="flex items-center gap-2 font-display font-semibold text-[15.5px]">
            <FileJson className="w-4 h-4 text-zinc-950 dark:text-white" />
            Validated Building JSON Import
          </div>
          <textarea
            rows={8}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-[#080C15] font-mono text-[12.5px] leading-relaxed"
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleValidate}
              className="h-9 px-4 rounded-lg border border-zinc-300 dark:border-white/[0.12] hover:bg-zinc-200 dark:hover:bg-white/[0.06] text-[13px] font-medium"
            >
              Validate JSON
            </button>
            {validation && validation.validCount > 0 && (
              <button
                type="button"
                onClick={handleCommitImport}
                className="h-9 px-4 rounded-lg spatial-btn-primary text-[13px] font-medium inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Import {validation.validCount} buildings
              </button>
            )}
          </div>
          {validation && (
            <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-white/[0.03] border border-zinc-300 dark:border-white/[0.08] text-[12.5px] space-y-1">
              <div>Valid records: <strong className="font-mono">{validation.validCount}</strong></div>
              {validation.errors.length > 0 && (
                <ul className="text-zinc-950 dark:text-white font-semibold list-disc pl-5">
                  {validation.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
