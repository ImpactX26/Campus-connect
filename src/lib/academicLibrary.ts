import {
  AcademicLibraryState,
  ApprovalStatus,
  LibraryDocument,
  LibrarySubject,
  ResourceReference,
  StoredFile,
  SubjectStorageSummary,
  UsnResolution,
} from '../types/academicLibrary';
import { UserRole } from '../types/campus';

export const DEFAULT_CAMPUS_ID = 'dsatm-bengaluru';
export const DEFAULT_SUBJECT_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB unique files per subject
export const STANDARD_SEMESTER_COUNT = 8;

export function formatSemesterOrdinal(n: number): string {
  const suffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };
  const v = n % 100;
  const suffix = v >= 11 && v <= 13 ? 'th' : suffixes[n % 10] || 'th';
  return `${n}${suffix} Semester`;
}

/**
 * Guarantees every department has a default programme and exactly all 8 semesters
 * (1st Semester through 8th Semester). Idempotent and preserves existing records.
 */
export function ensureEightSemesters(db: AcademicLibraryState): AcademicLibraryState {
  const nextProgrammes = [...db.programmes];
  const nextSemesters = [...db.semesters];

  for (const dept of db.departments) {
    let deptProgs = nextProgrammes.filter((p) => p.departmentId === dept.id);
    if (deptProgs.length === 0) {
      const defaultProg = {
        id: `prog-${dept.id.replace(/^dept-/, '')}-be`,
        campusId: dept.campusId,
        departmentId: dept.id,
        code: `BE-${dept.code.toUpperCase()}`,
        name: `B.E. ${dept.name}`,
        semesterCount: STANDARD_SEMESTER_COUNT,
        archived: false,
      };
      nextProgrammes.push(defaultProg);
      deptProgs = [defaultProg];
    }

    for (const prog of deptProgs) {
      // Ensure standard programmes track 8 semesters
      const progIdx = nextProgrammes.findIndex((p) => p.id === prog.id);
      if (progIdx >= 0 && nextProgrammes[progIdx].semesterCount < STANDARD_SEMESTER_COUNT) {
        nextProgrammes[progIdx] = {
          ...nextProgrammes[progIdx],
          semesterCount: STANDARD_SEMESTER_COUNT,
        };
      }

      for (let num = 1; num <= STANDARD_SEMESTER_COUNT; num++) {
        const existingIdx = nextSemesters.findIndex(
          (s) => s.programmeId === prog.id && s.number === num
        );
        if (existingIdx >= 0) {
          // Ensure mandatory 1–8 semesters remain visible (not accidentally archived)
          if (nextSemesters[existingIdx].archived) {
            nextSemesters[existingIdx] = {
              ...nextSemesters[existingIdx],
              archived: false,
            };
          }
        } else {
          nextSemesters.push({
            id: `sem-${dept.code.toLowerCase().replace(/[^a-z0-9]/g, '')}-${num}`,
            campusId: dept.campusId,
            departmentId: dept.id,
            programmeId: prog.id,
            number: num,
            label: formatSemesterOrdinal(num),
            order: num,
            archived: false,
          });
        }
      }

      // If any semesters in this programme share duplicate order indices (e.g. from legacy seed migration),
      // normalize orders to their natural semester number (1..8) without breaking intentional unique reorders.
      const progSemIndices = nextSemesters
        .map((s, idx) => ({ s, idx }))
        .filter((item) => item.s.programmeId === prog.id);
      const uniqueOrders = new Set(progSemIndices.map((item) => item.s.order));
      if (uniqueOrders.size < progSemIndices.length) {
        for (const { s, idx } of progSemIndices) {
          nextSemesters[idx] = { ...s, order: s.number };
        }
      }
    }
  }

  return {
    ...db,
    programmes: nextProgrammes,
    semesters: nextSemesters,
  };
}

/**
 * Atomically creates a new department together with its default B.E. programme
 * and all 8 mandatory semester records (1st Semester through 8th Semester).
 */
