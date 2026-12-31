import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FAR, makeWorld } from './world.js';
import * as sound from './sound.js';
import { wear, writing } from './metal.js';

const GROUND = -6;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { lerp, clamp, smoothstep } = THREE.MathUtils;
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- the three designs ----------
// room: the lights the metal reflects, as [x, y, z, width, height, color, strength]
const DESIGNS = {
  ember: {
    name: 'Ember', tone: THREE.ACESFilmicToneMapping, exposure: 1.1, sky: 0, high: '#070508', low: '#3a1509', disc: '#ff8a3c',
    steel: ['#b4bac4', 0.23], letters: ['#8b8f99', 0.33], glow: '#ff5a1c', bright: 3.2, bloom: 0.42, fog: ['#1c0c08', 14, 46], ground: ['#1a1210', 0.8],
    wall: '#0a0809', room: [[-7, 3, 5, 1.2, 12, '#ffb27a', 9], [8, 1, 3, 0.7, 12, '#9db8ff', 8], [0, 8, 2, 9, 1, '#fff0dd', 5], [0, -7, 5, 8, 2, '#ff5a1c', 3], [3, 0, 9, 0.5, 9, '#ffffff', 3]],
    sun: ['#ffb27a', 1.6, [-5, 6, 7]], fill: ['#7a5a5a', '#1a0a06', 1], dust: ['#ff9a4a', 1.15, 0.05, 700, true], stones: '#1d1614',
  },
  relic: {
    name: 'Relic', tone: THREE.NeutralToneMapping, exposure: 1, sky: 1, high: '#f1f2f2', low: '#d3d6d8', disc: '#c8321f',
    steel: ['#8b9198', 0.2], letters: ['#17181a', 0.42], glow: '#d8260f', bright: 1.5, bloom: 0, fog: ['#dfe1e2', 18, 52], ground: ['#e4e6e7', 0.95],
    wall: '#e2e5e8', room: [[-6, 0, 5, 2.4, 14, '#050608', 1], [6, 0, 6, 1.4, 14, '#0a0b0d', 1], [0, 0, 9, 0.6, 14, '#101214', 1], [0, 9, 0, 10, 10, '#ffffff', 3.2], [-3, 1, 8, 0.8, 12, '#ffffff', 3.4]],
    sun: ['#ffffff', 2.4, [-5, 9, 8]], fill: ['#ffffff', '#c9ccd0', 1.5], dust: ['#6a6d72', 0.1, 0.022, 90, false], stones: '#eceded',
  },
  red: {
    name: 'Red Moon', tone: THREE.NeutralToneMapping, exposure: 1, sky: 2, high: '#c9170b', low: '#e63a17', disc: '#ffe9c9',
    steel: ['#2c2422', 0.3], letters: ['#0b0403', 0.7], glow: '#fff0d0', bright: 1.5, bloom: 0.12, fog: ['#d92a12', 16, 60], ground: ['#120504', 1],
    wall: '#3a0704', room: [[-8, 0, -3, 2, 14, '#ff3a16', 9], [8, 0, -3, 2, 14, '#ff5a26', 9], [0, 7, -5, 9, 2, '#ffe9c9', 5], [5, 2, 7, 0.4, 12, '#ffe9c9', 4]],
    sun: ['#ffd9b0', 2.2, [4, 7, -7]], fill: ['#a01408', '#200302', 0.7], dust: ['#0d0403', -0.55, 0.075, 260, false], stones: '#0d0403',
  },
};
const FATES = {
  Kept: ['You kept every promise. The blade is whole, and its runes never go out.', 0],
  Bent: ['You kept some and forgot others. The blade still holds, but light leaks through the cracks.', 0.2],
  Broken: ['You lied to everyone. The pieces still follow you, and they are angry.', 0.45],
};

