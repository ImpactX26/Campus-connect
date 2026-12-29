import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STANDARD_SEMESTER_COUNT,
  computeSha256Hex,
  computeSubjectStorageUsage,
  createDepartmentWithEightSemesters,
  ensureEightSemesters,
  getPublishedDocuments,
  reorderSemesters,
  resolveStudentUsn,
  reviewLibraryDocument,
  safeDeleteStoredFile,
  submitLibraryDocument,
} from './academicLibrary';
import { INITIAL_ACADEMIC_LIBRARY } from '../data/academicLibrarySeed';

test('resolveStudentUsn resolves valid DSATM USNs dynamically against configured DB', () => {
  const ise = resolveStudentUsn('1DT22IS042', INITIAL_ACADEMIC_LIBRARY, 2024);
  assert.ok(ise);
  assert.equal(ise.departmentId, 'dept-ise');
  assert.equal(ise.programmeId, 'prog-ise-be');
  assert.equal(ise.semesterLabel, '5th Semester');

  const cse = resolveStudentUsn('1dt23cs019', INITIAL_ACADEMIC_LIBRARY, 2025);
  assert.ok(cse);
  assert.equal(cse.departmentId, 'dept-cse');

  assert.equal(resolveStudentUsn('INVALID-USN', INITIAL_ACADEMIC_LIBRARY), null);
});

test('submitLibraryDocument enforces SHA-256 deduplication and separate reference records', async () => {
  const payload = new TextEncoder().encode('identical-pdf-content-for-dedup-test');
  const hash = await computeSha256Hex(payload.buffer.slice(payload.byteOffset, payload.byteOffset + payload.byteLength));
  const size = 2 * 1024 * 1024;

  // Upload 1 by Faculty (new physical StoredFile, approved immediately)
  const first = submitLibraryDocument(INITIAL_ACADEMIC_LIBRARY, {
    departmentId: 'dept-ise',
    programmeId: 'prog-ise-be',
    semesterId: 'sem-ise-5',
    subjectId: 'sub-ise-5-dbms',
    categoryId: 'cat-notes',
    title: 'Original PDF',
    summary: 'Unit 4',
    fileName: 'unit4.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: size,
    sha256Hash: hash,
    uploaderId: 'fac-kavitha',
    uploaderName: 'Dr. Kavitha Rao',
    uploaderRole: 'faculty',
  });
  assert.equal(first.ok, true);
  assert.equal(first.deduplicated, false);
  assert.ok(first.nextState && first.storedFileId);

  const beforeFiles = first.nextState.storedFiles.length;
  const beforeRefs = first.nextState.resourceReferences.length;
  const usageAfterFirst = computeSubjectStorageUsage(first.nextState, 'sub-ise-5-dbms');

  // Upload 2 by Student (IDENTICAL SHA-256 -> reuses StoredFile, 0 extra unique bytes, pending approval!)
  const second = submitLibraryDocument(first.nextState, {
    departmentId: 'dept-ise',
    programmeId: 'prog-ise-be',
    semesterId: 'sem-ise-5',
    subjectId: 'sub-ise-5-dbms',
    categoryId: 'cat-reference',
    title: 'Student Copy PDF',
    summary: 'Same bytes',
    fileName: 'unit4-copy.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: size,
    sha256Hash: hash,
    uploaderId: '1DT22IS042',
    uploaderName: 'Rohit Sharma',
    uploaderRole: 'student',
  });
  assert.equal(second.ok, true);
  assert.equal(second.deduplicated, true);
  assert.equal(second.storedFileId, first.storedFileId);
  assert.equal(second.resource?.approvalStatus, 'pending');
  assert.equal(second.nextState!.storedFiles.length, beforeFiles); // NO duplicate physical file!
  assert.equal(second.nextState!.resourceReferences.length, beforeRefs + 1); // Separate ref record!

  const usageAfterSecond = computeSubjectStorageUsage(second.nextState!, 'sub-ise-5-dbms');
  assert.equal(usageAfterSecond.uniqueBytesUsed, usageAfterFirst.uniqueBytesUsed);
  assert.equal(usageAfterSecond.savedBytes, usageAfterFirst.savedBytes + size);

  // Student pending upload MUST NOT appear in published documents
  const publishedBefore = getPublishedDocuments(second.nextState!, { subjectId: 'sub-ise-5-dbms' });
  assert.equal(publishedBefore.some((d) => d.id === second.resource!.id), false);

  // Approve -> now visible!
  const approvedState = reviewLibraryDocument(second.nextState!, second.resource!.id, 'approved', 'Dr. Kavitha Rao', 'Verified');
  const publishedAfter = getPublishedDocuments(approvedState, { subjectId: 'sub-ise-5-dbms' });
  assert.equal(publishedAfter.some((d) => d.id === second.resource!.id), true);
});

