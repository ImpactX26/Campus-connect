import React, { useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  HardDrive,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AcademicLibraryState } from '../../types/academicLibrary';
import {
  DEFAULT_SUBJECT_QUOTA_BYTES,
  computeSubjectStorageUsage,
  createDepartmentWithEightSemesters,
  ensureEightSemesters,
  formatStorageBytes,
  getCampusStorageTotals,
  reorderSemesters,
  safeDeleteStoredFile,
} from '../../lib/academicLibrary';

interface LibraryAdminPanelProps {
  db: AcademicLibraryState;
  onUpdate: (next: AcademicLibraryState, message: string) => void;
  onError: (msg: string) => void;
  onReset: () => void;
}

type AdminSection = 'departments' | 'programmes' | 'semesters' | 'subjects' | 'categories' | 'faculty' | 'storage';

export function LibraryAdminPanel({ db, onUpdate, onError, onReset }: LibraryAdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('departments');

  // Form states
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [progDeptId, setProgDeptId] = useState(db.departments[0]?.id || '');
  const [progCode, setProgCode] = useState('');
  const [progName, setProgName] = useState('');
  const [progSemCount, setProgSemCount] = useState(8);

  const [semProgId, setSemProgId] = useState(db.programmes[0]?.id || '');
  const [semNumber, setSemNumber] = useState(1);
  const [semLabel, setSemLabel] = useState('');

  const [subSemId, setSubSemId] = useState(db.semesters[0]?.id || '');
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subCredits, setSubCredits] = useState(4);
  const [subQuotaMb, setSubQuotaMb] = useState(1024);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [facName, setFacName] = useState('Dr. Kavitha Rao');
  const [facSubId, setFacSubId] = useState(db.subjects[0]?.id || '');

  const storageTotals = getCampusStorageTotals(db);

  const addDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptCode.trim() || !deptName.trim()) return;
    const code = deptCode.trim().toUpperCase();
    const next = createDepartmentWithEightSemesters(db, {
      code,
      name: deptName.trim(),
    });
    onUpdate(next, `Created department ${code} with Semesters 1–8 automatically`);
    setDeptCode('');
    setDeptName('');
  };

  const addProgramme = (e: React.FormEvent) => {
    e.preventDefault();
    if (!progDeptId || !progCode.trim() || !progName.trim()) return;
    const id = `prog-${Date.now().toString(36)}`;
    const next = ensureEightSemesters({
      ...db,
      programmes: [
        ...db.programmes,
        {
          id,
          campusId: db.campusId,
          departmentId: progDeptId,
          code: progCode.trim().toUpperCase(),
          name: progName.trim(),
          semesterCount: Math.max(8, Math.min(12, progSemCount)),
          archived: false,
        },
      ],
    });
    onUpdate(next, `Added programme ${progCode.trim().toUpperCase()} with Semesters 1–8`);
    setProgCode('');
    setProgName('');
  };

  const addSemester = (e: React.FormEvent) => {
    e.preventDefault();
    const prog = db.programmes.find((p) => p.id === semProgId);
    if (!prog) return;
    const existing = db.semesters.filter((s) => s.programmeId === prog.id);
    const id = `sem-${Date.now().toString(36)}`;
    onUpdate(
      {
        ...db,
        semesters: [
          ...db.semesters,
          {
            id,
            campusId: db.campusId,
            departmentId: prog.departmentId,
            programmeId: prog.id,
            number: semNumber,
            label: semLabel.trim() || `${semNumber} Semester`,
            order: existing.length + 1,
            archived: false,
          },
        ],
      },
      `Added semester to ${prog.code}`
    );
    setSemLabel('');
  };

  const moveSemester = (progId: string, semId: string, dir: -1 | 1) => {
    const ordered = db.semesters
      .filter((s) => s.programmeId === progId)
      .sort((a, b) => a.order - b.order)
      .map((s) => s.id);
    const idx = ordered.indexOf(semId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= ordered.length) return;
    [ordered[idx], ordered[target]] = [ordered[target], ordered[idx]];
    onUpdate(reorderSemesters(db, progId, ordered), 'Reordered semesters');
  };

  const addSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const sem = db.semesters.find((s) => s.id === subSemId);
    if (!sem || !subCode.trim() || !subName.trim()) return;
    const id = `sub-${Date.now().toString(36)}`;
    onUpdate(
      {
        ...db,
        subjects: [
          ...db.subjects,
          {
            id,
            campusId: db.campusId,
            departmentId: sem.departmentId,
            programmeId: sem.programmeId,
            semesterId: sem.id,
            code: subCode.trim().toUpperCase(),
            name: subName.trim(),
            credits: subCredits,
            storageQuotaBytes: Math.max(10, subQuotaMb) * 1024 * 1024,
            archived: false,
          },
        ],
      },
      `Created subject ${subCode.trim().toUpperCase()} (${subQuotaMb} MB quota)`
    );
    setSubCode('');
    setSubName('');
  };

  const updateSubjectQuota = (subjectId: string, quotaMb: number) => {
    onUpdate(
      {
        ...db,
        subjects: db.subjects.map((s) =>
          s.id === subjectId
            ? { ...s, storageQuotaBytes: Math.max(10, quotaMb) * 1024 * 1024 }
            : s
        ),
      },
      `Updated subject storage quota to ${Math.max(10, quotaMb)} MB`
    );
  };

  const addCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    onUpdate(
      {
        ...db,
        categories: [
          ...db.categories,
          {
            id: `cat-${Date.now().toString(36)}`,
            campusId: db.campusId,
            slug,
            name: catName.trim(),
            description: catDesc.trim() || 'Custom resource category',
            order: db.categories.length + 1,
            archived: false,
          },
        ],
      },
      `Created category "${catName.trim()}"`
    );
    setCatName('');
    setCatDesc('');
  };

  const assignFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = db.subjects.find((s) => s.id === facSubId);
    if (!sub || !facName.trim()) return;
    const facultyId = `fac-${facName.trim().toLowerCase().split(' ').slice(-1)[0].replace(/[^a-z0-9]/g, '')}`;
    onUpdate(
      {
        ...db,
        facultyAssignments: [
          {
            id: `fa-${Date.now().toString(36)}`,
            campusId: db.campusId,
            facultyId,
            facultyName: facName.trim(),
            departmentId: sub.departmentId,
            subjectId: sub.id,
            assignedAt: new Date().toISOString(),
            active: true,
          },
          ...db.facultyAssignments,
        ],
      },
      `Assigned ${facName.trim()} to ${sub.code}`
    );
  };

  const tryDeletePhysicalFile = (fileId: string) => {
    const res = safeDeleteStoredFile(db, fileId);
    if (!res.ok || !res.nextState) {
      onError(res.error || 'File is still referenced.');
      return;
    }
    onUpdate(res.nextState, 'Unreferenced physical file deleted');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'departments', label: 'Departments' },
              { id: 'programmes', label: 'Programmes' },
              { id: 'semesters', label: 'Semesters' },
              { id: 'subjects', label: 'Subjects & Quotas' },
              { id: 'categories', label: 'Categories' },
              { id: 'faculty', label: 'Faculty' },
              { id: 'storage', label: 'Storage & Dedup' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium border transition-colors ${
                section === t.id
                  ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                  : 'border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdate(
                { ...db, allowCrossDepartmentBrowse: !db.allowCrossDepartmentBrowse },
                `Cross-department browsing ${!db.allowCrossDepartmentBrowse ? 'enabled' : 'restricted'}`
              )
            }
            className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[12px] font-medium"
          >
            Cross-dept browse: {db.allowCrossDepartmentBrowse ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[12px] font-medium inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* DEPARTMENTS */}
      {section === 'departments' && (
        <div className="space-y-4">
          <form onSubmit={addDepartment} className="grid sm:grid-cols-3 gap-2.5 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
            <input required value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Code (e.g. AI)" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <input required value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department full name" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <button type="submit" className="h-9 px-3 rounded-lg spatial-btn-primary text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Department
            </button>
          </form>
          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            {db.departments.map((d) => (
              <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[12px] text-zinc-950 dark:text-white mr-2">{d.code}</span>
                  <span className={`text-[13.5px] font-medium ${d.archived ? 'line-through opacity-50' : ''}`}>{d.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(
                      { ...db, departments: db.departments.map((x) => (x.id === d.id ? { ...x, archived: !x.archived } : x)) },
                      `${d.archived ? 'Restored' : 'Archived'} ${d.code}`
                    )
                  }
                  className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[11.5px] inline-flex items-center gap-1"
                >
                  <Archive className="w-3 h-3" /> {d.archived ? 'Restore' : 'Archive'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROGRAMMES */}
      {section === 'programmes' && (
        <div className="space-y-4">
          <form onSubmit={addProgramme} className="grid sm:grid-cols-5 gap-2.5 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
            <select value={progDeptId} onChange={(e) => setProgDeptId(e.target.value)} className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]">
              {db.departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code}</option>
              ))}
            </select>
            <input required value={progCode} onChange={(e) => setProgCode(e.target.value)} placeholder="Code (MTECH-AI)" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <input required value={progName} onChange={(e) => setProgName(e.target.value)} placeholder="Programme name" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <input type="number" min={1} max={12} value={progSemCount} onChange={(e) => setProgSemCount(Number(e.target.value))} placeholder="Semesters" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <button type="submit" className="h-9 px-3 rounded-lg spatial-btn-primary text-[12.5px] font-medium">Add Programme</button>
          </form>
          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            {db.programmes.map((p) => {
              const dept = db.departments.find((d) => d.id === p.departmentId);
              return (
                <div key={p.id} className="px-5 py-3.5 flex items-center justify-between text-[13px]">
                  <div>
                    <span className="font-mono text-[11.5px] text-zinc-600 dark:text-zinc-300 mr-2">{dept?.code} · {p.code}</span>
                    <span className={`font-medium ${p.archived ? 'line-through opacity-50' : ''}`}>{p.name}</span>
                    <span className="ml-2 text-[11.5px] text-zinc-600 dark:text-zinc-300">({p.semesterCount} semesters)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(
                        { ...db, programmes: db.programmes.map((x) => (x.id === p.id ? { ...x, archived: !x.archived } : x)) },
                        `${p.archived ? 'Restored' : 'Archived'} ${p.code}`
                      )
                    }
                    className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[11.5px]"
                  >
                    {p.archived ? 'Restore' : 'Archive'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SEMESTERS (with Reorder) */}
      {section === 'semesters' && (
        <div className="space-y-4">
          <form onSubmit={addSemester} className="grid sm:grid-cols-4 gap-2.5 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
            <select value={semProgId} onChange={(e) => setSemProgId(e.target.value)} className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]">
              {db.programmes.map((p) => (
                <option key={p.id} value={p.id}>{p.code}</option>
              ))}
            </select>
            <input type="number" min={1} max={12} value={semNumber} onChange={(e) => setSemNumber(Number(e.target.value))} placeholder="#" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <input value={semLabel} onChange={(e) => setSemLabel(e.target.value)} placeholder="Label (e.g. 7th Semester)" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <button type="submit" className="h-9 px-3 rounded-lg spatial-btn-primary text-[12.5px] font-medium">Add Semester</button>
          </form>
          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            {db.semesters
              .filter((s) => s.programmeId === semProgId)
              .sort((a, b) => a.order - b.order)
              .map((s) => (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between gap-3 text-[13px]">
                  <div>
                    <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300 mr-2">#{s.order}</span>
                    <span className="font-medium">{s.label}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveSemester(semProgId, s.id, -1)} aria-label="Move semester up" className="p-1.5 rounded-lg border border-zinc-300 dark:border-white/[0.1]"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveSemester(semProgId, s.id, 1)} aria-label="Move semester down" className="p-1.5 rounded-lg border border-zinc-300 dark:border-white/[0.1]"><ArrowDown className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* SUBJECTS & QUOTAS */}
      {section === 'subjects' && (
        <div className="space-y-4">
          <form onSubmit={addSubject} className="grid sm:grid-cols-6 gap-2.5 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
            <select value={subSemId} onChange={(e) => setSubSemId(e.target.value)} className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12px] sm:col-span-2">
              {db.semesters.map((s) => {
                const d = db.departments.find((x) => x.id === s.departmentId);
                return <option key={s.id} value={s.id}>{d?.code} · {s.label}</option>;
              })}
            </select>
            <input required value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Code (BCS504)" className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12px]" />
            <input required value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject name" className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12px]" />
            <input type="number" min={10} step={128} value={subQuotaMb} onChange={(e) => setSubQuotaMb(Number(e.target.value))} title="Quota (MB)" placeholder="MB" className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12px]" />
            <button type="submit" className="h-9 px-3 rounded-lg spatial-btn-primary text-[12px] font-medium">Add Subject</button>
          </form>

          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            {db.subjects.map((sub) => {
              const dept = db.departments.find((d) => d.id === sub.departmentId);
              const sem = db.semesters.find((s) => s.id === sub.semesterId);
              const usage = computeSubjectStorageUsage(db, sub.id);
              const quotaMb = Math.round((sub.storageQuotaBytes || DEFAULT_SUBJECT_QUOTA_BYTES) / (1024 * 1024));
              return (
                <div key={sub.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12.5px]">
                  <div className="space-y-0.5">
                    <div>
                      <span className="font-mono text-zinc-950 dark:text-white mr-2">{sub.code}</span>
                      <span className="font-medium">{sub.name}</span>
                      <span className="ml-2 text-zinc-600 dark:text-zinc-300">({dept?.code} · {sem?.label})</span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                      Unique used: {formatStorageBytes(usage.uniqueBytesUsed)} / {formatStorageBytes(usage.quotaBytes)}
                      {usage.savedBytes > 0 && ` · Saved ${formatStorageBytes(usage.savedBytes)}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={quotaMb}
                      onChange={(e) => updateSubjectQuota(sub.id, Number(e.target.value))}
                      aria-label={`Storage quota for ${sub.code}`}
                      className="h-8 px-2 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[11.5px] font-mono"
                    >
                      <option value={256}>256 MB</option>
                      <option value={512}>512 MB</option>
                      <option value={1024}>1 GB</option>
                      <option value={2048}>2 GB</option>
                      <option value={5120}>5 GB</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {section === 'categories' && (
        <div className="space-y-4">
          <form onSubmit={addCategory} className="grid sm:grid-cols-3 gap-2.5 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
            <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Category name" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Description" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <button type="submit" className="h-9 px-3 rounded-lg spatial-btn-primary text-[12.5px] font-medium">Add Category</button>
          </form>
          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            {db.categories.map((c) => (
              <div key={c.id} className="px-5 py-3 flex items-center justify-between text-[13px]">
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">{c.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(
                      { ...db, categories: db.categories.map((x) => (x.id === c.id ? { ...x, archived: !x.archived } : x)) },
                      `${c.archived ? 'Restored' : 'Archived'} category ${c.name}`
                    )
                  }
                  className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[11.5px]"
                >
                  {c.archived ? 'Restore' : 'Archive'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FACULTY ASSIGNMENTS */}
      {section === 'faculty' && (
        <div className="space-y-4">
          <form onSubmit={assignFaculty} className="grid sm:grid-cols-3 gap-2.5 rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
            <input required value={facName} onChange={(e) => setFacName(e.target.value)} placeholder="Faculty name" className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]" />
            <select value={facSubId} onChange={(e) => setFacSubId(e.target.value)} className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]">
              {db.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
              ))}
            </select>
            <button type="submit" className="h-9 px-3 rounded-lg spatial-btn-primary text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5" /> Assign Faculty
            </button>
          </form>
          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            {db.facultyAssignments.map((fa) => {
              const sub = db.subjects.find((s) => s.id === fa.subjectId);
              return (
                <div key={fa.id} className="px-5 py-3 flex items-center justify-between text-[13px]">
                  <div>
                    <span className="font-medium">{fa.facultyName}</span>
                    <span className="ml-2 text-zinc-600 dark:text-zinc-300">→ {sub ? `${sub.code} · ${sub.name}` : fa.subjectId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(
                        { ...db, facultyAssignments: db.facultyAssignments.filter((x) => x.id !== fa.id) },
                        'Removed faculty assignment'
                      )
                    }
                    className="h-8 px-2.5 rounded-lg border border-2 border-zinc-900 text-zinc-950 dark:border-white dark:text-white text-[11.5px]"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STORAGE & DEDUPLICATION MONITOR */}
      {section === 'storage' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Unique Stored Bytes', value: formatStorageBytes(storageTotals.uniqueBytes) },
              { label: 'Logical Total Size', value: formatStorageBytes(storageTotals.logicalBytes) },
              { label: 'Saved via SHA-256', value: formatStorageBytes(storageTotals.savedBytes) },
              { label: 'Physical / Doc Records', value: `${storageTotals.physicalFileCount} / ${storageTotals.totalDocumentCount}` },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-4">
                <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">{kpi.label}</div>
                <div className="mt-1 font-display font-semibold text-lg tabular-nums">{kpi.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
            <div className="px-5 py-3 flex items-center gap-2 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300">
              <HardDrive className="w-4 h-4 text-zinc-950 dark:text-white" />
              StoredFiles Physical Object Table (safe-delete protected)
            </div>
            {db.storedFiles.map((f) => {
              const activeRefs = db.resourceReferences.filter((r) => r.storedFileId === f.id && r.active).length;
              return (
                <div key={f.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{f.fileName}</div>
                    <div className="font-mono text-[10.5px] text-zinc-600 dark:text-zinc-300 truncate">
                      SHA-256: {f.sha256Hash.slice(0, 22)}… · {formatStorageBytes(f.fileSizeBytes)} · {activeRefs} active ref{activeRefs === 1 ? '' : 's'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => tryDeletePhysicalFile(f.id)}
                    className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[11.5px] inline-flex items-center gap-1 shrink-0 self-start sm:self-auto"
                  >
                    <Trash2 className="w-3 h-3" /> {activeRefs > 0 ? 'Delete (Protected)' : 'Delete'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
