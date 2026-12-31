// The village of Lastlight and the castle of the Hollow Crown
import * as THREE from 'three';
import { Build, cube, masonry, rand } from './build.js';

const WOOD = '#3b2418', PLASTER = '#6f5a49', ROCK = '#54494a', TILE = '#3a2a2b', IRON = '#1c1718', FIRE = '#ff9a48';
const cone = (sides) => new THREE.ConeGeometry(1, 1, sides), pipe = (top, sides = 14) => new THREE.CylinderGeometry(top, 1, 1, sides);

/** An old house: stone below, beams and plaster above, a steep roof with crooked tiles */
function house(kind) {
  const b = new Build(), w = [3, 3.5, 2.7, 3.2][kind], d = [3.6, 3.2, 3.4, 4][kind], h1 = 1.75, h2 = kind === 2 ? 0 : 1.55, out = 0.24, W = w + (h2 ? out * 2 : 0), D = d + (h2 ? out * 2 : 0), top = h1 + h2;
  b.box('stone', ROCK, 0, -2.4, 0, w, 2.4 + (h2 ? h1 : 0.7), d, [0, 0, 0], 0.05); if (!h2) b.box('plain', PLASTER, 0, 0.7, 0, w - 0.06, h1 - 0.7, d - 0.06);
  if (h2) { b.box('plain', PLASTER, 0, h1, 0, W, h2, D); for (let i = -3; i <= 3; i++) b.box('plain', WOOD, (i / 3) * w * 0.46, h1 - 0.16, 0, 0.16, 0.18, D + 0.16); }
  // the frame of beams
  const low = h2 ? h1 : 0.7, high = top - low, z = D / 2 + 0.03, x = W / 2 + 0.03;
  for (const s of [-1, 1]) {
    for (const f of [-1, -0.36, 0.36, 1]) b.box('plain', WOOD, f * (W / 2 - 0.06), low, s * z, 0.15, high, 0.1);
    for (const f of [-1, -0.33, 0.33, 1]) b.box('plain', WOOD, s * x, low, f * (D / 2 - 0.06), 0.1, high, 0.15);
    for (const y of [low, top - 0.13]) { b.box('plain', WOOD, 0, y, s * z, W + 0.12, 0.15, 0.12); b.box('plain', WOOD, s * x, y, 0, 0.12, 0.15, D + 0.12); }
    for (const f of [-1, 1]) b.box('plain', WOOD, f * W * 0.34, low + high / 2 - 0.55, s * z, 0.1, 1.1, 0.08, [0, 0, f * 0.55]);
  }
  // gables and roof
  const up = W * 0.86, gable = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, up)]);
  b.add('plain', new THREE.ExtrudeGeometry(gable, { depth: D - 0.1, bevelEnabled: false }), PLASTER, [0, top, -D / 2 + 0.05]);
  for (const s of [-1, 1]) { b.box('plain', WOOD, 0, top, s * z, 0.14, up - 0.15, 0.1); b.box('plain', WOOD, 0, top + up * 0.38, s * z, W * 0.6, 0.13, 0.1); }
  const slope = Math.atan2(up, W / 2), long = Math.hypot(up, W / 2) + 0.5, ROWS = 8, MANY = 9;
  for (const s of [-1, 1]) for (let r = 0; r < ROWS; r++) for (let i = 0; i < MANY; i++) {
    const f = (r + 0.5) / ROWS, a = long * f - 0.02, sag = Math.sin((i / (MANY - 1)) * Math.PI) * 0.1;
    b.add('plain', cube, TILE, [s * Math.cos(slope) * a, top + up + 0.1 - Math.sin(slope) * a - sag, ((i + 0.5) / MANY - 0.5) * (D + 0.7)], { size: [long / ROWS + 0.13, 0.09, (D + 0.7) / MANY - 0.02], turn: [0, 0, -s * (slope - 0.09) + (rand() - 0.5) * 0.07], vary: 0.34 });
  }
  b.box('plain', WOOD, 0, top + up - 0.02, 0, 0.22, 0.2, D + 0.8);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add('plain', cube, WOOD, [s * W * 0.27, top + up * 0.47, e * (D / 2 + 0.34)], { size: [long, 0.17, 0.08], turn: [0, 0, -s * slope] });
  b.box('stone', ROCK, -W * 0.24, top + 0.3, -D * 0.2, 0.62, up + 0.35, 0.62, [0, 0, 0], 0.05); b.box('stone', '#51433d', -W * 0.24, top + up + 0.6, -D * 0.2, 0.78, 0.16, 0.78);
  // windows with bars, shutters and a small roof of their own; a door with a lamp
  const window = (px, py, pz, side) => {
    const t = side ? [0, Math.PI / 2, 0] : [0, 0, 0], at = (l, dy, o) => (side ? [pz + side * o, py + dy, px - side * l] : [px + l, py + dy, pz + o]);
    const piece = (layer, c, l, dy, o, sw, sh, sd) => b.add(layer, cube, c, at(l, dy, o), { size: [sw, sh, sd], turn: t });
    piece('fire', FIRE, 0, 0, 0.02, 0.56, 0.72, 0.03); piece('plain', WOOD, 0, 0, 0.05, 0.05, 0.76, 0.05); for (const k of [-0.13, 0.13]) piece('plain', WOOD, 0, k, 0.05, 0.6, 0.04, 0.05);
    for (const k of [-1, 1]) { piece('plain', WOOD, k * 0.31, 0, 0.06, 0.08, 0.86, 0.1); piece('plain', '#5d2a20', k * 0.52, 0, 0.07, 0.3, 0.76, 0.05); piece('plain', WOOD, 0, k * 0.41, 0.07, 0.8, 0.09, 0.13); }
  };
  if (h2) { window(-W * 0.2, h1 + 0.8, D / 2); window(W * 0.2, h1 + 0.8, D / 2); window(0, h1 + 0.8, W / 2, 1); window(0, h1 + 0.8, W / 2, -1); }
  window(w * 0.25, 1.05, d / 2); window(-d * 0.18, 1.05, w / 2, 1); b.box('fire', FIRE, 0, top + up * 0.5, D / 2 + 0.02, 0.3, 0.36, 0.05);
  b.box('plain', '#4d2d1c', -w * 0.24, 0, d / 2 + 0.03, 0.82, 1.4, 0.07); for (let i = -1; i <= 1; i++) b.box('plain', IRON, -w * 0.24 + i * 0.25, 0, d / 2 + 0.075, 0.025, 1.4, 0.01);
  for (const s of [-1, 1]) b.box('stone', ROCK, -w * 0.24 + s * 0.5, 0, d / 2 + 0.06, 0.2, 1.5, 0.2); b.box('stone', ROCK, -w * 0.24, 1.42, d / 2 + 0.08, 1.25, 0.22, 0.24); b.box('stone', ROCK, -w * 0.24, -0.25, d / 2 + 0.4, 1.3, 0.25, 0.8);
  b.box('plain', IRON, w * 0.01, 1.42, d / 2 + 0.22, 0.05, 0.05, 0.4); b.box('fire', FIRE, w * 0.01, 1.14, d / 2 + 0.38, 0.13, 0.2, 0.13); b.box('plain', IRON, w * 0.01, 1.33, d / 2 + 0.38, 0.2, 0.07, 0.2);
  if (kind === 2 || kind === 3) { for (const f of [-1, 1]) b.box('plain', WOOD, w / 2 + 1.1, -1.5, f * d * 0.32, 0.12, 2.7, 0.12); b.add('plain', cube, TILE, [w / 2 + 0.6, 1.36, 0], { size: [1.6, 0.09, d * 0.85], turn: [0, 0, -0.38] }); for (let i = 0; i < 9; i++) b.add('plain', pipe(1, 7), '#6b4229', [w / 2 + 0.45 + (i % 3) * 0.24, 0.12 + Math.floor(i / 3) * 0.22, 0], { size: [0.12, d * 0.55, 0.12], turn: [Math.PI / 2, 0, 0] }); }
  return b.shapes();
}
function chapel() {
  const b = new Build(); b.box('stone', ROCK, 0, -3, 0, 3, 10.4, 3, [0, 0, 0], 0.04); b.box('stone', ROCK, 0, -3, -3.6, 4.2, 6.6, 6, [0, 0, 0], 0.04);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box('stone', '#5b4b44', x * 1.5, -3, z * 1.5, 0.6, 9, 0.6); b.box('stone', ROCK, x * 1.25, 7.4, z * 1.25, 0.5, 1.9, 0.5); }
  b.box('stone', '#5b4b44', 0, 7.3, 0, 3.5, 0.3, 3.5); b.box('stone', '#5b4b44', 0, 9.2, 0, 3.5, 0.3, 3.5); b.box('fire', FIRE, 0, 7.75, 0, 0.8, 0.95, 0.8);
  b.add('plain', cone(4), TILE, [0, 11.9, 0], { size: [2.5, 5, 2.5], turn: [0, Math.PI / 4, 0] }); b.box('plain', IRON, 0, 14.2, 0, 0.1, 1.6, 0.1); b.box('plain', IRON, 0, 15.1, 0, 0.8, 0.1, 0.1);
  const roof = new THREE.Shape([new THREE.Vector2(-2.5, 0), new THREE.Vector2(2.5, 0), new THREE.Vector2(0, 3.2)]); b.add('plain', new THREE.ExtrudeGeometry(roof, { depth: 6.2, bevelEnabled: false }), TILE, [0, 3.5, -6.8]);
  b.box('fire', FIRE, 0, 3.4, 1.51, 0.7, 2, 0.06); b.add('fire', cone(4), FIRE, [0, 5.75, 1.51], { size: [0.49, 0.75, 0.04], turn: [0, 0, 0] }); for (const y of [3.9, 4.6, 5.3]) b.box('plain', IRON, 0, y, 1.55, 0.74, 0.06, 0.05); b.box('plain', IRON, 0, 3.4, 1.55, 0.06, 2.4, 0.05);
  b.box('plain', '#4d2d1c', 0, 0, 1.53, 1.2, 2, 0.08); return b.shapes();
}