// ---------- stage ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#stage'), powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.65, 0.85);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: { mode: { value: 0 }, high: { value: new THREE.Color() }, low: { value: new THREE.Color() }, disc: { value: new THREE.Color() }, center: { value: new THREE.Vector2() }, size: { value: 0.3 }, aspect: { value: 1 }, time: { value: 0 }, wake: { value: 0 } },
  vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `
    varying vec2 p; uniform int mode; uniform vec3 high, low, disc; uniform vec2 center; uniform float size, aspect, time, wake;
    float hash(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float cloud(vec2 v){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a*noise(v); v = v*2.03 + 7.; a *= .5; } return s; }
    void main(){
      vec2 q = vec2(p.x*aspect, p.y), d = q - center; float r = length(d); vec3 c = mix(low, high, smoothstep(-.7, .75, p.y));
      if (mode == 0) {
        float smoke = cloud(vec2(q.x*1.3 + time*.02, q.y*2.6 - time*.035) + cloud(q*1.7 - time*.02));
        c *= .35 + smoke*1.5;
        float rim = exp(-abs(r - size)*26.) + .42*exp(-max(r - size, 0.)*3.6);
        float side = .55 + .45*sin(atan(d.y, d.x) + 1.1);
        c += disc*rim*side*(1.1 + wake*.8)*(.55 + smoke*.8);
        c = mix(vec3(.004,.002,.003), c, smoothstep(size - .012, size + .004, r));
      } else if (mode == 1) {
        c *= 1.02 - .16*dot(p, p)*.5;
        float line = smoothstep(.0032, .0014, abs(r - size)); c = mix(c, disc, line*.75);
      } else {
        float band = smoothstep(.52, .56, cloud(vec2(q.x*.8 + time*.012, q.y*7.)));
        c = mix(c, low*1.12, band*.5);
        float moon = smoothstep(size + .003, size - .003, r);
        float dots = smoothstep(.36, .28, length(fract(q*46.) - .5)/max(.12, 1.25*smoothstep(-size, size*1.1, -d.y)));
        c = mix(c, mix(disc, mix(disc, low, .55), dots*step(d.y, size*.15)), moon);
        c = mix(c, high*.82, moon*band*.0);
      }
      gl_FragColor = vec4(c + (hash(p*917. + fract(time)) - .5)*.012, 1.);
    }` }));
sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

const sun = new THREE.DirectionalLight(), fill = new THREE.HemisphereLight(), heart = new THREE.PointLight('#fff', 0, 14, 1.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 40 });
scene.add(sun, fill, heart);

// ground, with cracks that glow after the blade lands
const floorShape = new THREE.PlaneGeometry(130, 90, 130, 90);
floorShape.rotateX(-Math.PI / 2);
{ const a = floorShape.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), far = smoothstep(Math.hypot(x, z), 5, 32); a.setY(i, (Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.41 - x * 0.13)) * 0.8 * far + (rand() - 0.5) * 0.1 * far); } floorShape.computeVertexNormals(); }
const floor = new THREE.Mesh(floorShape, new THREE.MeshStandardMaterial()); floor.position.y = GROUND; floor.receiveShadow = true; scene.add(floor);
const cracks = new THREE.Group(); const crackLook = new THREE.MeshBasicMaterial({ transparent: true });
for (let i = 0; i < 11; i++) { let a = (i / 11) * 6.28 + rand() * 0.4, x = 0, z = 0; for (let j = 0; j < 7; j++) { const l = 0.35 + rand() * 0.55, m = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.075 * (1 - j / 8)), crackLook); m.rotation.set(-Math.PI / 2, 0, a); m.position.set(x + Math.cos(a) * l / 2, 0.02, z - Math.sin(a) * l / 2); x += Math.cos(a) * l; z -= Math.sin(a) * l; m.userData.far = j / 7; cracks.add(m); a += (rand() - 0.5) * 0.9; } }
cracks.position.y = GROUND; scene.add(cracks);
const wave = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); wave.rotation.x = -Math.PI / 2; wave.position.y = GROUND + 0.05; scene.add(wave);

