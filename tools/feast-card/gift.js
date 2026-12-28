// The gift box that opens in the app: `box` is the open body, `lid` its top.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { light } from './card.js';
const { PI, sin, cos, max } = Math;

export function gift(part) {
  const scene = new THREE.Scene();
  const M = (color, roughness, o) => new THREE.MeshPhysicalMaterial({ color, roughness, ...o });
  const red = M('#e0402f', 0.28), inside = M('#8f1d14', 0.7), cream = M('#fff1d6', 0.35), gold = M('#f7b733', 0.3), snow = M('#f7fbff', 0.85);
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, r = 0.25) => add(new RoundedBoxGeometry(w, h, d, 6, r), mat, x, y, z);
  if (part === 'box') {
    for (const s of [-1, 1]) { box(0.6, 8, 11.4, red, s * 5.4, -4, 0); box(11.4, 8, 0.6, red, 0, -4, s * 5.4); }
    box(10.6, 0.5, 10.6, inside, 0, -7.5, 0);
    box(2.2, 7.9, 0.4, gold, 0, -4, 5.62, 0.12);
  } else {
    box(12.4, 2.3, 12.4, red, 0, 0.3, 0, 0.4);
    box(2.3, 2.45, 12.75, gold, 0, 0.32, 0, 0.2); box(12.75, 2.45, 2.3, gold, 0, 0.32, 0, 0.2);
    // snow lying on the lid, in soft drips over its front edge
    const s = new THREE.Shape(), n = 7, w = 12.5; s.moveTo(-w / 2, 0.75); s.bezierCurveTo(-w / 2, 1.1, -w / 2 + 0.3, 1.1, -w / 2 + 0.6, 1.1); s.lineTo(w / 2 - 0.6, 1.1); s.bezierCurveTo(w / 2, 1.1, w / 2, 1.1, w / 2, 0.75);
    const drips = [0.9, 0.35, 1.15, 0.5, 0.95, 0.3, 0.8];
    for (let i = 0; i < n; i++) { const a = w / 2 - (w * i) / n, b = a - w / n; s.bezierCurveTo(a - 0.1, 0.55 - drips[i], b + 0.1, 0.55 - drips[i], b, 0.6); }
    add(new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: true, bevelSize: 0.28, bevelThickness: 0.28, bevelSegments: 8, curveSegments: 16 }), snow, 0, 0.55, -5.75);
    // a plump bow
    const loop = (side) => { const c = new THREE.CatmullRomCurve3([[0, 2.4, 0.4], [side * 2.2, 4.6, 0.7], [side * 4.7, 5.5, 0.4], [side * 5.5, 3.9, 0], [side * 3.6, 2.6, -0.1]].map(p => new THREE.Vector3(...p)), true, 'centripetal'); const g = new THREE.TubeGeometry(c, 140, 0.62, 28, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 2.1); g.computeVertexNormals(); add(g, gold); };
    loop(-1); loop(1); add(new THREE.SphereGeometry(1.35, 64, 40), gold, 0, 2.9, 1.9).scale.set(1.05, 0.95, 0.8);
  }
  scene.environment = light();
  const cam = new THREE.PerspectiveCamera(22, 1, 1, 200); cam.position.set(0, 10, 59); cam.lookAt(0, -1.2, 0);
  return { scene, cam };
}