const LOOKS = { stone: masonry(0.27), plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, envMapIntensity: 0.35 }), fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.75, 1.6), vertexColors: true }) };
export function village(height) {
  const group = new THREE.Group(), o = new THREE.Object3D(), smoke = [];
  //           x,   z, turn, kind, size
  const spots = [[-10.5, -96, 0.75, 0, 1.05], [-15.5, -99.5, 0.5, 1, 1.15], [-11.5, -103.5, 0.6, 2, 1], [-20.5, -96.5, 0.85, 3, 1.05], [-19.5, -105, 0.45, 0, 1.2], [-13.5, -110, 0.35, 3, 1.05], [-25.5, -102.5, 0.7, 1, 1.1], [-36, -103, 0.7, 1, 1], [-24, -110, 0.5, 2, 1.15], [-18.5, -115.5, 0.3, 1, 1.1], [-14, -122, 0.25, 0, 1], [-30.5, -96, 0.8, 0, 1.1], [-31, -108, 0.6, 3, 1.1], [13.5, -109, -0.6, 0, 1.05], [17.5, -115, -0.5, 3, 1.05], [12, -118.5, -0.3, 2, 1]];
  for (let kind = 0; kind < 4; kind++) {
    const mine = spots.filter((s) => s[3] === kind);
    for (const [layer, shape] of house(kind)) {
      const m = new THREE.InstancedMesh(shape, LOOKS[layer], mine.length); m.frustumCulled = false;
      mine.forEach(([x, z, turn, , size], i) => { o.position.set(x, height(x, z) + 0.25, z); o.rotation.set((i % 3 - 1) * 0.012, turn, (i % 2 ? 1 : -1) * 0.018); o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      group.add(m);
    }
    for (const [x, z, , , size] of mine) if (rand() < 0.75) smoke.push([x - 0.6, height(x, z) + 6.6 * size, z - 0.6]);
  }
  const church = new THREE.Group(); for (const [layer, shape] of chapel()) church.add(new THREE.Mesh(shape, LOOKS[layer])); church.position.set(-22.5, height(-22.5, -119) + 0.4, -119); church.rotation.y = 0.35; church.scale.setScalar(1.15); group.add(church);
  // a fence, a well, a path of stones and dead trees
  const b = new Build();
  for (let i = 0; i < 26; i++) { const z = -88 - i * 1.25, x = -6.3 + Math.sin(i * 0.4) * 0.5 - i * 0.02, y = height(x, z); if (i % 9 === 6) continue; b.box('plain', WOOD, x, y - 0.3, z, 0.14, 1.25 + rand() * 0.2, 0.14, [rand() * 0.1, 0, rand() * 0.14 - 0.07]); for (const k of [0.35, 0.7]) b.box('plain', WOOD, x, y + k, z - 0.62, 0.06, 0.1, 1.3, [0, rand() * 0.06, 0]); }
  { const x = -7.8, z = -100, y = height(x, z); b.add('stone', new THREE.CylinderGeometry(1, 1.05, 1, 12, 1, true), ROCK, [x, y + 0.35, z], { size: [0.8, 1.1, 0.8], round: [x, z, 0.8] }); for (const s of [-1, 1]) b.box('plain', WOOD, x + s * 0.8, y, z, 0.13, 2.1, 0.13); for (const s of [-1, 1]) b.box('plain', TILE, x, y + 2.05, z + s * 0.36, 2.1, 0.08, 0.95, [s * 0.65, 0, 0]); b.box('plain', WOOD, x, y + 1.6, z, 1.6, 0.1, 0.1); }
  for (let i = 0; i < 170; i++) { const z = -10 - i * 0.88, x = pathOf(z) + (rand() - 0.5) * 3; b.add('plain', pipe(0.86, 7), '#5a4a42', [x, height(x, z) + 0.0, z], { size: [0.3 + rand() * 0.3, 0.13, 0.26 + rand() * 0.2], turn: [0, rand() * 3, 0], vary: 0.2 }); }
  const branch = (x, y, z, ax, az, l, r, deep) => { const dx = Math.sin(az), dz = Math.sin(ax), dy = Math.sqrt(Math.max(0.05, 1 - dx * dx - dz * dz)); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize())); b.add('plain', pipe(0.62, 6), '#1f1513', [x + dx * l / 2, y + dy * l / 2, z + dz * l / 2], { size: [r, l, r], turn: [e.x, e.y, e.z] }); if (deep) for (let i = 0; i < 3; i++) branch(x + dx * l * (0.6 + i * 0.18), y + dy * l * (0.6 + i * 0.18), z + dz * l * (0.6 + i * 0.18), ax + (rand() - 0.5) * 1.9, az + (rand() - 0.5) * 1.9, l * (0.5 + rand() * 0.22), r * 0.56, deep - 1); };
  for (const [x, z, l] of [[-9, -22, 2.6], [10, -31, 3], [-12, -52, 3.4], [15, -60, 2.6], [13, -86, 3.2], [-8, -84, 2.4], [9, -132, 3], [-9.5, -138, 3.3], [15, -146, 3.5]]) branch(x, height(x, z) - 0.3, z, 0.1, (rand() - 0.5) * 0.4, l, 0.2 + l * 0.035, 3);
  for (const [layer, shape] of b.shapes()) group.add(new THREE.Mesh(shape, LOOKS[layer]));
  return { group, smoke };
}
export let pathOf = () => 0; export const setPath = (f) => (pathOf = f);

