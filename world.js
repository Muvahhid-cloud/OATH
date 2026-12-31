// The land of OATH: a valley of giant fallen swords, a village that still has light, and the castle at the end
import * as THREE from 'three';
import { castle, setPath, village } from './places.js';
import { traveller } from './traveller.js';
const { smoothstep } = THREE.MathUtils;
let seed = 5;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const FAR = 400; // the valley lies far away from the first stage

const GATE = -206, LENGTH = 147; // where the castle stands, and how far the film goes
const path = (z) => -Math.sin(z * 0.035) * 5 * (1 - smoothstep(-z, 112, 158));
/** Height of the ground. The middle is a path between the hills, with a deep gap in front of the castle. */
const height = (x, z) => {
  const side = Math.abs(x - path(z)), castleSide = smoothstep(-z, 150, 190), gap = smoothstep(-z, 161, 166) * (1 - smoothstep(-z, 196, 203));
  return smoothstep(side, 7 + castleSide * 34, 62 + castleSide * 26) * 26 + (Math.sin(x * 0.21 + z * 0.13) + Math.sin(z * 0.19 - x * 0.11)) * (0.35 + smoothstep(side, 6, 30) * 1.7) * (1 - castleSide * 0.75) + Math.sin(x * 0.9) * Math.sin(z * 0.8) * 0.12 * (1 - castleSide) - gap * (23 + Math.sin(x * 0.7 + z) * 1.5);
};
setPath(path);

