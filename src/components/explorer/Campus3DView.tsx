import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Building } from '../../types/campus';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Layers,
  MapPin,
} from 'lucide-react';
import { DSATM_APPLE_MAPS_URL, DSATM_COORDS } from '../../data/demoCampus';

interface Campus3DViewProps {
  buildings: Building[];
  selectedBuildingId: string | null;
  onSelectBuilding: (id: string) => void;
  theme: 'dark' | 'light';
  liteMode?: boolean;
}

type CameraPreset = 'overview' | 'top' | 'courtyard' | 'gate';

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _projVec = new THREE.Vector3();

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

/**
 * Generates an Apple Maps–inspired ground plane texture with subtle city blocks,
 * landscaped DSATM campus lawn contours, and Kanakapura Road (NH-948).
 */
function createAppleMapGroundTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base terrain fill (Apple Maps dark muted slate / daylight warm ivory)
  ctx.fillStyle = isDark ? '#111114' : '#e4e4e7';
  ctx.fillRect(0, 0, size, size);

  // Surrounding subtle neighborhood grid
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(60,60,67,0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Neutral architectural park zone (Art of Living side across Kanakapura Road)
  ctx.fillStyle = isDark ? '#18181b' : '#d4d4d8';
  ctx.beginPath();
  ctx.roundRect(140, 675, 744, 210, 32);
  ctx.fill();

  // DSATM Campus estate footprint
  ctx.fillStyle = isDark ? '#202024' : '#e4e4e7';
  ctx.beginPath();
  ctx.roundRect(220, 290, 584, 340, 28);
  ctx.fill();

  // Campus internal subtle contour border
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(9,9,11,0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Kanakapura Road (NH-948) asphalt corridor running E-W
  ctx.fillStyle = isDark ? '#27272a' : '#d4d4d8';
  ctx.fillRect(0, 628, size, 42);

  // Road sidewalks / curbs
  ctx.fillStyle = isDark ? '#52525b' : '#a1a1aa';
  ctx.fillRect(0, 626, size, 3);
  ctx.fillRect(0, 670, size, 3);

  // Dashed lane divider along Kanakapura Road
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([18, 16]);
  ctx.beginPath();
  ctx.moveTo(0, 649);
  ctx.lineTo(315, 649);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(709, 649);
  ctx.lineTo(size, 649);
  ctx.stroke();
  ctx.setLineDash([]);

  // Clean high-contrast road label centered in gap
  ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.88)' : 'rgba(9,9,11,0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('KANAKAPURA ROAD (NH-948)', size / 2, 653);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds an Apple Maps–inspired composite architectural building model grounded at Y = 0.
 */
function buildAppleArchitecturalGroup(b: Building, isDark: boolean): THREE.Group {
  const group = new THREE.Group();
  group.name = `building-${b.id}`;
  group.position.set(b.pos3d[0], 0, b.pos3d[1]);

  const [w, h, d] = b.size3d;

  // Restrained Apple Maps 3D frosted slate / limestone massing with subtle tinted glazing
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x27272a : 0xf4f4f5,
    roughness: isDark ? 0.66 : 0.78,
    metalness: isDark ? 0.14 : 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x52525b : 0xd4d4d8,
    roughness: 0.46,
    metalness: isDark ? 0.28 : 0.1,
  });
  const glassTint = new THREE.Color(isDark ? 0x141417 : 0x3f3f46);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: glassTint,
    roughness: 0.16,
    metalness: 0.5,
    emissive: new THREE.Color(isDark ? 0x09090b : 0x000000),
    emissiveIntensity: isDark ? 0.18 : 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isDark ? 0x71717a : 0x27272a),
    roughness: 0.38,
    metalness: 0.28,
    emissive: new THREE.Color(isDark ? 0x18181b : 0x000000),
    emissiveIntensity: isDark ? 0.08 : 0,
  });

  // 1. Grounded podium terrace
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.42, d + 1.1), trimMat);
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Primary extruded mass
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = 0.42 + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData = { buildingId: b.id, isSelectable: true };
  group.add(body);

  // 3. Recessed curtain-wall glazing bands (gives crisp Apple Maps architectural scale)
  const bandCount = Math.max(1, Math.min(3, Math.floor(h / 2.6)));
  for (let i = 0; i < bandCount; i++) {
    const bandY = 0.42 + ((i + 0.55) / (bandCount + 0.1)) * h;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.12, Math.max(0.65, h * 0.17), d + 0.12),
      glassMat
    );
    band.position.y = bandY;
    band.userData = { buildingId: b.id, isSelectable: true };
    group.add(band);
  }

  // 4. Rooftop variety + subtle architectural equipment detail
  const topY = 0.42 + h;
  if (b.roofStyle === 'stepped') {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.8, d * 0.68), bodyMat);
    tier.position.y = topY + 0.9;
    tier.castShadow = true;
    tier.userData = { buildingId: b.id, isSelectable: true };
    group.add(tier);
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 0.36, d * 0.42), glassMat);
    skylight.position.y = topY + 1.92;
    group.add(skylight);
  } else if (b.roofStyle === 'cantilever') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 2.0, d * 1.24), trimMat);
    wing.position.set(w * 0.16, topY + 0.58, d * 0.12);
    wing.castShadow = true;
    wing.userData = { buildingId: b.id, isSelectable: true };
    group.add(wing);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.18, d * 1.26), accentMat);
    lip.position.set(w * 0.16, topY + 1.62, d * 0.12);
    group.add(lip);
  } else if (b.roofStyle === 'dome') {
    const domeGeo = new THREE.SphereGeometry(
      Math.min(w, d) * 0.44,
      28,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2
    );
    const dome = new THREE.Mesh(domeGeo, glassMat);
    dome.position.y = topY - 0.12;
    dome.scale.set(1.16, 0.64, 1.0);
    dome.castShadow = true;
    dome.userData = { buildingId: b.id, isSelectable: true };
    group.add(dome);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(Math.min(w, d) * 0.44, 0.16, 10, 32),
      accentMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.16, 1.0, 1.0);
    ring.position.y = topY;
    group.add(ring);
  } else if (b.roofStyle === 'slanted') {
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.34, d + 0.25), trimMat);
    roofDeck.position.y = topY + 0.17;
    group.add(roofDeck);
    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.55, 0.14, d * 0.48),
      glassMat
    );
    solarPanel.position.set(-w * 0.12, topY + 0.48, 0);
    solarPanel.rotation.x = 0.08;
    group.add(solarPanel);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.12, d + 0.32), accentMat);
    edge.position.y = topY + 0.35;
    group.add(edge);
  } else {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.28, d + 0.26), trimMat);
    parapet.position.y = topY + 0.14;
    group.add(parapet);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.12, d + 0.32), accentMat);
    strip.position.y = topY + 0.31;
    group.add(strip);
  }

  // 5. South entrance canopy
  if (h > 2) {
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(4.4, w * 0.35), 0.2, 1.5),
      trimMat
    );
    canopy.position.set(0, 2.2, d / 2 + 0.72);
    group.add(canopy);
    const canopyEdge = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(4.44, w * 0.36), 0.08, 0.18),
      accentMat
    );
    canopyEdge.position.set(0, 2.2, d / 2 + 1.46);
    group.add(canopyEdge);
  }

  // 6. Selection beacon ring at base
  const haloGeo = new THREE.RingGeometry(
    Math.max(w, d) * 0.56,
    Math.max(w, d) * 0.64,
    48
  );
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0xffffff : 0x09090b,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.08;
  halo.name = 'selection-halo';
  halo.visible = false;
  group.add(halo);

  return group;
}