// what stands around the blade: stones, white slabs, or the swords of others
const stoneLook = new THREE.MeshStandardMaterial({ roughness: 0.95 });
const around = { ember: new THREE.Group(), relic: new THREE.Group(), red: new THREE.Group() };
const place = (group, shape, x, z, h, tilt) => { const m = new THREE.Mesh(shape, stoneLook); m.position.set(x, 0, z); m.rotation.set((rand() - 0.5) * tilt, rand() * 3, (rand() - 0.5) * tilt); m.scale.setScalar(h); m.castShadow = m.receiveShadow = true; m.userData = { delay: rand() * 0.5 }; group.add(m); };
const rock = () => { const g = new THREE.CylinderGeometry(0.13, 0.22, 1.3, 5, 4).toNonIndexed(), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = Math.sin(a.getX(i) * 31 + a.getY(i) * 17) * 0.025; a.setXYZ(i, a.getX(i) + k, a.getY(i) + 0.5 + k, a.getZ(i) * 0.7 - k); } g.computeVertexNormals(); return g; };
for (let i = 0; i < 26; i++) { const a = Math.PI * (0.04 + (i / 26) * 1.0) + rand() * 0.1, r = 7.5 + rand() * 12; place(around.ember, rock(), Math.cos(a) * r * 1.25, -Math.sin(a) * r, 2.2 + rand() * 3.6, 0.22); }
for (let i = 0; i < 9; i++) { const s = new THREE.BoxGeometry(0.34, 1.6, 0.05); s.translate(0, 0.6, 0); const x = (i - 4) * 3.3; if (Math.abs(x) < 2) continue; place(around.relic, s, x, -5.5 - Math.abs(i - 4) * 0.5, 4.6, 0); around.relic.children.at(-1).rotation.y = -x * 0.04; }
const merged = (() => { const p = []; for (const [w, h, d, y] of [[0.09, 1.5, 0.03, 0.6], [0.46, 0.05, 0.06, 1.1], [0.05, 0.34, 0.05, 1.28], [0.1, 0.09, 0.08, 1.48]]) { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.translate(0, y, 0); p.push(...b.attributes.position.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();
for (let i = 0; i < 120; i++) { const x = (rand() - 0.5) * 46, z = 1 - rand() * 26; if (Math.hypot(x, z) < 3.4) continue; place(around.red, merged, x, z, 1.5 + rand() * 1.3, 0.75); }
for (const g of Object.values(around)) { g.position.y = GROUND; scene.add(g); }

// sparks, dust or ash. The graphics card moves them.
const MOST = 700, spots = new Float32Array(MOST * 3).map(() => rand());
const dustShape = new THREE.BufferGeometry(); dustShape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
const dust = new THREE.Points(dustShape, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { time: { value: 0 }, speed: { value: 1 }, size: { value: 1 }, origin: { value: new THREE.Vector3() }, color: { value: new THREE.Color() }, zoom: { value: 1 }, burst: { value: 0 } },
  vertexShader: `uniform float time, speed, size, zoom, burst; uniform vec3 origin; varying float a;
    void main(){ vec3 s = position; float h = fract(s.y + time*speed*(.035 + s.x*.05));
      vec3 w = vec3((s.x - .5)*26. + sin(time*.6 + s.z*40.)*.8, h*17. - 7., (s.z - .6)*20.);
      w.xz *= 1. + burst*.25; w += origin; vec4 v = viewMatrix*vec4(w, 1.); gl_Position = projectionMatrix*v;
      a = smoothstep(0., .12, h)*smoothstep(1., .7, h)*(.55 + .45*sin(time*3. + s.x*90.)); gl_PointSize = clamp(size*zoom*(.5 + s.z)/-v.z, 1., 26.); }`,
  fragmentShader: 'uniform vec3 color; varying float a; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(color, a*smoothstep(.5, .2, r)); }' }));
dust.frustumCulled = false; scene.add(dust);

// sparks that fly when the blade hits the ground
const hits = new THREE.BufferGeometry(); hits.setAttribute('position', new THREE.BufferAttribute(new Float32Array(420 * 3).map(() => rand()), 3));
const sparks = new THREE.Points(hits, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 9 }, zoom: { value: 1 }, color: { value: new THREE.Color() } },
  vertexShader: `uniform float t, zoom; varying float a; void main(){ float r = position.x*6.283, v = 2. + position.y*7.5, up = 3. + position.z*9.5;
    vec3 p = vec3(cos(r)*v*t*.75, ${GROUND.toFixed(1)} + .05 + max(0., up*t - 7.5*t*t), sin(r)*v*t*.75); vec4 m = viewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*m;
    a = smoothstep(1.2 + position.y*.9, .2, t)*(.4 + .6*position.z); gl_PointSize = clamp(zoom*.055*(.4 + position.y)/-m.z, 1.5, 12.); }`,
  fragmentShader: 'uniform vec3 color; varying float a; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(color*(1. + 2.5*smoothstep(.3, 0., r)), a); }' }));
