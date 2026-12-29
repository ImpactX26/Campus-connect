import React, { useEffect } from 'react';

interface BubbleInteractionLayerProps {
  theme: 'dark' | 'light';
  liteMode: boolean;
}

/**
 * Global monochrome 3D Bubble Pop engine.
 * Every button, tab, switch, and link click across the entire app:
 *  1) Squashes and pops elastically like a soft glass bubble.
 *  2) Inflates a translucent monochrome 3D soap-bubble sphere with a specular
 *     highlight crescent right at the click point.
 *  3) Sends out an expanding glass shockwave ring and floating micro-bubbles.
 * Respects OS prefers-reduced-motion; in Lite Mode uses fewer satellite
 * droplets so the bubble feel remains crisp and lightweight on any device.
 */
export function BubbleInteractionLayer({ theme, liteMode }: BubbleInteractionLayerProps) {
  useEffect(() => {
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.className = 'fixed inset-0 z-[9999] pointer-events-none overflow-hidden';
    document.body.appendChild(layer);

    const activeAnimations = new WeakMap<HTMLElement, Animation>();

    const autoRemove = (el: HTMLElement, anim: Animation, fallbackMs: number) => {
      let done = false;
      const cleanup = () => {
        if (!done) {
          done = true;
          el.remove();
        }
      };
      anim.onfinish = cleanup;
      anim.oncancel = cleanup;
      window.setTimeout(cleanup, fallbackMs);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const btn = target.closest(
        'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [role="switch"], [role="tab"], a[href]'
      ) as HTMLElement | null;
      if (!btn) return;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const x = e.clientX;
      const y = e.clientY;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;

      // Save click origin so any newly opened feature can bloom out from this button
      document.documentElement.style.setProperty('--bubble-origin-x', `${Math.round((x / vw) * 100)}%`);
      document.documentElement.style.setProperty('--bubble-origin-y', `${Math.round((y / vh) * 100)}%`);

      if (prefersReduced) return;

      // 1. Unmistakable elastic jelly bubble squash & pop on the clicked button
      const prev = activeAnimations.get(btn);
      if (prev) prev.cancel();

      const btnAnim = btn.animate(
        [
          { transform: 'scale(1, 1)' },
          { transform: 'scale(0.86, 0.8)', offset: 0.16 },
          { transform: 'scale(1.09, 1.13)', offset: 0.44 },
          { transform: 'scale(0.96, 0.95)', offset: 0.68 },
          { transform: 'scale(1.025, 1.03)', offset: 0.84 },
          { transform: 'scale(1, 1)' },
        ],
        {
          duration: liteMode ? 320 : 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }
      );
      activeAnimations.set(btn, btnAnim);

      const isDark = theme === 'dark';

      // 2. Inflating glossy 3D monochrome bubble sphere right at click coordinates
      const sphere = document.createElement('span');
      sphere.className = isDark
        ? 'bubble-pop-sphere bubble-pop-sphere-dark'
        : 'bubble-pop-sphere bubble-pop-sphere-light';
      sphere.style.left = `${x}px`;
      sphere.style.top = `${y}px`;
      layer.appendChild(sphere);

      const sphereAnim = sphere.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.18)', opacity: 0.96 },
          { transform: 'translate(-50%, -50%) scale(1.18)', opacity: 0.86, offset: 0.42 },
          { transform: 'translate(-50%, -50%) scale(1.52)', opacity: 0.45, offset: 0.72 },
          { transform: 'translate(-50%, -50%) scale(1.88)', opacity: 0 },
        ],
        {
          duration: liteMode ? 380 : 520,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards',
        }
      );
      autoRemove(sphere, sphereAnim, liteMode ? 520 : 680);

      // 3. Expanding outer glass bubble shockwave ring
      const mainBubble = document.createElement('span');
      mainBubble.className = isDark
        ? 'bubble-burst-ring bubble-burst-dark'
        : 'bubble-burst-ring bubble-burst-light';
      mainBubble.style.left = `${x}px`;
      mainBubble.style.top = `${y}px`;
      layer.appendChild(mainBubble);

      const mainAnim = mainBubble.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0.95 },
          { transform: 'translate(-50%, -50%) scale(1.45)', opacity: 0.58, offset: 0.52 },
          { transform: 'translate(-50%, -50%) scale(2.45)', opacity: 0 },
        ],
        {
          duration: liteMode ? 380 : 540,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards',
        }
      );
      autoRemove(mainBubble, mainAnim, liteMode ? 520 : 700);

      // 4. Floating glossy micro-bubbles bursting radially (8 full / 3 lite)
      const count = liteMode ? 3 : 8;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        const size = 6 + (i % 3) * 4;
        dot.className = isDark
          ? 'bubble-satellite bubble-satellite-dark'
          : 'bubble-satellite bubble-satellite-light';
        dot.style.width = `${size}px`;
        dot.style.height = `${size}px`;
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        layer.appendChild(dot);

        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 30 + Math.random() * 34;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 10;

        const dotAnim = dot.animate(
          [
            { transform: 'translate(-50%, -50%) scale(0.25)', opacity: 0.95 },
            {
              transform: `translate(calc(-50% + ${dx * 0.72}px), calc(-50% + ${dy * 0.72}px)) scale(1.18)`,
              opacity: 0.85,
              offset: 0.48,
            },
            {
              transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 10}px)) scale(0.15)`,
              opacity: 0,
            },
          ],
          {
            duration: (liteMode ? 360 : 480) + (i % 3) * 65,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards',
          }
        );
        autoRemove(dot, dotAnim, 760);
      }
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
      layer.remove();
    };
  }, [theme, liteMode]);

  return null;
}
