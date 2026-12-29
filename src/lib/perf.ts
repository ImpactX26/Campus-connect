import { CampusState, NavRoute } from '../types/campus';

export interface DeviceCapabilityInput {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  saveData?: boolean;
  effectiveType?: string;
  reducedMotion?: boolean;
  viewportWidth?: number;
}

export interface DeviceCapabilityProfile {
  isLowEnd: boolean;
  isMobile: boolean;
  shouldDefaultLite: boolean;
  reasons: string[];
  recommendedDpr: number;
  maxFps: number;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  saveData: boolean;
  effectiveType: string | null;
}

export function evaluateDeviceCapabilities(input: DeviceCapabilityInput): DeviceCapabilityProfile {
  const reasons: string[] = [];
  const cores = typeof input.hardwareConcurrency === 'number' && input.hardwareConcurrency > 0 ? input.hardwareConcurrency : null;
  const mem = typeof input.deviceMemory === 'number' && input.deviceMemory > 0 ? input.deviceMemory : null;
  const saveData = Boolean(input.saveData);
  const effectiveType = input.effectiveType || null;
  const isMobile = typeof input.viewportWidth === 'number' ? input.viewportWidth < 768 : false;

  if (cores !== null && cores <= 4) reasons.push(`Low CPU threads (${cores})`);
  if (mem !== null && mem <= 4) reasons.push(`Limited memory (${mem} GB)`);
  if (saveData) reasons.push('Data Saver enabled');
  if (effectiveType && /(^2g$|^slow-2g$|^3g$)/i.test(effectiveType)) {
    reasons.push(`Constrained network (${effectiveType})`);
  }
  if (input.reducedMotion) reasons.push('Reduced motion preference');

  const isLowEnd =
    (cores !== null && cores <= 4) ||
    (mem !== null && mem <= 4) ||
    saveData ||
    Boolean(effectiveType && /(^2g$|^slow-2g$|^3g$)/i.test(effectiveType));

  const shouldDefaultLite = isLowEnd || Boolean(input.reducedMotion);

  return {
    isLowEnd,
    isMobile,
    shouldDefaultLite,
    reasons,
    recommendedDpr: isLowEnd || isMobile ? 1 : 1.75,
    maxFps: isLowEnd ? 30 : isMobile ? 45 : 60,
    hardwareConcurrency: cores,
    deviceMemory: mem,
    saveData,
    effectiveType,
  };
}

export function detectDeviceCapabilities(): DeviceCapabilityProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return evaluateDeviceCapabilities({});
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return evaluateDeviceCapabilities({
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    viewportWidth: window.innerWidth,
  });
}

export interface LocalAiResolution {
  reply: string;
  action?: { label: string; target: NavRoute; buildingId?: string } | null;
}

/**
 * Fast deterministic local resolver for straightforward DSATM campus queries.
 * Avoids unnecessary Gemini API calls, latency, and token usage.
 */
