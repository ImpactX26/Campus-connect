import React from 'react';
import { Copy, Download, FileText, ShieldCheck, X } from 'lucide-react';
import { AcademicLibraryState, LibraryDocument } from '../../types/academicLibrary';
import { formatStorageBytes } from '../../lib/academicLibrary';
import { getSessionFileBlob } from '../../lib/fileBlobStore';

interface DocumentPreviewModalProps {
  doc: LibraryDocument;
  db: AcademicLibraryState;
  onClose: () => void;
  onDownload: (doc: LibraryDocument) => void;
  onCopyHash: (hash: string) => void;
}

export function DocumentPreviewModal({
  doc,
  db,
  onClose,
  onDownload,
  onCopyHash,
}: DocumentPreviewModalProps) {
  const dept = db.departments.find((d) => d.id === doc.departmentId);
  const prog = db.programmes.find((p) => p.id === doc.programmeId);
  const sem = db.semesters.find((s) => s.id === doc.semesterId);
  const subject = db.subjects.find((s) => s.id === doc.subjectId);
  const cat = db.categories.find((c) => c.id === doc.categoryId);
  const storedFile = db.storedFiles.find((f) => f.id === doc.storedFileId);
  const activeRefs = db.resourceReferences.filter(
    (r) => r.storedFileId === doc.storedFileId && r.active
  ).length;
  const sessionBlob = getSessionFileBlob(doc.storedFileId);

  const statusStyle: Record<LibraryDocument['approvalStatus'], string> = {
    approved: 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white',
    pending: 'bg-white text-zinc-950 border-zinc-900 dark:bg-zinc-950 dark:text-white dark:border-white',
    correction_requested: 'bg-zinc-200 text-zinc-950 border-zinc-900 dark:bg-zinc-800 dark:text-white dark:border-white',
    rejected: 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950 dark:border-white',
    archived: 'bg-zinc-1000/10 text-zinc-800 dark:text-zinc-200 border-slate-500/20',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={doc.title}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-300 dark:border-white/[0.12] bg-white dark:bg-zinc-950 overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-3.5 border-b border-zinc-300 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-[15.5px] truncate">{doc.title}</h3>
            <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300 truncate mt-0.5">
              {dept?.code} → {sem?.label} → {subject?.code} · {cat?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-white/[0.06] shrink-0"
          >
            <X className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status + Deduplication Banner */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium border capitalize ${statusStyle[doc.approvalStatus]}`}>
              {doc.approvalStatus.replace('_', ' ')}
            </span>
            {doc.deduplicatedFromFileId && (
              <span className="px-2.5 py-1 rounded-md text-[11.5px] font-medium border border-zinc-900/35 dark:border-white/35 bg-zinc-200/70 dark:bg-white/12 text-zinc-950 dark:text-white inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                SHA-256 Deduplicated (reused physical copy)
              </span>
            )}
            <span className="text-[11.5px] font-mono text-zinc-600 dark:text-zinc-300 ml-auto">
              {activeRefs} active ref{activeRefs === 1 ? '' : 's'}
            </span>
          </div>

          {doc.reviewNote && (
            <div className="rounded-xl border border-zinc-900 bg-zinc-100 px-3.5 py-2.5 text-[12.5px] text-zinc-950 dark:border-white/60 dark:bg-zinc-900 dark:text-white">
              <strong className="font-semibold">Reviewer note:</strong> {doc.reviewNote}
            </div>
          )}

          {/* On-demand preview surface */}
          {sessionBlob && doc.fileType.startsWith('image/') ? (
            <img
              src={sessionBlob.url}
              alt={doc.fileName}
              className="w-full max-h-72 object-contain rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-black/20"
            />
          ) : sessionBlob && doc.fileType === 'application/pdf' ? (
            <iframe
              title={doc.fileName}
              src={sessionBlob.url}
              className="w-full h-72 rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white"
            />
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-300 dark:border-white/[0.12] bg-zinc-100 dark:bg-white/[0.02] p-6 text-center space-y-2">
              <FileText className="w-8 h-8 mx-auto text-zinc-950 dark:text-white" />
              <div className="text-[13.5px] font-medium">{doc.fileName}</div>
              <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300 max-w-md mx-auto leading-relaxed">
                {doc.summary}
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 pt-1">
                Seeded demo metadata — real uploaded PDFs and images preview inline here via on-demand object URLs released on close.
              </p>
            </div>
          )}

          {/* Complete Mandatory File Metadata Ledger */}
          <div className="rounded-xl border border-zinc-300 dark:border-white/[0.08] divide-y divide-zinc-300 dark:divide-white/[0.06] text-[12px]">
            {[
              { label: 'Campus ID', value: doc.campusId, mono: true },
              { label: 'Department', value: dept ? `${dept.name} (${dept.code})` : doc.departmentId },
              { label: 'Programme', value: prog ? `${prog.name} (${prog.code})` : doc.programmeId },
              { label: 'Semester', value: sem?.label || doc.semesterId },
              { label: 'Subject', value: subject ? `${subject.name} (${subject.code})` : doc.subjectId },
              { label: 'Resource Category', value: cat?.name || doc.categoryId },
              { label: 'File Name', value: doc.fileName, mono: true },
              { label: 'File Type', value: doc.fileType, mono: true },
              { label: 'File Size', value: formatStorageBytes(doc.fileSizeBytes), mono: true },
              { label: 'Uploader ID', value: `${doc.uploaderName} (${doc.uploaderId})`, mono: true },
              { label: 'Upload Timestamp', value: new Date(doc.uploadedAt).toLocaleString(), mono: true },
              { label: 'Storage Object Ref', value: storedFile?.storageObjectRef || doc.storageObjectRef, mono: true },
            ].map((row) => (
              <div key={row.label} className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-zinc-700 dark:text-zinc-300 shrink-0">{row.label}</span>
                <span className={`text-right break-all ${row.mono ? 'font-mono text-[11px]' : 'font-medium'}`}>
                  {row.value}
                </span>
              </div>
            ))}
            <div className="px-3.5 py-2.5 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-zinc-700 dark:text-zinc-300">SHA-256 Content Hash</span>
                <button
                  type="button"
                  onClick={() => onCopyHash(doc.sha256Hash)}
                  className="text-zinc-950 dark:text-white hover:underline inline-flex items-center gap-1 text-[11.5px]"
                >
                  <Copy className="w-3 h-3" /> Copy hash
                </button>
              </div>
              <code className="font-mono text-[10.5px] break-all text-zinc-800 dark:text-zinc-200 bg-zinc-200 dark:bg-white/[0.04] rounded px-2 py-1">
                {doc.sha256Hash}
              </code>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-300 dark:border-white/[0.08] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onDownload(doc)}
            className="h-9 px-4 rounded-lg spatial-btn-primary text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[13px] font-medium"
          >
            Close &amp; release
          </button>
        </div>
      </div>
    </div>
  );
}
