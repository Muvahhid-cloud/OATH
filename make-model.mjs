// Builds the sword and the letters, and saves them as oath.glb. Run: node make-model.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'node_modules/three');
const THREE = await import(pathToFileURL(path.join(root, 'build/three.module.js')));
const { GLTFExporter } = await import(pathToFileURL(path.join(root, 'examples/jsm/exporters/GLTFExporter.js')));
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend(); }); } };

const mat = (name, color, roughness, metalness, emissive) =>
  new THREE.MeshStandardMaterial({ name, color, roughness, metalness, side: THREE.DoubleSide, ...(emissive && { emissive, emissiveIntensity: 1 }) });
const M = {
  steel: mat('steel', '#aeb4bd', 0.24, 1), dark: mat('dark', '#3b3d45', 0.38, 1), gold: mat('gold', '#b98a4c', 0.3, 1),
  leather: mat('leather', '#2a1a16', 0.75, 0.1), glow: mat('glow', '#160a06', 0.4, 0, '#ff6a2b'), letters: mat('letters', '#8d929c', 0.32, 1),
};
const sword = new THREE.Group(); sword.name = 'sword';
const part = (name, parent = sword) => { const g = new THREE.Group(); g.name = name; parent.add(g); return g; };
const add = (parent, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m; };
const flat = (g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); f.computeVertexNormals(); return f; };

// ---------- the blade: seven broken pieces that fit together ----------
const TOP = -0.35, TIP = -5.3;
const width = (y) => { const t = (TOP - y) / (TOP - TIP); return t < 0.86 ? 0.46 - t * 0.1 + Math.sin(t * 9) * 0.012 : Math.max(0.004, 0.374 * (1 - (t - 0.86) / 0.14) ** 0.8); };
const outline = (y) => { const w = width(y), t = 0.105 * Math.min(1, w / 0.3); return [[-w, 0], [-w * 0.62, t], [-w * 0.24, t * 0.96], [-w * 0.14, t * 0.45], [w * 0.14, t * 0.45], [w * 0.24, t * 0.96], [w * 0.62, t], [w, 0], [w * 0.62, -t], [w * 0.24, -t * 0.96], [w * 0.14, -t * 0.45], [-w * 0.14, -t * 0.45], [-w * 0.24, -t * 0.96], [-w * 0.62, -t]]; };
const cuts = [[TOP, 0], [-1.05, 0.42], [-1.72, -0.55], [-2.35, 0.7], [-3.05, -0.38], [-3.66, 0.62], [-4.35, -0.5], [TIP, 0]];
const jag = (i, k) => (i === 0 || i === cuts.length - 1 ? 0 : Math.sin(i * 7.3 + k * 2.1) * 0.03);
function shard(i) {
  const [y0, tilt0] = cuts[i], [y1, tilt1] = cuts[i + 1], STEPS = 7, rings = [];
  for (let s = 0; s <= STEPS; s++) {
    const f = s / STEPS, y = y0 + (y1 - y0) * f, tilt = tilt0 * (1 - f) + tilt1 * f;
    rings.push(outline(y).map(([x], k) => { const at = Math.max(TIP, y + tilt * x + jag(i, k) * (1 - f) + jag(i + 1, k) * f), [wx, wz] = outline(at)[k]; return [wx, at, wz]; }));
  }
  const p = [], n = rings[0].length, tri = (a, b, c) => p.push(...a, ...b, ...c);
  for (let s = 0; s < STEPS; s++) for (let k = 0; k < n; k++) { const a = rings[s][k], b = rings[s][(k + 1) % n], c = rings[s + 1][k], d = rings[s + 1][(k + 1) % n]; tri(a, c, b); tri(b, c, d); }
  for (const [ring, up] of [[rings[0], 1], [rings[STEPS], 0]]) { const mid = [0, ring.reduce((q, v) => q + v[1], 0) / n, 0]; ring.forEach((v, k) => (up ? tri(mid, v, ring[(k + 1) % n]) : tri(mid, ring[(k + 1) % n], v))); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const RUNES = [ // strokes from 0 to 1
  [[.5, 0, .5, 1], [.5, .8, 1, .5], [.5, .8, 0, .5]], [[0, 0, .5, 1], [.5, 1, 1, 0], [.2, .4, .8, .4]], [[0, 0, 0, 1], [0, 1, 1, .6], [1, .6, 0, .3]],
  [[0, .5, .5, 1], [.5, 1, 1, .5], [1, .5, .5, 0], [.5, 0, 0, .5]], [[0, 0, 1, 1], [0, 1, 1, 0]], [[.2, 0, .2, 1], [.8, 0, .8, 1], [.2, .7, .8, .3]], [[.5, 0, .5, 1], [0, .3, 1, .7]],
];
let seen = 0;
for (let i = 0; i < 7; i++) {
  const g = part(`shard${i}`); add(g, shard(i), M.steel);
  for (let y = cuts[i][0] - 0.17; y > cuts[i + 1][0] + 0.12 && y > -4.35; y -= 0.31, seen++)
    for (const side of [1, -1]) for (const [x1, y1, x2, y2] of RUNES[seen % 7]) {
      const w = 0.085, h = 0.19, dx = (x2 - x1) * w, dy = (y2 - y1) * h;
      const m = add(g, new THREE.BoxGeometry(Math.hypot(dx, dy) + 0.012, 0.013, 0.02), M.glow, ((x1 + x2) / 2 - .5) * w * side, y + ((y1 + y2) / 2 - .5) * h, side * 0.05);
      m.rotation.z = Math.atan2(dy, dx * side);
    }
}
// ---------- the core: a burning rod inside ----------
const core = part('core'); add(core, flat(new THREE.CylinderGeometry(0.034, 0.012, 4.5, 6)), M.glow, 0, -2.4, 0);
// ---------- the guard: two horns around an eye ----------
const guard = part('guard');
add(guard, flat(new THREE.OctahedronGeometry(0.42, 0)), M.dark).scale.set(1, 0.95, 0.62);
for (const s of [1, -1]) {
  add(guard, flat(new THREE.OctahedronGeometry(0.15, 1)), M.glow, 0, 0, s * 0.2);
  const ring = add(guard, new THREE.TorusGeometry(0.2, 0.035, 8, 28), M.gold, 0, 0, s * 0.19); ring.rotation.z = 0.3;
  const points = [new THREE.Vector3(s * 0.12, 0, 0), new THREE.Vector3(s * 0.55, -0.16, 0)];
  for (let i = 0; i <= 26; i++) { const f = i / 26, a = -1.9 + f * 6.9, r = 0.5 * (1 - f * 0.78); points.push(new THREE.Vector3(s * (1.12 + Math.cos(a) * r), 0.3 + Math.sin(a) * r, f * 0.12)); }
  const curve = new THREE.CatmullRomCurve3(points), T = 110, R = 10, horn = new THREE.TubeGeometry(curve, T, 0.16, R), pos = horn.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= T; i++) { curve.getPointAt(i / T, c); const k = (1 - (i / T) ** 1.4 * 0.9) * (i % 5 === 0 ? 0.84 : 1); for (let j = 0; j <= R; j++) { const id = i * (R + 1) + j; v.fromBufferAttribute(pos, id).sub(c).multiplyScalar(k).add(c); pos.setXYZ(id, v.x, v.y, v.z); } }
  add(guard, flat(horn), M.dark);
  const spike = add(guard, flat(new THREE.ConeGeometry(0.08, 0.6, 4)), M.gold, s * 0.3, -0.42, 0); spike.rotation.z = Math.PI + s * 0.22;
}
// ---------- grip and pommel ----------
const grip = part('grip');
add(grip, flat(new THREE.CylinderGeometry(0.125, 0.15, 1.45, 10)), M.leather, 0, 1.1, 0);
for (const d of [1, -1]) { const p = Array.from({ length: 90 }, (_, i) => { const a = (i / 89) * 5 * Math.PI * 2 * d; return new THREE.Vector3(Math.cos(a) * 0.145, 0.42 + (i / 89) * 1.36, Math.sin(a) * 0.145); }); add(grip, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 220, 0.02, 5), d > 0 ? M.gold : M.dark); }
for (const y of [0.4, 1.82]) { const r = add(grip, new THREE.TorusGeometry(0.17, 0.045, 8, 24), M.gold, 0, y, 0); r.rotation.x = Math.PI / 2; }
const pommel = part('pommel');
add(pommel, flat(new THREE.IcosahedronGeometry(0.2, 0)), M.glow, 0, 2.2, 0);
for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const claw = [[0.08, 1.9], [0.27, 2.02], [0.29, 2.25], [0.12, 2.52]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); add(pommel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(claw), 16, 0.036, 6), M.dark); }