sparks.frustumCulled = false; scene.add(sparks);

// ---------- the model ----------
const { scene: model } = await new GLTFLoader().loadAsync('oath.glb');
const find = (name) => model.getObjectByName(name);
const sword = find('sword'), word = find('word'), looks = {};
model.traverse((o) => { if (o.isMesh) { looks[o.material.name] ??= o.material; o.material = looks[o.material.name]; o.castShadow = o.material.name !== 'glow' && o.material.name !== 'letters'; } });
const parts = Object.fromEntries(sword.children.map((c) => [c.name, c]));
wear(looks.steel, 1, 0.0007); wear(looks.dark, 1.4, 0.0022); wear(looks.gold, 1.6, 0.0012); wear(looks.letters, 0.35, 0.0016);
const runeLine = writing(looks.glow);
const world = makeWorld(sword, scene);
scene.add(sword, word);
const letters = word.children;
const pieces = [['pommel', 2.0], ['grip', 1.1], ['guard', 0.35], ...Array.from({ length: 7 }, (_, i) => [`shard${i}`, -0.3 - i * 0.44])].map(([name, away], i) => ({ part: parts[name], away, side: i < 3 ? 0 : i % 2 ? 1 : -1, i }));
const { core } = parts;

const LABELS = [['pommel', 2.2, 'The memory', 'your first promise'], ['grip', 1.1, 'The grip', 'yours only'], ['guard', 0, 'The eye', 'sees every choice'], ['shard1', -1.4, 'The runes', 'one for each oath'], ['shard4', -3.35, 'The core', 'burns while you are true'], ['shard6', -4.7, 'The edge', 'as sharp as your word']];
const labels = LABELS.map(([name, y, title, text], i) => { const e = document.createElement('div'); e.className = i % 2 ? '' : 'up'; e.innerHTML = `<span><b>${title}</b><br>${text}</span>`; document.querySelector('#labels').append(e); return { e, part: parts[name], y, up: i % 2 === 0 }; });

// ---------- the film: where everything is at each point of the scroll ----------
const H = Math.PI / 2;
//             p,    camera,            looks at,         sword,          turn, lean, apart
const MIDDLE = [
  [0.21, [-0.5, -3.1, 3.7], [-0.75, -2.3, 0], [0, 0, 0], -0.3, 0, 0],
  [0.26, [-0.6, -1.9, 3.6], [-0.75, -1.5, 0], [0, 0, 0], 0.1, 0, 0],
  [0.35, [1.9, 0.75, 4.6], [1.15, 0.25, 0], [0, 0, 0], 0.35, 0, 0],
  [0.4, [1.3, 0.35, 4.3], [1.15, 0.25, 0], [0, 0, 0], -0.05, 0, 0],
  [0.5, [0, 0.2, 15], [0, 0.1, 0], [-1.85, 0, 0], 0.25, H, 1],
  [0.61, [0, -0.2, 14.6], [0, 0.1, 0], [-1.85, 0, 0], -0.25, H, 1],
  [0.7, [-3.1, -1.2, 12.8], [-3.1, -1.1, 0], [0, 0, 0], 0.6, -0.24, 0],
  [0.82, [-3.1, -1.2, 12.2], [-3.1, -1.1, 0], [0, 0, 0], -0.4, -0.24, 0],
  [0.905, [0, -2.4, 16], [0, -0.7, 0], [0, 2.6, 0], 0, 0, 0],
  [0.955, [0, -3.6, 15], [0, -1.6, 0], [0, -2.1, 0], 0, 0, 0],
];
const FILMS = {
  ember: [[0, [0, -2.2, 17.6], [0, -2.2, 0], [0, 0, 0], 0.5, 0, 0], [0.07, [0, -2.1, 16.4], [0, -2.1, 0], [0, 0, 0], 0.15, 0, 0], ...MIDDLE, [1, [0, -4.4, 14], [0, -1.7, 0], [0, -2.1, 0], 0.1, 0, 0]],
  relic: [[0, [0, -1.5, 16.6], [0, -1.5, 0], [-1.5, -1.22, 5.6], 0.5, H, 0], [0.07, [0.4, -1.5, 15.6], [0.2, -1.5, 0], [-1.4, -1.22, 5.6], 0.05, H, 0], ...MIDDLE, [1, [3, -1.6, 14.5], [0, -2, 0], [0, -2.1, 0], 0.4, 0, 0]],
  red: [[0, [0, -4.9, 15], [0, -1.7, 0], [0, -2.1, 0], 0.2, 0.05, 0], [0.07, [0, -4.7, 13.4], [0, -1.7, 0], [0, -2.1, 0], 0, 0.05, 0], ...MIDDLE, [1, [0, -5.1, 12.5], [0, -1.2, 0], [0, -2.1, 0], -0.15, 0, 0]],
};
const now = { c: new THREE.Vector3(), l: new THREE.Vector3(), s: new THREE.Vector3(), turn: 0, lean: 0, apart: 0 };
function film(keys, p) {
  let i = keys.findIndex((k) => k[0] > p); if (i < 0) i = keys.length - 1; if (i === 0) i = 1;
  const a = keys[i - 1], b = keys[i], f = clamp((p - a[0]) / (b[0] - a[0]), 0, 1), t = f * f * (3 - 2 * f);
  ['c', 'l', 's'].forEach((k, j) => now[k].set(...a[j + 1].map((v, n) => lerp(v, b[j + 1][n], t))));
  now.turn = lerp(a[4], b[4], t); now.lean = lerp(a[5], b[5], t); now.apart = lerp(a[6], b[6], t);
}

