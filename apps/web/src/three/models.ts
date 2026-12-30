import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * The CloudOps object set, modelled in code: polished steel with crimson parts. The same models fall through the
 * landing page, launch on the sign-in pages, stand in the dashboard rack and are rendered to the icon images in
 * public/art (scripts/render-art.mjs). Every model fits in a box of about 2 x 2 x 2 units centred on the origin.
 */
export type ModelName =
  | 'server' | 'database' | 'cloud' | 'container' | 'shield' | 'bell' | 'siren' | 'chip' | 'rocket' | 'key'
  | 'layers' | 'pulse' | 'rules' | 'folder' | 'users' | 'user';

export const CRIMSON = '#e00038';
export const INK = '#1a1517';
export const PAPER = '#dedbdc';

export interface Kit {
  steel: THREE.Material;
  dark: THREE.Material;
  red: THREE.Material;
  glow: THREE.Material;
}

export function createKit(): Kit {
  return {
    steel: new THREE.MeshStandardMaterial({ color: '#f1eef0', metalness: 1, roughness: 0.24 }),
    dark: new THREE.MeshStandardMaterial({ color: '#3a3437', metalness: 1, roughness: 0.34 }),
    red: new THREE.MeshPhysicalMaterial({ color: CRIMSON, metalness: 0.45, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 }),
    glow: new THREE.MeshBasicMaterial({ color: '#ff2a55' }),
  };
}

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};
const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (r: number, h: number, r2 = r, seg = 56) => new THREE.CylinderGeometry(r2, r, h, seg);
const lathe = (pts: [number, number][], seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** lathe with a smooth profile: a spline through the given points */
const turned = (pts: [number, number][]) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(72), 72);
const extrude = (s: THREE.Shape, depth: number, bevel = 0.08) => {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 40 });
  g.translate(0, 0, -depth / 2);
  return g;
};
const tube = (pts: [number, number][], r: number, z: number) => {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1], z), new THREE.Vector3(...pts[i], z)));
  return new THREE.TubeGeometry(path as never, 160, r, 10, false);
};
const polygon = (pts: [number, number][]) => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};

