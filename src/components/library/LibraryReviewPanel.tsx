import React, { useMemo, useState } from 'react';
import { Archive, CheckCircle2, Eye, RotateCcw, XCircle } from 'lucide-react';
import { AcademicLibraryState, ApprovalStatus, LibraryDocument } from '../../types/academicLibrary';
import { formatStorageBytes, reviewLibraryDocument } from '../../lib/academicLibrary';

interface LibraryReviewPanelProps {
  db: AcademicLibraryState;
  reviewerName: string;
  onUpdate: (next: AcademicLibraryState, message: string) => void;
  onPreview: (doc: LibraryDocument) => void;
}

export function LibraryReviewPanel({
  db,
  reviewerName,
  onUpdate,
  onPreview,
}: LibraryReviewPanelProps) {
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | 'all'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const items = useMemo(() => {
    return db.resources
      .filter((r) => (statusFilter === 'all' ? true : r.approvalStatus === statusFilter))
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }, [db.resources, statusFilter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: db.resources.length };
    db.resources.forEach((r) => {
      map[r.approvalStatus] = (map[r.approvalStatus] || 0) + 1;
    });
    return map;
  }, [db.resources]);

  const act = (doc: LibraryDocument, status: ApprovalStatus, label: string) => {
    const next = reviewLibraryDocument(db, doc.id, status, reviewerName, notes[doc.id]);
    onUpdate(next, `${label}: "${doc.title}"`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'pending', label: 'Pending' },
            { id: 'correction_requested', label: 'Corrections' },
            { id: 'approved', label: 'Approved' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'archived', label: 'Archived' },
            { id: 'all', label: 'All' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium border transition-colors ${
              statusFilter === tab.id
                ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                : 'border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200'
            }`}
          >
            {tab.label} ({counts[tab.id] || 0})
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-950 divide-y divide-zinc-300 dark:divide-white/[0.06]">
        {items.length === 0 ? (
          <div className="py-12 text-center text-[13.5px] text-zinc-700 dark:text-zinc-300">
            No documents in this review status.
          </div>
        ) : (
          items.map((doc) => {
            const dept = db.departments.find((d) => d.id === doc.departmentId);
            const sem = db.semesters.find((s) => s.id === doc.semesterId);
            const subject = db.subjects.find((s) => s.id === doc.subjectId);
            const cat = db.categories.find((c) => c.id === doc.categoryId);
            return (
              <div key={doc.id} className="p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                      {dept?.code} → {sem?.label} → {subject?.code} · {cat?.name}
                    </div>
                    <div className="text-[15px] font-medium">{doc.title}</div>
                    <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                      Uploaded by <span className="font-medium">{doc.uploaderName}</span> ({doc.uploaderId}, {doc.uploaderRole}) ·{' '}
                      <span className="font-mono">{formatStorageBytes(doc.fileSizeBytes)}</span>
                      {doc.deduplicatedFromFileId && (
                        <span className="ml-2 text-zinc-950 dark:text-white font-semibold">· SHA-256 reused</span>
                      )}
                    </div>
                    <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300">{doc.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPreview(doc)}
                    className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 self-start"
                  >
                    <Eye className="w-3.5 h-3.5" /> Inspect
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={notes[doc.id] ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                    placeholder="Optional reviewer note or correction instruction…"
                    className="flex-1 h-8 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-white/[0.03] text-[12px]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {doc.approvalStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => act(doc, 'approved', 'Approved')}
                        className="h-8 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 text-[12px] font-medium inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    {doc.approvalStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => act(doc, 'correction_requested', 'Corrections requested')}
                        className="h-8 px-3 rounded-lg border border-zinc-900 text-zinc-950 dark:border-white dark:text-white text-[12px] font-medium inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Corrections
                      </button>
                    )}
                    {doc.approvalStatus !== 'rejected' && doc.approvalStatus !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => act(doc, 'rejected', 'Rejected')}
                        className="h-8 px-3 rounded-lg border border-2 border-zinc-900 text-zinc-950 dark:border-white dark:text-white text-[12px] font-medium inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    )}
                    {doc.approvalStatus !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => act(doc, 'archived', 'Archived')}
                        className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.12] text-[12px] font-medium inline-flex items-center gap-1"
                      >
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