test('submitLibraryDocument blocks new unique files exceeding subject quota', () => {
  const res = submitLibraryDocument(INITIAL_ACADEMIC_LIBRARY, {
    departmentId: 'dept-ise',
    programmeId: 'prog-ise-be',
    semesterId: 'sem-ise-5',
    subjectId: 'sub-ise-5-se', // 0.5 GB quota
    categoryId: 'cat-notes',
    title: 'Huge Video Archive',
    summary: 'Over quota',
    fileName: 'huge.mp4',
    fileType: 'video/mp4',
    fileSizeBytes: 600 * 1024 * 1024, // 600 MB > 512 MB quota
    sha256Hash: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
    uploaderId: 'fac-kavitha',
    uploaderName: 'Dr. Kavitha Rao',
    uploaderRole: 'faculty',
  });
  assert.equal(res.ok, false);
  assert.match(res.error || '', /quota/i);
});

test('safeDeleteStoredFile refuses deletion while active resource references exist', () => {
  const attempt = safeDeleteStoredFile(INITIAL_ACADEMIC_LIBRARY, 'sf-dbms-notes');
  assert.equal(attempt.ok, false);
  assert.match(attempt.error || '', /active resource reference/i);
});

test('reorderSemesters updates semester ordering cleanly', () => {
  const reordered = reorderSemesters(INITIAL_ACADEMIC_LIBRARY, 'prog-ise-be', [
    'sem-ise-5',
    'sem-ise-6',
    'sem-ise-3',
    'sem-ise-4',
  ]);
  const sem5 = reordered.semesters.find((s) => s.id === 'sem-ise-5');
  const sem3 = reordered.semesters.find((s) => s.id === 'sem-ise-3');
  assert.equal(sem5?.order, 1);
  assert.equal(sem3?.order, 3);
});

test('every seeded department automatically has exactly 8 semesters (1st–8th) in order', () => {
  for (const dept of INITIAL_ACADEMIC_LIBRARY.departments) {
    const sems = INITIAL_ACADEMIC_LIBRARY.semesters
      .filter((s) => s.departmentId === dept.id && !s.archived)
      .sort((a, b) => a.order - b.order);
    assert.equal(sems.length, STANDARD_SEMESTER_COUNT, `${dept.code} should have 8 semesters`);
    assert.deepEqual(
      sems.map((s) => s.label),
      [
        '1st Semester',
        '2nd Semester',
        '3rd Semester',
        '4th Semester',
        '5th Semester',
        '6th Semester',
        '7th Semester',
        '8th Semester',
      ]
    );
    assert.deepEqual(
      sems.map((s) => s.order),
      [1, 2, 3, 4, 5, 6, 7, 8]
    );
  }
});

test('createDepartmentWithEightSemesters initializes programme and all 8 semesters automatically', () => {
  const next = createDepartmentWithEightSemesters(INITIAL_ACADEMIC_LIBRARY, {
    code: 'AIML',
    name: 'Artificial Intelligence & ML',
  });
  const newDept = next.departments.find((d) => d.code === 'AIML');
  assert.ok(newDept);
  const sems = next.semesters
    .filter((s) => s.departmentId === newDept.id)
    .sort((a, b) => a.order - b.order);
  assert.equal(sems.length, 8);
  assert.equal(sems[0].label, '1st Semester');
  assert.equal(sems[7].label, '8th Semester');
});

test('ensureEightSemesters is idempotent, backfills missing semesters, and repairs colliding order indices', () => {
  const partial = {
    ...INITIAL_ACADEMIC_LIBRARY,
    semesters: INITIAL_ACADEMIC_LIBRARY.semesters
      .filter((s) => s.number === 5)
      .map((s) => ({ ...s, order: 1 })),
  };
  const backfilled = ensureEightSemesters(partial);
  const again = ensureEightSemesters(backfilled);
  assert.equal(backfilled.semesters.length, INITIAL_ACADEMIC_LIBRARY.departments.length * 8);
  assert.equal(again.semesters.length, backfilled.semesters.length);
  for (const dept of backfilled.departments) {
    const ordered = backfilled.semesters
      .filter((s) => s.departmentId === dept.id)
      .sort((a, b) => a.order - b.order);
    assert.deepEqual(
      ordered.map((s) => s.number),
      [1, 2, 3, 4, 5, 6, 7, 8]
    );
  }
});