export function resolveLocalCampusQuery(rawQuery: string, state: CampusState): LocalAiResolution | null {
  const q = rawQuery.trim().toLowerCase();
  if (!q || q.length > 160) return null;

  // Skip local shortcut if user explicitly asks for open-ended reasoning/drafting
  if (/\b(compare|explain why|write|draft|essay|summarize|plan my|recommend a strategy)\b/.test(q)) {
    return null;
  }

  // Metro / bus / transport queries
  if (/\b(metro|vajarahalli|green line|bmtc|bus|transport|shuttle|commute)\b/.test(q)) {
    const routes = state.transport.slice(0, 4);
    const lines = routes.map((r) => `${r.name} (every ${r.frequencyMins} min, ${r.firstBus}–${r.lastBus})`).join(' · ');
    return {
      reply: `Closest Namma Metro station to DSATM is Vajarahalli (Green Line, ~5 km north on Kanakapura Rd). Active transit options: ${lines}.`,
      action: { label: 'Open Transport', target: 'transport' },
    };
  }

  // SSP / scholarship / service documents
  if (/\b(ssp|scholarship|bonafide|document|documents|transcript|certificate|id card|fee)\b/.test(q)) {
    const match = state.services.find(
      (s) =>
        (q.includes('ssp') || q.includes('scholarship')) && s.name.toLowerCase().includes('scholarship')
          ? true
          : s.name
              .toLowerCase()
              .split(/\s+/)
              .some((w) => w.length > 3 && q.includes(w))
    );
    const target = match || state.services[0];
    if (target) {
      return {
        reply: `${target.name} (${target.roomCode}, ${target.hours}). Required documents: ${target.requiredDocuments.join(', ')}.`,
        action: { label: 'Open Services', target: 'services' },
      };
    }
  }

  // Upcoming events
  if (/\b(event|events|fest|hackathon|workshop|upcoming)\b/.test(q)) {
    const items = state.events.slice(0, 3);
    if (items.length > 0) {
      const summary = items.map((e) => `${e.title} (${e.date}, ${e.venue})`).join(' · ');
      return {
        reply: `Upcoming DSATM events: ${summary}.`,
        action: { label: 'Browse Events', target: 'events' },
      };
    }
  }

  // Emergency / safety contacts
  if (/\b(emergency|medical|hospital|ambulance|security|safety|aed|first aid)\b/.test(q)) {
    const list = state.emergencyResources
      .slice(0, 3)
      .map((e) => `${e.name} (${e.location}${e.contact ? `, ${e.contact}` : ''})`)
      .join(' · ');
    return {
      reply: `DSATM safety & medical resources: ${list}.`,
      action: { label: 'Safety Center', target: 'emergency' },
    };
  }

  // Buildings / locations / hours (supports multi-building mentions like "Block A and Central Library")
  if (/\b(where|location|hours|open|timing|timings|floor|floors|find|locate|block)\b/.test(q)) {
    const matched = state.buildings.filter((b) => {
      const tokens = [b.name.toLowerCase(), b.shortName.toLowerCase(), b.code.toLowerCase()];
      return tokens.some((t) => t.length >= 3 && q.includes(t));
    });
    if (matched.length > 0) {
      const details = matched
        .slice(0, 3)
        .map((b) => `${b.name} (${b.code}): ${b.hours}, ${b.floors.length} floors — ${b.facilities.slice(0, 2).join(', ')}`)
        .join(' | ');
      return {
        reply: details,
        action: {
          label: `Locate ${matched[0].shortName}`,
          target: 'explorer',
          buildingId: matched[0].id,
        },
      };
    }
  }

  // Library hours shortcut
  if (/\blibrary\b/.test(q) && /\b(hour|hours|open|close|timing|timings|when)\b/.test(q)) {
    const lib = state.buildings.find((b) => b.id === 'central-library');
    if (lib) {
      return {
        reply: `${lib.name} (${lib.code}) is open ${lib.hours} with ${lib.floors.length} floors. Facilities: ${lib.facilities.join(', ')}.`,
        action: { label: 'View Library', target: 'explorer', buildingId: lib.id },
      };
    }
  }

  return null;
}

export interface TtlCache<T> {
  get: (key: string) => T | undefined;
  set: (key: string, value: T) => void;
  clear: () => void;
  size: () => number;
}

export function createTtlCache<T>(ttlMs = 5 * 60 * 1000, maxEntries = 40): TtlCache<T> {
  const store = new Map<string, { value: T; expiresAt: number }>();
  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return undefined;
      if (Date.now() > entry.expiresAt) {
        store.delete(key);
        return undefined;
      }
      // Refresh LRU order
      store.delete(key);
      store.set(key, entry);
      return entry.value;
    },
    set(key, value) {
      if (store.has(key)) store.delete(key);
      if (store.size >= maxEntries) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) store.delete(oldestKey);
      }
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
    },
    clear() {
      store.clear();
    },
    size() {
      return store.size;
    },
  };
}

export function createRateLimiter(maxPerWindow = 10, windowMs = 60 * 1000) {
  let timestamps: number[] = [];
  return {
    canProceed(now = Date.now()): { allowed: boolean; retryAfterSec: number; remaining: number } {
      timestamps = timestamps.filter((ts) => now - ts < windowMs);
      if (timestamps.length >= maxPerWindow) {
        const oldest = timestamps[0];
        return {
          allowed: false,
          retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
          remaining: 0,
        };
      }
      timestamps.push(now);
      return {
        allowed: true,
        retryAfterSec: 0,
        remaining: Math.max(0, maxPerWindow - timestamps.length),
      };
    },
    reset() {
      timestamps = [];
    },
  };
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): PaginatedResult<T> {
  const safeSize = Math.max(1, pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    pageSize: safeSize,
    totalItems,
    totalPages,
  };
}

