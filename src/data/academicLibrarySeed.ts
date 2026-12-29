import {
  AcademicLibraryState,
  FacultyAssignment,
  LibraryDepartment,
  LibraryDocument,
  LibraryProgramme,
  LibrarySemester,
  LibrarySubject,
  ResourceCategory,
  ResourceReference,
  StoredFile,
} from '../types/academicLibrary';
import {
  DEFAULT_CAMPUS_ID,
  DEFAULT_SUBJECT_QUOTA_BYTES,
  ensureEightSemesters,
} from '../lib/academicLibrary';

const C = DEFAULT_CAMPUS_ID;
const Q = DEFAULT_SUBJECT_QUOTA_BYTES; // 1 GB default per subject

const CATEGORIES: ResourceCategory[] = [
  { id: 'cat-notes', campusId: C, slug: 'notes', name: 'Notes', description: 'Lecture notes & unit handouts', order: 1, archived: false },
  { id: 'cat-pyq', campusId: C, slug: 'pyq', name: 'Previous Year Question Papers', description: 'VTU & internal exam papers', order: 2, archived: false },
  { id: 'cat-assignments', campusId: C, slug: 'assignments', name: 'Assignments', description: 'Tutorials, problem sets & rubrics', order: 3, archived: false },
  { id: 'cat-presentations', campusId: C, slug: 'presentations', name: 'Presentations', description: 'Faculty slide decks & seminars', order: 4, archived: false },
  { id: 'cat-manuals', campusId: C, slug: 'lab-manuals', name: 'Lab Manuals', description: 'Experiment sheets & viva guides', order: 5, archived: false },
  { id: 'cat-syllabus', campusId: C, slug: 'syllabus', name: 'Syllabus', description: 'Official scheme & course outcomes', order: 6, archived: false },
  { id: 'cat-reference', campusId: C, slug: 'reference', name: 'Reference Materials', description: 'Textbooks, cheat sheets & guides', order: 7, archived: false },
];

const DEPARTMENTS: LibraryDepartment[] = [
  { id: 'dept-ise', campusId: C, code: 'ISE', name: 'Information Science & Engineering', description: 'Software systems, databases, cloud & data engineering.', order: 1, archived: false },
  { id: 'dept-cse', campusId: C, code: 'CSE', name: 'Computer Science & Engineering', description: 'Algorithms, systems, AI/ML & distributed computing.', order: 2, archived: false },
  { id: 'dept-ece', campusId: C, code: 'ECE', name: 'Electronics & Communication', description: 'Embedded systems, VLSI, DSP & wireless networks.', order: 3, archived: false },
  { id: 'dept-me', campusId: C, code: 'ME', name: 'Mechanical Engineering', description: 'Thermodynamics, CAD/CAM, robotics & manufacturing.', order: 4, archived: false },
  { id: 'dept-cv', campusId: C, code: 'CV', name: 'Civil Engineering', description: 'Structures, geotechnical, survey & transportation.', order: 5, archived: false },
];

const PROGRAMMES: LibraryProgramme[] = [
  { id: 'prog-ise-be', campusId: C, departmentId: 'dept-ise', code: 'BE-ISE', name: 'B.E. Information Science & Eng.', semesterCount: 8, archived: false },
  { id: 'prog-cse-be', campusId: C, departmentId: 'dept-cse', code: 'BE-CSE', name: 'B.E. Computer Science & Eng.', semesterCount: 8, archived: false },
  { id: 'prog-ece-be', campusId: C, departmentId: 'dept-ece', code: 'BE-ECE', name: 'B.E. Electronics & Comm.', semesterCount: 8, archived: false },
  { id: 'prog-me-be', campusId: C, departmentId: 'dept-me', code: 'BE-ME', name: 'B.E. Mechanical Engineering', semesterCount: 8, archived: false },
  { id: 'prog-cv-be', campusId: C, departmentId: 'dept-cv', code: 'BE-CV', name: 'B.E. Civil Engineering', semesterCount: 8, archived: false },
];

