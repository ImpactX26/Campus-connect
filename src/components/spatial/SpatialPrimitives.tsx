import React, { useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';

interface SpatialCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  tiltStrength?: number;
  disabledTilt?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ariaLabel?: string;
}

/**
 * Tactile 3D spatial surface card with cursor-reactive perspective tilt,
 * physical specular sheen, and crisp edge lighting. Automatically flattens
 * gracefully when disabledTilt (e.g. liteMode) is true.
 */
export function SpatialCard({
  children,
  className = '',
  onClick,
  tiltStrength = 5.5,
  disabledTilt = false,
  type = 'button',
  ariaLabel,
}: SpatialCardProps) {
  const ref = useRef<HTMLDivElement | HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);

  const smoothRx = useSpring(rx, { stiffness: 320, damping: 28, mass: 0.45 });
  const smoothRy = useSpring(ry, { stiffness: 320, damping: 28, mass: 0.45 });

  const glareBg = useMotionTemplate`radial-gradient(360px circle at ${gx}% ${gy}%, rgba(161, 161, 170, 0.14), transparent 62%)`;

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (disabledTilt || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    rx.set((0.5 - py) * tiltStrength * 2);
    ry.set((px - 0.5) * tiltStrength * 2);
    gx.set(px * 100);
    gy.set(py * 100);
  };

  const handleLeave = () => {
    setHovered(false);
    rx.set(0);
    ry.set(0);
  };

  const interactiveClasses = onClick
    ? 'cursor-pointer active:translate-y-[1px] active:scale-[0.992]'
    : '';

  const innerContent = (
    <>
      {!disabledTilt && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 z-10"
          style={{
            background: glareBg,
            opacity: hovered ? 1 : 0,
          }}
        />
      )}
      <div className="relative z-20 h-full">{children}</div>
    </>
  );

  const sharedStyle = disabledTilt
    ? undefined
    : {
        rotateX: smoothRx,
        rotateY: smoothRy,
        transformPerspective: 1050,
        transformStyle: 'preserve-3d' as const,
      };

  if (onClick) {
    return (
      <motion.button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type={type}
        aria-label={ariaLabel}
        onClick={onClick}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={sharedStyle}
        className={`relative spatial-slab spatial-slab-interactive text-left w-full ${interactiveClasses} ${className}`}
      >
        {innerContent}
      </motion.button>
    );
  }

  return (
    <motion.div
      ref={ref as React.RefObject<HTMLDivElement>}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={sharedStyle}
      className={`relative spatial-slab ${className}`}
    >
      {innerContent}
    </motion.div>
  );
}

/**
 * Multi-layer 3D hero stage where media backdrop, scrim, copy, and CTAs sit on
 * distinct Z-planes that tilt smoothly with pointer movement.
 */
export function SpatialHeroStage({
  children,
  media,
  className = '',
  disabledTilt = false,
}: {
  children: React.ReactNode;
  media: React.ReactNode;
  className?: string;
  disabledTilt?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(35);

  const smoothRx = useSpring(rx, { stiffness: 180, damping: 24, mass: 0.7 });
  const smoothRy = useSpring(ry, { stiffness: 180, damping: 24, mass: 0.7 });
  const sheen = useMotionTemplate`radial-gradient(640px circle at ${gx}% ${gy}%, rgba(255, 255, 255, 0.14), transparent 60%)`;

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (disabledTilt || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    rx.set((0.5 - py) * 5.2);
    ry.set((px - 0.5) * 6.5);
    gx.set(px * 100);
    gy.set(py * 100);
  };

  const handleLeave = () => {
    setHovered(false);
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.section
      ref={ref}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={
        disabledTilt
          ? undefined
          : {
              rotateX: smoothRx,
              rotateY: smoothRy,
              transformPerspective: 1350,
              transformStyle: 'preserve-3d',
            }
      }
      className={`relative spatial-hero-slab overflow-hidden rounded-3xl ${className}`}
    >
      {/* Back plane: parallax media */}
      <div
        className="absolute -inset-3 pointer-events-none"
        style={disabledTilt ? undefined : { transform: 'translateZ(-18px) scale(1.06)' }}
      >
        {media}
      </div>

      {/* Specular studio sheen following pointer */}
      {!disabledTilt && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-[5]"
          style={{ background: sheen, opacity: hovered ? 1 : 0.35 }}
        />
      )}

      {/* Foreground Z-plane content */}
      <div
        className="relative z-10 h-full"
        style={disabledTilt ? undefined : { transform: 'translateZ(26px)' }}
      >
        {children}
      </div>
    </motion.section>
  );
}

/**
 * Geometric extruded 3D emblem for the CampusConnect brand mark.
 */
export function BrandEmblem3D({ size = 34 }: { size?: number }) {
  return (
    <div
      className="relative shrink-0 flex items-center justify-center rounded-xl spatial-emblem-3d"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2.1">
        <path d="M12 3L3 8l9 5 9-5-9-5z" strokeLinejoin="round" fill="currentColor" fillOpacity="0.2" />
        <path d="M3 12.2l9 5 9-5" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
        <path d="M3 16.4l9 5 9-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