export interface UploadValidationOptions {
  maxImageBytes?: number;
  maxVideoBytes?: number;
  maxDocBytes?: number;
  allowedTypes?: string[];
}

export interface UploadValidationResult {
  ok: boolean;
  kind: 'image' | 'video' | 'document';
  error?: string;
}

export function validateUploadFile(
  file: { name: string; size: number; type: string },
  options: UploadValidationOptions = {}
): UploadValidationResult {
  const maxImageBytes = options.maxImageBytes ?? 5 * 1024 * 1024; // 5 MB
  const maxVideoBytes = options.maxVideoBytes ?? 25 * 1024 * 1024; // 25 MB
  const maxDocBytes = options.maxDocBytes ?? 15 * 1024 * 1024; // 15 MB

  const mime = (file.type || '').toLowerCase();
  const ext = file.name.toLowerCase().split('.').pop() || '';

  const isImage = mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
  const isVideo = mime.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext);
  const isDoc =
    mime === 'application/pdf' ||
    ['pdf', 'ppt', 'pptx', 'doc', 'docx'].includes(ext);

  if (!isImage && !isVideo && !isDoc) {
    return { ok: false, kind: 'document', error: 'Unsupported file type. Use PDF, PNG, JPG, or WEBP.' };
  }
  if (file.size <= 0) {
    return { ok: false, kind: isImage ? 'image' : isVideo ? 'video' : 'document', error: 'File appears to be empty.' };
  }
  if (isImage && file.size > maxImageBytes) {
    return {
      ok: false,
      kind: 'image',
      error: `Image exceeds ${(maxImageBytes / (1024 * 1024)).toFixed(0)} MB limit.`,
    };
  }
  if (isVideo && file.size > maxVideoBytes) {
    return {
      ok: false,
      kind: 'video',
      error: `Video exceeds ${(maxVideoBytes / (1024 * 1024)).toFixed(0)} MB limit.`,
    };
  }
  if (isDoc && file.size > maxDocBytes) {
    return {
      ok: false,
      kind: 'document',
      error: `Document exceeds ${(maxDocBytes / (1024 * 1024)).toFixed(0)} MB limit.`,
    };
  }
  return { ok: true, kind: isImage ? 'image' : isVideo ? 'video' : 'document' };
}

/**
 * Compresses an image client-side via <canvas> and produces a lightweight thumbnail URL.
 * Caller must invoke `cleanup()` when done to revoke object URLs.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 960,
  quality = 0.78
): Promise<{ blob: Blob; sizeBytes: number; thumbUrl: string; cleanup: () => void }> {
  const srcUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = srcUrl;
    });

    const scale = Math.min(1, maxWidth / Math.max(1, img.width));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Compression failed'))),
        'image/jpeg',
        quality
      );
    });
    const thumbUrl = URL.createObjectURL(blob);
    return {
      blob,
      sizeBytes: blob.size,
      thumbUrl,
      cleanup: () => URL.revokeObjectURL(thumbUrl),
    };
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}

/**
 * On-demand throttled geolocation tracker. Never runs in the background;
 * only watches position while `start()` is active and stops cleanly on `stop()`.
 */
export function createOnDemandGeoTracker(
  intervalMs: number,
  onPosition: (pos: { lat: number; lng: number; accuracy: number }) => void,
  onError?: (message: string) => void
) {
  let watchId: number | null = null;
  let lastEmit = 0;

  return {
    start() {
      if (watchId !== null) return;
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        onError?.('Geolocation is unavailable on this device.');
        return;
      }
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const now = Date.now();
          if (now - lastEmit < intervalMs) return;
          lastEmit = now;
          onPosition({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
          });
        },
        (err) => {
          onError?.(err.message || 'Location permission denied.');
        },
        { enableHighAccuracy: false, maximumAge: intervalMs, timeout: 10000 }
      );
    },
    stop() {
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
    },
    isActive() {
      return watchId !== null;
    },
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