// ---------- changing the design ----------
const rooms = {}, maker = new THREE.PMREMGenerator(renderer);
function room(d) {
  const s = new THREE.Scene(); s.background = new THREE.Color(d.wall);
  for (const [x, y, z, w, h, color, strength] of d.room) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  return maker.fromScene(s, 0.02).texture;
}
let design, id;
function choose(name) {
  id = name; design = DESIGNS[name]; const d = design;
  document.body.dataset.design = name;
  renderer.toneMapping = d.tone; renderer.toneMappingExposure = d.exposure;
  scene.environment = rooms[name] ??= room(d); scene.fog = new THREE.Fog(...d.fog);
  const u = sky.material.uniforms; u.mode.value = d.sky; u.high.value.set(d.high); u.low.value.set(d.low); u.disc.value.set(d.disc);
  looks.steel.color.set(d.steel[0]); looks.steel.roughness = d.steel[1]; looks.letters.color.set(d.letters[0]); looks.letters.roughness = d.letters[1]; looks.letters.metalness = name === 'ember' ? 1 : 0.2;
  looks.dark.color.set(name === 'red' ? '#1a1110' : '#3f424b'); looks.gold.color.set(name === 'red' ? '#5a2a16' : '#b98a4c');
  looks.glow.color.set(name === 'relic' ? '#5a0d06' : '#120604'); looks.glow.emissive.set(d.glow); heart.color.set(d.glow);
  sparks.material.uniforms.color.value.set(d.glow); crackLook.color.set(d.glow); wave.material.color.set(d.glow); stoneLook.color.set(d.stones);
  floor.material.color.set(d.ground[0]); floor.material.roughness = d.ground[1]; floor.material.envMapIntensity = name === 'relic' ? 0.6 : 0.12; stoneLook.envMapIntensity = name === 'relic' ? 0.7 : 0.25;
  sun.color.set(d.sun[0]); sun.intensity = d.sun[1]; sun.position.set(...d.sun[2]); fill.color.set(d.fill[0]); fill.groundColor.set(d.fill[1]); fill.intensity = d.fill[2];
  bloom.enabled = d.bloom > 0; bloom.strength = d.bloom;
  const v = dust.material.uniforms; v.color.value.set(d.dust[0]).multiplyScalar(d.dust[4] ? 2 : 1); v.speed.value = d.dust[1]; v.size.value = d.dust[2]; dustShape.setDrawRange(0, d.dust[3]); dust.material.blending = d.dust[4] ? THREE.AdditiveBlending : THREE.NormalBlending;
  for (const [k, g] of Object.entries(around)) g.visible = k === name;
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === name));
}
for (const [key, d] of Object.entries(DESIGNS)) { const b = document.createElement('button'); b.textContent = d.name; b.dataset.id = key; b.onclick = () => { flash = 0.5; choose(key); }; document.querySelector('nav').append(b); }
let fate = 'Kept', apartNow = 0, orbit = 0;
const setFate = (f) => { fate = f; document.querySelector('#fate-text').textContent = FATES[f][0]; document.querySelectorAll('#fates button').forEach((b) => b.setAttribute('aria-pressed', b.textContent === f)); };
for (const f of Object.keys(FATES)) { const b = document.createElement('button'); b.textContent = f; b.onclick = () => { setFate(f); sound.ring({ Kept: 1, Bent: 0.8, Broken: 0.6 }[f]); }; document.querySelector('#fates').append(b); }
setFate('Kept');

