// The stranger who walks through the valley: boots, armor, a sword on the back, a lantern, and a cloak that moves
import * as THREE from 'three';

const { smoothstep } = THREE.MathUtils;
const paint = (color, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: metalness ? 1 : 0.35 });
const LEATHER = paint('#3a2419', 0.7), DARK = paint('#1b1517', 0.8), STEEL = paint('#8f8a88', 0.38, 1), GOLD = paint('#b98a4c', 0.35, 1), WOOL = paint('#4b4040', 0.95);
const cube = new THREE.BoxGeometry(1, 1, 1);
const part = (parent, shape, look, x, y, z, w = 1, h = 1, d = 1, turn = [0, 0, 0]) => { const m = new THREE.Mesh(shape, look); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.set(...turn); parent.add(m); return m; };
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const limb = (top, low) => new THREE.CylinderGeometry(top, low, 1, 10);

/** Cloth hanging from the shoulders. Behind the traveller is +z. */
function cloak({ long, wide, open, columns, rows, colors, folds, torn, lift = 0 }) {
  const g = new THREE.PlaneGeometry(1, 1, columns, rows), q = g.attributes.position, shades = new Float32Array(q.count * 3), c = new THREE.Color(), a = new THREE.Color(colors[0]), b = new THREE.Color(colors[1]), trim = new THREE.Color(colors[2]);
  const cut = Array.from({ length: columns + 1 }, (_, i) => torn * (0.35 * Math.abs(Math.sin(i * 2.7)) + 0.4 * Math.max(0, Math.sin(i * 0.83 + 1)) ** 6 + 0.25 * Math.abs(Math.sin(i * 1.31))));
  for (let r = 0; r <= rows; r++) for (let i = 0; i <= columns; i++) { const v = r / rows, dirt = Math.min(1, v ** 3 + Math.sin(i * 1.7) * 0.08); c.copy(a).lerp(b, Math.max(0, dirt)); c.multiplyScalar(0.86 + 0.22 * Math.sin((i / columns) * folds * 6.283)); if (r === rows - 1 || i <= 1 || i >= columns - 1) c.copy(trim); shades.set([c.r, c.g, c.b], (r * (columns + 1) + i) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92, envMapIntensity: 0.35 }));
  mesh.userData.move = (time, walk) => {
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= columns; i++) {
      const v = r / rows, u = i / columns, turn = (u - 0.5) * 2 * open, s = Math.sin(turn), k = Math.cos(turn), shoulder = smoothstep(v, 0, 0.16);
      const fold = 1 + (0.075 * Math.sin(u * folds * 6.283 + Math.sin(v * 3) * 0.6) + 0.03 * Math.sin(u * folds * 13.7 + 2)) * smoothstep(v, 0.08, 0.6);
      const rx = (0.13 + shoulder * 0.17 + v * wide) * fold + lift, rz = (0.12 + shoulder * 0.08 + v * wide * 0.95) * fold + lift, gust = v * v;
      const y = -long * v - shoulder * 0.05 + gust * v * cut[i] * long * 0.24 + gust * 0.05 * Math.sin(time * 3.1 + u * 9);
      q.setXYZ(r * (columns + 1) + i, s * rx + gust * (0.07 * Math.sin(time * 1.9 - v * 3 + u * 4) + walk * 0.05), y, k * rz + gust * (0.16 + 0.11 * Math.sin(time * 2.6 - v * 4 + u * 7)));
    }
    q.needsUpdate = true; g.computeVertexNormals();
  };
  return mesh;
}