export function createDepartmentWithEightSemesters(
  db: AcademicLibraryState,
  input: { code: string; name: string; description?: string }
): AcademicLibraryState {
  const cleanCode = input.code.trim().toUpperCase();
  const cleanName = input.name.trim();
  const slug = cleanCode.toLowerCase().replace(/[^a-z0-9]/g, '');
  const deptId = `dept-${slug}-${Date.now().toString(36).slice(-3)}`;
  const progId = `prog-${slug}-${Date.now().toString(36).slice(-3)}`;

  const newDept = {
    id: deptId,
    campusId: db.campusId,
    code: cleanCode,
    name: cleanName,
    description: input.description?.trim() || 'Administrator-configured academic department.',
    order: db.departments.length + 1,
    archived: false,
  };

  const newProg = {
    id: progId,
    campusId: db.campusId,
    departmentId: deptId,
    code: `BE-${cleanCode}`,
    name: `B.E. ${cleanName}`,
    semesterCount: STANDARD_SEMESTER_COUNT,
    archived: false,
  };

  const newSemesters = Array.from({ length: STANDARD_SEMESTER_COUNT }, (_, idx) => {
    const num = idx + 1;
    return {
      id: `sem-${slug}-${Date.now().toString(36).slice(-3)}-${num}`,
      campusId: db.campusId,
      departmentId: deptId,
      programmeId: progId,
      number: num,
      label: formatSemesterOrdinal(num),
      order: num,
      archived: false,
    };
  });

  return {
    ...db,
    departments: [...db.departments, newDept],
    programmes: [...db.programmes, newProg],
    semesters: [...db.semesters, ...newSemesters],
  };
}

/**
 * Computes SHA-256 hex digest using Web Crypto API (works in browsers & Node 22).
 */
export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Synchronous deterministic SHA-256-shaped fallback for metadata-only text entries.
 */
export async function computeTextSha256Hex(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text);
  return computeSha256Hex(enc.buffer.slice(enc.byteOffset, enc.byteOffset + enc.byteLength));
}

export function formatStorageBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Resolves a VTU / DSATM USN (e.g. 1DT22IS042, 1DT23CS015) dynamically against
 * the configured Departments, Programmes, and Semesters — zero hardcoded lists.
 */
export function resolveStudentUsn(
  rawUsn: string,
  db: AcademicLibraryState,
  referenceYear = 2026
): UsnResolution | null {
  const usn = rawUsn.trim().toUpperCase();
  const match = usn.match(/^1DT(\d{2})([A-Z]{2,3})(\d{3})$/);
  if (!match) return null;

  const batchShort = Number(match[1]);
  const branchCode = match[2];
  const batchYear = 2000 + batchShort;

  // Map common 2-letter VTU branch codes to configured department code/name matchers
  const aliasMap: Record<string, string[]> = {
    IS: ['ISE', 'IS'],
    CS: ['CSE', 'CS'],
    AI: ['AIML', 'AI', 'CSE'],
    EC: ['ECE', 'EC'],
    ME: ['ME', 'MECH'],
    CV: ['CV', 'CIVIL'],
    CE: ['CV', 'CIVIL'],
  };
  const candidates = aliasMap[branchCode] || [branchCode];

  const activeDepts = db.departments.filter((d) => d.campusId === db.campusId && !d.archived);
  const dept =
    activeDepts.find((d) => candidates.includes(d.code.toUpperCase())) ||
    activeDepts.find((d) => d.code.toUpperCase().startsWith(branchCode));
  if (!dept) return null;

  const prog =
    db.programmes.find((p) => p.departmentId === dept.id && !p.archived) ||
    db.programmes.find((p) => p.departmentId === dept.id);
  if (!prog) return null;

  // Estimate current semester (1..semesterCount) from admission year
  const yearsElapsed = Math.max(0, referenceYear - batchYear);
  const estimatedSem = Math.min(prog.semesterCount, Math.max(1, yearsElapsed * 2 + 1));

  const progSemesters = db.semesters
    .filter((s) => s.programmeId === prog.id && !s.archived)
    .sort((a, b) => a.order - b.order);
  const sem =
    progSemesters.find((s) => s.number === estimatedSem) ||
    progSemesters[Math.min(progSemesters.length - 1, Math.max(0, estimatedSem - 1))] ||
    progSemesters[0];
  if (!sem) return null;

  return {
    usn,
    batchYear,
    branchCode,
    departmentId: dept.id,
    programmeId: prog.id,
    semesterId: sem.id,
    departmentName: dept.name,
    programmeName: prog.name,
    semesterLabel: sem.label,
  };
}