function merge(root, wanted) {
  const p = [], v = new THREE.Vector3(); root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert();
  root.traverse((o) => { if (!o.isMesh || !wanted(o)) return; const a = o.geometry.attributes.position, index = o.geometry.index, m = back.clone().multiply(o.matrixWorld); for (let i = 0; i < (index?.count ?? a.count); i++) p.push(...v.fromBufferAttribute(a, index ? index.getX(i) : i).applyMatrix4(m).toArray()); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export function makeWorld(sword, scene) {
  const world = new THREE.Group(), lights = new THREE.Group(); world.position.x = lights.position.x = FAR; scene.add(world, lights);
  // the lights are never hidden: another number of lights would make the browser prepare every material again
  const stone = new THREE.MeshStandardMaterial({ color: '#2b2321', roughness: 0.85, metalness: 0.25, envMapIntensity: 0.55 });
  const fire = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3c').multiplyScalar(2.1) });
  const ember = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4a14').multiplyScalar(1.3) });

  const land = new THREE.PlaneGeometry(190, 290, 170, 290); land.rotateX(-Math.PI / 2); land.translate(0, 0, -115);
  const a = land.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, height(a.getX(i), a.getZ(i))); land.computeVertexNormals();
  world.add(new THREE.Mesh(land, new THREE.MeshStandardMaterial({ color: '#1f1512', roughness: 0.95, envMapIntensity: 0.22 })));

  // giant swords: x, z, size, lean forward, turn, lean aside
  const giants = [[-15, -30, 5.2, 0.1, 0.5, 0.22], [17, -42, 6.4, -0.12, -0.5, -0.3], [-25, -56, 7.4, 0.05, 0.9, 0.12], [23, -66, 5, 0.1, -0.3, -0.3], [34, -78, 8.2, 0, -0.7, -0.14], [-46, -92, 8.6, 0.1, 0.6, 0.3], [33, -100, 5.8, 0.15, -0.3, -0.36], [-31, -148, 6, -0.1, 0.4, 0.42], [46, -128, 9.2, 0, -0.5, -0.2], [-50, -140, 9.5, 0, 0.4, 0.16]];
  const steel = new THREE.InstancedMesh(merge(sword, (o) => o.material.name !== 'glow'), stone, giants.length);
  const runes = new THREE.InstancedMesh(merge(sword, (o) => o.material.name === 'glow'), ember, giants.length);
  const o = new THREE.Object3D();
  giants.forEach(([x, z, size, fx, turn, fz], i) => { o.position.set(x, height(x, z) + size * 3.7, z); o.rotation.set(fx, turn, fz); o.scale.setScalar(size); o.updateMatrix(); steel.setMatrixAt(i, o.matrix); runes.setMatrixAt(i, o.matrix); });
  steel.frustumCulled = runes.frustumCulled = false; world.add(steel, runes);

  // the village and the castle
  const town = village(height); world.add(town.group); const lamp = new THREE.PointLight('#ff9148', 0, 48, 1.25); lamp.position.set(-9, height(-9, -92) + 6, -89); lights.add(lamp);
  const fort = castle(); const floor = height(0, -158) + 0.12; fort.group.position.set(0, floor, GATE); world.add(fort.group);
  const gate = new THREE.PointLight('#ff8f45', 0, 60, 1.2), deep = new THREE.PointLight('#ff4a16', 0, 70, 1.1); gate.position.set(0, floor + 7, GATE + 13); deep.position.set(0, floor - 9, GATE + 25); const high = new THREE.PointLight('#ff8a3c', 0, 60, 1.1); high.position.set(0, floor + 41, GATE - 14); lights.add(gate, deep, high);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(150, 34, 1, 1), new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: 'varying vec2 p; uniform float time; float h(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7)))*43758.5); } float n(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float a = n(p*.35 + vec2(time*.25, 0.)), b = n(p*.9 - vec2(time*.4, time*.1)); float hot = pow(1. - abs(a*.65 + b*.35 - .5)*2., 5.); gl_FragColor = vec4(mix(vec3(.05, .008, .004), vec3(2.4, .62, .1), hot), 1.); }' })); river.rotation.x = -Math.PI / 2; river.position.set(0, floor - 20.5, GATE + 24); world.add(river);

  // the traveller
  const hero = traveller(steel.geometry, runes.geometry, ember, fire); hero.root.scale.setScalar(1.12); world.add(hero.root); const lantern = new THREE.PointLight('#ffa257', 0, 15, 1.5); lights.add(lantern); const lit = new THREE.Vector3();

  // mist in the valley, and crows
  const c = document.createElement('canvas'); c.width = c.height = 128; const pen = c.getContext('2d');
  for (let k = 0; k < 26; k++) { const x = 34 + rand() * 60, y = 46 + rand() * 36, r = 14 + rand() * 20, g = pen.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#ffffff26'); g.addColorStop(1, '#ffffff00'); pen.fillStyle = g; pen.fillRect(0, 0, 128, 128); }
  const puff = new THREE.CanvasTexture(c), mist = Array.from({ length: 24 }, (_, k) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#8a4326', transparent: true, depthWrite: false, opacity: 0.1 })); const z = -18 - k * 7; m.position.set((rand() - 0.5) * 60, height(0, z) + 2.5 + rand() * 3, z); m.scale.set(38 + rand() * 24, 9 + rand() * 7, 1); m.userData = { x: m.position.x, t: rand() * 9 }; world.add(m); return m; });
  // smoke from the chimneys
  const smoke = town.smoke.flatMap((spot) => [0, 1, 2, 3, 4].map((k) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#4b2c22', transparent: true, depthWrite: false })); m.userData = { spot, t: k / 5 + rand() * 0.1 }; world.add(m); return m; }));
  // the fire inside the crown
  const flames = Array.from({ length: 16 }, (_, k) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.userData = { t: k / 16, x: (rand() - 0.5) * 6 }; world.add(m); return m; });
  const torches = fort.torches.flatMap((spot) => [0, 1, 2].map((k) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData = { spot, t: k / 3 + rand() * 0.2 }; world.add(m); return m; }));
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.22, 0, 0, 0.26, 1, 0.02, 0.12], 3)); wing.computeVertexNormals();
  const black = new THREE.MeshBasicMaterial({ color: '#050303', side: THREE.DoubleSide });
  const crows = Array.from({ length: 15 }, (_, k) => { const g = new THREE.Group(); const l = new THREE.Mesh(wing, black), r = new THREE.Mesh(wing, black); r.scale.x = -1; g.add(l, r); g.userData = { l, r, t: rand() * 20, far: 9 + rand() * 13, high: 15 + rand() * 12, z: [-42, -78, -128][k % 3], x: [15, 20, 0][k % 3] }; g.scale.setScalar(0.75); world.add(g); return g; });


  return {
    /** w goes from 0 to 1 along the valley */
    show(w, on, time, camera, look, mouse) {
      world.visible = on; lamp.intensity = on ? 105 + Math.sin(time * 9) * 6 : 0; lantern.intensity = on ? 9 + Math.sin(time * 11) : 0;
      const open = smoothstep(w, 0.8, 0.97); gate.intensity = on ? 70 + open * 250 : 0; deep.intensity = on ? 130 + Math.sin(time * 3) * 14 : 0;
      high.intensity = on ? 150 + Math.sin(time * 7) * 25 + Math.sin(time * 17) * 12 : 0;
      if (!on) return;
      const z = 6 - w * LENGTH, ahead = z - 11.8 - smoothstep(w, 0.6, 0.78) * 8 - smoothstep(w, 0.76, 1) * 13, aside = smoothstep(w, 0.36, 0.5) * (1 - smoothstep(w, 0.6, 0.72)), late = smoothstep(w, 0.66, 0.84);
      const deck = smoothstep(-ahead, 156, 160.5);
      const hx = (path(ahead) + 2 - aside * 5 - late * 3) * (1 - smoothstep(-ahead, 140, 160)) - 0.35 * deck, still = smoothstep(w, 0.97, 1);
      hero.root.position.set(hx, deck > 0 ? THREE.MathUtils.lerp(height(hx, Math.max(ahead, -159)), floor + 0.1 + Math.sin(THREE.MathUtils.clamp((-162 - ahead) / 37, 0, 1) * Math.PI) * 0.5, deck) : height(hx, ahead), ahead); hero.root.rotation.y = -late * (1 - deck) * 0.1; hero.move(time, -ahead * 1.9, still); hero.light.getWorldPosition(lit); lantern.position.copy(lit); lantern.position.x -= FAR;
      river.material.uniforms.time.value = time; fort.move(time, open);
      for (const m of torches) { const { spot, t } = m.userData, f = (t + time * 1.1) % 1; m.position.set(spot[0] + Math.sin(time * 6 + m.id) * 0.06, floor + spot[1] - 0.3 + f * 1.1, GATE + spot[2]); m.scale.set(1.5 - f, 1.9 - f * 0.9, 1); m.material.color.setRGB(3.6, 1.6 - f, 0.45 - f * 0.4); m.material.opacity = Math.min(1, f * 6) * (1 - f); }
      for (const m of flames) { const f = (m.userData.t + time * 0.45) % 1; m.position.set(m.userData.x * (1 - f * 0.8) + Math.sin(time * 4 + m.id) * 0.3, floor + 32.5 + f * 9, GATE - 15); m.scale.set(8 - f * 5, 9 - f * 3, 1); m.material.color.setRGB(3.4, 1.5 - f * 0.9, 0.5 - f * 0.4); m.material.opacity = Math.min(1, f * 5) * (1 - f); }
      for (const m of smoke) { const { spot, t } = m.userData, f = (t + time * 0.07) % 1; m.position.set(spot[0] + f * f * 3.4, spot[1] + f * 6.5, spot[2]); m.scale.setScalar(1 + f * 4.2); m.material.opacity = 0.75 * Math.min(1, f * 6) * (1 - f); }
      for (const m of mist) m.position.x = m.userData.x + Math.sin(time * 0.07 + m.userData.t) * 9;
      for (const g of crows) { const d = g.userData, t = time * 0.38 + d.t, flap = Math.sin(time * 9 + d.t * 5) * 0.55 * (0.5 + 0.5 * Math.sin(t * 2.3)) + 0.18; g.position.set(d.x + Math.cos(t) * d.far, d.high + Math.sin(t * 1.7) * 2, d.z + Math.sin(t) * d.far * 0.6); g.rotation.set(0, -t - Math.PI, 0); d.l.rotation.z = flap; d.r.rotation.z = -flap; }
      const up = smoothstep(w, 0.68, 1);
      camera.position.set(FAR + path(z) - 1 + up * 1 + mouse.x * 0.8, height(path(z), z) + 2.9 + up * 1.6 - mouse.y * 0.4, z);
      look.set(FAR + path(z - 30) - aside * 9.5, height(path(z - 30), Math.max(z - 30, -158)) + 4.9 + up * 4.3 - aside * 1.6, z - 34); camera.lookAt(look);
    },
  };
}
