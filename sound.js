// Every sound is made here by calculation, there are no sound files
let ctx, out, windTone, windLoud, drone, riser;
const now = () => ctx.currentTime;
function noise(seconds) { const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = b.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i++) { s = s * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = s; } const n = Math.floor(ctx.sampleRate * 0.4); for (let i = 0; i < n; i++) { const f = i / n; d[i] = d[i] * f + d[d.length - n + i] * (1 - f); } return b; }
function gain(value, to = out) { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; }
function tone(f, loud, length, { type = 'sine', to = out, slide = f, attack = 0.004, at = 0 } = {}) {
  const o = ctx.createOscillator(), g = gain(0, to), t = now() + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(slide, t + length);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g); o.start(t); o.stop(t + length + 0.05);
}
export const isOn = () => ctx?.state === 'running' && out.gain.value > 0.01;
export async function setSound(on) {
  if (!ctx) {
    if (!on) return;
    ctx = new AudioContext(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -12; limit.connect(ctx.destination); out = gain(0, limit);
    const hall = ctx.createConvolver(), room = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; } hall.buffer = room; const wet = gain(0.32, limit); out.connect(hall); hall.connect(wet);
    const wind = ctx.createBufferSource(); wind.buffer = noise(7); wind.loop = true; wind.loopEnd = 6.6; windTone = ctx.createBiquadFilter(); windTone.type = 'bandpass'; windTone.frequency.value = 320; windTone.Q.value = 0.8; windLoud = gain(0.3); wind.connect(windTone).connect(windLoud); wind.start();
    drone = gain(0.05); for (const f of [55, 55.4, 82.4, 110.3]) { const o = ctx.createOscillator(), low = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; low.frequency.value = 210; o.connect(low).connect(drone); o.start(); }
    const o = ctx.createOscillator(); riser = { o, g: gain(0) }; o.type = 'triangle'; o.frequency.value = 110; o.connect(riser.g); o.start();
    window.oathSound_ = { ctx, out };
  }
  await ctx.resume(); out.gain.setTargetAtTime(on ? 0.8 : 0, now(), 0.25);
}
const ready = () => ctx?.state === 'running';
/** The wind follows the speed of the scroll, and the deep note follows the scene */
export function breathe(speed, depth, held) { if (!ready()) return; const t = now(); windLoud.gain.setTargetAtTime(0.22 + Math.min(1, speed) * 0.6, t, 0.2); windTone.frequency.setTargetAtTime(280 + Math.min(1, speed) * 700, t, 0.25); drone.gain.setTargetAtTime(0.035 + depth * 0.05, t, 0.6); riser.g.gain.setTargetAtTime(held * 0.16, t, 0.05); riser.o.frequency.setTargetAtTime(110 + held * 330, t, 0.05); }
/** Steel: several notes that do not fit together, as real metal has */
export function ring(pitch = 1, loud = 0.09, at = 0) { if (!ready()) return; [523, 1271, 2093, 3307, 4639].forEach((f, i) => tone(f * pitch * (1 + Math.random() * 0.004), loud / (i + 1), 2.6 / (1 + i * 0.7), { at })); }
export function pieces(apart) { for (let i = 0; i < 7; i++) ring(apart ? 0.8 + i * 0.09 : 1.4 - i * 0.07, 0.035, i * 0.055); }
export function hit() {
  if (!ready()) return; tone(95, 0.9, 1.7, { slide: 26 }); tone(48, 0.55, 2.6, { slide: 30, type: 'triangle' }); ring(0.5, 0.13, 0.01);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0); s.buffer = noise(2); f.frequency.setValueAtTime(3200, now()); f.frequency.exponentialRampToValueAtTime(90, now() + 1.6); g.gain.setValueAtTime(1.1, now()); g.gain.exponentialRampToValueAtTime(0.001, now() + 1.9); s.connect(f).connect(g); s.start(); s.stop(now() + 2);
}
export function oath() { if (!ready()) return; hit(); [110, 164.8, 220, 277.2, 329.6, 440].forEach((f, i) => tone(f, 0.12, 5.5, { attack: 0.5 + i * 0.12, type: i < 3 ? 'triangle' : 'sine' })); }