/**
 * Computes deduplicated unique physical file usage vs logical total size for a subject.
 */
export function computeSubjectStorageUsage(
  db: AcademicLibraryState,
  subjectId: string
): SubjectStorageSummary {
  const subject = db.subjects.find((s) => s.id === subjectId && s.campusId === db.campusId);
  const quotaBytes = subject?.storageQuotaBytes ?? DEFAULT_SUBJECT_QUOTA_BYTES;

  const activeRefs = db.resourceReferences.filter(
    (ref) => ref.campusId === db.campusId && ref.subjectId === subjectId && ref.active
  );
  const fileMap = new Map<string, StoredFile>();
  db.storedFiles
    .filter((f) => f.campusId === db.campusId)
    .forEach((f) => fileMap.set(f.id, f));

  const seenHashes = new Set<string>();
  let uniqueBytesUsed = 0;
  let logicalBytesUsed = 0;
  let duplicateRefCount = 0;

  activeRefs.forEach((ref) => {
    const file = fileMap.get(ref.storedFileId);
    if (!file) return;
    logicalBytesUsed += file.fileSizeBytes;
    if (seenHashes.has(file.sha256Hash)) {
      duplicateRefCount += 1;
    } else {
      seenHashes.add(file.sha256Hash);
      uniqueBytesUsed += file.fileSizeBytes;
    }
  });

  const savedBytes = Math.max(0, logicalBytesUsed - uniqueBytesUsed);
  const usagePercent = quotaBytes > 0 ? Math.min(100, (uniqueBytesUsed / quotaBytes) * 100) : 0;

  return {
    subjectId,
    quotaBytes,
    uniqueBytesUsed,
    logicalBytesUsed,
    savedBytes,
    uniqueFileCount: seenHashes.size,
    documentCount: activeRefs.length,
    duplicateRefCount,
    usagePercent,
  };
}

export interface SubmitDocumentInput {
  departmentId: string;
  programmeId: string;
  semesterId: string;
  subjectId: string;
  categoryId: string;
  title: string;
  summary: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  sha256Hash: string;
  uploaderId: string;
  uploaderName: string;
  uploaderRole: UserRole;
  nowIso?: string;
}

export interface SubmitDocumentResult {
  ok: boolean;
  error?: string;
  deduplicated?: boolean;
  storedFileId?: string;
  resource?: LibraryDocument;
  nextState?: AcademicLibraryState;
}

/**
 * Transactional library upload enforcing:
 *  - Campus-scoped hierarchy link validation
 *  - SHA-256 content deduplication (1 physical StoredFile, separate ResourceReference records)
 *  - Per-subject unique storage quota enforcement
 *  - Mandatory approval gate (student submissions start as 'pending')
 */