const SEMESTERS: LibrarySemester[] = [
  // ISE (1..8, highlighting 5th)
  { id: 'sem-ise-3', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', number: 3, label: '3rd Semester', order: 3, archived: false },
  { id: 'sem-ise-4', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', number: 4, label: '4th Semester', order: 4, archived: false },
  { id: 'sem-ise-5', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', number: 5, label: '5th Semester', order: 5, archived: false },
  { id: 'sem-ise-6', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', number: 6, label: '6th Semester', order: 6, archived: false },
  // CSE
  { id: 'sem-cse-5', campusId: C, departmentId: 'dept-cse', programmeId: 'prog-cse-be', number: 5, label: '5th Semester', order: 5, archived: false },
  { id: 'sem-cse-6', campusId: C, departmentId: 'dept-cse', programmeId: 'prog-cse-be', number: 6, label: '6th Semester', order: 6, archived: false },
  // ECE
  { id: 'sem-ece-5', campusId: C, departmentId: 'dept-ece', programmeId: 'prog-ece-be', number: 5, label: '5th Semester', order: 5, archived: false },
  // Mechanical
  { id: 'sem-me-5', campusId: C, departmentId: 'dept-me', programmeId: 'prog-me-be', number: 5, label: '5th Semester', order: 5, archived: false },
  // Civil
  { id: 'sem-cv-5', campusId: C, departmentId: 'dept-cv', programmeId: 'prog-cv-be', number: 5, label: '5th Semester', order: 5, archived: false },
];

const SUBJECTS: LibrarySubject[] = [
  // ISE 5th Semester (flagship example from brief)
  { id: 'sub-ise-5-dbms', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', code: 'BCS503', name: 'Database Management Systems', credits: 4, storageQuotaBytes: Q, archived: false },
  { id: 'sub-ise-5-cn', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', code: 'BCS502', name: 'Computer Networks', credits: 4, storageQuotaBytes: Q, archived: false },
  { id: 'sub-ise-5-se', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', code: 'BCS501', name: 'Software Engineering & PM', credits: 3, storageQuotaBytes: Math.round(0.5 * Q), archived: false },
  // ISE 6th
  { id: 'sub-ise-6-fsd', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-6', code: 'BIS601', name: 'Full Stack Development', credits: 4, storageQuotaBytes: Q, archived: false },
  // ISE 3rd & 4th
  { id: 'sub-ise-3-dsa', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-3', code: 'BCS304', name: 'Data Structures & Applications', credits: 4, storageQuotaBytes: Q, archived: false },
  { id: 'sub-ise-4-os', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-4', code: 'BCS403', name: 'Operating Systems', credits: 4, storageQuotaBytes: Q, archived: false },
  // CSE
  { id: 'sub-cse-5-tc', campusId: C, departmentId: 'dept-cse', programmeId: 'prog-cse-be', semesterId: 'sem-cse-5', code: 'BCS503C', name: 'Theory of Computation', credits: 4, storageQuotaBytes: Q, archived: false },
  { id: 'sub-cse-6-ml', campusId: C, departmentId: 'dept-cse', programmeId: 'prog-cse-be', semesterId: 'sem-cse-6', code: 'BCS602', name: 'Machine Learning', credits: 4, storageQuotaBytes: Math.round(2 * Q), archived: false },
  // ECE
  { id: 'sub-ece-5-dsp', campusId: C, departmentId: 'dept-ece', programmeId: 'prog-ece-be', semesterId: 'sem-ece-5', code: 'BEC502', name: 'Digital Signal Processing', credits: 4, storageQuotaBytes: Q, archived: false },
  // Mechanical
  { id: 'sub-me-5-tom', campusId: C, departmentId: 'dept-me', programmeId: 'prog-me-be', semesterId: 'sem-me-5', code: 'BME502', name: 'Theory of Machines', credits: 4, storageQuotaBytes: Q, archived: false },
  // Civil
  { id: 'sub-cv-5-sa', campusId: C, departmentId: 'dept-cv', programmeId: 'prog-cv-be', semesterId: 'sem-cv-5', code: 'BCV501', name: 'Structural Analysis II', credits: 4, storageQuotaBytes: Q, archived: false },
];

const FACULTY_ASSIGNMENTS: FacultyAssignment[] = [
  { id: 'fa-1', campusId: C, facultyId: 'fac-kavitha', facultyName: 'Dr. Kavitha Rao', departmentId: 'dept-ise', subjectId: 'sub-ise-5-dbms', assignedAt: '2026-08-01T09:00:00Z', active: true },
  { id: 'fa-2', campusId: C, facultyId: 'fac-kavitha', facultyName: 'Dr. Kavitha Rao', departmentId: 'dept-cse', subjectId: 'sub-cse-6-ml', assignedAt: '2026-08-01T09:05:00Z', active: true },
  { id: 'fa-3', campusId: C, facultyId: 'fac-rajesh', facultyName: 'Prof. Rajesh Kulkarni', departmentId: 'dept-ise', subjectId: 'sub-ise-5-cn', assignedAt: '2026-08-02T10:00:00Z', active: true },
  { id: 'fa-4', campusId: C, facultyId: 'fac-ananya', facultyName: 'Dr. Ananya Bhat', departmentId: 'dept-ece', subjectId: 'sub-ece-5-dsp', assignedAt: '2026-08-03T11:00:00Z', active: true },
  { id: 'fa-5', campusId: C, facultyId: 'fac-suresh', facultyName: 'Prof. Suresh Gowda', departmentId: 'dept-me', subjectId: 'sub-me-5-tom', assignedAt: '2026-08-04T09:30:00Z', active: true },
  { id: 'fa-6', campusId: C, facultyId: 'fac-meera', facultyName: 'Dr. Meera Nair', departmentId: 'dept-cv', subjectId: 'sub-cv-5-sa', assignedAt: '2026-08-05T14:00:00Z', active: true },
];

// Realistic SHA-256 digests (note sf-dbms-notes is referenced by TWO resources to showcase deduplication!)
const H_DBMS_NOTES = 'a3f1d8c29b44e0712fa8d19e5c3b7714a6021e9c88b43d2f0e91a542bc708112';
const H_DBMS_PYQ = '9e2b4a7180c5d3f6e1a9b2c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f701';
const H_DBMS_LAB = '5c8d1f2e3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c02';
const H_DBMS_SLIDES = '7b3e9d1c2f4a6b8c0d2e4f6a8b0c2d4e6f8a0b2c4d6e8f0a2b4c6d8e0f2a4b03';
const H_DBMS_SYL = '2d4f6a8c0e2a4c6e8a0c2e4a6c8e0a2c4e6a8c0e2a4c6e8a0c2e4a6c8e0a2c04';
const H_DBMS_ASGN = '8f0a2b4c6d8e0f2a4b6c8d0e2f4a6b8c0d2e4f6a8b0c2d4e6f8a0b2c4d6e8f05';
const H_DBMS_REF = '4e6a8c0e2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f06';
const H_CSE_ML = '1c3e5a7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a07';
const H_ECE_DSP = '6b8d0f2a4c6e8a0c2e4f6a8c0e2a4c6e8a0c2e4f6a8c0e2a4c6e8a0c2e4f6a08';
const H_ME_TOM = '3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a3c5e7b9d1f3a09';
const H_CV_SA = '0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f10';
const H_PENDING = 'f1e2d3c4b5a69788796a5b4c3d2e1f00112233445566778899aabbccddeeff11';

const MB = 1024 * 1024;

const STORED_FILES: StoredFile[] = [
  { id: 'sf-dbms-notes', campusId: C, sha256Hash: H_DBMS_NOTES, fileName: 'DBMS-Unit1-3-Relational-SQL.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(14.6 * MB), storageObjectRef: `campuses/${C}/objects/a3/${H_DBMS_NOTES}`, uploaderId: 'fac-kavitha', createdAt: '2026-10-12T08:30:00Z', refCount: 2 },
  { id: 'sf-dbms-pyq', campusId: C, sha256Hash: H_DBMS_PYQ, fileName: 'VTU-DBMS-2023-2025-Papers.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(8.2 * MB), storageObjectRef: `campuses/${C}/objects/9e/${H_DBMS_PYQ}`, uploaderId: 'fac-kavitha', createdAt: '2026-11-04T11:15:00Z', refCount: 1 },
  { id: 'sf-dbms-lab', campusId: C, sha256Hash: H_DBMS_LAB, fileName: 'BCS503-SQL-PLSQL-Lab-Manual.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(11.4 * MB), storageObjectRef: `campuses/${C}/objects/5c/${H_DBMS_LAB}`, uploaderId: 'fac-kavitha', createdAt: '2026-09-20T09:00:00Z', refCount: 1 },
  { id: 'sf-dbms-slides', campusId: C, sha256Hash: H_DBMS_SLIDES, fileName: 'Normalization-BCNF-Decks.pptx', fileType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', fileSizeBytes: Math.round(19.8 * MB), storageObjectRef: `campuses/${C}/objects/7b/${H_DBMS_SLIDES}`, uploaderId: 'fac-kavitha', createdAt: '2026-11-18T14:20:00Z', refCount: 1 },
  { id: 'sf-dbms-syl', campusId: C, sha256Hash: H_DBMS_SYL, fileName: 'VTU-2022-Scheme-BCS503-Syllabus.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(1.9 * MB), storageObjectRef: `campuses/${C}/objects/2d/${H_DBMS_SYL}`, uploaderId: 'admin-dsatm', createdAt: '2026-08-10T07:00:00Z', refCount: 1 },
  { id: 'sf-dbms-asgn', campusId: C, sha256Hash: H_DBMS_ASGN, fileName: 'Assignment-2-ER-Modeling.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(3.1 * MB), storageObjectRef: `campuses/${C}/objects/8f/${H_DBMS_ASGN}`, uploaderId: 'fac-kavitha', createdAt: '2026-11-26T10:10:00Z', refCount: 1 },
  { id: 'sf-dbms-ref', campusId: C, sha256Hash: H_DBMS_REF, fileName: 'Elmasri-Navathe-Summary-Guide.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(24.5 * MB), storageObjectRef: `campuses/${C}/objects/4e/${H_DBMS_REF}`, uploaderId: 'fac-kavitha', createdAt: '2026-10-02T15:00:00Z', refCount: 1 },
  { id: 'sf-cse-ml', campusId: C, sha256Hash: H_CSE_ML, fileName: 'BCS602-ML-Algorithms-Handbook.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(28.0 * MB), storageObjectRef: `campuses/${C}/objects/1c/${H_CSE_ML}`, uploaderId: 'fac-kavitha', createdAt: '2026-11-12T12:00:00Z', refCount: 1 },
  { id: 'sf-ece-dsp', campusId: C, sha256Hash: H_ECE_DSP, fileName: 'BEC502-FFT-Filter-Notes.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(12.3 * MB), storageObjectRef: `campuses/${C}/objects/6b/${H_ECE_DSP}`, uploaderId: 'fac-ananya', createdAt: '2026-11-08T09:45:00Z', refCount: 1 },
  { id: 'sf-me-tom', campusId: C, sha256Hash: H_ME_TOM, fileName: 'BME502-Kinematics-Gear-Trains.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(9.7 * MB), storageObjectRef: `campuses/${C}/objects/3a/${H_ME_TOM}`, uploaderId: 'fac-suresh', createdAt: '2026-10-28T13:30:00Z', refCount: 1 },
  { id: 'sf-cv-sa', campusId: C, sha256Hash: H_CV_SA, fileName: 'BCV501-Moment-Distribution-Solved.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(15.2 * MB), storageObjectRef: `campuses/${C}/objects/0f/${H_CV_SA}`, uploaderId: 'fac-meera', createdAt: '2026-11-01T16:15:00Z', refCount: 1 },
  { id: 'sf-pending', campusId: C, sha256Hash: H_PENDING, fileName: 'DBMS-Concurrency-CheatSheet-Student.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(4.4 * MB), storageObjectRef: `campuses/${C}/objects/f1/${H_PENDING}`, uploaderId: '1DT22IS042', createdAt: '2026-12-28T17:20:00Z', refCount: 1 },
];

const RESOURCES: LibraryDocument[] = [
  { id: 'res-dbms-notes', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-notes', storedFileId: 'sf-dbms-notes', title: 'Units 1–3: Relational Algebra, ER & SQL', summary: 'Annotated classroom notes covering ER diagrams, relational calculus, joins, views, and nested queries.', fileName: 'DBMS-Unit1-3-Relational-SQL.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(14.6 * MB), sha256Hash: H_DBMS_NOTES, storageObjectRef: `campuses/${C}/objects/a3/${H_DBMS_NOTES}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-10-12T08:30:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-10-12T08:30:00Z', downloads: 342, bookmarked: true },
  { id: 'res-dbms-notes-dup', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-reference', storedFileId: 'sf-dbms-notes', title: 'Shared Copy: Relational & SQL Revision Pack', summary: 'Student reference re-upload matched by SHA-256 hash — zero extra physical storage consumed.', fileName: 'DBMS-Unit1-3-Relational-SQL.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(14.6 * MB), sha256Hash: H_DBMS_NOTES, storageObjectRef: `campuses/${C}/objects/a3/${H_DBMS_NOTES}`, uploaderId: '1DT22IS018', uploaderName: 'Neha Kulkarni', uploaderRole: 'student', uploadedAt: '2026-12-19T11:10:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-12-20T09:00:00Z', downloads: 48, bookmarked: false, deduplicatedFromFileId: 'sf-dbms-notes' },
  { id: 'res-dbms-pyq', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-pyq', storedFileId: 'sf-dbms-pyq', title: 'VTU Solved Question Papers (2023–2025)', summary: 'Past semester papers with marking scheme tips on normalization and transaction serializability.', fileName: 'VTU-DBMS-2023-2025-Papers.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(8.2 * MB), sha256Hash: H_DBMS_PYQ, storageObjectRef: `campuses/${C}/objects/9e/${H_DBMS_PYQ}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-11-04T11:15:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-11-04T11:15:00Z', downloads: 519, bookmarked: true },
  { id: 'res-dbms-lab', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-manuals', storedFileId: 'sf-dbms-lab', title: 'SQL, Triggers & MongoDB Lab Manual', summary: 'Complete 10-experiment lab workbook with sample datasets, schema scripts, and viva questions.', fileName: 'BCS503-SQL-PLSQL-Lab-Manual.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(11.4 * MB), sha256Hash: H_DBMS_LAB, storageObjectRef: `campuses/${C}/objects/5c/${H_DBMS_LAB}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-09-20T09:00:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-09-20T09:00:00Z', downloads: 274, bookmarked: false },
  { id: 'res-dbms-slides', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-presentations', storedFileId: 'sf-dbms-slides', title: 'Functional Dependencies, 3NF & BCNF Deck', summary: 'Visual walkthrough of lossless-join decomposition, canonical cover, and closure proofs.', fileName: 'Normalization-BCNF-Decks.pptx', fileType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', fileSizeBytes: Math.round(19.8 * MB), sha256Hash: H_DBMS_SLIDES, storageObjectRef: `campuses/${C}/objects/7b/${H_DBMS_SLIDES}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-11-18T14:20:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-11-18T14:20:00Z', downloads: 196, bookmarked: false },
  { id: 'res-dbms-syl', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-syllabus', storedFileId: 'sf-dbms-syl', title: 'VTU 2022 Scheme — BCS503 Official Syllabus', summary: 'Official credit matrix, CO-PO mapping, CIE/SEE blueprint, and prescribed textbook editions.', fileName: 'VTU-2022-Scheme-BCS503-Syllabus.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(1.9 * MB), sha256Hash: H_DBMS_SYL, storageObjectRef: `campuses/${C}/objects/2d/${H_DBMS_SYL}`, uploaderId: 'admin-dsatm', uploaderName: 'DSATM Academic Dean', uploaderRole: 'admin', uploadedAt: '2026-08-10T07:00:00Z', approvalStatus: 'approved', reviewedBy: 'DSATM Academic Dean', reviewedAt: '2026-08-10T07:00:00Z', downloads: 410, bookmarked: false },
  { id: 'res-dbms-asgn', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-assignments', storedFileId: 'sf-dbms-asgn', title: 'Assignment 2: EER Modeling & Normalization', summary: 'Case study assignment with evaluation rubric for hospital and university booking schemas.', fileName: 'Assignment-2-ER-Modeling.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(3.1 * MB), sha256Hash: H_DBMS_ASGN, storageObjectRef: `campuses/${C}/objects/8f/${H_DBMS_ASGN}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-11-26T10:10:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-11-26T10:10:00Z', downloads: 154, bookmarked: false },
  { id: 'res-dbms-ref', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-reference', storedFileId: 'sf-dbms-ref', title: 'Fundamentals of Database Systems Summary Guide', summary: 'Quick-reference chapter summaries covering B+ trees, indexing, ARIES recovery, and 2PL.', fileName: 'Elmasri-Navathe-Summary-Guide.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(24.5 * MB), sha256Hash: H_DBMS_REF, storageObjectRef: `campuses/${C}/objects/4e/${H_DBMS_REF}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-10-02T15:00:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-10-02T15:00:00Z', downloads: 288, bookmarked: false },
  { id: 'res-cse-ml', campusId: C, departmentId: 'dept-cse', programmeId: 'prog-cse-be', semesterId: 'sem-cse-6', subjectId: 'sub-cse-6-ml', categoryId: 'cat-notes', storedFileId: 'sf-cse-ml', title: 'Supervised Learning & SVM Complete Notes', summary: 'Decision trees, gradient descent, bias-variance tradeoff, kernels, and evaluation metrics.', fileName: 'BCS602-ML-Algorithms-Handbook.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(28.0 * MB), sha256Hash: H_CSE_ML, storageObjectRef: `campuses/${C}/objects/1c/${H_CSE_ML}`, uploaderId: 'fac-kavitha', uploaderName: 'Dr. Kavitha Rao', uploaderRole: 'faculty', uploadedAt: '2026-11-12T12:00:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Kavitha Rao', reviewedAt: '2026-11-12T12:00:00Z', downloads: 230, bookmarked: false },
  { id: 'res-ece-dsp', campusId: C, departmentId: 'dept-ece', programmeId: 'prog-ece-be', semesterId: 'sem-ece-5', subjectId: 'sub-ece-5-dsp', categoryId: 'cat-notes', storedFileId: 'sf-ece-dsp', title: 'DFT, FFT & FIR Filter Design Notes', summary: 'Radix-2 butterfly derivations, windowing techniques, and solved numerical problems.', fileName: 'BEC502-FFT-Filter-Notes.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(12.3 * MB), sha256Hash: H_ECE_DSP, storageObjectRef: `campuses/${C}/objects/6b/${H_ECE_DSP}`, uploaderId: 'fac-ananya', uploaderName: 'Dr. Ananya Bhat', uploaderRole: 'faculty', uploadedAt: '2026-11-08T09:45:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Ananya Bhat', reviewedAt: '2026-11-08T09:45:00Z', downloads: 165, bookmarked: false },
  { id: 'res-me-tom', campusId: C, departmentId: 'dept-me', programmeId: 'prog-me-be', semesterId: 'sem-me-5', subjectId: 'sub-me-5-tom', categoryId: 'cat-notes', storedFileId: 'sf-me-tom', title: 'Balancing, Governors & Gear Trains', summary: 'Graphical and analytical solutions for spur gears, epicyclic trains, and cam profiles.', fileName: 'BME502-Kinematics-Gear-Trains.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(9.7 * MB), sha256Hash: H_ME_TOM, storageObjectRef: `campuses/${C}/objects/3a/${H_ME_TOM}`, uploaderId: 'fac-suresh', uploaderName: 'Prof. Suresh Gowda', uploaderRole: 'faculty', uploadedAt: '2026-10-28T13:30:00Z', approvalStatus: 'approved', reviewedBy: 'Prof. Suresh Gowda', reviewedAt: '2026-10-28T13:30:00Z', downloads: 112, bookmarked: false },
  { id: 'res-cv-sa', campusId: C, departmentId: 'dept-cv', programmeId: 'prog-cv-be', semesterId: 'sem-cv-5', subjectId: 'sub-cv-5-sa', categoryId: 'cat-pyq', storedFileId: 'sf-cv-sa', title: 'Moment Distribution & Matrix Methods Solved', summary: 'Step-by-step solved portal frame and continuous beam problems from VTU exams.', fileName: 'BCV501-Moment-Distribution-Solved.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(15.2 * MB), sha256Hash: H_CV_SA, storageObjectRef: `campuses/${C}/objects/0f/${H_CV_SA}`, uploaderId: 'fac-meera', uploaderName: 'Dr. Meera Nair', uploaderRole: 'faculty', uploadedAt: '2026-11-01T16:15:00Z', approvalStatus: 'approved', reviewedBy: 'Dr. Meera Nair', reviewedAt: '2026-11-01T16:15:00Z', downloads: 98, bookmarked: false },
  // Pending student submission (MUST remain hidden from published library until approved!)
  { id: 'res-pending-1', campusId: C, departmentId: 'dept-ise', programmeId: 'prog-ise-be', semesterId: 'sem-ise-5', subjectId: 'sub-ise-5-dbms', categoryId: 'cat-reference', storedFileId: 'sf-pending', title: 'Concurrency Control & Deadlock Cheat Sheet', summary: 'Student-contributed 4-page summary comparing 2PL, timestamp ordering, and wound-wait.', fileName: 'DBMS-Concurrency-CheatSheet-Student.pdf', fileType: 'application/pdf', fileSizeBytes: Math.round(4.4 * MB), sha256Hash: H_PENDING, storageObjectRef: `campuses/${C}/objects/f1/${H_PENDING}`, uploaderId: '1DT22IS042', uploaderName: 'Rohit Sharma', uploaderRole: 'student', uploadedAt: '2026-12-28T17:20:00Z', approvalStatus: 'pending', downloads: 0, bookmarked: false },
];

const RESOURCE_REFERENCES: ResourceReference[] = RESOURCES.map((r) => ({
  id: `rr-${r.id}`,
  campusId: r.campusId,
  resourceId: r.id,
  storedFileId: r.storedFileId,
  subjectId: r.subjectId,
  uploaderId: r.uploaderId,
  createdAt: r.uploadedAt,
  active: r.approvalStatus !== 'archived' && r.approvalStatus !== 'rejected',
}));

export const INITIAL_ACADEMIC_LIBRARY: AcademicLibraryState = ensureEightSemesters({
  campusId: C,
  allowCrossDepartmentBrowse: true,
  departments: DEPARTMENTS,
  programmes: PROGRAMMES,
  semesters: SEMESTERS,
  subjects: SUBJECTS,
  categories: CATEGORIES,
  storedFiles: STORED_FILES,
  resources: RESOURCES,
  resourceReferences: RESOURCE_REFERENCES,
  facultyAssignments: FACULTY_ASSIGNMENTS,
});
