import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NavRoute } from '../../types/campus';

interface SpatialBackdropProps {
  activeRoute: NavRoute;
  theme: 'dark' | 'light';
  liteMode: boolean;
  suspended?: boolean;
}

interface CameraTarget {
  pos: [number, number, number];
  look: [number, number, number];
}

const ROUTE_CHOREOGRAPHY: Record<NavRoute, CameraTarget> = {
  overview: { pos: [0, 5.2, 16.5], look: [0, 1.4, 0] },
  explorer: { pos: [10, 9, 14], look: [0, 0.5, 0] },
  bookings: { pos: [-7.5, 4.6, 15.2], look: [1, 1.5, -1] },
  timetable: { pos: [6.5, 5.5, 14.5], look: [-1, 1.2, 0] },
  library: { pos: [-5.2, 4.2, 13.8], look: [0.5, 1.8, -1.5] },
  services: { pos: [5.5, 4.8, 15.0], look: [-0.5, 1.4, -1] },
  'lost-found': { pos: [-4, 6.0, 15.8], look: [0, 1.0, 0] },
  marketplace: { pos: [4.8, 4.4, 14.2], look: [0, 1.5, 0] },
  maintenance: { pos: [-8.0, 5.8, 14.0], look: [0.5, 1.0, 0] },
  equipment: { pos: [7.5, 4.5, 14.6], look: [-0.5, 1.2, 0] },
  announcements: { pos: [-3.2, 5.2, 16.0], look: [0, 1.6, 0] },
  events: { pos: [3.6, 4.6, 13.5], look: [0, 2.0, -1] },
  transport: { pos: [0, 7.8, 15.5], look: [0, 0.4, -2] },
  emergency: { pos: [-6.0, 5.0, 15.0], look: [0, 1.2, 0] },
  admin: { pos: [0, 6.8, 14.2], look: [0, 1.4, -1] },
  settings: { pos: [-2.5, 4.0, 15.8], look: [0, 1.5, 0] },
};

// Module-scope reusable math helpers (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _bgDark = new THREE.Color('#000000');
const _bgLight = new THREE.Color('#F4F4F5');
const _tmpColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function CssSpatialFallback({
  theme,
}: {
  theme: 'dark' | 'light';
  activeRoute: NavRoute;
}) {
  const isDark = theme === 'dark';
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        background: isDark
          ? 'radial-gradient(ellipse 90% 60% at 50% -10%, rgba(255,255,255,0.08) 0%, rgba(12,12,14,0.96) 52%, #000000 100%)'
          : 'radial-gradient(ellipse 90% 60% at 50% -10%, rgba(9,9,11,0.07) 0%, rgba(244,244,245,0.96) 55%, #F4F4F5 100%)',
      }}
    >
      <div className="spatial-grid-floor" />
      <div
        className="absolute inset-x-0 bottom-0 h-[45%]"
        style={{
          background: isDark
            ? 'linear-gradient(to top, #000000 0%, transparent 100%)'
            : 'linear-gradient(to top, #F4F4F5 0%, transparent 100%)',
        }}
      />
    </div>
  );
}

/**
 * Ambient monochrome 3D WebGL architectural spatial stage running behind the app.
 * Pure obsidian, graphite, brushed steel, and alabaster — zero blue or pastel tints.
 */
