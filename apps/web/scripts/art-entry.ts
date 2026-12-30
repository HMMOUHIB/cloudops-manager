import * as THREE from 'three';
import { createKit, createModel, createRenderer, createStudio, type ModelName } from '../src/three/models';

const VIEW: Partial<Record<ModelName, [number, number, number]>> = {
  layers: [0.42, 0.0, 0], server: [0.3, -0.52, 0.04], database: [0.42, -0.2, 0.1], container: [0.42, -0.62, 0.05], rocket: [0.2, -0.4, -0.62], key: [0.1, -0.45, -0.72],
  users: [0.12, 0, 0], user: [0.12, -0.2, 0], siren: [0.22, -0.2, 0], bell: [0.22, -0.35, -0.2],
};
const NAMES: ModelName[] = ['server','database','cloud','container','shield','bell','siren','chip','rocket','key','layers','pulse','rules','folder','users','user'];

const canvas = document.createElement('canvas');
document.body.append(canvas);
const renderer = createRenderer(canvas, 1);
renderer.setSize(512, 512, false);
const scene = new THREE.Scene();
scene.environment = createStudio(renderer);
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
camera.position.z = 8;
const kit = createKit();
Object.assign(window, {
  NAMES,
  render(name: ModelName) {
    const m = createModel(name, kit);
    m.rotation.set(...(VIEW[name] ?? [0.18, -0.42, 0.05]));
    const wrap = new THREE.Group();
    wrap.add(m);
    // same optical size for every icon
    const size = new THREE.Box3().setFromObject(m);
    const c = size.getCenter(new THREE.Vector3());
    const d = size.getSize(new THREE.Vector3());
    m.position.sub(c);
    wrap.scale.setScalar(2.75 / Math.max(d.x, d.y));
    scene.add(wrap);
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    scene.remove(wrap);
    return url;
  },
});

// Night data centre behind the app: two rows of racks running into crimson light. Blurred afterwards by render-art.mjs.
Object.assign(window, {
  wallpaper(light = false) {
    const room = new THREE.Scene();
    room.environment = scene.environment;
    room.environmentIntensity = light ? 1.5 : 0.24;
    room.background = new THREE.Color(light ? '#efeced' : '#0f0a0c');
    room.fog = new THREE.Fog(light ? '#efe6e8' : '#5c0319', 6, 30);
    const k = createKit();
    for (const side of [-1, 1])
      for (let z = 0; z < 13; z++)
        for (let y = -4; y < 5; y++) {
          const m = createModel('server', k);
          m.position.set(side * 3.3, y * 1.9, -z * 2.1);
          m.rotation.y = -side * Math.PI * 0.5;
          room.add(m);
        }
    const end = new THREE.Mesh(new THREE.PlaneGeometry(9, 40), new THREE.MeshBasicMaterial({ color: light ? '#f7a9ba' : '#a80a30', fog: false }));
    end.position.z = -30;
    const lamp = new THREE.PointLight('#ff1248', light ? 60 : 260, 40);
    lamp.position.set(0, 1, -14);
    room.add(end, lamp);
    const cam = new THREE.PerspectiveCamera(62, 1.6, 0.1, 60);
    cam.position.set(0.5, 0.3, 4.6);
    cam.lookAt(-0.2, 0.1, -10);
    renderer.setSize(1600, 1000, false);
    renderer.render(room, cam);
    const url = canvas.toDataURL('image/png');
    renderer.setSize(512, 512, false);
    return url;
  },
});
