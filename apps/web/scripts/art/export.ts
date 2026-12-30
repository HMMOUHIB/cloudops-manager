// Writes every model of src/three/models.ts as an OBJ file for Blender. See README.md.
import * as THREE from 'three';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { createModel, type ModelName, type Kit } from '../../src/three/models';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = `${process.env.ART_WORK ?? '/tmp/cloudops-art'}/obj`;
mkdirSync(out, { recursive: true });
const kit = Object.fromEntries(['steel','dark','red','glow'].map(n=>{const m=new THREE.MeshStandardMaterial();m.name=n;return [n,m]})) as unknown as Kit;
for (const n of ['server','database','cloud','container','shield','bell','siren','chip','layers','pulse','rules','folder','users','user'] as ModelName[]) {
  const g=createModel(n,kit); g.updateMatrixWorld(true);
  writeFileSync(`${out}/${n}.obj`, new OBJExporter().parse(g));
}