// ---------- the letters, cut like blades ----------
const LETTERS = {
  O: [[[1.1, 0], [3.1, 0], [4.2, 1.1], [4.2, 3.9], [3.1, 5], [1.1, 5], [0, 3.9], [0, 1.1]], [[1.5, 1], [1.1, 1.45], [1.1, 3.55], [1.5, 4], [2.7, 4], [3.1, 3.55], [3.1, 1.45], [2.7, 1]]],
  A: [[[0, 0], [1.15, 0], [1.5, 1.05], [2.9, 1.05], [3.25, 0], [4.4, 0], [2.7, 5], [1.7, 5]], [[1.82, 2], [2.2, 3.35], [2.58, 2]]],
  T: [[[0, 5], [0.35, 4], [1.55, 4], [1.55, 0.5], [2.1, -0.35], [2.65, 0.5], [2.65, 4], [3.85, 4], [4.2, 5]]],
  H: [[[0, 0], [1.1, 0], [1.1, 2], [3, 2], [3, 0], [4.1, 0], [4.1, 5], [3, 5], [3, 3], [1.1, 3], [1.1, 5], [0, 5]]],
};
const word = new THREE.Group(); word.name = 'word';
[['O', -10.6], ['A', -5.9], ['T', 1.5], ['H', 6.2]].forEach(([l, x]) => {
  const [outer, hole] = LETTERS[l].map((q) => q.map(([a, b]) => new THREE.Vector2(a, b)));
  const shape = new THREE.Shape(outer); if (hole) shape.holes.push(new THREE.Path(hole));
  const g = part(`letter${l}`, word); g.position.x = x; add(g, flat(new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 2 })), M.letters);
});
const scene = new THREE.Scene(); scene.add(sword, word);
const data = await new GLTFExporter().parseAsync(scene, { binary: true });
fs.writeFileSync(new URL('oath.glb', import.meta.url), Buffer.from(data));
console.log('oath.glb', Math.round(data.byteLength / 1024), 'KB,', sword.children.map((c) => c.name).join(' '));
