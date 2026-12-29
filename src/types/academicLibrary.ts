export type ApprovalStatus =
  | 'pending'
  | 'approved'
  | 'correction_requested'
  | 'rejected'
  | 'archived';

export interface LibraryDepartment {
  id: string;
  campusId: string;
  code: string;
  name: string;
  description: string;
  order: number;
  archived: boolean;
}

export interface LibraryProgramme {
  id: string;
  campusId: string;
  departmentId: string;
  code: string;
  name: string;
  semesterCount: number;
  archived: boolean;
}

export interface LibrarySemester {
  id: string;
  campusId: string;
  departmentId: string;
  programmeId: string;
  number: number;
  label: string;
  order: number;
  archived: boolean;
}

export interface LibrarySubject {
  id: string;
  campusId: string;
  departmentId: string;
  programmeId: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  storageQuotaBytes: number; // default 1 GB (1073741824)
  archived: boolean;
}

export interface ResourceCategory {
  id: string;
  campusId: string;
  slug: string;
  name: string;
  description: string;
  order: number;
  archived: boolean;
}

export interface StoredFile {
  id: string;
  campusId: string;
  sha256Hash: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  storageObjectRef: string;
  uploaderId: string;
  createdAt: string;
  refCount: number;
}

export interface LibraryDocument {
  id: string;
  campusId: string;
  departmentId: string;
  programmeId: string;
  semesterId: string;
  subjectId: string;
  categoryId: string;
  storedFileId: string;
  title: string;
  summary: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  sha256Hash: string;
  storageObjectRef: string;
  uploaderId: string;
  uploaderName: string;
  uploaderRole: 'student' | 'faculty' | 'staff' | 'admin' | 'visitor';
  uploadedAt: string;
  approvalStatus: ApprovalStatus;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  downloads: number;
  bookmarked: boolean;
  deduplicatedFromFileId?: string;
}

export interface ResourceReference {
  id: string;
  campusId: string;
  resourceId: string;
  storedFileId: string;
  subjectId: string;
  uploaderId: string;
  createdAt: string;
  active: boolean;
}

export interface FacultyAssignment {
  id: string;
  campusId: string;
  facultyId: string;
  facultyName: string;
  departmentId: string;
  subjectId: string;
  assignedAt: string;
  active: boolean;
}

export interface AcademicLibraryState {
  campusId: string;
  allowCrossDepartmentBrowse: boolean;
  departments: LibraryDepartment[];
  programmes: LibraryProgramme[];
  semesters: LibrarySemester[];
  subjects: LibrarySubject[];
  categories: ResourceCategory[];
  storedFiles: StoredFile[];
  resources: LibraryDocument[];
  resourceReferences: ResourceReference[];
  facultyAssignments: FacultyAssignment[];
}

export interface SubjectStorageSummary {
  subjectId: string;
  quotaBytes: number;
  uniqueBytesUsed: number;
  logicalBytesUsed: number;
  savedBytes: number;
  uniqueFileCount: number;
  documentCount: number;
  duplicateRefCount: number;
  usagePercent: number;
}

export interface UsnResolution {
  usn: string;
  batchYear: number;
  branchCode: string;
  departmentId: string;
  programmeId: string;
  semesterId: string;
  departmentName: string;
  programmeName: string;
  semesterLabel: string;
}