export function traveller(swordShape, runeShape, ember, fire) {
  const root = new THREE.Group(), body = joint(root, 0, 0, 0);
  // legs with knees, boots with cuffs and straps
  const legs = [-1, 1].map((s) => {
    const hip = joint(body, s * 0.105, 0.9, 0); part(hip, limb(0.098, 0.075), WOOL, 0, -0.21, 0, 1, 0.44, 1);
    const knee = joint(hip, 0, -0.42, 0); part(knee, limb(0.074, 0.062), LEATHER, 0, -0.2, 0, 1, 0.4, 1); part(knee, limb(0.098, 0.086), LEATHER, 0, -0.07, 0, 1, 0.1, 1); part(knee, new THREE.SphereGeometry(0.075, 10, 8), STEEL, 0, 0, -0.045, 1, 1.15, 0.7);
    for (const y of [-0.18, -0.29]) part(knee, limb(0.077, 0.077), DARK, 0, y, 0, 1, 0.03, 1); part(knee, cube, GOLD, s * 0.075, -0.18, 0, 0.02, 0.04, 0.04);
    const foot = joint(knee, 0, -0.41, 0); part(foot, new THREE.SphereGeometry(0.085, 10, 8), LEATHER, 0, 0, -0.06, 0.92, 0.72, 1.75); part(foot, cube, DARK, 0, -0.055, -0.055, 0.15, 0.03, 0.3); return { hip, knee, foot };
  });
  // coat, belt and pouch
  part(body, limb(0.2, 0.17), LEATHER, 0, 1.17, 0, 1, 0.5, 0.74); part(body, new THREE.CylinderGeometry(0.175, 0.25, 0.42, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#2b1c18', side: THREE.DoubleSide, roughness: 0.9 }), 0, 0.77, 0, 1, 1, 0.8);
  part(body, limb(0.183, 0.183), DARK, 0, 0.95, 0, 1, 0.07, 0.8); part(body, cube, GOLD, 0, 0.95, -0.15, 0.08, 0.08, 0.02); part(body, new THREE.SphereGeometry(0.08, 8, 6), LEATHER, -0.2, 0.86, -0.02, 0.7, 1, 0.9);
  // arms: the left one holds the staff, the right one swings
  const arm = (s) => { const a = joint(body, s * 0.245, 1.38, 0); part(a, limb(0.066, 0.055), WOOL, 0, -0.14, 0, 1, 0.3, 1); const e = joint(a, 0, -0.29, 0); part(e, limb(0.056, 0.045), LEATHER, 0, -0.12, 0, 1, 0.26, 1); part(e, limb(0.064, 0.056), STEEL, 0, -0.11, 0, 1, 0.16, 1); part(e, new THREE.SphereGeometry(0.052, 9, 7), DARK, 0, -0.28, 0, 0.9, 1.2, 1.05); for (const k of [0, 1, 2]) part(a, new THREE.SphereGeometry(0.115 - k * 0.012, 12, 6, 0, 6.283, 0, 1.5), k ? STEEL : GOLD, s * k * 0.012, -k * 0.062, 0, 1, 0.75, 1.05, [0, 0, -s * 0.4]); return { a, e }; };
  const right = arm(-1), left = arm(1); left.a.rotation.set(0.62, 0, 0.26); left.e.rotation.set(0.95, 0, 0);
  // neck, scarf and hood. The hood is a ball pulled back into a soft point.
  const cloth = paint('#5e1c15', 0.92); part(body, new THREE.TorusGeometry(0.12, 0.06, 8, 18), cloth, 0, 1.48, 0.01, 1.12, 1, 1.2, [Math.PI / 2 + 0.12, 0, 0]); part(body, new THREE.TorusGeometry(0.135, 0.045, 8, 18), paint('#46140f', 0.95), 0, 1.435, 0.02, 1.2, 1, 1.1, [Math.PI / 2 - 0.1, 0, 0]);
  const head = joint(body, 0, 1.63, 0);
  { const g = new THREE.SphereGeometry(0.155, 22, 18), q = g.attributes.position; for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i); const back = Math.max(0, z / 0.155), high = Math.max(0, y / 0.155); z += back * back * high * 0.17 + back * 0.03; y += back * high * 0.035 + (z < 0 ? high * 0.02 : 0); if (z < -0.07) { const e = Math.hypot(x, y); if (e < 0.105) z = -0.03; else z -= 0.03; } x *= 0.96 + 0.05 * Math.sin(y * 45 + z * 20); q.setXYZ(i, x, y * 1.12, z); } g.computeVertexNormals(); part(head, g, cloth, 0, 0, 0); part(head, new THREE.SphereGeometry(0.108, 12, 10), paint('#0a0606', 1), 0, -0.01, -0.012); }
  // the cloak, and a short one over it
  const big = cloak({ long: 1.27, wide: 0.15, open: 2.2, columns: 74, rows: 24, colors: ['#6a2019', '#24100e', '#4a2418'], folds: 8, torn: 1 }); big.position.set(0, 1.47, 0.02); body.add(big);
  const small = cloak({ long: 0.4, wide: 0.1, open: 2, columns: 54, rows: 9, colors: ['#3f1714', '#2c100e', '#83602f'], folds: 6, torn: 0.25, lift: 0.028 }); small.position.set(0, 1.49, 0.02); body.add(small);
  part(body, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), GOLD, 0, 1.42, -0.17, 1, 1, 1, [Math.PI / 2, 0, 0]);
  // the sword of the story, tied to the back
  const blade = joint(body, 0.03, 1.3, 0.4); blade.rotation.set(0.1, 0, 0.6); blade.scale.setScalar(0.17); part(blade, swordShape, STEEL, 0, 0, 0); part(blade, runeShape, ember, 0, 0, 0);
  for (const y of [-1.3, -2.9]) part(blade, cube, LEATHER, 0, y, 0, 1.06, 0.3, 0.42);
  // a staff with a lantern that swings
  const staff = joint(body, 0.42, 1.12, -0.3); for (let i = 0; i < 8; i++) part(staff, limb(0.021, 0.024), paint('#3d281b', 0.9), Math.sin(i * 1.9) * 0.008, -1.02 + i * 0.29, Math.cos(i * 1.3) * 0.008, 1, 0.31, 1, [0, 0, Math.sin(i * 2.3) * 0.035]);
  const hook = new THREE.CatmullRomCurve3([[0, 1.1, 0], [0.01, 1.3, 0], [0.1, 1.4, 0.02], [0.2, 1.33, 0.03], [0.21, 1.25, 0.03]].map((v) => new THREE.Vector3(...v))); part(staff, new THREE.TubeGeometry(hook, 18, 0.02, 7), DARK, 0, 0, 0); for (const y of [1.06, 0.1]) part(staff, limb(0.034, 0.034), GOLD, 0, y, 0, 1, 0.05, 1);
  const lamp = joint(staff, 0.21, 1.25, 0.03); part(lamp, new THREE.TorusGeometry(0.025, 0.007, 5, 10), GOLD, 0, -0.02, 0); part(lamp, new THREE.ConeGeometry(0.095, 0.09, 6), DARK, 0, -0.085, 0); part(lamp, limb(0.09, 0.09), DARK, 0, -0.33, 0, 1, 0.03, 1); for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283; part(lamp, cube, DARK, Math.sin(t) * 0.075, -0.225, Math.cos(t) * 0.075, 0.012, 0.2, 0.012); } const flame = part(lamp, new THREE.OctahedronGeometry(0.05, 1), fire, 0, -0.23, 0, 1, 1.5, 1);
  const light = new THREE.Object3D(); light.position.set(0.1, -0.2, 0.5); lamp.add(light);
  return {
    root, light,
    /** step: how far the walk is, in radians */
    move(time, step, still) {
      const go = 1 - still;
      legs.forEach(({ hip, knee, foot }, i) => { const t = step + i * Math.PI, s = Math.sin(t) * go; hip.rotation.x = s * 0.5; knee.rotation.x = -(0.12 + Math.max(0, Math.cos(t)) * 0.85) * go; foot.rotation.x = (0.12 + Math.max(0, Math.cos(t)) * 0.4) * go - s * 0.3; });
      body.position.y = 0.03 + Math.abs(Math.cos(step)) * 0.035 * go; body.rotation.set(-0.07 * go, Math.sin(step) * 0.07 * go, Math.sin(step) * 0.02 * go); head.rotation.set(0.05 + still * 0.32, Math.sin(time * 0.4) * 0.12, 0);
      right.a.rotation.set(-Math.sin(step) * 0.42 * go, 0, -0.16); right.e.rotation.x = 0.25; lamp.rotation.set(Math.sin(time * 2.2) * 0.1, 0, Math.sin(step + 0.6) * 0.16 * go + Math.sin(time * 1.6) * 0.06); flame.scale.y = 1.5 + Math.sin(time * 13) * 0.2;
      big.userData.move(time, Math.sin(step) * go); small.userData.move(time * 1.1 + 1, Math.sin(step) * go);
    },
  };
}