const builders: Record<ModelName, (k: Kit) => THREE.Object3D[]> = {
  server: (k) =>
    [0.62, 0, -0.62].flatMap((y, i) => [
      mesh(box(1.9, 0.54, 1.5, 0.1), k.steel, 0, y, 0),
      mesh(box(1.66, 0.34, 0.1, 0.05), k.dark, 0, y, 0.74),
      ...[0, 1, 2, 3, 4].map((n) => mesh(box(0.06, 0.2, 0.05, 0.02), k.steel, 0.12 + n * 0.13, y, 0.8)),
      mesh(new THREE.SphereGeometry(0.075, 20, 20), i === 1 ? k.red : k.glow, -0.62, y, 0.8),
      mesh(box(0.34, 0.07, 0.05, 0.02), k.red, -0.3, y, 0.8),
    ]),
  database: (k) => [
    ...[0.66, 0, -0.66].map((y) => mesh(lathe([[0, -0.27], [0.82, -0.27], [0.9, -0.2], [0.9, 0.2], [0.82, 0.27], [0, 0.27]]), k.steel, 0, y)),
    ...[0.33, -0.33].map((y) => mesh(cyl(0.8, 0.14), k.red, 0, y)),
    mesh(cyl(0.62, 0.04), k.dark, 0, 0.94),
    ...[0.66, 0, -0.66].map((y) => mesh(new THREE.SphereGeometry(0.07, 16, 16), k.glow, 0.34, y, 0.83)),
  ],
  cloud: (k) => {
    const s = new THREE.Shape();
    s.moveTo(-0.62, -0.5);
    s.absarc(-0.62, -0.12, 0.38, -Math.PI / 2, Math.PI * 0.62, true);
    s.absarc(-0.12, 0.2, 0.46, Math.PI * 1.02, Math.PI * 0.18, true);
    s.absarc(0.58, -0.06, 0.44, Math.PI * 0.62, -Math.PI / 2, true);
    s.closePath();
    const up = extrude(polygon([[0, 0.42], [0.34, 0.06], [0.13, 0.06], [0.13, -0.34], [-0.13, -0.34], [-0.13, 0.06], [-0.34, 0.06]]), 0.12, 0.03);
    return [mesh(extrude(s, 0.36, 0.17), k.steel), mesh(up, k.red, 0, -0.1, 0.42)];
  },
  container: (k) => {
    const out: THREE.Object3D[] = [mesh(box(1.7, 1.25, 1.25, 0.05), k.red)];
    for (const x of [-0.85, 0.85]) for (const y of [-0.62, 0.62]) out.push(mesh(box(0.13, 0.13, 1.42, 0.03), k.steel, x, y));
    for (const x of [-0.85, 0.85]) for (const z of [-0.65, 0.65]) out.push(mesh(box(0.13, 1.36, 0.13, 0.03), k.steel, x, 0, z));
    for (const y of [-0.62, 0.62]) for (const z of [-0.65, 0.65]) out.push(mesh(box(1.8, 0.13, 0.13, 0.03), k.steel, 0, y, z));
    for (let i = -3; i <= 3; i++) for (const z of [-0.64, 0.64]) out.push(mesh(box(0.09, 1.08, 0.06, 0.02), k.red, i * 0.21, 0, z));
    for (let i = -2; i <= 2; i++) out.push(mesh(box(0.09, 0.06, 1.1, 0.02), k.red, i * 0.27, 0.64, 0));
    return out;
  },
  shield: (k) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.95);
    s.quadraticCurveTo(0.4, 0.66, 0.8, 0.64);
    s.bezierCurveTo(0.86, -0.1, 0.62, -0.66, 0, -0.98);
    s.bezierCurveTo(-0.62, -0.66, -0.86, -0.1, -0.8, 0.64);
    s.quadraticCurveTo(-0.4, 0.66, 0, 0.95);
    const inner = mesh(extrude(s, 0.1, 0.04), k.red, 0, 0, 0.2);
    inner.scale.set(0.76, 0.76, 1);
    return [mesh(extrude(s, 0.24, 0.1), k.steel), inner, mesh(tube([[-0.28, 0], [-0.06, -0.24], [0.34, 0.28]], 0.085, 0.36), k.steel)];
  },
  bell: (k) => {
    const badge = mesh(new THREE.SphereGeometry(0.27, 32, 32), k.red, 0.6, 0.62, 0.42);
    return [
      mesh(turned([[0, 0.82], [0.3, 0.76], [0.52, 0.5], [0.58, 0.1], [0.66, -0.26], [0.9, -0.54], [0.92, -0.64], [0.84, -0.68], [0.7, -0.62], [0, -0.56]]), k.steel),
      mesh(new THREE.TorusGeometry(0.15, 0.06, 16, 32), k.steel, 0, 0.92),
      mesh(new THREE.SphereGeometry(0.22, 32, 32), k.red, 0, -0.74),
      mesh(new THREE.TorusGeometry(0.62, 0.035, 12, 64).rotateX(Math.PI / 2), k.red, 0, -0.06),
      badge,
    ];
  },
  siren: (k) => {
    const rays = [-0.95, -0.48, 0, 0.48, 0.95].map((a) => {
      const r = mesh(box(0.1, 0.32, 0.1, 0.05), k.glow, Math.sin(a) * 1.02, 0.02 + Math.cos(a) * 1.02);
      r.rotation.z = -a;
      return r;
    });
    return [
      mesh(lathe([[0, 0.72], [0.26, 0.68], [0.46, 0.52], [0.56, 0.26], [0.58, -0.36], [0, -0.36]]), k.red),
      mesh(cyl(0.84, 0.24, 0.74), k.steel, 0, -0.46),
      mesh(cyl(0.98, 0.22), k.dark, 0, -0.7),
      mesh(new THREE.TorusGeometry(0.6, 0.05, 12, 64).rotateX(Math.PI / 2), k.steel, 0, -0.3),
      ...rays,
    ];
  },
  chip: (k) => {
    const out: THREE.Object3D[] = [
      mesh(box(1.5, 1.5, 0.3, 0.09), k.steel),
      mesh(box(1.1, 1.1, 0.12, 0.05), k.dark, 0, 0, 0.14),
      mesh(box(0.72, 0.72, 0.16, 0.05), k.red, 0, 0, 0.2),
    ];
    for (let i = -2; i <= 2; i++)
      for (const s of [-1, 1]) {
        out.push(mesh(box(0.13, 0.32, 0.12, 0.04), k.steel, i * 0.28, s * 0.86));
        out.push(mesh(box(0.32, 0.13, 0.12, 0.04), k.steel, s * 0.86, i * 0.28));
      }
    return out;
  },
  rocket: (k) => {
    const fin = extrude(polygon([[0, 0.34], [0.46, -0.18], [0.46, -0.62], [0, -0.36]]), 0.06, 0.03);
    const fins = [0, 1, 2].map((i) => {
      const g = new THREE.Group();
      g.add(mesh(fin, k.red, 0.36, -0.62, 0));
      g.rotation.y = (i * Math.PI * 2) / 3 + 0.5;
      return g;
    });
    return [
      mesh(turned([[0, 1.42], [0.12, 1.3], [0.27, 1.02], [0.41, 0.6], [0.46, 0.14], [0.44, -0.46], [0.36, -0.86]]), k.steel),
      mesh(turned([[0, 1.45], [0.13, 1.31], [0.285, 1.02], [0.315, 0.95]]), k.red),
      ...[0.52, -0.5, -0.62].map((y) => mesh(new THREE.TorusGeometry(y > 0 ? 0.425 : 0.43, 0.028, 12, 64).rotateX(Math.PI / 2), k.dark, 0, y)),
      mesh(new THREE.TorusGeometry(0.17, 0.05, 16, 40), k.steel, 0, 0.2, 0.43),
      mesh(new THREE.SphereGeometry(0.16, 28, 28), k.red, 0, 0.2, 0.38),
      mesh(lathe([[0, -0.84], [0.24, -0.84], [0.35, -1.08], [0.29, -1.08], [0.2, -0.9], [0, -0.9]]), k.dark),
      ...fins,
    ];
  },
  key: (k) => [
    mesh(new THREE.TorusGeometry(0.46, 0.17, 28, 72), k.steel, 0, 0.86),
    mesh(new THREE.TorusGeometry(0.24, 0.05, 16, 56), k.red, 0, 0.86),
    mesh(cyl(0.13, 1.6), k.steel, 0, -0.42),
    mesh(cyl(0.21, 0.2), k.red, 0, 0.22),
    mesh(cyl(0.18, 0.08), k.steel, 0, 0.06),
    mesh(box(0.46, 0.17, 0.17, 0.04), k.steel, 0.28, -0.84),
    mesh(box(0.34, 0.17, 0.17, 0.04), k.steel, 0.22, -1.1),
    mesh(box(0.13, 0.17, 0.17, 0.04), k.red, 0.5, -0.94),
  ],
  layers: (k) =>
    [0.5, 0, -0.5].map((y, i) => {
      const m = mesh(box(1.55, 0.2, 1.55, 0.08), i === 1 ? k.red : k.steel, 0, y, 0);
      m.rotation.y = Math.PI / 4;
      return m;
    }),
  pulse: (k) => [
    mesh(box(1.9, 1.4, 0.26, 0.14), k.steel, 0, 0.12),
    mesh(box(1.62, 1.12, 0.08, 0.06), k.dark, 0, 0.12, 0.13),
    mesh(tube([[-0.72, 0.06], [-0.34, 0.06], [-0.18, 0.46], [0.06, -0.3], [0.24, 0.24], [0.34, 0.06], [0.72, 0.06]], 0.055, 0.22), k.glow),
    mesh(box(0.3, 0.3, 0.16, 0.04), k.steel, 0, -0.7),
    mesh(box(0.95, 0.13, 0.5, 0.05), k.red, 0, -0.88),
  ],
  rules: (k) => [
    mesh(box(1.8, 1.7, 0.24, 0.14), k.steel),
    ...[0.46, 0, -0.46].flatMap((y, i) => [
      mesh(box(1.36, 0.1, 0.08, 0.04), k.dark, 0, y, 0.13),
      mesh(cyl(0.17, 0.2).rotateX(Math.PI / 2), k.red, [0.34, -0.3, 0.12][i], y, 0.2),
    ]),
  ],
  folder: (k) => [
    mesh(extrude(polygon([[-0.9, -0.66], [0.9, -0.66], [0.9, 0.5], [0, 0.5], [-0.18, 0.7], [-0.9, 0.7]]), 0.14, 0.06), k.steel, 0, 0, -0.16),
    mesh(box(1.5, 1, 0.04, 0.02), k.dark, 0.04, 0.06, 0.02),
    mesh(extrude(polygon([[-0.9, -0.66], [0.9, -0.66], [0.98, 0.26], [-0.82, 0.26]]), 0.1, 0.05), k.red, 0, 0, 0.2),
    mesh(box(0.42, 0.1, 0.06, 0.03), k.steel, -0.46, -0.42, 0.33),
  ],
  user: (k) => person(k.steel, k.red),
  users: (k) => {
    const back = [-0.62, 0.62].flatMap((x) => {
      const g = new THREE.Group();
      g.add(...person(k.steel, k.steel));
      g.scale.setScalar(0.74);
      g.position.set(x, -0.08, -0.45);
      return [g];
    });
    const front = new THREE.Group();
    front.add(...person(k.red, k.steel));
    front.scale.setScalar(0.92);
    front.position.z = 0.25;
    return [...back, front];
  },
};