export function Campus3DView({
  buildings,
  selectedBuildingId,
  onSelectBuilding,
  theme,
  liteMode = false,
}: Campus3DViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [dockOpen, setDockOpen] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [webglError, setWebglError] = useState(false);

  const onSelectRef = useRef(onSelectBuilding);
  onSelectRef.current = onSelectBuilding;

  const sceneApiRef = useRef<{
    setPreset: (preset: CameraPreset) => void;
    focusBuilding: (id: string | null) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isDark = theme === 'dark';
    const isSoftwareGl = detectSoftwareGl();
    const isLowCost = isSoftwareGl || liteMode;
    const isMobileViewport = container.clientWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowCost,
        powerPreference: isLowCost ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isLowCost || isMobileViewport ? 1 : Math.min(window.devicePixelRatio, 1.75)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.18 : 1.04;
    renderer.shadowMap.enabled = !isLowCost;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x050507 : 0xededf0;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.0042);

    // Subtle PBR environment for crisp glass speculars
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 360);
    camera.position.set(46, 36, 62);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI / 2 - 0.07;
    controls.minDistance = 16;
    controls.maxDistance = 128;
    controls.target.set(3, 1, 2);
    controls.update();

    // High-contrast monochrome balanced key/fill lighting
    const hemi = new THREE.HemisphereLight(
      0xffffff,
      isDark ? 0x09090b : 0xa1a1aa,
      isDark ? 0.95 : 1.25
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.75 : 1.9);
    keyLight.position.set(42, 58, 36);
    keyLight.castShadow = !isLowCost;
    keyLight.shadow.mapSize.set(isMobileViewport ? 512 : 1024, isMobileViewport ? 512 : 1024);
    keyLight.shadow.camera.left = -56;
    keyLight.shadow.camera.right = 56;
    keyLight.shadow.camera.top = 56;
    keyLight.shadow.camera.bottom = -56;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(isDark ? 0xd4d4d8 : 0x52525b, isDark ? 0.7 : 0.35);
    rimLight.position.set(-48, 28, -36);
    scene.add(rimLight);

    // Apple Maps styled ground plane with DSATM green campus & Kanakapura Road
    const groundTex = createAppleMapGroundTexture(isDark);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: groundTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Internal DSATM paved spine walkways
    const walkMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x27272a : 0xd4d4d8,
      roughness: 0.88,
      metalness: 0.04,
    });
    const spineEW = new THREE.Mesh(new THREE.BoxGeometry(74, 0.08, 3.0), walkMat);
    spineEW.position.set(4, 0.04, -1.5);
    scene.add(spineEW);
    const spineNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 52), walkMat);
    spineNS.position.set(0, 0.04, 8);
    scene.add(spineNS);

    // Open-Air DSATM Amphitheatre (stepped radial limestone plaza in the central quad)
    const amphiMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x3f3f46 : 0xe4e4e7,
      roughness: 0.78,
      metalness: 0.06,
    });
    [6.6, 5.1, 3.6].forEach((radius, idx) => {
      const step = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.35, 0.28, 32), amphiMat);
      step.position.set(13, 0.14 + idx * 0.16, 0.5);
      step.receiveShadow = true;
      scene.add(step);
    });
    const stageCore = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.12, 28),
      new THREE.MeshStandardMaterial({
        color: isDark ? 0xd4d4d8 : 0x18181b,
        roughness: 0.28,
        metalness: 0.35,
      })
    );
    stageCore.position.set(13, 0.52, 0.5);
    scene.add(stageCore);

    // Instanced monochrome architectural trees
    const treePositions: Array<[number, number]> = [
      [-34, -2], [-34, -16], [-32, 16], [-11, -22], [10, -23], [28, -22], [44, -10], [43, 8],
      [-12, 2], [-3, 1], [6, 2], [23, 2], [40, 20], [-36, 26], [12, 25], [22, 25],
      [35, 25], [-10, -3], [29, -1], [-18, 0], [32, -19], [-24, -24],
      [-28, 46], [-18, 48], [-8, 45], [4, 49], [16, 46], [28, 48], [38, 45], [-2, 54], [20, 54],
    ];
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x18181b : 0x3f3f46, roughness: 0.92 });
    const canopyGeo = new THREE.DodecahedronGeometry(1.3, 1);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x52525b : 0x71717a,
      roughness: 0.85,
      metalness: 0.02,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    const dummy = new THREE.Object3D();
    treePositions.forEach(([x, z], idx) => {
      const s = 0.85 + ((idx * 19) % 35) / 100;
      dummy.position.set(x, 0.75 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, 2.05 * s, z);
      dummy.scale.set(s * 1.15, s * 1.05, s * 1.15);
      dummy.updateMatrix();
      canopies.setMatrixAt(idx, dummy.matrix);
    });
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    scene.add(trunks, canopies);

    // Build DSATM architectural blocks
    const buildingGroups = new Map<string, THREE.Group>();
    const selectables: THREE.Object3D[] = [];
    buildings.forEach((b) => {
      const grp = buildAppleArchitecturalGroup(b, isDark);
      scene.add(grp);
      buildingGroups.set(b.id, grp);
      grp.traverse((obj) => {
        if (obj.userData?.isSelectable) selectables.push(obj);
      });
    });

    // Update projected Apple Maps–style frosted POI labels (direct DOM transform, zero React re-renders)
    const updateLabels = () => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      buildings.forEach((b) => {
        const el = labelRefs.current[b.id];
        if (!el) return;
        const anchorY = b.size3d[1] + (b.roofStyle === 'stepped' ? 3.2 : 2.3);
        _projVec.set(b.pos3d[0], anchorY, b.pos3d[1]);
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const x = (_projVec.x * 0.5 + 0.5) * cw;
        const y = (-_projVec.y * 0.5 + 0.5) * ch;
        const visible = x > 24 && x < cw - 24 && y > 24 && y < ch - 24;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = visible ? '1' : '0';
        el.style.pointerEvents = visible ? 'auto' : 'none';
      });
    };

    let frameId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitionActive = false;
    let disposed = false;
    let tabHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastFrameAt = 0;
    const minFrameGapMs = isLowCost ? 34 : isMobileViewport ? 22 : 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 65);
        }
      };
      timerId = window.setTimeout(poll, 6);
    };

    const requestRender = () => {
      if (disposed || tabHidden) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((ts) => {
        if (disposed || tabHidden) {
          renderBusy = false;
          return;
        }
        if (minFrameGapMs > 0 && ts - lastFrameAt < minFrameGapMs) {
          renderBusy = false;
          timerId = window.setTimeout(requestRender, Math.max(8, minFrameGapMs - (ts - lastFrameAt)));
          return;
        }
        lastFrameAt = ts;
        renderDirty = false;

        if (transitionActive) {
          camera.position.lerp(_targetPos, isLowCost ? 0.28 : 0.14);
          controls.target.lerp(_targetLook, isLowCost ? 0.28 : 0.14);
          if (
            camera.position.distanceTo(_targetPos) < 0.25 &&
            controls.target.distanceTo(_targetLook) < 0.15
          ) {
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);
        updateLabels();

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed && !tabHidden) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const focusBuilding = (id: string | null) => {
      buildingGroups.forEach((grp, bid) => {
        const halo = grp.getObjectByName('selection-halo');
        if (halo) halo.visible = bid === id;
      });
      if (id) {
        const b = buildings.find((item) => item.id === id);
        if (b) {
          _targetLook.set(b.pos3d[0], 2, b.pos3d[1]);
          _targetPos.set(b.pos3d[0] + 18, 22, b.pos3d[1] + 28);
          if (isSoftwareGl) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitionActive = false;
          } else {
            transitionActive = true;
          }
        }
      }
      requestRender();
    };

    const applyPreset = (preset: CameraPreset) => {
      if (preset === 'overview') {
        _targetPos.set(46, 36, 62);
        _targetLook.set(3, 1, 2);
      } else if (preset === 'top') {
        _targetPos.set(3, 86, 10);
        _targetLook.set(3, 0, 2);
      } else if (preset === 'courtyard') {
        _targetPos.set(16, 14, 24);
        _targetLook.set(8, 2.5, -4);
      } else {
        // Kanakapura Road main gate view
        _targetPos.set(-4, 18, 56);
        _targetLook.set(0, 3, 4);
      }
      if (isSoftwareGl) {
        camera.position.copy(_targetPos);
        controls.target.copy(_targetLook);
        transitionActive = false;
        requestRender();
      } else {
        transitionActive = true;
        requestRender();
      }
    };

    sceneApiRef.current = { setPreset: applyPreset, focusBuilding };
    if (selectedBuildingId) {
      buildingGroups.forEach((grp, bid) => {
        const halo = grp.getObjectByName('selection-halo');
        if (halo) halo.visible = bid === selectedBuildingId;
      });
    }

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      transitionActive = false;
    });

    // Click raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(selectables, false);
      if (hits.length > 0) {
        const bid = hits[0].object.userData?.buildingId;
        if (bid) onSelectRef.current(bid);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const onVisibilityChange = () => {
      tabHidden = document.hidden;
      if (tabHidden) {
        cancelAnimationFrame(frameId);
        clearTimeout(timerId);
        renderBusy = false;
      } else {
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      // Thoroughly dispose all Three.js GPU resources to prevent leaks
      const disposedMaterials = new Set<THREE.Material>();
      const disposedGeometries = new Set<THREE.BufferGeometry>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          if (obj.geometry && !disposedGeometries.has(obj.geometry)) {
            disposedGeometries.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat && !disposedMaterials.has(mat)) {
              disposedMaterials.add(mat);
              const stdMat = mat as THREE.MeshStandardMaterial;
              if (stdMat.map && stdMat.map !== groundTex) stdMat.map.dispose();
              if (stdMat.normalMap) stdMat.normalMap.dispose();
              if (stdMat.roughnessMap) stdMat.roughnessMap.dispose();
              mat.dispose();
            }
          });
        }
      });

      controls.dispose();
      envTex.dispose();
      groundTex.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, [buildings, theme, liteMode]);

  useEffect(() => {
    sceneApiRef.current?.focusBuilding(selectedBuildingId);
  }, [selectedBuildingId]);

  const handlePreset = (p: CameraPreset) => {
    setCameraPreset(p);
    sceneApiRef.current?.setPreset(p);
  };

  if (webglError) {
    return (
      <div className="h-[560px] rounded-2xl border border-zinc-300 dark:border-white/[0.08] bg-zinc-200 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 text-center gap-3">
        <Layers className="w-8 h-8 text-zinc-600 dark:text-zinc-300" />
        <h3 className="font-display font-semibold text-[16px]">3D WebGL viewport unavailable</h3>
        <p className="text-[13px] text-zinc-700 dark:text-zinc-300 max-w-sm">
          Switch to the 2D Map tab or open DSATM directly in Apple Maps 3D satellite view.
        </p>
        <a
          href={DSATM_APPLE_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-4 rounded-lg spatial-btn-primary text-[13px] font-medium inline-flex items-center gap-1.5"
        >
          <span>Open in Apple Maps 3D</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div
      data-testid="campus-3d-viewport"
      className="relative h-[560px] lg:h-[620px] w-full rounded-2xl overflow-hidden border border-zinc-300 dark:border-white/[0.08] bg-zinc-950"
    >
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Projected Apple Maps–style POI labels */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]">
        {buildings.map((b) => {
          const isSelected = selectedBuildingId === b.id;
          return (
            <button
              key={b.id}
              ref={(el) => {
                labelRefs.current[b.id] = el;
              }}
              type="button"
              onClick={() => onSelectBuilding(b.id)}
              style={{ left: 0, top: 0, opacity: 0 }}
              className={`absolute flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shadow-md transition-colors border ${
                isSelected
                  ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                  : theme === 'dark'
                    ? 'bg-zinc-950/95 border-white/[0.16] text-white hover:bg-zinc-800'
                    : 'bg-white/95 border-slate-300/80 text-slate-900 hover:bg-zinc-100'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: isSelected ? '#FFFFFF' : b.accentColor }}
              />
              <span>{b.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Top-Left Apple Maps–style location pill */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 max-w-[calc(100%-2rem)]">
        <div className="px-3.5 py-2 rounded-xl bg-zinc-950/95 border border-white/[0.12] text-white shadow-lg">
          <div className="text-[12.5px] font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-white shrink-0" />
            <span className="truncate">DSATM · Apple Maps 3D Style</span>
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5 flex items-center gap-1.5 font-mono">
            <MapPin className="w-3 h-3 text-white shrink-0" />
            <span>
              {DSATM_COORDS.lat.toFixed(4)}° N, {DSATM_COORDS.lng.toFixed(4)}° E · Kanakapura Rd
            </span>
          </div>
        </div>

        <a
          href={DSATM_APPLE_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950/95 hover:bg-zinc-800 border border-white/[0.14] text-[12px] font-medium text-white transition-colors shadow-md"
        >
          <span>Open Live Apple Maps 3D</span>
          <ExternalLink className="w-3 h-3 text-white" />
        </a>
      </div>

      {/* Bottom Collapsible Camera Rail */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-full bg-zinc-950/95 border border-white/[0.12] text-[11px] font-medium text-zinc-200 hover:text-white flex items-center gap-1 transition-colors"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide camera controls' : 'Camera controls'}</span>
        </button>
        {dockOpen && (
          <div className="flex items-center gap-1 p-1.5 rounded-xl bg-zinc-950/95 border border-white/[0.12] shadow-xl overflow-x-auto max-w-full">
            {(
              [
                { id: 'overview', label: 'Flyover 3D' },
                { id: 'top', label: 'Top-Down' },
                { id: 'courtyard', label: 'Amphitheatre' },
                { id: 'gate', label: 'Kanakapura Gate' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePreset(preset.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                  cameraPreset === preset.id
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-200 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Subtle honest attribution chip (bottom-right) */}
      <div className="hidden sm:block absolute bottom-4 right-4 z-10 px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-white/[0.08] text-[10.5px] text-zinc-600 dark:text-zinc-300">
        3D Twin · MapKit JS needs Apple Developer key
      </div>
    </div>
  );
}
