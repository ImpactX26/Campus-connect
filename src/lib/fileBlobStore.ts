/**
 * Lightweight in-memory session store for uploaded file blobs so Preview/Download
 * work on real uploaded files without bloating localStorage or initial load.
 */
interface StoredBlobEntry {
  url: string;
  mime: string;
  name: string;
}

const blobStore = new Map<string, StoredBlobEntry>();

export function saveSessionFileBlob(storedFileId: string, file: File): string {
  const existing = blobStore.get(storedFileId);
  if (existing) return existing.url;
  const url = URL.createObjectURL(file);
  blobStore.set(storedFileId, {
    url,
    mime: file.type || 'application/octet-stream',
    name: file.name,
  });
  return url;
}

export function getSessionFileBlob(storedFileId: string): StoredBlobEntry | null {
  return blobStore.get(storedFileId) || null;
}

export function clearSessionFileBlobs() {
  blobStore.forEach((entry) => URL.revokeObjectURL(entry.url));
  blobStore.clear();
}