function person(body: THREE.Material, collar: THREE.Material) {
  return [
    mesh(new THREE.SphereGeometry(0.42, 40, 40), body, 0, 0.52),
    mesh(turned([[0, 0.02], [0.24, -0.02], [0.52, -0.16], [0.74, -0.46], [0.79, -0.82], [0.7, -0.9], [0, -0.9]]), body),
    mesh(new THREE.TorusGeometry(0.27, 0.05, 12, 48).rotateX(Math.PI / 2), collar, 0, 0.03),
  ];
}

export function createModel(name: ModelName, kit: Kit): THREE.Group {
  const g = new THREE.Group();
  g.add(...builders[name](kit));
  return g;
}

/** Black room with softboxes: what polished metal needs to look like metal. Returned as a prefiltered environment. */
export function createStudio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#1c1a1b');
  const strip = (w: number, h: number, pos: [number, number, number], power: number, tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  strip(12, 7, [0, 8, 1], 5);
  strip(5, 5, [-5, 4.5, 7], 3.4);
  strip(2.4, 10, [-8, 0, 1], 5);
  strip(3, 9, [8, 1.5, 1], 3.6);
  strip(1.4, 7, [3.6, 0, 8], 1.5);
  strip(14, 12, [0, 0, 12], 0.32);
  strip(9, 1.2, [0, -7, 5], 1.6);
  strip(8, 5, [2, 1, -9], 1.4);
  strip(2.2, 3, [7, -4.5, 6], 2.6, '#ff1748');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  return texture;
}

export function createRenderer(canvas: HTMLCanvasElement, maxDpr = 1.75) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
}

export function disposeScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
    }
  });
  scene.environment?.dispose();
  renderer.dispose();
}
