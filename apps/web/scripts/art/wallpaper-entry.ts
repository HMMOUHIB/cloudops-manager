import * as THREE from 'three';
import { createKit, createModel, createRenderer, createStudio } from '../../src/three/models';

const canvas = document.createElement('canvas');
document.body.append(canvas);
const renderer = createRenderer(canvas, 1);
const environment = createStudio(renderer);

// Night data centre behind the app: two rows of racks running into crimson light. Blurred afterwards by render-wallpaper.mjs.
Object.assign(window, {
  wallpaper(light = false) {
    const room = new THREE.Scene();
    room.environment = environment;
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
    return canvas.toDataURL('image/png');
  },
});
