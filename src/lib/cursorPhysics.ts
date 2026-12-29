export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MagneticResult {
  active: boolean;
  inside: boolean;
  distance: number;
  /** Smooth 0..1 proximity strength (1 when inside rect, 0 beyond reach). */
  proximity: number;
  /** Magnetic offset (px) pulling element subtly toward the pointer. */
  tx: number;
  ty: number;
  /** Pointer coordinate clamped inside element bounds (px). */
  relX: number;
  relY: number;
}

export interface MagneticOptions {
  /** Distance (px) outside element bounds where magnetic pull begins. */
  reach?: number;
  /** Maximum translation magnitude (px) along each axis. */
  maxPull?: number;
  /** Dampen pull on oversized containers so big cards lean subtly. */
  largeThreshold?: number;
}

/**
 * Computes pure proximity, magnetic translation, and clamped spotlight
 * coordinates for a pointer approaching or hovering an interactive element.
 */
export function computeMagneticOffset(
  cursorX: number,
  cursorY: number,
  rect: RectLike,
  options: MagneticOptions = {}
): MagneticResult {
  const reach = options.reach ?? 68;
  const maxPull = options.maxPull ?? 4.5;
  const largeThreshold = options.largeThreshold ?? 280;

  if (
    !Number.isFinite(cursorX) ||
    !Number.isFinite(cursorY) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { active: false, inside: false, distance: Infinity, proximity: 0, tx: 0, ty: 0, relX: 0, relY: 0 };
  }

  const right = rect.left + rect.width;
  const bottom = rect.top + rect.height;

  const clampedX = Math.min(Math.max(cursorX, rect.left), right);
  const clampedY = Math.min(Math.max(cursorY, rect.top), bottom);

  const dxEdge = cursorX - clampedX;
  const dyEdge = cursorY - clampedY;
  const distance = Math.hypot(dxEdge, dyEdge);
  const inside = distance === 0;

  const relX = clampedX - rect.left;
  const relY = clampedY - rect.top;

  if (distance > reach) {
    return { active: false, inside: false, distance, proximity: 0, tx: 0, ty: 0, relX, relY };
  }

  // Smooth cubic ease-out proximity (1 inside, tapering to 0 at reach edge)
  const raw = 1 - distance / reach;
  const proximity = inside ? 1 : raw * raw * (3 - 2 * raw);

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const normX = Math.max(-1, Math.min(1, (cursorX - centerX) / (rect.width / 2 + reach)));
  const normY = Math.max(-1, Math.min(1, (cursorY - centerY) / (rect.height / 2 + reach)));

  const maxDim = Math.max(rect.width, rect.height);
  const sizeScale = maxDim > largeThreshold ? Math.max(0.32, largeThreshold / maxDim) : 1;
  const strength = maxPull * sizeScale * (0.35 + 0.65 * proximity);

  return {
    active: true,
    inside,
    distance,
    proximity,
    tx: Number((normX * strength).toFixed(2)),
    ty: Number((normY * strength).toFixed(2)),
    relX: Number(relX.toFixed(1)),
    relY: Number(relY.toFixed(1)),
  };
}

/**
 * Throttles micro-bubble trail pearl creation while dragging the arrow.
 */
export function shouldEmitTrailPearl(
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  elapsedMs: number,
  minDistance = 20,
  minIntervalMs = 42
): boolean {
  if (elapsedMs < minIntervalMs) return false;
  return Math.hypot(nextX - prevX, nextY - prevY) >= minDistance;
}
