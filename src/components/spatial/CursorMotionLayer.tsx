import React, { useEffect } from 'react';
import { computeMagneticOffset, shouldEmitTrailPearl } from '../../lib/cursorPhysics';

interface CursorMotionLayerProps {
  theme: 'dark' | 'light';
  liteMode: boolean;
}

const INTERACTIVE_SELECTOR =
  'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [role="switch"], [role="tab"], a[href]';

/**
 * Global desktop arrow-approach & magnetic cursor layer.
 * - Renders a silky spring-following monochrome bubble halo + inner dot.
 * - Morphs the halo into a gliding monochrome glass frame that hugs any
 *   option as the arrow approaches or moves across it.
 * - Gently leans the approached option toward the arrow using independent
 *   CSS `translate` so it composes cleanly with click bubble-pop `scale()`.
 * - Drops tiny fading monochrome micro-bubble pearls while dragging swiftly.
 * Automatically disabled in Lite Mode, reduced motion, or touch devices.
 */
export function CursorMotionLayer({ theme, liteMode }: CursorMotionLayerProps) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (liteMode || prefersReduced || !finePointer) return;

    const isDark = theme === 'dark';

    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.className = 'fixed inset-0 z-[9998] pointer-events-none overflow-hidden';

    // Trailing monochrome glass morphing frame / bubble halo
    const frame = document.createElement('span');
    frame.className = isDark
      ? 'cursor-magnet-frame cursor-magnet-dark'
      : 'cursor-magnet-frame cursor-magnet-light';
    frame.style.opacity = '0';

    // Crisp inner magnetic pearl dot at the exact arrow tip
    const dot = document.createElement('span');
    dot.className = isDark ? 'cursor-aura-dot cursor-aura-dot-dark' : 'cursor-aura-dot cursor-aura-dot-light';
    dot.style.opacity = '0';

    // Soft monochrome ambient spotlight trailing behind the arrow
    const glow = document.createElement('span');
    glow.className = isDark ? 'cursor-aura-glow cursor-aura-glow-dark' : 'cursor-aura-glow cursor-aura-glow-light';
    glow.style.opacity = '0';

    layer.appendChild(glow);
    layer.appendChild(frame);
    layer.appendChild(dot);
    document.body.appendChild(layer);

    let pointerX = -200;
    let pointerY = -200;
    let lastTrailX = -200;
    let lastTrailY = -200;
    let lastTrailTime = 0;
    let pointerVisible = false;

    // Smoothed frame geometry state
    let fx = -200;
    let fy = -200;
    let fw = 34;
    let fh = 34;
    let fr = 9999;
    let fOpacity = 0;

    // Smoothed ambient spotlight
    let gx = -200;
    let gy = -200;

    let rafId: number | null = null;
    let activeEl: HTMLElement | null = null;
    let cachedCandidates: HTMLElement[] = [];
    let lastCacheTime = 0;
    const pulledElements = new Set<HTMLElement>();

    // Track per-element smoothed translate offsets
    const offsetMap = new WeakMap<HTMLElement, { x: number; y: number }>();

    const refreshCandidates = (now: number) => {
      if (now - lastCacheTime < 300 && cachedCandidates.length > 0) return;
      lastCacheTime = now;
      cachedCandidates = Array.from(document.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR));
    };

    const spawnTrailPearl = (x: number, y: number, vx: number, vy: number) => {
      const pearl = document.createElement('span');
      const size = 4 + (Math.random() * 4);
      pearl.className = isDark
        ? 'cursor-trail-pearl cursor-trail-dark'
        : 'cursor-trail-pearl cursor-trail-light';
      pearl.style.width = `${size}px`;
      pearl.style.height = `${size}px`;
      pearl.style.left = `${x}px`;
      pearl.style.top = `${y}px`;
      layer.appendChild(pearl);

      const driftX = -vx * 0.08 + (Math.random() - 0.5) * 14;
      const driftY = -vy * 0.08 - 6 + (Math.random() - 0.5) * 10;

      const anim = pearl.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.95)', opacity: isDark ? 0.72 : 0.55 },
          { transform: `translate(calc(-50% + ${driftX}px), calc(-50% + ${driftY}px)) scale(0.18)`, opacity: 0 },
        ],
        {
          duration: 380,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        }
      );

      let removed = false;
      const cleanup = () => {
        if (!removed) {
          removed = true;
          pearl.remove();
        }
      };
      anim.onfinish = cleanup;
      window.setTimeout(cleanup, 520);
    };

    const releaseElement = (el: HTMLElement) => {
      el.removeAttribute('data-cursor-prox');
      el.style.translate = '';
      offsetMap.delete(el);
      pulledElements.delete(el);
    };

    const step = () => {
      rafId = null;
      const now = performance.now();
      refreshCandidates(now);

      let bestEl: HTMLElement | null = null;
      let bestRect: DOMRect | null = null;
      let bestDist = Infinity;
      let bestProx = 0;

      const nextPulled = new Set<HTMLElement>();

      if (pointerVisible) {
        // Prioritize exact hovered interactive element first
        const under = document.elementFromPoint(pointerX, pointerY) as HTMLElement | null;
        const directBtn = under?.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;

        for (let i = 0; i < cachedCandidates.length; i++) {
          const el = cachedCandidates[i];
          if (!el.isConnected) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;

          // Quick bounding reject before full physics calc
          if (
            pointerX < rect.left - 80 ||
            pointerX > rect.right + 80 ||
            pointerY < rect.top - 80 ||
            pointerY > rect.bottom + 80
          ) {
            continue;
          }

          const isDirect = el === directBtn;
          const mag = computeMagneticOffset(pointerX, pointerY, rect, {
            reach: 62,
            maxPull: el.dataset.cursorLock === 'true' ? 0 : 4.2,
          });

          if (!mag.active) continue;

          // Pick the closest / hovered option for the morphing glass highlight frame
          const scoreDist = isDirect ? -1 : mag.distance;
          if (scoreDist < bestDist && rect.width <= 460 && rect.height <= 220) {
            bestDist = scoreDist;
            bestEl = el;
            bestRect = rect;
            bestProx = mag.proximity;
          }

          // Skip translating fixed elements or huge containers
          if (mag.tx !== 0 || mag.ty !== 0) {
            nextPulled.add(el);
            const cur = offsetMap.get(el) ?? { x: 0, y: 0 };
            cur.x += (mag.tx - cur.x) * 0.24;
            cur.y += (mag.ty - cur.y) * 0.24;
            offsetMap.set(el, cur);
            el.style.translate = `${cur.x.toFixed(2)}px ${cur.y.toFixed(2)}px`;
            el.setAttribute('data-cursor-prox', mag.inside ? 'hover' : 'near');
            pulledElements.add(el);
          }
        }
      }

      // Smoothly return any elements the arrow moved away from
      pulledElements.forEach((el) => {
        if (!el.isConnected) {
          pulledElements.delete(el);
          return;
        }
        if (nextPulled.has(el)) return;
        const cur = offsetMap.get(el);
        if (!cur || (Math.abs(cur.x) < 0.08 && Math.abs(cur.y) < 0.08)) {
          releaseElement(el);
        } else {
          cur.x *= 0.72;
          cur.y *= 0.72;
          offsetMap.set(el, cur);
          el.style.translate = `${cur.x.toFixed(2)}px ${cur.y.toFixed(2)}px`;
          el.removeAttribute('data-cursor-prox');
        }
      });

      // Compute target geometry for the morphing glass highlight frame
      let tx = pointerX;
      let ty = pointerY;
      let tw = 34;
      let th = 34;
      let tr = 9999;
      let tOpacity = pointerVisible ? 1 : 0;

      if (bestEl && bestRect && pointerVisible) {
        activeEl = bestEl;
        const pad = bestDist < 0 ? 4 : 2;
        const computedRadius = parseFloat(window.getComputedStyle(bestEl).borderTopLeftRadius) || 12;
        tx = bestRect.left + bestRect.width / 2;
        ty = bestRect.top + bestRect.height / 2;
        tw = bestRect.width + pad * 2;
        th = bestRect.height + pad * 2;
        tr = Math.min(Math.max(computedRadius + pad, 10), Math.min(tw, th) / 2);
        frame.dataset.locked = bestDist < 0 ? 'hover' : 'near';
        dot.dataset.hover = bestDist < 0 ? 'true' : 'false';
        tOpacity = Math.max(0.55, bestProx);
      } else {
        activeEl = null;
        frame.dataset.locked = 'free';
        dot.dataset.hover = 'false';
      }

      // First frame snap to avoid swooping from off-screen corner
      if (fx < -100 && pointerVisible) {
        fx = tx;
        fy = ty;
        gx = pointerX;
        gy = pointerY;
      }

      const ease = activeEl ? 0.38 : 0.26;
      fx += (tx - fx) * ease;
      fy += (ty - fy) * ease;
      fw += (tw - fw) * 0.34;
      fh += (th - fh) * 0.34;
      fr += (tr - fr) * 0.3;
      fOpacity += (tOpacity - fOpacity) * 0.28;

      gx += (pointerX - gx) * 0.18;
      gy += (pointerY - gy) * 0.18;

      frame.style.left = `${fx.toFixed(1)}px`;
      frame.style.top = `${fy.toFixed(1)}px`;
      frame.style.width = `${fw.toFixed(1)}px`;
      frame.style.height = `${fh.toFixed(1)}px`;
      frame.style.borderRadius = `${fr.toFixed(1)}px`;
      frame.style.opacity = `${fOpacity.toFixed(3)}`;

      dot.style.left = `${pointerX.toFixed(1)}px`;
      dot.style.top = `${pointerY.toFixed(1)}px`;
      dot.style.opacity = pointerVisible ? (activeEl && bestDist < 0 ? '0' : '0.45') : '0';

      glow.style.left = `${gx.toFixed(1)}px`;
      glow.style.top = `${gy.toFixed(1)}px`;
      glow.style.opacity = pointerVisible ? '1' : '0';

      const stillMoving =
        Math.abs(tx - fx) > 0.35 ||
        Math.abs(ty - fy) > 0.35 ||
        Math.abs(tw - fw) > 0.4 ||
        Math.abs(th - fh) > 0.4 ||
        Math.abs(pointerX - gx) > 0.5 ||
        Math.abs(pointerY - gy) > 0.5 ||
        Math.abs(tOpacity - fOpacity) > 0.02 ||
        pulledElements.size > 0;

      if (stillMoving) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      const wasHidden = !pointerVisible;
      const vx = wasHidden ? 0 : e.clientX - pointerX;
      const vy = wasHidden ? 0 : e.clientY - pointerY;
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerVisible = true;

      if (wasHidden) {
        lastTrailX = pointerX;
        lastTrailY = pointerY;
        lastTrailTime = now;
      } else if (shouldEmitTrailPearl(lastTrailX, lastTrailY, pointerX, pointerY, now - lastTrailTime, 22, 44)) {
        lastTrailX = pointerX;
        lastTrailY = pointerY;
        lastTrailTime = now;
        spawnTrailPearl(pointerX, pointerY, vx, vy);
      }

      schedule();
    };

    const onPointerLeave = () => {
      pointerVisible = false;
      activeEl = null;
      schedule();
    };

    const onScrollOrResize = () => {
      lastCacheTime = 0;
      if (pointerVisible) schedule();
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScrollOrResize, { capture: true });
      window.removeEventListener('resize', onScrollOrResize);
      pulledElements.forEach((el) => {
        el.removeAttribute('data-cursor-prox');
        el.style.translate = '';
      });
      layer.remove();
    };
  }, [theme, liteMode]);

  return null;
}
