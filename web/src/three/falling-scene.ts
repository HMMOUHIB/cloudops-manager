import * as THREE from 'three';
import { CRIMSON, createKit, createModel, createRenderer, createStudio, disposeScene, INK, type ModelName, PAPER } from './models';
import { type SceneHandle, trackPointer } from './run-scene';

const DISTANCE = 13;
const FALL = 13; // height of one full fall, in world units
const PERIOD = 8; // seconds, like the reference loop

// x is a share of the visible half width, so the lanes adapt to the window. z > 0 passes in front of the title.
const DROPS: { model: ModelName; x: number; z: number; at: number; size: number; spin: [number, number, number] }[] = [
  { model: 'server', x: -0.78, z: 2.6, at: 0.1, size: 0.86, spin: [0.5, 0.7, 0.2] },
  { model: 'container', x: 0.8, z: 2.4, at: 0.42, size: 0.84, spin: [0.6, -0.5, 0.3] },
  { model: 'database', x: 0.36, z: 2.1, at: 0.76, size: 0.72, spin: [-0.6, 0.3, 0.6] },
  { model: 'chip', x: -0.34, z: 2.3, at: 0.6, size: 0.66, spin: [0.7, 0.6, -0.2] },
  { model: 'pulse', x: 0.08, z: 1.8, at: 0.24, size: 0.62, spin: [0.3, 0.8, 0.5] },
  { model: 'shield', x: -0.95, z: 1.2, at: 0.66, size: 0.72, spin: [0.3, 0.9, 0.2] },
  { model: 'siren', x: 0.95, z: 1.4, at: 0.92, size: 0.7, spin: [-0.5, 0.5, 0.4] },
  { model: 'cloud', x: -0.55, z: -1.6, at: 0.36, size: 0.95, spin: [0.4, 0.6, 0.1] },
  { model: 'server', x: 0.55, z: -1.8, at: 0.12, size: 0.95, spin: [0.5, -0.6, 0.3] },
  { model: 'shield', x: 0.18, z: -1.5, at: 0.52, size: 0.8, spin: [0.6, 0.4, 0.6] },
  { model: 'database', x: -0.12, z: -2.4, at: 0.88, size: 1, spin: [0.4, 0.5, -0.5] },
  { model: 'layers', x: 0.82, z: -2.2, at: 0.7, size: 0.9, spin: [0.6, 0.3, 0.3] },
  { model: 'bell', x: -0.86, z: -2.4, at: 0.0, size: 0.95, spin: [0.5, 0.4, 0.4] },
  { model: 'container', x: -0.36, z: -4, at: 0.2, size: 1, spin: [-0.4, 0.6, 0.3] },
  { model: 'chip', x: 0.4, z: -4.2, at: 0.34, size: 1, spin: [0.5, 0.5, 0.2] },
  { model: 'server', x: -0.7, z: -4.6, at: 0.8, size: 1.1, spin: [0.4, -0.5, 0.4] },
  { model: 'pulse', x: 0.68, z: -4.4, at: 0.56, size: 1, spin: [0.5, 0.6, 0.1] },
  { model: 'cloud', x: 0.02, z: -4.8, at: 0.68, size: 0.95, spin: [0.5, 0.4, 0.6] },
];

/** The title lives inside the 3D scene, so an object can really pass in front of a letter or behind it. */
function createTitle(lines: [string, string], family: string) {
  const canvas = document.createElement('canvas');
  const size = 400;
  const ctx = canvas.getContext('2d')!;
  const font = `italic 900 ${size}px ${family}`;
  const words = lines.map((l) => l.toUpperCase());
  ctx.font = font;
  canvas.width = Math.ceil(Math.max(...words.map((l) => ctx.measureText(l).width))) + 80;
  canvas.height = Math.round(size * 1.62);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = (first: string) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = font; // resizing a canvas resets its state
    ctx.textAlign = 'center';
    ctx.fillStyle = first;
    ctx.fillText(words[0], canvas.width / 2, size * 0.76);
    ctx.fillStyle = CRIMSON;
    ctx.fillText(words[1], canvas.width / 2, size * 1.54);
    texture.needsUpdate = true;
  };
  return { texture, paint, ratio: canvas.width / canvas.height };
}

export function createFallingScene(canvas: HTMLCanvasElement, lines: [string, string], family: string): SceneHandle {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = createStudio(renderer);
  const fog = new THREE.Fog(INK, DISTANCE + 0.5, DISTANCE + 6.5);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const kit = createKit();
  const pointer = trackPointer();

  const { texture, paint, ratio } = createTitle(lines, family);
  const title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, fog: false }));
  scene.add(title);

  const prototypes = new Map<ModelName, THREE.Group>();
  const drops = DROPS.map((d) => {
    if (!prototypes.has(d.model)) prototypes.set(d.model, createModel(d.model, kit));
    const object = prototypes.get(d.model)!.clone();
    object.scale.setScalar(d.size);
    scene.add(object);
    return { ...d, object };
  });

  let halfWidth = 8;
  let small = 1;
  return {
    renderer,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const height = 2 * DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
      const width = height * camera.aspect;
      halfWidth = width / 2;
      small = Math.min(1, width / 9);
      const titleWidth = Math.min(width * 0.9, height * 0.62 * ratio);
      title.scale.set(titleWidth, titleWidth / ratio, 1);
      title.position.y = height * 0.075;
    },
    frame(t, dt) {
      pointer.step(dt);
      camera.position.set(pointer.p.x * 0.7, -pointer.p.y * 0.4, DISTANCE);
      camera.lookAt(0, 0, 0);
      for (const d of drops) {
        const progress = (t / PERIOD + d.at) % 1;
        // the visible area is wider further from the camera
        const reach = halfWidth * ((DISTANCE - d.z) / DISTANCE);
        d.object.position.set(d.x * reach, FALL / 2 - progress * FALL, d.z);
        d.object.rotation.set(t * d.spin[0] + d.at * 9, t * d.spin[1] + d.at * 5, t * d.spin[2] + d.at * 7);
        d.object.scale.setScalar(d.size * small);
      }
      renderer.render(scene, camera);
    },
    theme(light) {
      paint(light ? INK : '#faf5f7');
      fog.color.set(light ? PAPER : INK);
    },
    dispose() {
      pointer.stop();
      texture.dispose();
      disposeScene(scene, renderer);
    },
  };
}
