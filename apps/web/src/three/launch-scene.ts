import * as THREE from 'three';
import { createKit, createModel, createRenderer, createStudio, disposeScene } from './models';
import { type SceneHandle, trackPointer } from './run-scene';

const DISTANCE = 12;

// Cut-paper trail. The object's tail is the origin; x runs to the left edge of the picture at -1, y is a share of the
// view height. Counter-clockwise, because ShapeGeometry reorders the points of a clockwise outline.
const TRAIL: [number, number][] = [
  [0.05, -0.045], [-0.05, -0.2], [-0.13, -0.24], [-0.1, -0.47], [-0.27, -0.56], [-0.4, -0.95], [-0.72, -0.95], [-0.5, -0.47],
  [-0.6, -0.4], [-0.78, -0.55], [-1.12, -0.8], [-1.12, -0.46], [-0.8, -0.25], [-0.56, -0.2], [-0.5, -0.09], [-0.74, -0.1],
  [-1.12, -0.18], [-1.12, 0.03], [-0.72, 0.03], [-0.62, 0.13], [-0.4, 0.05], [-0.27, 0.12], [-0.12, 0.06], [0.05, 0.05],
];

/** An object bursts out of a flat crimson trail: a key on the sign-in page, a rocket on the sign-up page. */
export function createLaunchScene(canvas: HTMLCanvasElement, model: 'key' | 'rocket'): SceneHandle {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = createStudio(renderer);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const pointer = trackPointer();
  const kit = createKit();

  const body = createModel(model, kit);
  const roll = new THREE.Group();
  roll.add(body);
  // models stand upright; this turns "up" into the flight direction. The key flies ring first.
  const flight = new THREE.Group();
  flight.add(roll);
  scene.add(flight);

  const shape = new THREE.Shape(TRAIL.map(([x, y]) => new THREE.Vector2(x, y)));
  const trailGeometry = new THREE.ShapeGeometry(shape);
  const bright = new THREE.Color('#d60036');
  const deep = new THREE.Color('#6d0420');
  trailGeometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      TRAIL.flatMap(([x, y]) => bright.clone().lerp(deep, THREE.MathUtils.clamp((-x - 0.45) * 0.9 + y * 0.7, 0, 1)).toArray()),
      3,
    ),
  );
  const trail = new THREE.Mesh(trailGeometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
  scene.add(trail);

  const puffCanvas = document.createElement('canvas');
  puffCanvas.width = puffCanvas.height = 128;
  const ctx = puffCanvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,240,244,.95)');
  gradient.addColorStop(0.35, 'rgba(255,170,190,.45)');
  gradient.addColorStop(1, 'rgba(255,60,100,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const puffTexture = new THREE.CanvasTexture(puffCanvas);
  const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture, transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(puff);

  const dust = new THREE.BufferGeometry();
  const seeds = Array.from({ length: 46 }, (_, i) => [((i * 0.618) % 1) * 2 - 1, ((i * 0.381) % 1) * 2 - 1, 0.4 + ((i * 0.27) % 1)]);
  dust.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(seeds.length * 3), 3));
  const dustMaterial = new THREE.PointsMaterial({ color: '#f7dfe5', size: 0.035, transparent: true, opacity: 0.7 });
  const points = new THREE.Points(dust, dustMaterial);
  scene.add(points);

  let width = 10;
  let height = 6;
  let step = -1;
  const anchor = new THREE.Vector2();

  return {
    renderer,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      height = 2 * DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
      width = height * camera.aspect;
      const portrait = w / h < 1.15;
      anchor.set(portrait ? width * 0.02 : -width * 0.02, height * 0.13);
      const scale = Math.min(height * 0.16, width * 0.13);
      flight.scale.setScalar(scale);
      trail.scale.set(width / 2 + anchor.x, height, 1);
      puff.scale.setScalar(scale * 1.7);
    },
    frame(t, dt) {
      pointer.step(dt);
      camera.position.set(pointer.p.x * 0.35, -pointer.p.y * 0.25, DISTANCE);
      camera.lookAt(0, 0, 0);
      // engine shake plus a slow surge along the flight direction
      const surge = Math.sin(t * 1.3) * 0.035;
      const x = anchor.x + surge + Math.sin(t * 31) * 0.008;
      const y = anchor.y + surge * 0.62 + Math.sin(t * 37 + 1) * 0.008;
      const length = flight.scale.x * 1.05;
      flight.position.set(x + length * 0.83, y + length * 0.56, 0.6);
      flight.rotation.z = -0.98 + Math.sin(t * 0.9) * 0.015;
      // a key seen edge-on is just a stick, so it only swings; a rocket can spin freely
      roll.rotation.y = model === 'key' ? Math.sin(t * 0.8) * 0.65 : t * 0.55;
      trail.position.set(x, y, -0.6);
      puff.position.set(x + 0.02 * height, y + 0.012 * height, -0.2);
      puff.material.opacity = 0.75 + Math.sin(t * 23) * 0.12;

      // the paper trail moves on twos (12 drawings a second), which gives it the hand-cut look
      const drawing = Math.floor(t * 12);
      if (drawing !== step) {
        step = drawing;
        const pos = trailGeometry.attributes.position;
        TRAIL.forEach(([px, py], i) => {
          const far = Math.min(1, Math.hypot(px, py) * 1.4);
          const k = drawing * 0.32 + i * 1.9;
          pos.setXY(i, px + Math.sin(k) * 0.018 * far, py + Math.cos(k * 1.13) * 0.022 * far);
        });
        pos.needsUpdate = true;
      }
      const d = dust.attributes.position;
      seeds.forEach(([sx, sy, sp], i) => {
        const wrap = (v: number) => ((((v + 1) % 2) + 2) % 2) - 1;
        d.setXYZ(i, (wrap(sx - t * 0.05 * sp) * width) / 1.9, (wrap(sy - t * 0.035 * sp) * height) / 1.9, 0.8);
      });
      d.needsUpdate = true;
      renderer.render(scene, camera);
    },
    theme(light) {
      dustMaterial.color.set(light ? '#7d0a2a' : '#f7dfe5');
    },
    dispose() {
      pointer.stop();
      puffTexture.dispose();
      puff.material.dispose();
      dust.dispose();
      dustMaterial.dispose();
      disposeScene(scene, renderer);
    },
  };
}
