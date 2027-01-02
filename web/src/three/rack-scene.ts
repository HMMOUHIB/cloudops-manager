import * as THREE from 'three';
import { createKit, createModel, createRenderer, createStudio, disposeScene, type Kit } from './models';
import { type SceneHandle, trackPointer } from './run-scene';

export type RackState = 'ok' | 'warn' | 'crit' | 'off';
export interface RackItem {
  id: string;
  model: 'server' | 'database' | 'container' | 'chip';
  state: RackState;
}

const LIGHT: Record<RackState, string> = { ok: '#ffffff', warn: '#ffb020', crit: '#ff1f4b', off: '#6b6266' };
const DISTANCE = 15;
// CSS pixels kept free for the filters above the units and the headline below them
const TOP = 84;
const TOP_PHONE = 176; // the filters wrap there
const BOTTOM = 178;

export interface RackHandle extends SceneHandle {
  update: (items: RackItem[], selected?: string) => void;
  /** id under a point given in CSS pixels of the canvas */
  pick: (x: number, y: number) => string | undefined;
  /** makes every unit blink once: a new set of readings arrived */
  beat: () => void;
}

/** The fleet as hardware: one unit per server, lit by its status. The selected unit steps forward and turns. */
export function createRackScene(canvas: HTMLCanvasElement, onPlaced: (at: Map<string, { x: number; y: number }>) => void): RackHandle {
  const renderer = createRenderer(canvas, 1.5);
  const scene = new THREE.Scene();
  scene.environment = createStudio(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const pointer = trackPointer();
  const raycaster = new THREE.Raycaster();
  type Unit = RackItem & { group: THREE.Group; kit: Kit; disc: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>; home: THREE.Vector3; lift: number };
  let units: Unit[] = [];
  let selected: string | undefined;
  let size = { w: 1, h: 1 };
  let beatAt = -10;
  let clock = 0;
  let light = false;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  const paint = (u: Unit) => {
    const color = LIGHT[u.state];
    (u.kit.glow as THREE.MeshBasicMaterial).color.set(color);
    const trim = u.kit.red as THREE.MeshPhysicalMaterial;
    trim.color.set(u.state === 'ok' ? '#b9b0b4' : color);
    const steel = u.kit.steel as THREE.MeshStandardMaterial;
    steel.color.set(u.state === 'off' ? '#7d7478' : '#f1eef0');
    // light cannot be added to a pale background: there the glow becomes a coloured shadow
    u.disc.material.color.set(light && u.state !== 'crit' && u.state !== 'warn' ? '#5a4d52' : color);
    u.disc.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    u.disc.material.needsUpdate = true;
  };

  const place = () => {
    const height = 2 * DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
    const width = height * (size.w / size.h);
    const top = size.w < 640 ? TOP_PHONE : TOP;
    const usable = height * Math.max(0.3, 1 - (top + BOTTOM) / size.h);
    const middle = (height * (BOTTOM - top)) / 2 / size.h;
    const n = units.length;
    const perRow = Math.max(1, Math.min(n, size.w < 640 ? 3 : n <= 5 ? n : Math.ceil(n / Math.ceil(n / 7))));
    const rows = Math.ceil(n / perRow);
    const gapX = Math.min(3.4, (width * 0.9) / perRow);
    const gapY = Math.min(3.1, usable / rows);
    const scale = Math.min(gapX / 3.1, gapY / 2.75, 1.05);
    units.forEach((u, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, n - row * perRow);
      const col = i - row * perRow;
      const x = (col - (inRow - 1) / 2) * gapX;
      u.home.set(x, middle + ((rows - 1) / 2 - row) * gapY, -Math.abs(col - (inRow - 1) / 2) * 0.25);
      u.group.scale.setScalar(scale);
      u.group.position.copy(u.home);
    });
  };

  const handle: RackHandle = {
    renderer,
    theme(value) {
      light = value;
      units.forEach(paint);
    },
    update(items, sel) {
      selected = sel;
      const same = items.length === units.length && items.every((it, i) => it.id === units[i].id && it.model === units[i].model);
      if (!same) {
        for (const u of units) {
          scene.remove(u.group);
          u.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
          Object.values(u.kit).forEach((m) => m.dispose());
          u.disc.material.dispose();
        }
        units = items.map((it) => {
          const kit = createKit();
          const group = new THREE.Group();
          const turn = createModel(it.model, kit);
          turn.name = 'turn';
          const disc = new THREE.Mesh(
            new THREE.CircleGeometry(1.5, 40),
            new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
          );
          disc.scale.set(1.25, 0.34, 1);
          disc.position.set(0, -1.12, -0.4);
          group.add(turn, disc);
          group.userData.id = it.id;
          scene.add(group);
          return { ...it, group, kit, disc, home: new THREE.Vector3(), lift: 0 };
        });
        place();
      }
      units.forEach((u, i) => {
        u.state = items[i].state;
        paint(u);
      });
      if (still) handle.frame(clock, 0); // nothing else will redraw it
    },
    beat: () => {
      beatAt = clock;
    },
    pick(x, y) {
      raycaster.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(units.map((u) => u.group), true)[0];
      let o: THREE.Object3D | null = hit?.object ?? null;
      while (o && !o.userData.id) o = o.parent;
      return o?.userData.id as string | undefined;
    },
    resize(w, h) {
      size = { w, h };
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      place();
    },
    frame(t, dt) {
      clock = t;
      pointer.step(dt);
      camera.position.set(pointer.p.x * 1.5, 1.1 - pointer.p.y * 0.6, DISTANCE);
      camera.lookAt(0, 0, 0);
      const beat = Math.max(0, 1 - (t - beatAt) / 0.9);
      const at = new Map<string, { x: number; y: number }>();
      const v = new THREE.Vector3();
      units.forEach((u, i) => {
        const goal = u.id === selected ? 1 : 0;
        u.lift += (goal - u.lift) * (dt ? 1 - Math.exp(-dt * 6) : 1);
        u.group.position.set(u.home.x, u.home.y + Math.sin(t * 1.1 + i * 1.7) * 0.05, u.home.z + u.lift * 1.7);
        const turn = u.group.getObjectByName('turn')!;
        turn.rotation.set(0.24, -0.5 + Math.sin(t * 0.5 + i) * 0.07 + u.lift * Math.sin(t * 0.8) * 0.45, 0);
        // a failing unit blinks, a degraded one breathes, a healthy one is steady; new readings flash them all
        const blink = u.state === 'crit' ? (Math.sin(t * 7) > -0.2 ? 1 : 0.25) : u.state === 'warn' ? 0.75 + Math.sin(t * 2.4) * 0.25 : 1;
        (u.kit.glow as THREE.MeshBasicMaterial).color.set(LIGHT[u.state]).multiplyScalar(blink * (1 + beat * 1.5));
        u.disc.material.opacity = (u.state === 'crit' ? 0.95 * blink : u.state === 'warn' ? 0.5 : u.state === 'off' ? 0.08 : 0.13) + u.lift * 0.14 + beat * 0.12;
        v.set(0, -1.32, 0).applyMatrix4(u.group.matrixWorld).project(camera);
        at.set(u.id, { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h });
      });
      renderer.render(scene, camera);
      onPlaced(at);
    },
    dispose() {
      pointer.stop();
      glowTexture.dispose();
      disposeScene(scene, renderer);
    },
  };
  return handle;
}