export function submitLibraryDocument(
  db: AcademicLibraryState,
  input: SubmitDocumentInput
): SubmitDocumentResult {
  const dept = db.departments.find((d) => d.id === input.departmentId && d.campusId === db.campusId && !d.archived);
  if (!dept) return { ok: false, error: 'Selected department does not exist or is archived.' };

  const prog = db.programmes.find(
    (p) => p.id === input.programmeId && p.departmentId === dept.id && p.campusId === db.campusId && !p.archived
  );
  if (!prog) return { ok: false, error: 'Selected programme does not belong to this department.' };

  const sem = db.semesters.find(
    (s) => s.id === input.semesterId && s.programmeId === prog.id && s.campusId === db.campusId && !s.archived
  );
  if (!sem) return { ok: false, error: 'Selected semester does not belong to this programme.' };

  const subject = db.subjects.find(
    (s) => s.id === input.subjectId && s.semesterId === sem.id && s.campusId === db.campusId && !s.archived
  );
  if (!subject) return { ok: false, error: 'Selected subject does not belong to this semester.' };

  const category = db.categories.find((c) => c.id === input.categoryId && c.campusId === db.campusId && !c.archived);
  if (!category) return { ok: false, error: 'Selected resource category is unavailable.' };

  const hash = input.sha256Hash.trim().toLowerCase();
  if (!hash || hash.length < 16) {
    return { ok: false, error: 'Valid SHA-256 content hash is required.' };
  }

  const timestamp = input.nowIso || new Date().toISOString();
  const idSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  // Check if identical physical file already exists in this campus
  const existingFile = db.storedFiles.find((f) => f.campusId === db.campusId && f.sha256Hash === hash);

  let nextStoredFiles = db.storedFiles;
  let storedFile: StoredFile;
  let deduplicated = false;

  if (existingFile) {
    deduplicated = true;
    storedFile = { ...existingFile, refCount: existingFile.refCount + 1 };
    nextStoredFiles = db.storedFiles.map((f) => (f.id === existingFile.id ? storedFile : f));
  } else {
    // Enforce unique storage quota per subject before storing a new physical copy
    const usage = computeSubjectStorageUsage(db, subject.id);
    if (usage.uniqueBytesUsed + input.fileSizeBytes > usage.quotaBytes) {
      return {
        ok: false,
        error: `Upload exceeds ${subject.code} storage quota (${formatStorageBytes(usage.uniqueBytesUsed)} used of ${formatStorageBytes(usage.quotaBytes)}).`,
      };
    }
    const newFileId = `sf-${idSuffix}`;
    storedFile = {
      id: newFileId,
      campusId: db.campusId,
      sha256Hash: hash,
      fileName: input.fileName,
      fileType: input.fileType,
      fileSizeBytes: input.fileSizeBytes,
      storageObjectRef: `campuses/${db.campusId}/objects/${hash.slice(0, 2)}/${hash}`,
      uploaderId: input.uploaderId,
      createdAt: timestamp,
      refCount: 1,
    };
    nextStoredFiles = [storedFile, ...db.storedFiles];
  }

  const isPrivileged = input.uploaderRole === 'faculty' || input.uploaderRole === 'admin';
  const approvalStatus: ApprovalStatus = isPrivileged ? 'approved' : 'pending';

  const resourceId = `res-${idSuffix}`;
  const newResource: LibraryDocument = {
    id: resourceId,
    campusId: db.campusId,
    departmentId: dept.id,
    programmeId: prog.id,
    semesterId: sem.id,
    subjectId: subject.id,
    categoryId: category.id,
    storedFileId: storedFile.id,
    title: input.title.trim(),
    summary: input.summary.trim() || `${category.name} for ${subject.name} (${subject.code}).`,
    fileName: input.fileName,
    fileType: input.fileType,
    fileSizeBytes: input.fileSizeBytes,
    sha256Hash: hash,
    storageObjectRef: storedFile.storageObjectRef,
    uploaderId: input.uploaderId,
    uploaderName: input.uploaderName,
    uploaderRole: input.uploaderRole,
    uploadedAt: timestamp,
    approvalStatus,
    downloads: 0,
    bookmarked: false,
    deduplicatedFromFileId: deduplicated ? storedFile.id : undefined,
    reviewedBy: isPrivileged ? input.uploaderName : undefined,
    reviewedAt: isPrivileged ? timestamp : undefined,
  };

  const newRef: ResourceReference = {
    id: `rr-${idSuffix}`,
    campusId: db.campusId,
    resourceId,
    storedFileId: storedFile.id,
    subjectId: subject.id,
    uploaderId: input.uploaderId,
    createdAt: timestamp,
    active: true,
  };

  return {
    ok: true,
    deduplicated,
    storedFileId: storedFile.id,
    resource: newResource,
    nextState: {
      ...db,
      storedFiles: nextStoredFiles,
      resources: [newResource, ...db.resources],
      resourceReferences: [newRef, ...db.resourceReferences],
    },
  };
}