// ---------- sound ----------
const speaker = document.querySelector('#sound');
speaker.onclick = async () => { const on = speaker.getAttribute('aria-pressed') !== 'true'; speaker.setAttribute('aria-pressed', on); speaker.textContent = on ? 'Sound is on' : 'Turn on sound'; await sound.setSound(on); if (on) sound.ring(); };
// the other two designs stay reachable with #relic and #red
document.querySelector('nav').hidden = !DESIGNS[location.hash.slice(1)];

// ---------- holding the button ----------
const swear = document.querySelector('#swear'); let holding = false, held = 0, sworn = false, flash = 0, power = 0;
const hold = (on) => (e) => { if (e.type.startsWith('key')) { if (!['Enter', 'Space'].includes(e.code)) return; e.preventDefault(); } holding = on; };
swear.addEventListener('pointerdown', hold(true)); swear.addEventListener('keydown', hold(true)); swear.addEventListener('keyup', hold(false)); swear.addEventListener('blur', () => (holding = false));
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => (holding = false));

// ---------- every frame ----------
const mouse = new THREE.Vector2(), eased = new THREE.Vector2();
addEventListener('pointermove', (e) => mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));
function resize() { renderer.setSize(innerWidth, innerHeight, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sky.material.uniforms.aspect.value = camera.aspect; }
addEventListener('resize', resize); resize();
// The flight through the world is cut into the film at p = 0.84. u counts both together.
const CUT = 0.84, FLIGHT = 0.3, ALL = 1 + FLIGHT;
const wanted = () => (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * ALL;
const panels = [...document.querySelectorAll('section')].map((e) => ({ e, from: +e.dataset.from, to: +e.dataset.to, world: 'world' in e.dataset }));
let u = wanted(), p = 0, w = 0, wasApart = false, last = performance.now(), time = 0, landed = 9, wasDown = false, risen = 0, start = 0, frames = 0;
const spot = new THREE.Vector3();
choose(DESIGNS[location.hash.slice(1)] ? location.hash.slice(1) : 'ember');

function frame(t) {
  const dt = clamp((t - last) / 1000, 0, 0.05); last = t; time += dt; frames++;
  start = Math.min(1, start + dt / 3.2);
  const before = u; u += (wanted() - u) * Math.min(1, dt * 5.5);
  w = clamp((u - CUT) / FLIGHT, 0, 1); p = u < CUT ? u : Math.max(CUT, u - FLIGHT);
  const flying = w > 0 && w < 1;
  document.querySelector('#veil').style.opacity = w === 0 ? smoothstep(p, 0.822, CUT) : flying ? 1 - smoothstep(w, 0, 0.07) * (1 - smoothstep(w, 0.94, 1)) : 1 - smoothstep(p, CUT, 0.865);
  eased.lerp(mouse, Math.min(1, dt * 3));
  film(FILMS[id], p);
  const dawn = smoothstep(start, 0, 1), float = calm ? 0 : Math.sin(time * 0.9) * 0.07 * (1 - smoothstep(p, 0.88, 0.93)) * (id === 'red' ? smoothstep(p, 0.08, 0.16) : 1);

  // landing: a wave, a shake, and the world wakes up
  const down = p > 0.95; if (down && !wasDown) { landed = 0; sound.hit(); } wasDown = down; landed += dt;
  risen += ((down || (id === 'red' && p < 0.2) ? 1 : 0) - risen) * Math.min(1, dt * 2.2);
  sparks.visible = down && landed < 2.2; sparks.material.uniforms.t.value = landed; sparks.material.uniforms.zoom.value = innerHeight * renderer.getPixelRatio();
  wave.visible = landed < 1.6 && down; wave.scale.setScalar(1 + landed * 16); wave.material.opacity = Math.max(0, 1 - landed / 1.4) * 0.8;
  crackLook.opacity = down ? clamp(landed * 2, 0, 1) * (0.75 + power * 0.25) : crackLook.opacity * 0.9;
  for (const c of cracks.children) c.visible = down && landed * 2.6 > c.userData.far;
  for (const s of around[id].children) s.position.y = -9 * (1 - smoothstep(risen, s.userData.delay * 0.8, 0.5 + s.userData.delay));

  // the oath
  held = clamp(held + (holding && !sworn ? dt / 1.3 : -dt * 2), 0, 1); swear.style.setProperty('--held', sworn ? 1 : held);
  if (held >= 1 && !sworn) { sworn = true; flash = 1; landed = 0; sound.oath(); swear.querySelector('span').textContent = 'Your oath is written'; }
  if (sworn && p < 0.9) { sworn = false; swear.querySelector('span').textContent = 'Hold to swear'; }
  power += ((sworn ? 1 : held * 0.8) - power) * Math.min(1, dt * 5);
  flash = Math.max(0, flash - dt * 1.5); document.querySelector('#flash').style.opacity = flash * flash;

  // sword
  const choosing = smoothstep(p, 0.63, 0.7) * (1 - smoothstep(p, 0.83, 0.88));
  apartNow += (FATES[fate][1] * choosing - apartNow) * Math.min(1, dt * 4); orbit += ((fate === 'Broken' ? choosing : 0) - orbit) * Math.min(1, dt * 3);
  const apart = Math.max(now.apart, apartNow * (orbit > 0.01 ? 0.7 : 1));
  if (apart > 0.3 !== wasApart) { wasApart = apart > 0.3; sound.pieces(wasApart); }
  sound.breathe(Math.abs(u - before) / dt * 9, flying ? 1 : power, sworn ? 0 : held);
  sword.position.copy(now.s); sword.position.y += float; sword.rotation.set(0, 0, now.lean); sword.rotateY(now.turn + eased.x * 0.16);
  for (const { part, away, side, i } of pieces) {
    const own = Math.sin(time * 1.1 + i * 1.7) * 0.05 * apart, a = time * 0.9 + i * 0.9, o = side ? orbit : 0;
    part.position.set(side * 0.1 * apart + Math.cos(a) * 0.85 * o, away * apart + own, Math.sin(a) * 0.85 * o);
    part.rotation.set(o * Math.sin(a * 0.7) * 0.5, side * apart * 0.22 + o * a * 0.4, side * apart * 0.05 + o * Math.cos(a) * 0.35);
  }
  runeLine.value = p > 0.1 && p < 0.3 && !flying ? lerp(1.2, -5.6, smoothstep(p, 0.155, 0.275)) - (1 - smoothstep(p, 0.1, 0.13)) * 20 : -40;
  core.scale.set(1 + apart * 0.6, 1 + apart * 0.62, 1 + apart * 0.6); core.position.y = apart * 0.3;
  const back = smoothstep(p, 0.945, 0.99), near = smoothstep(p, 0.12, 0.22) * (1 - smoothstep(p, 0.42, 0.48)), beat = 0.85 + Math.sin(time * 2.3) * 0.15;
  looks.glow.emissiveIntensity = design.bright * dawn * beat * (0.7 + near * 0.25 + power * 1.1) * (fate === 'Broken' ? 1 - choosing * 0.35 : 1);
  heart.position.set(sword.position.x + 0.5, sword.position.y - 1.5, 3.4); heart.intensity = (id === 'ember' ? 2.2 : 0) * dawn * (1 - near * 0.75) * (1 - back * 0.7) + power * 45;

  // the big letters stand behind the blade, leave, and come back for the end
  const leave = smoothstep(p, 0.065, 0.19);
  word.visible = leave < 1 || back > 0; word.scale.setScalar(0.74);
  letters.forEach((l, i) => { const late = back > 0 ? clamp(back * 1.6 - Math.abs(i - 1.5) * 0.2, 0, 1) : 0; l.position.y = back > 0 ? -13 * (1 - late) : leave * (13 + i % 2 * 5); l.rotation.y = back > 0 ? 0 : leave * (i - 1.5) * 0.5; });
  const wordY = back > 0 ? { ember: -1.6, relic: -2.4, red: -0.9 }[id] : { ember: -3.4, relic: -3.05, red: -2.6 }[id];
  word.position.set(0.02, wordY, id === 'relic' ? -2.6 : -4.2);

  // camera, light and sky
  const shake = calm ? 0 : Math.exp(-landed * 4.5) * 0.16;
  camera.position.copy(now.c); camera.position.x += eased.x * 0.35 + Math.sin(time * 61) * shake; camera.position.y += -eased.y * 0.22 + Math.sin(time * 73) * shake; camera.position.z += (1 - dawn) * 3.5;
  if (camera.position.y < GROUND + 0.5) camera.position.y = GROUND + 0.5;
  camera.lookAt(now.l);
  sword.visible = floor.visible = !flying; for (const g of [cracks, around[id]]) g.visible = !flying;
  world.show(w, flying, time, camera, spot, eased);
  scene.fog.near = flying ? 16 : design.fog[1]; scene.fog.far = flying ? 215 : design.fog[2];
  if (flying) scene.fog.color.set('#34160c'); else scene.fog.color.set(design.fog[0]);
  scene.environmentIntensity = dawn * (id === 'relic' ? 1.05 : 1.15); scene.environmentRotation.y = (1 - dawn) * 2.6 + 5 + p * Math.PI * 2 + eased.x * 0.35;
  const look = sky.material.uniforms; look.time.value = time; look.wake.value = power + (flying ? 0.5 : 0);
  if (flying) spot.set(FAR, camera.position.y + 21, camera.position.z - 130).project(camera); else spot.set(0, id === 'red' ? 1.4 : 0.5, -30).project(camera); const zoomed = smoothstep(p, 0.12, 0.2) * (1 - smoothstep(p, 0.42, 0.5));
  look.center.value.set(clamp(spot.x, -1.4, 1.4) * camera.aspect, clamp(spot.y, -0.5, 0.7));
  look.size.value = ({ ember: 0.5, relic: 0.78, red: 0.72 }[id] + (flying ? w * 0.12 : zoomed * 0.5)) * (0.85 + 0.15 * dawn);
  const v = dust.material.uniforms; v.time.value = time; v.zoom.value = innerHeight * renderer.getPixelRatio(); v.burst.value = Math.exp(-landed * 1.2); if (flying) v.origin.value.set(camera.position.x, camera.position.y + 1, camera.position.z - 7); else v.origin.value.set(0, 0, 0);

  // words on the page
  for (const { e, from, to, world: there } of panels) { const at = there ? w : flying ? -9 : p, o = smoothstep(at, from, from + 0.025) * (1 - smoothstep(at, to - 0.025, to)) * (from < 0 ? dawn : 1); e.style.opacity = o; e.style.visibility = o > 0.02 ? 'visible' : 'hidden'; e.style.transform = `translateY(${(1 - o) * (at < (from + to) / 2 ? 34 : -34)}px)`; }
  const show = smoothstep(p, 0.485, 0.51) * (1 - smoothstep(p, 0.6, 0.625));
  sword.updateMatrixWorld();
  for (const { e, part, y, up } of labels) { e.style.opacity = show; if (show > 0) { spot.set(0, y, 0).applyMatrix4(part.matrixWorld).project(camera); const x = (spot.x + 1) / 2 * innerWidth, top = (1 - spot.y) / 2 * innerHeight; e.style.transform = `translate(${x}px, ${up ? top - 46 : top + 46}px)${up ? ' translateY(-100%)' : ''}`; } }
  composer.render(dt);
  requestAnimationFrame(frame);
}
// Draw the valley once while the page is still dark, so nothing has to be prepared during the film
world.show(0.5, true, 0, camera, spot, eased); composer.render(0); world.show(0, false, 0, camera, spot, eased); composer.render(0);
last = performance.now();
window.oath_ = { choose, setFate, at: (x) => { scrollTo(0, (x / ALL) * (document.documentElement.scrollHeight - innerHeight)); u = x; }, skip: () => (start = 1), frames: () => frames };
requestAnimationFrame(frame);
