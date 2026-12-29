import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { AcademicLibraryState } from '../../types/academicLibrary';
import { UserSession } from '../../types/campus';
import {
  computeSha256Hex,
  computeSubjectStorageUsage,
  computeTextSha256Hex,
  formatStorageBytes,
  submitLibraryDocument,
} from '../../lib/academicLibrary';
import { saveSessionFileBlob } from '../../lib/fileBlobStore';
import { validateUploadFile } from '../../lib/perf';

interface LibraryUploadModalProps {
  db: AcademicLibraryState;
  session: UserSession;
  initialDeptId?: string;
  initialSemId?: string;
  initialSubjectId?: string;
  initialCategoryId?: string;
  onClose: () => void;
  onSuccess: (nextDb: AcademicLibraryState, message: string) => void;
}

export function LibraryUploadModal({
  db,
  session,
  initialDeptId,
  initialSemId,
  initialSubjectId,
  initialCategoryId,
  onClose,
  onSuccess,
}: LibraryUploadModalProps) {
  const activeDepts = useMemo(
    () => db.departments.filter((d) => !d.archived).sort((a, b) => a.order - b.order),
    [db.departments]
  );

  // If teacher, pre-filter/highlight assigned subjects while still permitting permitted org
  const [departmentId, setDepartmentId] = useState(
    initialDeptId || session.departmentId || activeDepts[0]?.id || ''
  );

  const deptProgrammes = useMemo(
    () => db.programmes.filter((p) => p.departmentId === departmentId && !p.archived),
    [db.programmes, departmentId]
  );
  const [programmeId, setProgrammeId] = useState(deptProgrammes[0]?.id || '');

  useEffect(() => {
    if (!deptProgrammes.some((p) => p.id === programmeId)) {
      setProgrammeId(deptProgrammes[0]?.id || '');
    }
  }, [deptProgrammes, programmeId]);

  const progSemesters = useMemo(
    () =>
      db.semesters
        .filter((s) => s.programmeId === programmeId && !s.archived)
        .sort((a, b) => a.order - b.order),
    [db.semesters, programmeId]
  );
  const [semesterId, setSemesterId] = useState(initialSemId || progSemesters[0]?.id || '');

  useEffect(() => {
    if (!progSemesters.some((s) => s.id === semesterId)) {
      setSemesterId(progSemesters[0]?.id || '');
    }
  }, [progSemesters, semesterId]);

  const semSubjects = useMemo(
    () => db.subjects.filter((s) => s.semesterId === semesterId && !s.archived),
    [db.subjects, semesterId]
  );
  const [subjectId, setSubjectId] = useState(initialSubjectId || semSubjects[0]?.id || '');

  useEffect(() => {
    if (!semSubjects.some((s) => s.id === subjectId)) {
      setSubjectId(semSubjects[0]?.id || '');
    }
  }, [semSubjects, subjectId]);

  const activeCategories = useMemo(
    () => db.categories.filter((c) => !c.archived).sort((a, b) => a.order - b.order),
    [db.categories]
  );
  const [categoryId, setCategoryId] = useState(initialCategoryId || activeCategories[0]?.id || '');

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [computedHash, setComputedHash] = useState<string | null>(null);
  const [hashing, setHashing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const duplicateMatch = useMemo(() => {
    if (!computedHash) return null;
    return db.storedFiles.find((f) => f.sha256Hash === computedHash) || null;
  }, [db.storedFiles, computedHash]);

  const quota = useMemo(
    () => (subjectId ? computeSubjectStorageUsage(db, subjectId) : null),
    [db, subjectId]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setError(null);
    setComputedHash(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validation = validateUploadFile(file, {
      maxDocBytes: 25 * 1024 * 1024,
      maxImageBytes: 10 * 1024 * 1024,
      maxVideoBytes: 50 * 1024 * 1024,
    });
    if (!validation.ok) {
      setError(validation.error || 'Unsupported file.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setHashing(true);
    try {
      const buf = await file.arrayBuffer();
      const digest = await computeSha256Hex(buf);
      setComputedHash(digest);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } catch {
      setError('Failed to compute SHA-256 content hash for this file.');
    } finally {
      setHashing(false);
    }
  };

  const cancelUpload = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId || !categoryId) return;
    setError(null);

    const fileSizeBytes = selectedFile ? selectedFile.size : 185 * 1024;
    const fileName = selectedFile
      ? selectedFile.name
      : `${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
    const fileType = selectedFile?.type || 'application/pdf';
    const hash =
      computedHash ||
      (await computeTextSha256Hex(`${subjectId}|${categoryId}|${title.trim().toLowerCase()}`));

    setProgress(20);
    timerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
          const result = submitLibraryDocument(db, {
            departmentId,
            programmeId,
            semesterId,
            subjectId,
            categoryId,
            title,
            summary,
            fileName,
            fileType,
            fileSizeBytes,
            sha256Hash: hash,
            uploaderId: session.usn || session.userId || session.email,
            uploaderName: session.name,
            uploaderRole: session.role,
          });
          if (!result.ok || !result.nextState || !result.storedFileId) {
            setError(result.error || 'Upload rejected.');
            return 0;
          }
          if (selectedFile && !result.deduplicated) {
            saveSessionFileBlob(result.storedFileId, selectedFile);
          } else if (selectedFile && result.deduplicated) {
            saveSessionFileBlob(result.storedFileId, selectedFile);
          }
          const statusMsg =
            session.role === 'student'
              ? 'Submitted for teacher/admin approval'
              : 'Published to Academic Library';
          const dedupMsg = result.deduplicated ? ' · SHA-256 duplicate reused (0 B added)' : '';
          onSuccess(result.nextState, `${statusMsg}${dedupMsg}`);
          return 0;
        }
        return prev + 28;
      });
    }, 110);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-zinc-300 dark:border-white/[0.12] bg-white dark:bg-zinc-950 p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display font-semibold text-[16.5px]">
              {session.role === 'student' ? 'Submit Academic Contribution' : 'Upload Academic Resource'}
            </h3>
            <p className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5">
              {session.role === 'student'
                ? 'Student uploads remain Pending until approved by faculty or admin.'
                : 'Published directly into the selected department hierarchy.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              cancelUpload();
              onClose();
            }}
            aria-label="Close upload modal"
          >
            <X className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
          </button>
        </div>

        {/* Cascading Hierarchy Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-zinc-700 dark:text-zinc-300 mb-1">Department</label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]"
            >
              {activeDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-700 dark:text-zinc-300 mb-1">Programme</label>
            <select
              value={programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]"
            >
              {deptProgrammes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-700 dark:text-zinc-300 mb-1">Semester</label>
            <select
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]"
            >
              {progSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-700 dark:text-zinc-300 mb-1">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]"
            >
              {semSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-700 dark:text-zinc-300 mb-1">Resource Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[12.5px]"
          >
            {activeCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {quota && (
          <div className="rounded-xl border border-zinc-300 dark:border-white/[0.08] bg-zinc-100 dark:bg-white/[0.02] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-zinc-700 dark:text-zinc-300">Subject unique storage quota</span>
              <span className="font-mono font-medium">
                {formatStorageBytes(quota.uniqueBytesUsed)} / {formatStorageBytes(quota.quotaBytes)}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-zinc-900 dark:bg-white transition-all"
                style={{ width: `${Math.min(100, quota.usagePercent)}%` }}
              />
            </div>
            {quota.savedBytes > 0 && (
              <div className="text-[11px] text-zinc-950 dark:text-white font-semibold">
                {formatStorageBytes(quota.savedBytes)} saved via SHA-256 deduplication
              </div>
            )}
          </div>
        )}

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Document title"
          className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
        />
        <textarea
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Brief description of units / topics covered"
          className="w-full p-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] resize-none"
        />

        <div className="space-y-2">
          <label className="block text-[11.5px] text-zinc-700 dark:text-zinc-300">
            Select file (PDF/PPT/DOC ≤ 25 MB, Image ≤ 10 MB) — SHA-256 computed locally
          </label>
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.ppt,.pptx,.doc,.docx"
            onChange={handleFileChange}
            className="w-full text-[12px] text-zinc-700 dark:text-zinc-300 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-slate-200 dark:file:bg-white/[0.08] file:text-slate-700 dark:file:text-zinc-100"
          />
          {hashing && <div className="text-[11px] text-zinc-600 dark:text-zinc-300">Computing SHA-256 digest…</div>}
          {computedHash && !duplicateMatch && (
            <div className="rounded-lg border border-zinc-900/40 bg-zinc-100 px-3 py-2 text-[11px] text-zinc-950 dark:border-white/40 dark:bg-zinc-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-mono">Unique file · SHA-256: {computedHash.slice(0, 18)}…</span>
            </div>
          )}
          {duplicateMatch && (
            <div className="rounded-lg border border-zinc-900/35 dark:border-white/35 bg-zinc-200/70 dark:bg-white/12 px-3 py-2 text-[11.5px] text-zinc-950 dark:text-white flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Identical content detected (<code className="font-mono">{duplicateMatch.fileName}</code>). Will reuse the single stored copy with <strong>0 B</strong> added to quota and create a separate resource reference.
              </span>
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-2 border-zinc-900 bg-zinc-100 px-3 py-2 text-[12px] text-zinc-950 dark:border-white dark:bg-zinc-900 dark:text-white flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {progress > 0 && (
          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-zinc-900 dark:bg-white transition-all duration-100"
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
              <span>Uploading… {Math.min(100, progress)}%</span>
              <button type="button" onClick={cancelUpload} className="text-zinc-950 dark:text-white underline hover:underline font-sans">
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={progress > 0 || hashing || !subjectId || !categoryId}
          className="w-full h-10 rounded-lg spatial-btn-primary text-[13.5px] font-medium disabled:opacity-50"
        >
          {session.role === 'student' ? 'Submit for Approval' : 'Publish Resource'}
        </button>
      </motion.form>
    </div>
  );
}
