import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Layers,
  Lock,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { LIBRARY_IMAGE } from '../data/demoCampus';
import { LibraryDocument } from '../types/academicLibrary';
import {
  computeSubjectStorageUsage,
  formatStorageBytes,
  getPublishedDocuments,
} from '../lib/academicLibrary';
import { getSessionFileBlob } from '../lib/fileBlobStore';
import { DocumentPreviewModal } from '../components/library/DocumentPreviewModal';
import { LibraryUploadModal } from '../components/library/LibraryUploadModal';

const LibraryReviewPanel = lazy(() =>
  import('../components/library/LibraryReviewPanel').then((m) => ({
    default: m.LibraryReviewPanel,
  }))
);
const LibraryAdminPanel = lazy(() =>
  import('../components/library/LibraryAdminPanel').then((m) => ({
    default: m.LibraryAdminPanel,
  }))
);

type LibraryTab = 'browse' | 'assigned' | 'submissions' | 'review' | 'manage';

export function LibraryPage() {
  const {
    session,
    academicLibrary: db,
    setAcademicLibrary,
    resetAcademicLibrary,
    pushToast,
  } = useCampus();

  const [activeTab, setActiveTab] = useState<LibraryTab>('browse');

  // Strict hierarchy drill-down state
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(() => {
    if (session.departmentId && db.departments.some((d) => d.id === session.departmentId && !d.archived)) {
      return session.departmentId;
    }
    return null;
  });
  const [selectedProgId, setSelectedProgId] = useState<string | null>(session.programmeId || null);
  const [selectedSemId, setSelectedSemId] = useState<string | null>(session.semesterId || null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<LibraryDocument | null>(null);

  // Sync student registered hierarchy automatically on USN login/role switch
  useEffect(() => {
    if (session.role === 'student' && session.departmentId) {
      setSelectedDeptId(session.departmentId);
      setSelectedProgId(session.programmeId || null);
      setSelectedSemId(session.semesterId || null);
      setSelectedSubjectId(null);
      setSelectedCategoryId(null);
      setActiveTab('browse');
    } else if (session.role === 'faculty') {
      setActiveTab('assigned');
    } else if (session.role === 'admin') {
      setActiveTab('browse');
    } else {
      setActiveTab('browse');
    }
  }, [session.role, session.usn, session.departmentId, session.programmeId, session.semesterId]);

  const activeDepts = useMemo(
    () => db.departments.filter((d) => !d.archived).sort((a, b) => a.order - b.order),
    [db.departments]
  );

  // Cross-department policy enforcement for students
  const visibleDepts = useMemo(() => {
    if (session.role === 'student' && !db.allowCrossDepartmentBrowse && session.departmentId) {
      return activeDepts.filter((d) => d.id === session.departmentId);
    }
    return activeDepts;
  }, [activeDepts, session.role, session.departmentId, db.allowCrossDepartmentBrowse]);

  const selectedDept = db.departments.find((d) => d.id === selectedDeptId) || null;
  const deptProgrammes = useMemo(
    () => db.programmes.filter((p) => p.departmentId === selectedDeptId && !p.archived),
    [db.programmes, selectedDeptId]
  );

  // Auto-select first programme when entering a department
  useEffect(() => {
    if (selectedDeptId && (!selectedProgId || !deptProgrammes.some((p) => p.id === selectedProgId))) {
      setSelectedProgId(deptProgrammes[0]?.id || null);
    }
  }, [selectedDeptId, selectedProgId, deptProgrammes]);

  const selectedProg = db.programmes.find((p) => p.id === selectedProgId) || null;
  const progSemesters = useMemo(
    () =>
      db.semesters
        .filter((s) => s.programmeId === selectedProgId && !s.archived)
        .sort((a, b) => a.order - b.order),
    [db.semesters, selectedProgId]
  );

  const selectedSem = db.semesters.find((s) => s.id === selectedSemId) || null;
  const semSubjects = useMemo(
    () =>
      db.subjects.filter(
        (s) => s.semesterId === selectedSemId && !s.archived
      ),
    [db.subjects, selectedSemId]
  );

  const selectedSubject = db.subjects.find((s) => s.id === selectedSubjectId) || null;
  const activeCategories = useMemo(
    () => db.categories.filter((c) => !c.archived).sort((a, b) => a.order - b.order),
    [db.categories]
  );
  const selectedCategory = db.categories.find((c) => c.id === selectedCategoryId) || null;

  // Strictly scoped published documents (NEVER unapproved or flat unfiltered dump!)
  const scopedDocuments = useMemo(() => {
    if (!selectedSubjectId) return [];
    return getPublishedDocuments(db, {
      departmentId: selectedDeptId || undefined,
      programmeId: selectedProgId || undefined,
      semesterId: selectedSemId || undefined,
      subjectId: selectedSubjectId,
      categoryId: selectedCategoryId || undefined,
      search,
    });
  }, [db, selectedDeptId, selectedProgId, selectedSemId, selectedSubjectId, selectedCategoryId, search]);

  // Scoped "Recently Added" inside selected department or semester (max 3 items)
  const recentlyAdded = useMemo(() => {
    return getPublishedDocuments(db, {
      departmentId: selectedDeptId || undefined,
      semesterId: selectedSemId || undefined,
    })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      .slice(0, 3);
  }, [db, selectedDeptId, selectedSemId]);

  // Faculty assigned subjects
  const assignedSubjects = useMemo(() => {
    const facId = session.userId || '';
    const linkedIds = new Set(
      db.facultyAssignments
        .filter((fa) => fa.active && (fa.facultyId === facId || fa.facultyName === session.name))
        .map((fa) => fa.subjectId)
    );
    return db.subjects.filter((s) => !s.archived && linkedIds.has(s.id));
  }, [db.facultyAssignments, db.subjects, session.userId, session.name]);

  // Student personal submissions (all statuses including pending / corrections / rejected)
  const mySubmissions = useMemo(() => {
    const uploaderKey = session.usn || session.userId || session.email;
    return db.resources
      .filter((r) => r.uploaderId === uploaderKey || r.uploaderName === session.name)
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }, [db.resources, session.usn, session.userId, session.name, session.email]);

  const pendingReviewCount = useMemo(
    () => db.resources.filter((r) => r.approvalStatus === 'pending').length,
    [db.resources]
  );

  const canReview = session.role === 'faculty' || session.role === 'admin';
  const canManage = session.role === 'admin';

  const navigateToSubject = (subId: string) => {
    const sub = db.subjects.find((s) => s.id === subId);
    if (!sub) return;
    setSelectedDeptId(sub.departmentId);
    setSelectedProgId(sub.programmeId);
    setSelectedSemId(sub.semesterId);
    setSelectedSubjectId(sub.id);
    setSelectedCategoryId(null);
    setActiveTab('browse');
  };

  const toggleBookmark = (docId: string) => {
    setAcademicLibrary((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === docId ? { ...r, bookmarked: !r.bookmarked } : r
      ),
    }));
  };

  const handleDownload = (doc: LibraryDocument) => {
    setAcademicLibrary((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === doc.id ? { ...r, downloads: r.downloads + 1 } : r
      ),
    }));
    const blob = getSessionFileBlob(doc.storedFileId);
    if (blob) {
      const a = document.createElement('a');
      a.href = blob.url;
      a.download = doc.fileName;
      a.click();
      pushToast(`Downloading "${doc.fileName}"`, 'info');
    } else {
      pushToast(`Download queued for "${doc.fileName}" (${formatStorageBytes(doc.fileSizeBytes)})`, 'info');
    }
  };

  const statusBadge = (status: LibraryDocument['approvalStatus']) => {
    const map: Record<LibraryDocument['approvalStatus'], string> = {
      approved: 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950',
      pending: 'border border-zinc-900 bg-white text-zinc-950 dark:border-white dark:bg-zinc-950 dark:text-white',
      correction_requested: 'bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:text-white',
      rejected: 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950',
      archived: 'bg-zinc-1000/10 text-zinc-700 dark:text-zinc-300',
    };
    return (
      <span className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${map[status]}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const selectedSubjectQuota = selectedSubject
    ? computeSubjectStorageUsage(db, selectedSubject.id)
    : null;

  return (
    <div className="space-y-6">
      {/* Elevated 3D Header Banner */}
      <div className="relative rounded-3xl overflow-hidden spatial-hero-slab p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <img
          src={LIBRARY_IMAGE}
          alt="DSATM Central Library quiet study floor"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/82 to-black/35" />
        <div className="relative z-10 space-y-1.5">
          <div className="text-[11.5px] font-mono text-white">
            {db.campusId} · {session.usn ? `USN ${session.usn}` : `${session.role.toUpperCase()} ACCESS`}
          </div>
          <h2 className="font-display font-semibold text-2xl sm:text-3xl text-white">
            Hierarchical Academic Library
          </h2>
          <p className="text-[13px] text-zinc-200 max-w-xl">
            Department → Programme → Semester → Subject → Category → Documents with SHA-256 deduplication &amp; 1 GB default subject quotas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="relative z-10 h-10 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 border border-white shadow-[0_3px_0_#a1a1aa,0_10px_24px_-8px_rgba(0,0,0,0.65)] active:translate-y-[2px] text-[13px] font-semibold inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto transition-all"
        >
          <Upload className="w-4 h-4" />
          {session.role === 'student' ? 'Submit Resource' : 'Upload Resource'}
        </button>
      </div>

      {/* Role-aware Workspace Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-300 dark:border-white/[0.08] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('browse')}
          className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
            activeTab === 'browse'
              ? 'spatial-btn-primary'
              : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.05]'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" /> Browse Library
        </button>
        {session.role === 'faculty' && (
          <button
            type="button"
            onClick={() => setActiveTab('assigned')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'assigned'
                ? 'spatial-btn-primary'
                : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.05]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> My Subjects ({assignedSubjects.length})
          </button>
        )}
        {session.role === 'student' && (
          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'submissions'
                ? 'spatial-btn-primary'
                : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.05]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> My Submissions ({mySubmissions.length})
          </button>
        )}
        {canReview && (
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'review'
                ? 'spatial-btn-primary'
                : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.05]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Review Queue ({pendingReviewCount})
          </button>
        )}
        {canManage && (
          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'manage'
                ? 'spatial-btn-primary'
                : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.05]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" /> Manage Structure
          </button>
        )}
      </div>

      {/* === TAB 1: HIERARCHICAL BROWSE === */}
      {activeTab === 'browse' && (
        <div className="space-y-6">
          {/* Interactive Hierarchy Breadcrumb */}
          <nav
            aria-label="Academic Library hierarchy"
            className="flex flex-wrap items-center gap-1.5 px-4 py-3 rounded-2xl spatial-slab text-[12.5px]"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedDeptId(null);
                setSelectedProgId(null);
                setSelectedSemId(null);
                setSelectedSubjectId(null);
                setSelectedCategoryId(null);
              }}
              className={`font-medium hover:text-black dark:hover:text-white ${
                !selectedDeptId ? 'text-zinc-950 dark:text-white' : 'text-zinc-700 dark:text-zinc-300'
              }`}
            >
              DSATM
            </button>

            {selectedDept && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSemId(null);
                    setSelectedSubjectId(null);
                    setSelectedCategoryId(null);
                  }}
                  className={`font-medium hover:text-black dark:hover:text-white ${
                    !selectedSemId ? 'text-zinc-950 dark:text-white' : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {selectedDept.code}
                </button>
              </>
            )}

            {selectedSem && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubjectId(null);
                    setSelectedCategoryId(null);
                  }}
                  className={`font-medium hover:text-black dark:hover:text-white ${
                    !selectedSubjectId ? 'text-zinc-950 dark:text-white' : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {selectedSem.label}
                </button>
              </>
            )}

            {selectedSubject && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={`font-medium hover:text-black dark:hover:text-white ${
                    !selectedCategoryId ? 'text-zinc-950 dark:text-white' : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {selectedSubject.code} · {selectedSubject.name}
                </button>
              </>
            )}

            {selectedCategory && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
                <span className="font-medium text-zinc-950 dark:text-white">
                  {selectedCategory.name}
                </span>
              </>
            )}

            {session.role === 'student' && !db.allowCrossDepartmentBrowse && (
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-zinc-950 dark:text-white font-semibold">
                <Lock className="w-3 h-3" /> Restricted to home department
              </span>
            )}
          </nav>

          {/* LEVEL 1: DEPARTMENTS */}
          {!selectedDeptId && (
            <div className="space-y-3">
              <div className="text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300">
                Select a Department
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleDepts.map((dept) => {
                  const subCount = db.subjects.filter((s) => s.departmentId === dept.id && !s.archived).length;
                  const docCount = getPublishedDocuments(db, { departmentId: dept.id }).length;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => {
                        setSelectedDeptId(dept.id);
                        setSelectedProgId(null);
                        setSelectedSemId(null);
                        setSelectedSubjectId(null);
                        setSelectedCategoryId(null);
                      }}
                      className="text-left p-5 rounded-2xl spatial-slab spatial-slab-interactive hover:-translate-y-1 transition-transform space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[12px] font-semibold text-zinc-950 dark:text-white">{dept.code}</span>
                        <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300">{docCount} docs</span>
                      </div>
                      <h3 className="font-display font-semibold text-[15.5px]">{dept.name}</h3>
                      <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {dept.description}
                      </p>
                      <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300 pt-1">
                        8 semesters (1st–8th) · {subCount} {subCount === 1 ? 'subject' : 'subjects'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* LEVEL 2: PROGRAMME & SEMESTER SELECTION */}
          {selectedDept && !selectedSemId && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-semibold text-[17px]">
                    {selectedDept.name} ({selectedDept.code})
                  </h3>
                  <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300">
                    Choose a programme and semester to view subjects.
                  </p>
                </div>
                {deptProgrammes.length > 1 && (
                  <div className="flex gap-1.5">
                    {deptProgrammes.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedProgId(p.id)}
                        className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border ${
                          selectedProgId === p.id
                            ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                            : 'border-zinc-300 dark:border-white/[0.1]'
                        }`}
                      >
                        {p.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {progSemesters.map((sem) => {
                  const subCount = db.subjects.filter((s) => s.semesterId === sem.id && !s.archived).length;
                  const docCount = getPublishedDocuments(db, { semesterId: sem.id }).length;
                  return (
                    <button
                      key={sem.id}
                      type="button"
                      onClick={() => {
                        setSelectedSemId(sem.id);
                        setSelectedSubjectId(null);
                        setSelectedCategoryId(null);
                      }}
                      className="text-left p-4 rounded-2xl spatial-slab spatial-slab-interactive hover:-translate-y-1 transition-transform space-y-1.5"
                    >
                      <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                        {selectedProg?.code} · Sem {sem.number}
                      </div>
                      <div className="font-display font-semibold text-[15px]">{sem.label}</div>
                      <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                        {subCount === 0
                          ? 'No subjects yet · Open empty section'
                          : `${subCount} ${subCount === 1 ? 'subject' : 'subjects'} · ${docCount} published docs`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* LEVEL 3: SUBJECTS IN SELECTED SEMESTER */}
          {selectedDept && selectedSem && !selectedSubjectId && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-[17px]">
                    {selectedDept.code} → {selectedSem.label} Subjects
                  </h3>
                  <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300">
                    Select a subject to browse resource categories and documents.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {progSemesters.map((sem) => (
                    <button
                      key={sem.id}
                      type="button"
                      onClick={() => setSelectedSemId(sem.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium border ${
                        sem.id === selectedSemId
                          ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                          : 'border-zinc-300 dark:border-white/[0.1] text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      Sem {sem.number}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {semSubjects.length === 0 ? (
                  <div className="col-span-full py-12 px-6 text-center rounded-2xl spatial-slab border-dashed space-y-2.5">
                    <FolderOpen className="w-7 h-7 mx-auto text-zinc-600 dark:text-zinc-300" />
                    <div className="text-[15px] font-display font-semibold">
                      {selectedDept.code} · {selectedSem.label} is ready
                    </div>
                    <p className="text-[13px] text-zinc-700 dark:text-zinc-300 max-w-md mx-auto">
                      No subjects or academic documents have been uploaded to {selectedSem.label} yet. This section remains active so faculty and administrators can add subjects anytime.
                    </p>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('manage')}
                        className="mt-2 h-9 px-4 rounded-lg spatial-btn-primary text-[12.5px] font-medium inline-flex items-center gap-1.5"
                      >
                        <Settings2 className="w-3.5 h-3.5" /> Add subjects in Manage Structure
                      </button>
                    )}
                  </div>
                ) : (
                  semSubjects.map((sub) => {
                    const usage = computeSubjectStorageUsage(db, sub.id);
                    const docCount = getPublishedDocuments(db, { subjectId: sub.id }).length;
                    const fac = db.facultyAssignments.find((fa) => fa.subjectId === sub.id && fa.active);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setSelectedSubjectId(sub.id);
                          setSelectedCategoryId(null);
                        }}
                        className="text-left p-5 rounded-2xl spatial-slab spatial-slab-interactive hover:-translate-y-1 transition-transform space-y-3"
                      >
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="font-mono font-semibold text-zinc-950 dark:text-white">{sub.code}</span>
                          <span className="text-zinc-600 dark:text-zinc-300">{sub.credits} credits · {docCount} docs</span>
                        </div>
                        <div className="font-display font-semibold text-[15.5px]">{sub.name}</div>
                        {fac && (
                          <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                            Faculty: {fac.facultyName}
                          </div>
                        )}
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-[10.5px] font-mono text-zinc-600 dark:text-zinc-300">
                            <span>{formatStorageBytes(usage.uniqueBytesUsed)} used</span>
                            <span>{formatStorageBytes(usage.quotaBytes)} quota</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                            <div className="h-full bg-zinc-900 dark:bg-white" style={{ width: `${Math.max(2, usage.usagePercent)}%` }} />
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Scoped Recently Added strip */}
              {recentlyAdded.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <div className="text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300">
                    Recently added in {selectedDept.code} · {selectedSem.label}
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {recentlyAdded.map((doc) => {
                      const sub = db.subjects.find((s) => s.id === doc.subjectId);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="text-left p-3.5 rounded-xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 hover:border-zinc-900 dark:border-white/60 transition-colors"
                        >
                          <div className="text-[11px] font-mono text-zinc-950 dark:text-white">{sub?.code}</div>
                          <div className="text-[13px] font-medium truncate mt-0.5">{doc.title}</div>
                          <div className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-1">
                            {formatStorageBytes(doc.fileSizeBytes)} · {new Date(doc.uploadedAt).toLocaleDateString()}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 4 & 5: RESOURCE CATEGORIES + DOCUMENTS */}
          {selectedSubject && (
            <div className="space-y-5">
              {/* Subject Header + Quota Bar */}
              <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11.5px] font-mono text-zinc-950 dark:text-white">
                    {selectedDept?.code} → {selectedSem?.label} → {selectedSubject.code}
                  </div>
                  <h3 className="font-display font-semibold text-lg">{selectedSubject.name}</h3>
                </div>
                {selectedSubjectQuota && (
                  <div className="w-full lg:w-72 space-y-1.5">
                    <div className="flex justify-between text-[11.5px] font-mono">
                      <span className="text-zinc-700 dark:text-zinc-300">Unique Storage</span>
                      <span>
                        {formatStorageBytes(selectedSubjectQuota.uniqueBytesUsed)} /{' '}
                        {formatStorageBytes(selectedSubjectQuota.quotaBytes)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full bg-zinc-900 dark:bg-white"
                        style={{ width: `${Math.max(2, selectedSubjectQuota.usagePercent)}%` }}
                      />
                    </div>
                    {selectedSubjectQuota.savedBytes > 0 && (
                      <div className="text-[11px] text-zinc-950 dark:text-white font-semibold">
                        {formatStorageBytes(selectedSubjectQuota.savedBytes)} saved via SHA-256 deduplication ({selectedSubjectQuota.duplicateRefCount} reused ref)
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Dynamic Resource Category Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    selectedCategoryId === null
                      ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                      : 'border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 hover:border-zinc-900 dark:border-white/60'
                  }`}
                >
                  <div className="text-[12px] font-medium">All Categories</div>
                  <div className={`text-[11px] font-mono mt-1 ${selectedCategoryId === null ? 'text-zinc-200 dark:text-zinc-800' : 'text-zinc-600 dark:text-zinc-300'}`}>
                    {getPublishedDocuments(db, { subjectId: selectedSubject.id }).length} docs
                  </div>
                </button>
                {activeCategories.map((cat) => {
                  const count = getPublishedDocuments(db, {
                    subjectId: selectedSubject.id,
                    categoryId: cat.id,
                  }).length;
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                          : 'border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 hover:border-zinc-900 dark:border-white/60'
                      }`}
                    >
                      <div className="text-[11.5px] font-medium line-clamp-2 leading-snug">
                        {cat.name}
                      </div>
                      <div className={`text-[11px] font-mono mt-1 ${active ? 'text-zinc-200 dark:text-zinc-800' : 'text-zinc-600 dark:text-zinc-300'}`}>
                        {count} {count === 1 ? 'doc' : 'docs'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Search within selected subject/category */}
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-600 dark:text-zinc-300 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search documents in ${selectedSubject.code}${selectedCategory ? ` · ${selectedCategory.name}` : ''}…`}
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-zinc-300 dark:border-white/[0.09] bg-white dark:bg-zinc-950 text-[13.5px] focus:outline-none focus:border-zinc-900 dark:border-white"
                />
              </div>

              {/* Published Documents List (Strictly approved & scoped!) */}
              <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.14] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.1]">
                {scopedDocuments.length === 0 ? (
                  <div className="py-12 text-center text-[13.5px] text-zinc-700 dark:text-zinc-300">
                    No approved documents in this category yet.
                  </div>
                ) : (
                  scopedDocuments.map((doc) => {
                    const cat = db.categories.find((c) => c.id === doc.categoryId);
                    return (
                      <div
                        key={doc.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-12 rounded-lg border border-zinc-300 dark:border-white/[0.08] bg-zinc-100 dark:bg-white/[0.04] flex flex-col items-center justify-center shrink-0 text-[9px] font-mono uppercase text-zinc-600 dark:text-zinc-300">
                            <FileText className="w-4 h-4 text-zinc-950 dark:text-white mb-0.5" />
                            {doc.fileName.split('.').pop()?.slice(0, 4) || 'doc'}
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-zinc-700 dark:text-zinc-300">
                              <span>{cat?.name}</span>
                              {doc.deduplicatedFromFileId && (
                                <span className="text-zinc-950 dark:text-white font-semibold font-medium">
                                  · SHA-256 reused
                                </span>
                              )}
                            </div>
                            <div className="text-[15px] font-medium">{doc.title}</div>
                            <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300 max-w-2xl leading-relaxed">
                              {doc.summary}
                            </p>
                            <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                              {doc.uploaderName} · {formatStorageBytes(doc.fileSizeBytes)} · {doc.downloads} downloads · SHA-256 {doc.sha256Hash.slice(0, 10)}…
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(doc.id)}
                            aria-label={doc.bookmarked ? 'Remove bookmark' : 'Bookmark document'}
                            className={`h-9 w-9 rounded-lg border flex items-center justify-center ${
                              doc.bookmarked
                                ? 'border-zinc-900 dark:border-white bg-zinc-200/70 dark:bg-white/12 text-zinc-950 dark:text-white'
                                : 'border-zinc-300 dark:border-white/[0.1] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            <Bookmark className="w-4 h-4" fill={doc.bookmarked ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[12.5px] font-medium inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5" /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className="h-9 px-3 rounded-lg spatial-btn-primary text-[12.5px] font-medium inline-flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" /> Save
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* === TAB 2: TEACHER ASSIGNED SUBJECTS === */}
      {activeTab === 'assigned' && (
        <div className="space-y-4">
          <p className="text-[13px] text-zinc-700 dark:text-zinc-300">
            Subjects assigned to <strong className="text-zinc-950 dark:text-white">{session.name}</strong> via FacultyAssignments.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {assignedSubjects.length === 0 ? (
              <div className="col-span-full py-10 text-center text-[13.5px] text-zinc-700 dark:text-zinc-300 rounded-2xl border border-dashed border-zinc-300 dark:border-white/[0.1]">
                No subjects assigned yet. Administrators can assign faculty under Manage Structure.
              </div>
            ) : (
              assignedSubjects.map((sub) => {
                const dept = db.departments.find((d) => d.id === sub.departmentId);
                const sem = db.semesters.find((s) => s.id === sub.semesterId);
                const usage = computeSubjectStorageUsage(db, sub.id);
                return (
                  <div key={sub.id} className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-5 space-y-3">
                    <div className="text-[11.5px] font-mono text-zinc-950 dark:text-white">
                      {dept?.code} → {sem?.label} → {sub.code}
                    </div>
                    <h3 className="font-display font-semibold text-[15.5px]">{sub.name}</h3>
                    <div className="text-[11.5px] font-mono text-zinc-600 dark:text-zinc-300">
                      {formatStorageBytes(usage.uniqueBytesUsed)} / {formatStorageBytes(usage.quotaBytes)} · {usage.documentCount} files
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => navigateToSubject(sub.id)}
                        className="flex-1 h-9 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[12.5px] font-medium"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeptId(sub.departmentId);
                          setSelectedProgId(sub.programmeId);
                          setSelectedSemId(sub.semesterId);
                          setSelectedSubjectId(sub.id);
                          setUploadOpen(true);
                        }}
                        className="flex-1 h-9 rounded-lg spatial-btn-primary text-[12.5px] font-medium"
                      >
                        Upload
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* === TAB 3: STUDENT SUBMISSIONS === */}
      {activeTab === 'submissions' && (
        <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.14] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.1]">
          {mySubmissions.length === 0 ? (
            <div className="py-12 text-center text-[13.5px] text-zinc-700 dark:text-zinc-300">
              You have not submitted any academic resources yet.
            </div>
          ) : (
            mySubmissions.map((doc) => {
              const sub = db.subjects.find((s) => s.id === doc.subjectId);
              const cat = db.categories.find((c) => c.id === doc.categoryId);
              return (
                <div key={doc.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {statusBadge(doc.approvalStatus)}
                      <span className="text-[11.5px] font-mono text-zinc-600 dark:text-zinc-300">
                        {sub?.code} · {cat?.name}
                      </span>
                    </div>
                    <div className="text-[15px] font-medium">{doc.title}</div>
                    {doc.reviewNote && (
                      <div className="text-[12px] text-zinc-950 dark:text-white font-semibold">
                        Note: {doc.reviewNote}
                      </div>
                    )}
                    <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                      {formatStorageBytes(doc.fileSizeBytes)} · Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[12.5px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Eye className="w-3.5 h-3.5" /> Metadata
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* === TAB 4: REVIEW QUEUE (Lazy) === */}
      {activeTab === 'review' && canReview && (
        <Suspense fallback={<div className="h-48 rounded-2xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />}>
          <LibraryReviewPanel
            db={db}
            reviewerName={session.name}
            onUpdate={(next, msg) => {
              setAcademicLibrary(next);
              pushToast(msg);
            }}
            onPreview={(doc) => setPreviewDoc(doc)}
          />
        </Suspense>
      )}

      {/* === TAB 5: ADMIN DYNAMIC CONFIGURATION (Lazy) === */}
      {activeTab === 'manage' && canManage && (
        <Suspense fallback={<div className="h-48 rounded-2xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />}>
          <LibraryAdminPanel
            db={db}
            onUpdate={(next, msg) => {
              setAcademicLibrary(next);
              pushToast(msg);
            }}
            onError={(msg) => pushToast(msg, 'error')}
            onReset={resetAcademicLibrary}
          />
        </Suspense>
      )}

      {/* Document Preview & Full Metadata Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          doc={previewDoc}
          db={db}
          onClose={() => setPreviewDoc(null)}
          onDownload={handleDownload}
          onCopyHash={(hash) => {
            navigator.clipboard?.writeText(hash);
            pushToast('SHA-256 hash copied', 'info');
          }}
        />
      )}

      {/* Hierarchical Upload Modal */}
      {uploadOpen && (
        <LibraryUploadModal
          db={db}
          session={session}
          initialDeptId={selectedDeptId || undefined}
          initialSemId={selectedSemId || undefined}
          initialSubjectId={selectedSubjectId || undefined}
          initialCategoryId={selectedCategoryId || undefined}
          onClose={() => setUploadOpen(false)}
          onSuccess={(nextDb, msg) => {
            setAcademicLibrary(nextDb);
            setUploadOpen(false);
            pushToast(msg);
            if (session.role === 'student') {
              setActiveTab('submissions');
            }
          }}
        />
      )}

      {/* Clean footnote showing normalized link counts */}
      <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5 pt-1">
        <Layers className="w-3.5 h-3.5" />
        <span>
          {db.departments.filter((d) => !d.archived).length} depts · {db.semesters.filter((s) => !s.archived).length} semesters · {db.subjects.filter((s) => !s.archived).length} subjects · {db.categories.filter((c) => !c.archived).length} categories · {db.storedFiles.length} unique StoredFiles · {db.resourceReferences.length} ResourceReferences
        </span>
      </div>
    </div>
  );
}