// ---------- the castle ----------
export function castle() {
  const group = new THREE.Group(), torches = [], b = new Build(), S = '#4d4a50', D = '#3b383f', R = '#23202a', look = { ...LOOKS, stone: masonry(0.5) };
  const slit = (x, y, z, a, r, h = 1.5) => { const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, t = [0, a, 0]; b.add('fire', cube, FIRE, [px, y, pz], { size: [0.42, h, 0.1], turn: t }); b.add('fire', cone(4), FIRE, [px, y + h / 2 + 0.2, pz], { size: [0.3, 0.42, 0.05], turn: t }); for (const s of [-1, 1]) b.add('stone', cube, D, [px + Math.cos(a) * s * 0.36, y + 0.1, pz - Math.sin(a) * s * 0.36], { size: [0.2, h + 0.5, 0.35], turn: t }); b.add('stone', cube, D, [px, y - h / 2 - 0.14, pz], { size: [1, 0.2, 0.5], turn: t }); };
  const crown = (x, y, z, r, n, tall = 1) => { b.add('stone', new THREE.CylinderGeometry(1, 0.84, 1, 20), D, [x, y + 0.45, z], { size: [r * 1.2, 0.9, r * 1.2], round: [x, z, r] }); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); b.add('stone', cube, D, [x + s * r * 1.04, y - 0.55, z + c * r * 1.04], { size: [0.36, 1.2, r * 0.2], turn: [0, a, 0] }); if (i % 2) b.add('stone', cube, S, [x + s * r * 1.12, y + 0.9 + tall * 0.55, z + c * r * 1.12], { size: [(r * 6.3 * 1.12) / n, tall * 1.1, 0.42], turn: [0, a, 0] }); } };
  const roof = (x, y, z, r, h) => { const p = Array.from({ length: 11 }, (_, i) => { const f = i / 10; return new THREE.Vector2(Math.max(0.02, r * 1.32 * (1 - f) ** 1.45) + (i % 2 ? 0 : 0.05 * r), h * f); }); p[0].x = r * 1.4; b.add('plain', new THREE.LatheGeometry([new THREE.Vector2(0.1, 0.1), ...p], 14), R, [x, y, z]); b.add('plain', pipe(0.2, 5), IRON, [x, y + h + 0.9, z], { size: [0.1, 2.2, 0.1] }); b.add('plain', new THREE.OctahedronGeometry(1), '#8a6234', [x, y + h + 0.35, z], { size: [0.24, 0.34, 0.24] }); };
  const tower = (x, z, r, h, { top = true, windows = 5 } = {}) => {
    b.add('stone', new THREE.CylinderGeometry(0.93, 1, 1, 20), S, [x, h / 2 - 13, z], { size: [r, h + 26, r], round: [x, z, r] }); b.add('stone', new THREE.CylinderGeometry(1, 1.28, 1, 20), D, [x, -1, z], { size: [r * 1.02, 7, r * 1.02], round: [x, z, r] });
    for (const f of [0.34, 0.66]) b.add('stone', new THREE.CylinderGeometry(1, 1, 1, 20), D, [x, h * f, z], { size: [r * 1.05, 0.4, r * 1.05], round: [x, z, r] });
    for (let i = 0; i < windows; i++) slit(x, h * (0.24 + (0.66 * i) / windows), z, (i % 2 ? 0.38 : -0.3) + (rand() - 0.5) * 0.3, r * 0.985);
    if (top) { crown(x, h, z, r, 20); roof(x, h + 1.2, z, r * 0.95, r * 3); } else for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, l = 0.6 + rand() * 3.6 * (0.5 + 0.5 * Math.sin(a * 2 + 1)); b.add('stone', cube, S, [x + Math.sin(a) * r * 0.86, h + l / 2 - 0.2, z + Math.cos(a) * r * 0.86], { size: [r * 0.38, l, 0.7], turn: [0, a, 0] }); }
  };
  const wall = (x1, x2, z, h) => { const w = x2 - x1, x = (x1 + x2) / 2; b.box('stone', S, x, -26, z, w, h + 26, 2.2, [0, 0, 0], 0.03); b.box('stone', D, x, h, z + 0.2, w, 0.55, 2.9); for (let i = 0; i < w / 1.5; i++) { b.box('stone', S, x1 + 0.75 + i * 1.5, h + 0.55, z + 1.4, 0.85, 1.15, 0.45); b.box('stone', D, x1 + 0.4 + i * 1.5, h - 0.7, z + 1.35, 0.34, 0.75, 0.6); } for (let i = 1; i < w / 6; i++) { b.box('stone', D, x1 + i * 6, -7, z + 1.5, 1.2, h + 4, 1.5); b.add('stone', cube, D, [x1 + i * 6, h - 2.6, z + 1.3], { size: [1.2, 1.7, 1.7], turn: [0.7, 0, 0] }); } };
  // walls and towers
  wall(-31, -5, 0, 10.5); wall(5, 31, 0, 10.5); wall(-19, 19, -11, 17);
  tower(-31, 0, 3.6, 17); tower(31, 0, 3.6, 19); tower(-17.5, -1, 3.1, 15, { windows: 3 }); tower(18, -1, 3.1, 14, { top: false, windows: 3 }); tower(-19, -12, 4, 28); tower(19.5, -12, 4.2, 25); tower(-10.5, -13, 3.3, 34); tower(11, -14, 3.4, 31, { windows: 6 }); tower(27, -15, 3, 25, { top: false });
  // the rock below
  for (let i = 0; i < 60; i++) { const x = -34 + (i % 20) * 3.55 + rand() * 1.4, y = -3.5 - Math.floor(i / 20) * 7 - (Math.abs(x) < 9 ? 5 : 0); b.add('plain', new THREE.DodecahedronGeometry(1), '#2a2226', [x, y, 0.4 + rand() * 1.2], { size: [2.6 + rand() * 1.3, 4.6 + rand() * 1.6, 2 + rand()], turn: [rand() * 0.5, rand() * 6, rand() * 0.5], vary: 0.1 }); }
  // the gatehouse
  tower(-6.2, 1.6, 2.7, 16, { windows: 3 }); tower(6.2, 1.6, 2.7, 16, { windows: 3 }); b.box('stone', S, 0, 8.4, 0.6, 9, 6, 4.4, [0, 0, 0], 0.03); b.box('stone', D, 0, 14.3, 0.9, 9, 0.6, 5.2); for (let i = -2; i <= 2; i++) b.box('stone', S, i * 1.7, 14.9, 3.2, 0.95, 1.2, 0.5);
  for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; b.add('stone', cube, i === 6 ? '#8a6234' : D, [Math.sin(a) * 3.2, 5.4 + Math.cos(a) * 3.2, 2.95], { size: [0.8, 1.2, 0.8], turn: [0, 0, -a] }); } for (const s of [-1, 1]) b.box('stone', D, s * 3.25, -1, 2.95, 1.1, 6.6, 0.8);
  for (const s of [-1, 0, 1]) slit(s * 2.4, 11.2, 0.6, 0, 2.25, 1.6);
  // the keep, with a crown of stone horns and a fire inside that nobody feeds
  const kx = 0, kz = -17, kr = 7.4, kh = 32; tower(kx, kz, kr, kh, { top: false, windows: 0 }); crown(kx, kh, kz, kr, 30, 1.4);
  for (let row = 0; row < 3; row++) for (const a of [-0.55, -0.2, 0.2, 0.55]) slit(kx, 14.5 + row * 5.6, kz, a, kr * 0.985, 2.4);
  { const y = 27, z = kz + kr * 1.0; b.add('fire', new THREE.CylinderGeometry(1, 1, 1, 24), FIRE, [0, y + 2.6, z - 0.15], { size: [1.75, 0.4, 1.75], turn: [Math.PI / 2, 0, 0] }); b.add('stone', new THREE.TorusGeometry(1.95, 0.32, 6, 24), D, [0, y + 2.6, z + 0.1]); for (let i = 0; i < 6; i++) b.add('plain', cube, IRON, [0, y + 2.6, z + 0.14], { size: [0.13, 3.7, 0.14], turn: [0, 0, (i / 6) * Math.PI] }); b.add('plain', new THREE.TorusGeometry(0.85, 0.08, 5, 20), IRON, [0, y + 2.6, z + 0.16]); }
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + 0.285, broken = i === 1 || i === 8, tall = broken ? 4.4 : i % 2 ? 9 : 12.5, N = 9; for (let k = 0; k < (broken ? 4 : N); k++) { const f = k / N, r = kr * (1.05 + Math.sin(f * 2.4) * 0.3), y = kh + 1.4 + f * tall * (broken ? 2 : 1), size = 0.86 * (1 - f * 0.9); b.add('stone', new THREE.CylinderGeometry(0.84, 1, 1, 6), k % 3 === 2 ? '#7a5636' : D, [Math.sin(a) * r, y + (tall / N) * 0.5, kz + Math.cos(a) * r], { size: [size, (tall / N) * (broken ? 2.1 : 1.12), size], turn: [Math.cos(a) * Math.cos(f * 2.4) * 0.5, 0, -Math.sin(a) * Math.cos(f * 2.4) * 0.5] }); } }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add('stone', cube, D, [s * (kr + 1 + i * 1.05), 21 - i * 1.7 - i * i * 0.13, kz + 3], { size: [1.5, 1, 1.1], turn: [0, 0, -s * (0.75 + i * 0.05)] });
  // the bridge over the burning gap
  for (let i = 0; i < 19; i++) b.box('stone', i % 2 ? '#584843' : '#625049', 0, -0.62 - Math.sin((i / 18) * Math.PI) * -0.5, 5 + i * 2.05, 5.4, 0.7, 2.02, [0, 0, (rand() - 0.5) * 0.02]);
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const z = 5 + i * 1.48, y = Math.sin((i / 25) * Math.PI) * 0.5; if ((s > 0 && i > 11 && i < 15) || (s < 0 && i === 19)) continue; b.box('stone', D, s * 2.65, y, z, 0.42, 0.95 + (i % 2) * 0.22, 1.36, [0, 0, 0]); if (i % 6 === 2) { b.box('stone', S, s * 2.65, y, z, 0.8, 1.9, 0.8); b.add('plain', new THREE.CylinderGeometry(1, 0.5, 1, 8), IRON, [s * 2.65, y + 2.15, z], { size: [0.42, 0.45, 0.42] }); torches.push([s * 2.65, y + 2.75, z]); } }
  for (const z of [16, 30]) { b.box('stone', S, 0, -22, z, 4.6, 21.6, 2.6); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add('stone', cube, D, [0, -1.4 - i * i * 0.3, z + s * (4.9 - i * 0.85)], { size: [4.4, 1, 1.7], turn: [s * (0.2 + i * 0.26), 0, 0] }); }
  for (const [layer, shape] of b.shapes()) group.add(new THREE.Mesh(shape, look[layer]));

  // two doors that open, with the light behind them
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 8.4), new THREE.ShaderMaterial({ uniforms: { open: { value: 0 }, time: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying vec2 p; uniform float open, time; void main(){ vec2 d = (p - vec2(.5, .3))*vec2(1.5, 1.); float hot = exp(-dot(d, d)*6.), ray = .85 + .15*sin(atan(d.x, d.y + .25)*26. + time*.6)*sin(atan(d.x, d.y + .25)*11. - time*.4); gl_FragColor = vec4(mix(vec3(.75, .16, .03), vec3(3.1, 1.75, .8), hot)*ray*(.35 + open*.95), 1.); }' })); inside.position.set(0, 4.1, 1.2); group.add(inside);
  const doors = [-1, 1].map((s) => { const d = new Build(); for (let i = 0; i < 6; i++) { const px = 0.27 + i * 0.52, h = 5.3 + Math.sqrt(Math.max(0, 9.4 - (3.05 - px) ** 2)) ; d.box('plain', '#4a2c1c', -s * px, 0, 0, 0.5, h, 0.24, [0, 0, 0], 0.2); } for (const y of [0.9, 2.9, 4.9]) d.box('plain', IRON, -s * 1.5, y, 0.14, 3, 0.26, 0.08); d.add('plain', new THREE.TorusGeometry(0.3, 0.06, 6, 14), '#8a6234', [-s * 2.7, 3, 0.24]); const g = new THREE.Group(); for (const [layer, shape] of d.shapes()) g.add(new THREE.Mesh(shape, LOOKS[layer])); g.position.set(s * 3.1, 0, 2.3); group.add(g); return { g, s }; });
  // flags
  const cloth = new THREE.MeshStandardMaterial({ color: '#6d1a12', side: THREE.DoubleSide, roughness: 0.9 });
  const flags = [[-6.2, 28.2, 1.6], [6.2, 28.2, 1.6], [-10.5, 48.8, -13], [-31, 32.6, 0], [31, 34.6, 0], [-19, 45, -12]].map(([x, y, z], i) => { const g = new THREE.PlaneGeometry(3.6, 1.5, 12, 3); g.translate(1.8, 0, 0); const q = g.attributes.position; for (let k = 0; k < q.count; k++) { const f = q.getX(k) / 3.6; q.setY(k, q.getY(k) * (1 - f * 0.75)); } g.userData = q.array.slice(); const m = new THREE.Mesh(g, cloth); m.position.set(x, y - 1.6, z); m.userData.t = i * 1.7; group.add(m); return m; });
  // two long banners beside the gate
  for (const s of [-1, 1]) { const at = (list) => new THREE.ShapeGeometry(new THREE.Shape(list.map(([x, y]) => new THREE.Vector2(x, y)))), gold = new THREE.MeshStandardMaterial({ color: '#8a6234', roughness: 0.6, metalness: 0.5 }), put = (g, look, z) => { const m = new THREE.Mesh(g, look); m.position.set(s * 6.2, 4.4, z); group.add(m); }; put(at([[-0.95, 6.6], [0.95, 6.6], [0.95, -0.9], [0, 0.3], [-0.95, -0.9]]), gold, 4.52); put(at([[-0.8, 6.5], [0.8, 6.5], [0.8, -0.5], [0, 0.55], [-0.8, -0.5]]), cloth, 4.56); put(at([[-0.09, 5], [-0.09, 1.7], [0, 1.4], [0.09, 1.7], [0.09, 5]]), gold, 4.6); put(at([[-0.5, 4.2], [-0.5, 4], [0.5, 4], [0.5, 4.2]]), gold, 4.6); }
  return { group, torches, move(time, open) { for (const { g, s } of doors) g.rotation.y = -s * open * 1.75; inside.material.uniforms.open.value = open; inside.material.uniforms.time.value = time; for (const m of flags) { const q = m.geometry.attributes.position, from = m.geometry.userData; for (let k = 0; k < q.count; k++) { const x = from[k * 3]; q.setZ(k, Math.sin(x * 1.9 - time * 5 + m.userData.t) * 0.14 * x); q.setY(k, from[k * 3 + 1] - x * 0.06 + Math.sin(x - time * 3) * 0.05 * x); } q.needsUpdate = true; m.geometry.computeVertexNormals(); } } };
}