export function SpatialBackdrop({
  activeRoute,
  theme,
  liteMode,
  suspended = false,
}: SpatialBackdropProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const routeRef = useRef<NavRoute>(activeRoute);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const suspendedRef = useRef<boolean>(suspended);
  const wakeupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    routeRef.current = activeRoute;
    wakeupRef.current?.();
  }, [activeRoute]);

  useEffect(() => {
    themeRef.current = theme;
    wakeupRef.current?.();
  }, [theme]);

  useEffect(() => {
    suspendedRef.current = suspended;
    wakeupRef.current?.();
  }, [suspended]);

  useEffect(() => {
    if (liteMode || webglFailed || suspended) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;

    const domEl = renderer.domElement;
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    domEl.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(domEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => setWebglFailed(false);
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const isDarkInit = themeRef.current === 'dark';
    const initialBg = isDarkInit ? _bgDark : _bgLight;
    scene.background = initialBg.clone();
    scene.fog = new THREE.FogExp2(initialBg.getHex(), 0.028);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 95);
    const startCfg = ROUTE_CHOREOGRAPHY[routeRef.current] || ROUTE_CHOREOGRAPHY.overview;
    camera.position.set(...startCfg.pos);
    const lookCurrent = new THREE.Vector3(...startCfg.look);
    const lookTarget = new THREE.Vector3(...startCfg.look);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Pure monochrome studio lighting rig
    const hemiLight = new THREE.HemisphereLight(
      0xffffff,
      isDarkInit ? 0x111114 : 0xd4d4d8,
      isDarkInit ? 0.55 : 0.95
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, isDarkInit ? 1.2 : 1.4);
    keyLight.position.set(12, 18, 12);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      isDarkInit ? 0xe4e4e7 : 0x52525b,
      isDarkInit ? 1.45 : 0.85
    );
    rimLight.position.set(-14, 9, -12);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(
      isDarkInit ? 0xffffff : 0x27272a,
      isDarkInit ? 10 : 4,
      36,
      2
    );
    accentPoint.position.set(0, 6.5, -2);
    scene.add(accentPoint);

    // Neutral monochrome architectural grid floor
    const grid = new THREE.GridHelper(
      68,
      34,
      isDarkInit ? 0x52525b : 0x71717a,
      isDarkInit ? 0x27272a : 0xd4d4d8
    );
    grid.position.y = -0.02;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = isDarkInit ? 0.28 : 0.35;
    });
    scene.add(grid);

    const floorGeo = new THREE.PlaneGeometry(120, 120);
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0x050507 : 0xededf0,
      roughness: 0.88,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.05;
    scene.add(floor);

    // Sculpted monochrome architectural monoliths (InstancedMesh)
    const blockCount = 34;
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    const blockMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0x18181b : 0xd4d4d8,
      roughness: 0.38,
      metalness: 0.45,
    });
    const monoliths = new THREE.InstancedMesh(blockGeo, blockMat, blockCount);
    const blockData: Array<{
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      phase: number;
      speed: number;
    }> = [];

    for (let i = 0; i < blockCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ring = Math.floor(i / 2);
      const angle = (ring / 17) * Math.PI * 1.15 - 0.55;
      const radius = 9.5 + (ring % 4) * 3.8;
      const x = side * (4.2 + Math.cos(angle) * radius * 0.88);
      const z = -2.5 - Math.sin(angle) * radius * 0.72 - (ring % 3) * 2.4;
      const w = 1.2 + ((i * 37) % 10) * 0.22;
      const d = 1.2 + ((i * 53) % 9) * 0.22;
      const h = 1.0 + ((i * 29) % 11) * 0.58;
      blockData.push({
        x,
        z,
        w,
        h,
        d,
        phase: i * 0.65,
        speed: 0.35 + (i % 5) * 0.08,
      });

      _dummy.position.set(x, h * 0.5, z);
      _dummy.scale.set(w, h, d);
      _dummy.updateMatrix();
      monoliths.setMatrixAt(i, _dummy.matrix);

      const shade = 0.82 + (i % 5) * 0.08;
      _tmpColor.setHex(isDarkInit ? 0x202024 : 0xd4d4d8).multiplyScalar(shade);
      monoliths.setColorAt(i, _tmpColor);
    }
    monoliths.instanceMatrix.needsUpdate = true;
    if (monoliths.instanceColor) monoliths.instanceColor.needsUpdate = true;
    monoliths.computeBoundingSphere();
    scene.add(monoliths);

    // Floating monochrome brushed-steel gyro rings
    const ringGroup = new THREE.Group();
    ringGroup.position.set(4.6, 4.3, -4.6);
    const outerRingGeo = new THREE.TorusGeometry(5.1, 0.055, 16, 80);
    const outerRingMat = new THREE.MeshPhysicalMaterial({
      color: isDarkInit ? 0xd4d4d8 : 0x27272a,
      roughness: 0.25,
      metalness: 0.85,
      emissive: isDarkInit ? 0x52525b : 0x09090b,
      emissiveIntensity: isDarkInit ? 0.28 : 0.05,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI * 0.42;
    ringGroup.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(3.2, 0.025, 12, 64);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0xa1a1aa : 0x52525b,
      roughness: 0.28,
      metalness: 0.88,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.56;
    innerRing.rotation.y = Math.PI * 0.18;
    ringGroup.add(innerRing);

    const coreGeo = new THREE.OctahedronGeometry(0.95, 0);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: isDarkInit ? 0x27272a : 0xe4e4e7,
      roughness: 0.2,
      metalness: 0.82,
      clearcoat: 1,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    ringGroup.add(coreMesh);

    const coreWireGeo = new THREE.OctahedronGeometry(1.22, 0);
    const coreWireMat = new THREE.MeshBasicMaterial({
      color: isDarkInit ? 0xffffff : 0x18181b,
      wireframe: true,
      transparent: true,
      opacity: isDarkInit ? 0.3 : 0.25,
    });
    const coreWire = new THREE.Mesh(coreWireGeo, coreWireMat);
    ringGroup.add(coreWire);
    scene.add(ringGroup);

    // Subtle neutral depth particles
    const particleCount = 64;
    const particleGeo = new THREE.OctahedronGeometry(0.055, 0);
    const particleMat = new THREE.MeshBasicMaterial({
      color: isDarkInit ? 0xd4d4d8 : 0x27272a,
      transparent: true,
      opacity: isDarkInit ? 0.38 : 0.26,
    });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    const pData: Array<{ x: number; y: number; z: number; phase: number }> = [];
    for (let i = 0; i < particleCount; i++) {
      const px = ((i * 73) % 36) - 18;
      const py = 0.8 + ((i * 29) % 10);
      const pz = -1 - ((i * 41) % 20);
      pData.push({ x: px, y: py, z: pz, phase: i * 0.9 });
      _dummy.position.set(px, py, pz);
      const s = 0.65 + (i % 4) * 0.25;
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      particles.setMatrixAt(i, _dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    particles.computeBoundingSphere();
    scene.add(particles);

    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetMouseY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let appliedTheme = themeRef.current;
    const syncThemeColors = (t: 'dark' | 'light') => {
      const isDark = t === 'dark';
      const targetBg = isDark ? _bgDark : _bgLight;
      (scene.background as THREE.Color).copy(targetBg);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(targetBg);

      floorMat.color.setHex(isDark ? 0x050507 : 0xededf0);
      blockMat.color.setHex(isDark ? 0x18181b : 0xd4d4d8);
      coreMat.color.setHex(isDark ? 0x27272a : 0xe4e4e7);
      hemiLight.groundColor.setHex(isDark ? 0x111114 : 0xd4d4d8);
      hemiLight.intensity = isDark ? 0.55 : 0.95;
      keyLight.intensity = isDark ? 1.2 : 1.4;
      rimLight.color.setHex(isDark ? 0xe4e4e7 : 0x52525b);
      rimLight.intensity = isDark ? 1.45 : 0.85;
      accentPoint.color.setHex(isDark ? 0xffffff : 0x27272a);
      accentPoint.intensity = isDark ? 10 : 4;
      outerRingMat.color.setHex(isDark ? 0xd4d4d8 : 0x27272a);
      outerRingMat.emissive.setHex(isDark ? 0x52525b : 0x09090b);
      outerRingMat.emissiveIntensity = isDark ? 0.28 : 0.05;
      innerRingMat.color.setHex(isDark ? 0xa1a1aa : 0x52525b);
      coreWireMat.color.setHex(isDark ? 0xffffff : 0x18181b);
      coreWireMat.opacity = isDark ? 0.3 : 0.25;
      particleMat.color.setHex(isDark ? 0xd4d4d8 : 0x27272a);
      particleMat.opacity = isDark ? 0.38 : 0.26;
      gridMats.forEach((m, idx) => {
        m.opacity = isDark ? 0.28 : 0.35;
        if ('color' in m && m.color instanceof THREE.Color) {
          m.color.setHex(
            idx === 0
              ? isDark ? 0x52525b : 0x71717a
              : isDark ? 0x27272a : 0xd4d4d8
          );
        }
      });
      for (let i = 0; i < blockCount; i++) {
        const shade = 0.82 + (i % 5) * 0.08;
        _tmpColor.setHex(isDark ? 0x202024 : 0xd4d4d8).multiplyScalar(shade);
        monoliths.setColorAt(i, _tmpColor);
      }
      if (monoliths.instanceColor) monoliths.instanceColor.needsUpdate = true;
    };

    let disposed = false;
    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 110);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const scheduleNext = () => {
      if (disposed || document.hidden || suspendedRef.current) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const tick = () => {
      if (disposed) return;
      if (document.hidden || suspendedRef.current) {
        frameId = 0;
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsed += dt;

      if (appliedTheme !== themeRef.current) {
        appliedTheme = themeRef.current;
        syncThemeColors(appliedTheme);
      }

      const cfg = ROUTE_CHOREOGRAPHY[routeRef.current] || ROUTE_CHOREOGRAPHY.overview;

      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, targetMouseX, 3.5, dt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, targetMouseY, 3.5, dt);

      const goalX = cfg.pos[0] + smoothMouseX * 1.45;
      const goalY = cfg.pos[1] - smoothMouseY * 0.72 + Math.sin(elapsed * 0.35) * 0.2;
      const goalZ = cfg.pos[2];

      camera.position.x = THREE.MathUtils.damp(camera.position.x, goalX, 2.8, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, goalY, 2.8, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, goalZ, 2.8, dt);

      lookTarget.set(
        cfg.look[0] + smoothMouseX * 0.35,
        cfg.look[1] - smoothMouseY * 0.25,
        cfg.look[2]
      );
      lookCurrent.lerp(lookTarget, 1 - Math.exp(-3.2 * dt));
      camera.lookAt(lookCurrent);

      ringGroup.position.y = 4.3 + Math.sin(elapsed * 0.7) * 0.24;
      outerRing.rotation.z = elapsed * 0.22;
      innerRing.rotation.z = -elapsed * 0.31;
      innerRing.rotation.y = Math.PI * 0.18 + elapsed * 0.14;
      coreMesh.rotation.y = elapsed * 0.28;
      coreMesh.rotation.x = Math.sin(elapsed * 0.4) * 0.18;
      coreWire.rotation.y = -elapsed * 0.18;
      coreWire.rotation.z = elapsed * 0.12;

      for (let i = 0; i < blockCount; i++) {
        const b = blockData[i];
        const lift = Math.sin(elapsed * b.speed + b.phase) * 0.12;
        const h = b.h + lift;
        _dummy.position.set(b.x, h * 0.5, b.z);
        _dummy.scale.set(b.w, h, b.d);
        _dummy.updateMatrix();
        monoliths.setMatrixAt(i, _dummy.matrix);
      }
      monoliths.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < particleCount; i++) {
        const p = pData[i];
        _dummy.position.set(
          p.x + Math.sin(elapsed * 0.25 + p.phase) * 0.25,
          p.y + Math.cos(elapsed * 0.42 + p.phase) * 0.28,
          p.z
        );
        const s = 0.65 + (i % 4) * 0.22;
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        particles.setMatrixAt(i, _dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      scheduleNext();
    };

    const onVisibility = () => {
      if (!document.hidden && !suspendedRef.current && !frameId) {
        lastTime = performance.now();
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    wakeupRef.current = () => {
      if (!disposed && !document.hidden && !suspendedRef.current && !frameId) {
        lastTime = performance.now();
        tick();
      }
    };

    if (!suspendedRef.current) {
      tick();
    }

    return () => {
      disposed = true;
      wakeupRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) container.removeChild(domEl);
    };
  }, [liteMode, suspended, webglFailed]);

  if (liteMode || webglFailed || suspended) {
    return <CssSpatialFallback theme={theme} activeRoute={activeRoute} />;
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
