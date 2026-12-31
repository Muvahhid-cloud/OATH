// A small builder: collects many simple shapes with colors into a few meshes, so a whole castle is drawn at once
import * as THREE from 'three';

let seed = 31;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const dummy = new THREE.Object3D(), tint = new THREE.Color();

export class Build {
  layers = { stone: [], plain: [], fire: [] };
  /** round: the middle [x, z] of a tower, so the stones follow its curve */
  add(layer, shape, color, [x, y, z], { turn = [0, 0, 0], size = [1, 1, 1], round = null, vary = 0.1 } = {}) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    dummy.position.set(x, y, z); dummy.rotation.set(...turn); dummy.scale.set(...size); dummy.updateMatrix(); g.applyMatrix4(dummy.matrix);
    const p = g.attributes.position.array, rows = new Float32Array((p.length / 3) * 2), colors = new Float32Array(p.length);
    tint.set(color).offsetHSL(0, 0, (rand() - 0.5) * vary * 0.5);
    for (let i = 0; i < p.length; i += 9) {
      const nx = Math.abs((p[i + 4] - p[i + 1]) * (p[i + 8] - p[i + 2]) - (p[i + 5] - p[i + 2]) * (p[i + 7] - p[i + 1])), nz = Math.abs((p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 4] - p[i + 1]) * (p[i + 6] - p[i]));
      let first = 0;
      for (let k = 0; k < 3; k++) {
        const o = i + k * 3; let u = nx > nz ? p[o + 2] : p[o];
        if (round) { let a = Math.atan2(p[o] - round[0], p[o + 2] - round[1]); if (!k) first = a; else if (a - first > 3) a -= 6.2832; else if (first - a > 3) a += 6.2832; u = a * round[2]; }
        rows.set([u, p[o + 1]], (o / 3) * 2); colors.set([tint.r, tint.g, tint.b], o);
      }
    }
    this.layers[layer].push([p, rows, colors]); return this;
  }
  box(layer, color, x, y, z, w, h, d, turn, vary) { return this.add(layer, cube, color, [x, y + h / 2, z], { size: [w, h, d], turn, vary }); }
  /** Returns one shape for each layer that is not empty */
  shapes() {
    return Object.entries(this.layers).filter(([, l]) => l.length).map(([layer, list]) => {
      const g = new THREE.BufferGeometry(); const join = (n) => { const all = new Float32Array(list.reduce((s, e) => s + e[n].length, 0)); let at = 0; for (const e of list) { all.set(e[n], at); at += e[n].length; } return all; };
      g.setAttribute('position', new THREE.BufferAttribute(join(0), 3)); g.setAttribute('rows', new THREE.BufferAttribute(join(1), 2)); g.setAttribute('color', new THREE.BufferAttribute(join(2), 3)); g.computeVertexNormals(); return [layer, g];
    });
  }
}
export const cube = new THREE.BoxGeometry(1, 1, 1);

/** Stones in rows, drawn by the material: every stone has its own shade, with dark gaps between them */
export function masonry(size) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rows; varying vec2 vRows;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRows = rows;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRows; float pick(vec2 v){ return fract(sin(dot(v, vec2(41.3, 289.1)))*4375.85); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 st = vRows/vec2(${(size * 1.9).toFixed(3)}, ${size.toFixed(3)}); st.x += step(1., mod(st.y, 2.))*.5 + pick(vec2(floor(st.y), 3.))*.3;
        vec2 cell = floor(st), in1 = fract(st); float blur = max(fwidth(st.x), fwidth(st.y)), clear = smoothstep(.75, .2, blur);
        float gap = min(smoothstep(.0, .05 + blur, in1.x)*smoothstep(1., .95 - blur, in1.x), smoothstep(.0, .09 + blur, in1.y)*smoothstep(1., .91 - blur, in1.y));
        diffuseColor.rgb *= mix(.9, (.74 + pick(cell)*.44)*mix(.42, 1., gap), clear);`);
  };
  m.customProgramCacheKey = () => `masonry${size}`;
  return m;
}