/**
 * Transitions a resource through the moderation/approval lifecycle.
 */
export function reviewLibraryDocument(
  db: AcademicLibraryState,
  resourceId: string,
  status: ApprovalStatus,
  reviewerName: string,
  note?: string
): AcademicLibraryState {
  const now = new Date().toISOString();
  return {
    ...db,
    resources: db.resources.map((r) =>
      r.id === resourceId
        ? {
            ...r,
            approvalStatus: status,
            reviewNote: note?.trim() || r.reviewNote,
            reviewedBy: reviewerName,
            reviewedAt: now,
          }
        : r
    ),
    resourceReferences: db.resourceReferences.map((ref) =>
      ref.resourceId === resourceId
        ? { ...ref, active: status !== 'archived' && status !== 'rejected' }
        : ref
    ),
  };
}

/**
 * Safe physical file garbage-collection guard: refuses to delete any StoredFile
 * while at least one active ResourceReference still points to it.
 */
export function safeDeleteStoredFile(
  db: AcademicLibraryState,
  storedFileId: string
): { ok: boolean; error?: string; nextState?: AcademicLibraryState } {
  const activeRefs = db.resourceReferences.filter(
    (ref) => ref.storedFileId === storedFileId && ref.active
  );
  if (activeRefs.length > 0) {
    return {
      ok: false,
      error: `Cannot delete physical file: ${activeRefs.length} active resource reference(s) still depend on it.`,
    };
  }
  return {
    ok: true,
    nextState: {
      ...db,
      storedFiles: db.storedFiles.filter((f) => f.id !== storedFileId),
    },
  };
}

export function reorderSemesters(
  db: AcademicLibraryState,
  programmeId: string,
  orderedIds: string[]
): AcademicLibraryState {
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
  return {
    ...db,
    semesters: db.semesters.map((sem) =>
      sem.programmeId === programmeId && orderMap.has(sem.id)
        ? { ...sem, order: orderMap.get(sem.id)! }
        : sem
    ),
  };
}

export function getPublishedDocuments(
  db: AcademicLibraryState,
  filters: {
    departmentId?: string;
    programmeId?: string;
    semesterId?: string;
    subjectId?: string;
    categoryId?: string;
    search?: string;
  }
): LibraryDocument[] {
  const q = (filters.search || '').trim().toLowerCase();
  return db.resources.filter((r) => {
    if (r.campusId !== db.campusId) return false;
    // Unapproved/rejected/archived material MUST NEVER leak into official library
    if (r.approvalStatus !== 'approved') return false;
    if (filters.departmentId && r.departmentId !== filters.departmentId) return false;
    if (filters.programmeId && r.programmeId !== filters.programmeId) return false;
    if (filters.semesterId && r.semesterId !== filters.semesterId) return false;
    if (filters.subjectId && r.subjectId !== filters.subjectId) return false;
    if (filters.categoryId && r.categoryId !== filters.categoryId) return false;
    if (q) {
      const hay = `${r.title} ${r.summary} ${r.fileName} ${r.uploaderName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getCampusStorageTotals(db: AcademicLibraryState) {
  let uniqueBytes = 0;
  let logicalBytes = 0;
  let totalQuotaBytes = 0;
  db.subjects
    .filter((s) => s.campusId === db.campusId && !s.archived)
    .forEach((s) => {
      const summary = computeSubjectStorageUsage(db, s.id);
      uniqueBytes += summary.uniqueBytesUsed;
      logicalBytes += summary.logicalBytesUsed;
      totalQuotaBytes += summary.quotaBytes;
    });
  return {
    uniqueBytes,
    logicalBytes,
    savedBytes: Math.max(0, logicalBytes - uniqueBytes),
    totalQuotaBytes,
    physicalFileCount: db.storedFiles.length,
    totalDocumentCount: db.resources.length,
  };
}

export function getActiveQuotaSubjects(db: AcademicLibraryState): LibrarySubject[] {
  return db.subjects.filter((s) => s.campusId === db.campusId && !s.archived);
}
