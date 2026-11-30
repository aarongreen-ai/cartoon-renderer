// Story-specific props built from simple shapes, plus "rule effects" (float, grow/shrink, labels, glow, raining objects).
// Claude describes a new prop as parts; the renderer builds it in the same toy style. Unknown shapes are skipped, so a bad description can't break a render.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './world.js';

const M = (color, emissive) => new THREE.MeshStandardMaterial({ color: color || '#cccccc', roughness: 0.5, emissive: emissive ? (color || '#ffffff') : '#000000', emissiveIntensity: emissive ? 1.2 : 0 });
const SHAPES = {
  box: (s) => new RoundedBoxGeometry(s[0] || 1, s[1] || 1, s[2] || 1, 3, Math.min(s[0] || 1, s[1] || 1, s[2] || 1) * 0.1),
  sphere: (s) => new THREE.SphereGeometry(s[0] || 0.5, 24, 16),
  cyl: (s) => new THREE.CylinderGeometry(s[0] || 0.5, s[1] != null ? s[1] : s[0] || 0.5, s[2] || 1, 24),
  hex: (s) => new THREE.CylinderGeometry(s[0] || 0.5, s[0] || 0.5, s[1] || 1, 6),
  cone: (s) => new THREE.ConeGeometry(s[0] || 0.5, s[1] || 1, 24),
  torus: (s) => new THREE.TorusGeometry(s[0] || 0.5, s[1] || 0.15, 12, 32),
  dome: (s) => new THREE.SphereGeometry(s[0] || 0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
};
// spec: { parts: [{ shape, size:[..], pos:[x,y,z], rot:[x,y,z] (degrees), color, glow }], scale }
export function buildProp(spec) {
  const g = new THREE.Group();
  (spec.parts || []).slice(0, 40).forEach((p) => {
    const mk = SHAPES[p.shape]; if (!mk) return;
    const m = new THREE.Mesh(mk(p.size || []), M(p.color, p.glow)); m.castShadow = true; m.receiveShadow = true;
    const ps = p.pos || [0, 0, 0], r = p.rot || [0, 0, 0];
    m.position.set(ps[0], ps[1], ps[2]); m.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180);
    g.add(m);
  });
  if (spec.light) { const L = spec.light; const lp = L.pos || [0, 0, 0];
    if (L.type === 'spot') { const sp = new THREE.SpotLight(L.color || '#fff4d8', L.intensity || 60, L.distance || 40, L.angle || 0.42, 0.5, 1.4); sp.position.set(lp[0], lp[1], lp[2]); const tg = new THREE.Object3D(); const d = L.dir || [0, -1, 0]; tg.position.set(lp[0] + d[0] * 10, lp[1] + d[1] * 10, lp[2] + d[2] * 10); g.add(tg); sp.target = tg; g.add(sp); }
    else { const pl = new THREE.PointLight(L.color || '#ffb04a', L.intensity || 6, L.distance || 14, 1.6); pl.position.set(lp[0], lp[1], lp[2]); g.add(pl); } }
  if (spec.scale) g.scale.setScalar(spec.scale);
  return g;
}

// floating label above a character (number, word, emoji-free text)
const labelCache = {};
export function makeLabel(text, color) {
  const k = text + '|' + (color || '');
  if (!labelCache[k]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.font = '900 96px "Archivo Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 18; g.strokeStyle = '#111'; g.strokeText(text, 256, 84); g.fillStyle = color || '#ffe14a'; g.fillText(text, 256, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; labelCache[k] = t;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelCache[k], depthTest: false, transparent: true }));
  s.scale.set(2.6, 0.82, 1); s.renderOrder = 10; return s;
}

// objects raining down in an area, deterministic from t
export function makeRain(spec) {
  const g = new THREE.Group(); const r = rng(spec.seed || 1); const n = spec.count || 40;
  const proto = spec.prop ? spec.prop : { parts: [{ shape: 'box', size: [0.5, 0.5, 0.5], color: '#ffd23a' }] };
  const items = [];
  for (let i = 0; i < n; i++) { const o = buildProp(proto); o.userData = { x: (r() - 0.5) * (spec.w || 30), z: (r() - 0.5) * (spec.d || 30) + (spec.z || 0), off: r() * 10, spin: r() * 4 }; g.add(o); items.push(o); }
  g.userData.update = (t) => { const H = spec.h || 30, sp = spec.speed || 6; items.forEach((o) => { const u = o.userData; const y = H - ((t * sp + u.off * H / 10) % H); o.position.set(u.x, y, u.z); o.rotation.set(t * u.spin, t * u.spin * 0.7, 0); }); };
  return g;
}

let _halo = null;
function haloTex() { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); _halo = new THREE.CanvasTexture(c); return _halo; }
// rule effects on an avatar: { float: height, scale: 0.3..3, glow: color, label: text }
export function applyEffects(a, fx, t) {
  const u = a.userData;
  const s0 = u.p.scale || 1;
  a.scale.setScalar(s0 * (fx.scale || 1));
  u.body.position.y += (fx.float || 0) + (fx.float ? Math.sin(t * 2 + (u.p.seed || 0)) * 0.25 : 0);
  if (fx.glow) {
    if (!u.glowSet) { // remember materials once, add a soft halo and a light in front
      u.glowSet = []; a.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) [].concat(o.material).forEach((m) => { if (!m.userData.e0) { m.userData.e0 = m.emissive.clone(); m.userData.i0 = m.emissiveIntensity; } u.glowSet.push(m); }); });
      u.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); u.halo.scale.set(7.5, 9, 1); u.halo.position.set(0, 2.9, -0.6); u.halo.renderOrder = -1; a.add(u.halo);
      if (u.crowd) u.glow = { intensity: 0, color: { set() {} } }; // no extra lights for crowds (each light slows every pixel)
      else { u.glow = new THREE.PointLight('#ffffff', 0, 12, 1.6); u.glow.position.set(0, 3.6, 2.4); a.add(u.glow); }
    }
    const k = 0.85 + Math.sin(t * 5 + (u.p.seed || 0)) * 0.15;
    u.glowSet.forEach((m) => { m.emissive.set(fx.glow); m.emissiveIntensity = (u.crowd ? 0.06 : 0.1) * k; });
    u.halo.material.color.set(fx.glow); u.halo.material.opacity = (u.crowd ? 0.22 : 0.5) * k; u.halo.visible = true;
    u.glow.color.set(fx.glow); u.glow.intensity = (u.crowd ? 0 : 9) * k;
  } else if (u.glowSet) { u.glowSet.forEach((m) => { m.emissive.copy(m.userData.e0); m.emissiveIntensity = m.userData.i0; }); u.halo.visible = false; u.glow.intensity = 0; }
  if (fx.label) { if (!u.label || u.labelText !== fx.label) { if (u.label) a.remove(u.label); u.label = makeLabel(fx.label, fx.labelColor); u.labelText = fx.label; a.add(u.label); } u.label.position.set(0, 6.3 + (fx.float || 0), 0); u.label.visible = true; } else if (u.label) u.label.visible = false;
}

// Ready-made props (same toy style). Each is a function of opts and returns a parts spec. Sizes are in avatar units: a person is about 5 tall.
const B = (size, pos, color, rot, glow) => ({ shape: 'box', size, pos, color, rot, glow });
const C = (r1, r2, h, pos, color, rot, glow) => ({ shape: 'cyl', size: [r1, r2, h], pos, color, rot, glow });
const S = (r, pos, color, glow) => ({ shape: 'sphere', size: [r], pos, color, glow });
const legs4 = (w, d, h, c, t) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => B([t || 0.3, h, t || 0.3], [a * (w / 2 - 0.3), h / 2, b * (d / 2 - 0.3)], c));
export const PROPS = {
  // ---- horror
  flashlight: (o) => ({ parts: [C(0.16, 0.16, 1.0, [0, 0, 0], '#2b2f36'), C(0.26, 0.17, 0.32, [0, -0.62, 0], '#3a3f47'), C(0.22, 0.22, 0.04, [0, -0.79, 0], '#fff4c8', null, true)], light: { type: 'spot', pos: [0, -0.85, 0], dir: [0, -1, 0], intensity: 90, distance: 45, angle: 0.38 } }),
  candle: (o) => ({ parts: [C(0.22, 0.22, 1.0, [0, 0.5, 0], '#f2ead8'), { shape: 'cone', size: [0.1, 0.32], pos: [0, 1.18, 0], color: '#ffb84a', glow: true }], light: { type: 'point', pos: [0, 1.4, 0], intensity: 5, distance: 12, color: '#ffae4a' } }),
  lantern: (o) => ({ parts: [C(0.45, 0.5, 0.18, [0, 0, 0], '#2b2f36'), C(0.36, 0.36, 0.8, [0, 0.5, 0], '#ffc864', null, true), C(0.45, 0.4, 0.16, [0, 0.98, 0], '#2b2f36'), { shape: 'torus', size: [0.25, 0.04], pos: [0, 1.25, 0], color: '#2b2f36' }], light: { type: 'point', pos: [0, 0.5, 0], intensity: 8, distance: 16, color: '#ffb85a' } }),
  eyes_in_dark: (o) => ({ parts: [[-0.45, 0], [0.45, 0]].map(([x]) => ({ shape: 'sphere', size: [0.17], pos: [x, 0, 0], color: o.color || '#f4f4e8', glow: true })) }),
  footprints: (o) => ({ parts: [0, 1, 2, 3, 4, 5].map((i) => B([0.5, 0.03, 0.9], [i % 2 ? 0.45 : -0.45, 0.02, -i * 1.6], o.color || '#3a2e24')) }),
  handprint: (o) => ({ parts: [B([0.7, 0.8, 0.03], [0, 0, 0], o.color || '#3a2e24'), ...[-0.27, -0.09, 0.09, 0.27].map((x) => B([0.13, 0.5, 0.03], [x, 0.62, 0], o.color || '#3a2e24')), B([0.13, 0.42, 0.03], [-0.48, 0.15, 0], o.color || '#3a2e24', [0, 0, 40])] }),
  old_key: (o) => ({ parts: [{ shape: 'torus', size: [0.22, 0.06], pos: [0, 0.35, 0], color: '#b8913a' }, C(0.05, 0.05, 0.8, [0, -0.1, 0], '#b8913a'), B([0.2, 0.08, 0.06], [0.1, -0.4, 0], '#b8913a'), B([0.14, 0.08, 0.06], [0.08, -0.25, 0], '#b8913a')] }),
  note: (o) => ({ parts: [B([0.9, 1.2, 0.02], [0, 0, 0], '#f4ecd0', [0, 0, -6]), ...[0.3, 0.12, -0.06, -0.24].map((y) => B([0.6, 0.05, 0.03], [0, y, 0.01], '#3a3a44'))] }),
  creepy_doll: (o) => ({ parts: [C(0.42, 0.55, 0.9, [0, 0.45, 0], o.color || '#7a2a3a'), { shape: 'sphere', size: [0.42], pos: [0, 1.25, 0], color: '#f4ebe4' }, { shape: 'sphere', size: [0.08], pos: [-0.15, 1.3, 0.37], color: '#0a0a0a' }, { shape: 'sphere', size: [0.08], pos: [0.15, 1.3, 0.37], color: '#0a0a0a' }, { shape: 'dome', size: [0.45], pos: [0, 1.32, -0.04], color: '#4a2a16' }] }),
  radio: (o) => ({ parts: [B([1.6, 1.0, 0.6], [0, 0.5, 0], '#6a4a34'), C(0.32, 0.32, 0.05, [-0.4, 0.5, 0.31], '#2b2f36', [90, 0, 0]), B([0.6, 0.3, 0.04], [0.4, 0.62, 0.31], '#f2c86a', null, true), C(0.03, 0.03, 1.2, [0.6, 1.5, 0], '#9aa1ab', [0, 0, -20])] }),
  music_box: (o) => ({ parts: [B([1.0, 0.6, 0.7], [0, 0.3, 0], '#8a4a6a'), B([1.04, 0.1, 0.74], [0, 0.65, -0.3], '#6a3450', [-60, 0, 0]), { shape: 'cyl', size: [0.06, 0.06, 0.4], pos: [0, 0.8, 0], color: '#f2c230' }, { shape: 'cone', size: [0.15, 0.4], pos: [0, 1.15, 0], color: '#ff9ad6' }] }),
  candle_group: (o) => ({ parts: [[-0.6, 0, 1.1], [0, 0.3, 0.8], [0.55, -0.1, 1.3], [0.2, -0.5, 0.6]].flatMap(([x, z, h]) => [C(0.18, 0.18, h, [x, h / 2, z], '#f2ead8'), { shape: 'cone', size: [0.08, 0.26], pos: [x, h + 0.15, z], color: '#ffb84a', glow: true }]), light: { type: 'point', pos: [0, 1.6, 0], intensity: 9, distance: 16, color: '#ffae4a' } }),
  tv_static: (o) => ({ parts: [B([3, 2.2, 1.6], [0, 1.1, 0], '#3a3a40'), B([2.5, 1.7, 0.05], [0, 1.15, 0.81], '#d8dce4', null, true), C(0.05, 0.05, 1.0, [-0.6, 2.6, 0], '#9aa1ab', [0, 0, 25]), C(0.05, 0.05, 1.0, [0.6, 2.6, 0], '#9aa1ab', [0, 0, -25])], light: { type: 'point', pos: [0, 1.2, 2], intensity: 5, distance: 14, color: '#c8d4ff' } }),
  caution_tape: (o) => ({ parts: [B([8, 0.35, 0.03], [0, 0, 0], '#f2d12a', [0, 0, 8]), B([8, 0.35, 0.03], [0, -0.5, 0.02], '#f2d12a', [0, 0, -10])] }),
  missing_poster: (o) => ({ parts: [B([1.6, 2.1, 0.03], [0, 0, 0], '#f4f0e4'), B([1.2, 0.3, 0.04], [0, 0.75, 0.01], '#c0392b'), B([0.9, 0.9, 0.04], [0, 0.1, 0.01], '#8a8f9a'), B([1.2, 0.08, 0.04], [0, -0.55, 0.01], '#3a3a44'), B([1.0, 0.08, 0.04], [0, -0.75, 0.01], '#3a3a44')] }),
  mailbox: (o) => ({ parts: [B([0.4, 3.2, 0.4], [0, 1.6, 0], '#4a4f63'), B([1.6, 1.1, 2.4], [0, 3.6, 0], o.color || '#2f5fc4'), C(0.8, 0.8, 2.4, [0, 4.15, 0], o.color || '#2f5fc4', [90, 0, 0]), B([0.1, 0.8, 0.5], [0.85, 4.4, 0.6], '#e8473c')] }),
  bush: (o) => ({ parts: [S(1.6, [0, 1.1, 0], o.color || '#4fae47'), S(1.2, [1.3, 0.9, 0.2], o.color || '#5cbf52'), S(1.1, [-1.2, 0.8, 0.3], o.color || '#46a043')] }),
  fence: (o) => ({ parts: [...Array.from({ length: 7 }, (_, i) => B([0.5, 2.6, 0.3], [-6 + i * 2, 1.3, 0], o.color || '#ffffff')), B([13, 0.4, 0.2], [0, 1.9, 0.2], o.color || '#ffffff'), B([13, 0.4, 0.2], [0, 0.9, 0.2], o.color || '#ffffff')] }),
  sofa: (o) => { const c = o.color || '#d86a5a'; return { parts: [B([9, 1.6, 3.4], [0, 1.2, 0], c), B([9, 3, 1], [0, 2.5, -1.4], c), B([1, 2.4, 3.4], [-4.5, 1.8, 0], c), B([1, 2.4, 3.4], [4.5, 1.8, 0], c), B([3.8, 0.6, 2.6], [-2, 2.2, 0.3], '#f2e6d8'), B([3.8, 0.6, 2.6], [2, 2.2, 0.3], '#f2e6d8')] }; },
  lamp_floor: (o) => ({ parts: [C(0.8, 0.8, 0.2, [0, 0.1, 0], '#3a3a3a'), C(0.1, 0.1, 6, [0, 3, 0], '#3a3a3a'), C(0.7, 1.3, 1.5, [0, 6.6, 0], '#fff1c4', null, !!o.on)] }),
  plant: (o) => ({ parts: [C(0.9, 0.7, 1.6, [0, 0.8, 0], o.color || '#d0703c'), S(1.2, [0, 2.6, 0], '#3fa84a'), S(0.9, [0.6, 3.3, 0.2], '#4fb84a'), S(0.8, [-0.6, 3.4, -0.1], '#5cc24f')] }),
  rug: (o) => ({ parts: [C(5, 5, 0.1, [0, 0, 0], o.color || '#e7b04a'), C(3.6, 3.6, 0.12, [0, 0.01, 0], o.color2 || '#d9534f')] }),
  frame: (o) => ({ parts: [B([3, 2.2, 0.2], [0, 0, 0], '#6b4226'), B([2.5, 1.7, 0.1], [0, 0, 0.1], o.color || '#9bd1f2')] }),
  tv: (o) => ({ parts: [B([3, 2.4, 2], [0, 1.2, 0], '#8a5a34'), B([5.4, 3.2, 0.3], [0, 4.2, 0], '#1d1d22'), B([5, 2.8, 0.1], [0, 4.2, 0.17], o.on ? '#6fb8ff' : '#2a2f3a', null, !!o.on)] }),
  fridge: (o) => ({ parts: [B([3.4, 7.6, 3], [0, 3.8, 0], o.color || '#f4f6f8'), B([3.3, 0.08, 0.1], [0, 5.2, 1.52], '#b7bcc4'), B([0.2, 1.4, 0.3], [1.3, 6.2, 1.6], '#9aa1ab'), B([0.2, 1.4, 0.3], [1.3, 4.2, 1.6], '#9aa1ab')] }),
  table: (o) => ({ parts: [B([6, 0.4, 4], [0, 3, 0], o.color || '#b8834f'), ...legs4(6, 4, 2.8, o.color || '#9a6a3c')] }),
  chair: (o) => ({ parts: [B([2.2, 0.3, 2.2], [0, 2, 0], o.color || '#c98f5b'), B([2.2, 2.6, 0.3], [0, 3.3, -1], o.color || '#c98f5b'), ...legs4(2.2, 2.2, 1.9, '#8a5a34', 0.22)] }),
  bed: (o) => ({ parts: [B([6, 1.6, 9], [0, 0.8, 0], '#8a5a34'), B([5.8, 0.8, 8.8], [0, 2, 0], '#ffffff'), B([5.9, 0.4, 5.8], [0, 2.5, 1.5], o.color || '#5a7fc4'), B([3.2, 0.7, 1.6], [0, 2.7, -3.4], '#f2f2f2'), B([6, 4, 0.5], [0, 2, -4.6], '#8a5a34')] }),
  desk: (o) => ({ parts: [B([6, 0.4, 3], [0, 3, 0], o.color || '#c9a06a'), B([2.2, 2.8, 2.8], [-1.8, 1.4, 0], o.color || '#b68e5c'), B([0.3, 2.8, 2.8], [2.8, 1.4, 0], o.color || '#b68e5c')] }),
  desk_school: (o) => ({ parts: [B([3.4, 0.3, 2.4], [0, 2.6, 0], '#d9b27a'), C(0.12, 0.12, 2.5, [0, 1.3, 0], '#6a6f7a'), B([2.2, 0.25, 2], [0, 1.7, 2.4], '#3f7ad8'), B([2.2, 1.8, 0.25], [0, 2.7, 3.3], '#3f7ad8'), C(0.12, 0.12, 1.6, [0, 0.8, 2.4], '#6a6f7a')] }),
  clock: (o) => ({ parts: [C(1.1, 1.1, 0.25, [0, 0, 0], '#ffffff', [90, 0, 0]), { shape: 'torus', size: [1.1, 0.12], pos: [0, 0, 0.05], color: '#2a2a2a' }, B([0.1, 0.8, 0.05], [0, 0.35, 0.2], '#111'), B([0.6, 0.1, 0.05], [0.25, 0, 0.2], '#111')] }),
  shelf: (o) => { const items = []; const cols = ['#e8473c', '#f2c230', '#3f6fd8', '#43b06a', '#ff8ad6', '#ff9a3c']; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) items.push(B([1.1, 1.3, 1.2], [-2.4 + i * 1.6, 1.4 + r * 2.2, 0.2], cols[(r * 4 + i + (o.seed || 0)) % 6])); return { parts: [B([7, 7, 2], [0, 3.5, -0.6], '#efe7da'), B([7, 0.2, 2.2], [0, 0.7, 0], '#d8cfbf'), B([7, 0.2, 2.2], [0, 2.9, 0], '#d8cfbf'), B([7, 0.2, 2.2], [0, 5.1, 0], '#d8cfbf'), ...items] }; },
  counter: (o) => ({ parts: [B([10, 3.2, 3], [0, 1.6, 0], o.color || '#c0392b'), B([10.4, 0.3, 3.4], [0, 3.35, 0], '#f2efe8'), B([2, 1.4, 1.6], [3, 4.2, 0], '#3a3a44'), B([1.8, 1, 0.1], [3, 4.4, 0.82], '#7fe0a0', null, true)] }),
  bench: (o) => ({ parts: [B([7, 0.3, 2], [0, 1.9, 0], o.color || '#b8834f'), B([7, 1.6, 0.3], [0, 3, -0.9], o.color || '#b8834f'), ...legs4(7, 2, 1.8, '#3a3a3a', 0.25)] }),
  slide: (o) => ({ parts: [B([3, 6, 3], [0, 3, -3], o.color || '#e8473c'), B([2.6, 0.3, 9], [0, 3.1, 2.6], '#f2c230', [-35, 0, 0]), B([0.3, 6, 0.3], [-1.3, 3, -1.6], '#3f6fd8'), B([0.3, 6, 0.3], [1.3, 3, -1.6], '#3f6fd8')] }),
  swing: (o) => ({ parts: [C(0.2, 0.2, 9, [-4, 4.2, 0], '#3f6fd8', [0, 0, 8]), C(0.2, 0.2, 9, [4, 4.2, 0], '#3f6fd8', [0, 0, -8]), C(0.2, 0.2, 8.6, [0, 8.4, 0], '#3f6fd8', [0, 0, 90]), B([2, 0.25, 1], [-1.5, 2, 0], '#e8473c'), C(0.04, 0.04, 6.2, [-2.3, 5.2, 0], '#555'), C(0.04, 0.04, 6.2, [-0.7, 5.2, 0], '#555'), B([2, 0.25, 1], [2, 2, 0], '#43b06a'), C(0.04, 0.04, 6.2, [1.2, 5.2, 0], '#555'), C(0.04, 0.04, 6.2, [2.8, 5.2, 0], '#555')] }),
  stall: (o) => { const c = o.color || '#e8473c'; return { parts: [B([8, 3, 3.5], [0, 1.5, 0], '#f2efe8'), B([8.4, 0.3, 4], [0, 3.15, 0], '#c9a06a'), C(0.15, 0.15, 4, [-3.9, 5.2, 1.6], '#ffffff'), C(0.15, 0.15, 4, [3.9, 5.2, 1.6], '#ffffff'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => B([1.05, 0.3, 4.6], [-3.68 + i * 1.05, 7.3, 0.2], i % 2 ? '#ffffff' : c, [14, 0, 0]))] }; },
  balloons: (o) => ({ parts: ['#ff5a5a', '#ffd34a', '#5ab4ff', '#7cdc6a', '#ff8ad6'].flatMap((col, i) => { const x = (i - 2) * 0.9, y = 7 + (i % 2) * 0.8; return [{ shape: 'sphere', size: [0.8], pos: [x, y, 0], color: col }, C(0.02, 0.02, y - 1, [x * 0.5, (y - 0.8) / 2 + 0.6, 0], '#ffffff', [0, 0, -x * 4])]; }) }),
  ferris: (o) => { const parts = [C(0.5, 0.5, 2, [0, 14, 0], '#888', [90, 0, 0]), { shape: 'torus', size: [11, 0.35], pos: [0, 14, 0.6], color: '#ffffff' }, { shape: 'torus', size: [11, 0.35], pos: [0, 14, -0.6], color: '#ffffff' }, B([0.6, 15, 0.6], [-3.5, 7, 0.8], '#9aa1ab', [0, 0, -14]), B([0.6, 15, 0.6], [3.5, 7, 0.8], '#9aa1ab', [0, 0, 14])]; const cols = ['#ff5a5a', '#ffd34a', '#5ab4ff', '#7cdc6a', '#ff8ad6', '#a46bff', '#ff9a3c', '#43b06a']; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; parts.push(B([0.25, 11, 0.25], [Math.cos(a) * 5.5, 14 + Math.sin(a) * 5.5, 0], '#ffffff', [0, 0, a * 180 / Math.PI + 90])); parts.push(B([2, 1.8, 2], [Math.cos(a) * 11, 14 + Math.sin(a) * 11 - 1.2, 0], cols[i])); } return { parts }; },
  // story objects that come up a lot
  trophy: (o) => ({ parts: [B([1.4, 0.5, 1.4], [0, 0.25, 0], '#5a3b22'), C(0.15, 0.15, 0.8, [0, 0.9, 0], '#f2c230'), C(0.8, 0.35, 1.2, [0, 1.9, 0], '#f2c230'), { shape: 'torus', size: [0.4, 0.09], pos: [-0.85, 2, 0], rot: [0, 0, 90], color: '#f2c230' }, { shape: 'torus', size: [0.4, 0.09], pos: [0.85, 2, 0], rot: [0, 0, 90], color: '#f2c230' }] }),
  cake: (o) => ({ parts: [C(1.6, 1.6, 1.2, [0, 0.6, 0], '#ffd7e6'), C(1.1, 1.1, 0.9, [0, 1.65, 0], '#ffffff'), C(0.08, 0.08, 0.6, [0, 2.4, 0], '#5ab4ff'), S(0.12, [0, 2.8, 0], '#ffd34a', true)] }),
  phone: (o) => ({ parts: [B([0.55, 1, 0.1], [0, 0, 0], '#1d1d22'), B([0.48, 0.88, 0.02], [0, 0, 0.06], '#6fb8ff', null, true)] }),
  money: (o) => ({ parts: [B([1.2, 0.08, 0.6], [0, 0, 0], '#6fcf6a'), B([0.3, 0.09, 0.3], [0, 0, 0], '#3e9a43')] }),
  coin: (o) => ({ parts: [C(0.5, 0.5, 0.12, [0, 0, 0], '#f2c230', [90, 0, 0])] }),
  burger: (o) => ({ parts: [{ shape: 'dome', size: [0.8], pos: [0, 0.55, 0], color: '#d9963f' }, C(0.82, 0.82, 0.25, [0, 0.4, 0], '#6b3a1f'), C(0.86, 0.86, 0.08, [0, 0.27, 0], '#5cc24f'), C(0.8, 0.8, 0.25, [0, 0.12, 0], '#d9963f')] }),
  box: (o) => ({ parts: [B([2, 2, 2], [0, 1, 0], o.color || '#c9935a'), B([2.05, 0.3, 0.6], [0, 2, 0], '#e9c48f')] }),
  gift: (o) => ({ parts: [B([2, 2, 2], [0, 1, 0], o.color || '#e8473c'), B([2.05, 2.05, 0.4], [0, 1, 0], '#ffd34a'), B([0.4, 2.05, 2.05], [0, 1, 0], '#ffd34a'), { shape: 'torus', size: [0.4, 0.12], pos: [0, 2.2, 0], color: '#ffd34a' }] }),
  sign: (o) => ({ parts: [C(0.15, 0.15, 5, [0, 2.5, 0], '#8a5a34'), B([4, 2, 0.3], [0, 5, 0], o.color || '#ffffff')] }),
  ball: (o) => ({ parts: [S(o.r || 0.7, [0, o.r || 0.7, 0], o.color || '#ff7a2b')] }),
  bucket: (o) => ({ parts: [C(0.9, 0.7, 1.4, [0, 0.7, 0], o.color || '#9aa1ab'), { shape: 'torus', size: [0.85, 0.05], pos: [0, 1.6, 0], rot: [90, 0, 0], color: '#555' }] }),
  megaphone: (o) => ({ parts: [{ shape: 'cone', size: [0.6, 1.6], pos: [0, 0, 0], rot: [0, 0, 90], color: '#e8473c' }, C(0.15, 0.15, 0.6, [0.5, -0.4, 0], '#222')] }),
  podium: (o) => ({ parts: [B([3, 4, 2], [0, 2, 0], o.color || '#5a3b22'), B([3.4, 0.3, 2.4], [0, 4.1, 0], '#3e2716'), C(0.05, 0.05, 1.2, [0, 4.8, 0.4], '#222', [30, 0, 0]), S(0.18, [0, 5.3, 0.7], '#222')] }),
  bed_kid: (o) => PROPS.bed(o),
  // food and drink (hand-sized; hold them or set them on a table)
  pizza: (o) => ({ parts: [C(1.2, 1.2, 0.12, [0, 0.06, 0], '#e0a050'), C(1.05, 1.05, 0.06, [0, 0.14, 0], '#e8473c'), ...[[0.4, 0.3], [-0.35, 0.45], [-0.2, -0.4], [0.45, -0.35], [0, 0]].map(([x, z]) => C(0.14, 0.14, 0.05, [x, 0.19, z], '#b8352c')), ...[[0.15, 0.5], [-0.5, 0], [0.55, 0.05]].map(([x, z]) => S(0.08, [x, 0.2, z], '#3f8f3a'))] }),
  pizza_slice: (o) => ({ parts: [{ shape: 'cone', size: [0.5, 1.4], pos: [0, 0, 0], rot: [90, 0, 0], color: '#f2c86a' }, C(0.08, 0.08, 0.04, [0.08, 0.07, 0.1], '#b8352c'), C(0.07, 0.07, 0.04, [-0.1, 0.07, -0.2], '#b8352c')] }),
  hotdog: (o) => ({ parts: [C(0.22, 0.22, 1.5, [0, 0, 0], '#e8b86a', [0, 0, 90]), C(0.13, 0.13, 1.7, [0, 0.14, 0], '#b8452c', [0, 0, 90]), B([1.2, 0.04, 0.08], [0, 0.26, 0], '#f2c230')] }),
  taco: (o) => ({ parts: [{ shape: 'torus', size: [0.5, 0.12], pos: [0, 0, 0], rot: [0, 0, 0], color: '#f2c86a' }, S(0.3, [0, 0.15, 0], '#43b06a'), S(0.22, [0.2, 0.2, 0], '#8a4a2e')] }),
  donut: (o) => ({ parts: [{ shape: 'torus', size: [0.38, 0.18], pos: [0, 0, 0], rot: [90, 0, 0], color: '#d9a066' }, { shape: 'torus', size: [0.38, 0.13], pos: [0, 0.06, 0], rot: [90, 0, 0], color: o.color || '#ff8ad6' }] }),
  icecream: (o) => ({ parts: [{ shape: 'cone', size: [0.32, 1.0], pos: [0, -0.4, 0], rot: [180, 0, 0], color: '#e0a050' }, S(0.36, [0, 0.2, 0], o.color || '#ffd7e6'), S(0.3, [0, 0.62, 0], '#a8714a')] }),
  sandwich: (o) => ({ parts: [B([1, 0.18, 0.9], [0, 0, 0], '#f2d49a'), B([1.05, 0.1, 0.95], [0, 0.13, 0], '#43b06a'), B([1, 0.12, 0.9], [0, 0.23, 0], '#e8473c'), B([1, 0.18, 0.9], [0, 0.37, 0], '#f2d49a')] }),
  apple: (o) => ({ parts: [S(0.32, [0, 0, 0], o.color || '#e8473c'), C(0.03, 0.03, 0.2, [0, 0.36, 0], '#5a3b22'), { shape: 'cone', size: [0.08, 0.2], pos: [0.1, 0.38, 0], rot: [0, 0, -60], color: '#43b06a' }] }),
  banana: (o) => ({ parts: [{ shape: 'torus', size: [0.6, 0.12], pos: [0, 0, 0], rot: [0, 0, 0], color: '#f2d23a' }] }),
  bowl: (o) => ({ parts: [{ shape: 'dome', size: [0.7], pos: [0, 0.7, 0], rot: [180, 0, 0], color: o.color || '#ffffff' }, C(0.6, 0.6, 0.06, [0, 0.66, 0], o.food || '#e0b060')] }),
  plate: (o) => ({ parts: [C(0.9, 0.7, 0.1, [0, 0.05, 0], '#ffffff'), ...(o.food ? [S(0.35, [0, 0.25, 0], o.food)] : [])] }),
  mug: (o) => ({ parts: [C(0.3, 0.28, 0.6, [0, 0.3, 0], o.color || '#ffffff'), { shape: 'torus', size: [0.18, 0.05], pos: [0.33, 0.32, 0], color: o.color || '#ffffff' }, C(0.26, 0.26, 0.02, [0, 0.58, 0], '#5a3b22')] }),
  soda: (o) => ({ parts: [C(0.22, 0.22, 0.75, [0, 0, 0], o.color || '#e8473c'), C(0.2, 0.2, 0.05, [0, 0.4, 0], '#c8ccd2')] }),
  bottle: (o) => ({ parts: [C(0.2, 0.24, 0.9, [0, 0, 0], o.color || '#43b06a'), C(0.09, 0.12, 0.35, [0, 0.6, 0], o.color || '#43b06a'), C(0.1, 0.1, 0.1, [0, 0.8, 0], '#e8e4d8')] }),
  beans: (o) => ({ parts: [C(0.3, 0.3, 0.7, [0, 0, 0], '#c8ccd2'), C(0.31, 0.31, 0.45, [0, 0, 0], '#b8452c')] }),
  popcorn: (o) => ({ parts: [C(0.42, 0.3, 0.9, [0, 0, 0], '#e8473c'), ...Array.from({ length: 7 }, (_, i) => S(0.13, [Math.sin(i) * 0.25, 0.5 + (i % 3) * 0.06, Math.cos(i * 1.7) * 0.25], '#fff6d8'))] }),
  // things people carry or use
  book: (o) => ({ parts: [B([0.8, 1.1, 0.25], [0, 0, 0], o.color || '#3f6fd8'), B([0.72, 1.02, 0.2], [0.05, 0, 0], '#f4f0e6')] }),
  laptop: (o) => ({ parts: [B([1.8, 0.08, 1.2], [0, 0, 0], '#9aa1ab'), B([1.8, 1.2, 0.06], [0, 0.6, -0.6], '#2b2f36', [-15, 0, 0]), B([1.6, 1.0, 0.02], [0, 0.6, -0.56], '#6fb8ff', [-15, 0, 0], true)] }),
  bag: (o) => ({ parts: [B([1.0, 1.2, 0.6], [0, -0.3, 0], o.color || '#c9935a'), { shape: 'torus', size: [0.3, 0.05], pos: [0, 0.4, 0], color: o.color || '#c9935a' }] }),
  trashbag: (o) => ({ parts: [S(0.8, [0, 0.7, 0], '#22252a'), { shape: 'cone', size: [0.2, 0.4], pos: [0, 1.6, 0], color: '#22252a' }] }),
  umbrella: (o) => ({ parts: [C(0.04, 0.04, 2.2, [0, 0.6, 0], '#2b2f36'), { shape: 'dome', size: [1.4], pos: [0, 1.6, 0], color: o.color || '#e8473c' }] }),
  guitar: (o) => ({ parts: [S(0.55, [0, -0.5, 0], '#c9693a'), S(0.42, [0, 0.1, 0], '#c9693a'), B([0.18, 1.4, 0.1], [0, 1.0, 0], '#5a3b22'), C(0.15, 0.15, 0.06, [0, -0.3, 0.3], '#22252a', [90, 0, 0])] }),
  broom: (o) => ({ parts: [C(0.05, 0.05, 3.2, [0, 0.8, 0], '#b8834f'), { shape: 'cone', size: [0.45, 0.9], pos: [0, -1.1, 0], color: '#e0c070' }] }),
  toolbox: (o) => ({ parts: [B([1.4, 0.7, 0.6], [0, 0, 0], '#e8473c'), B([0.8, 0.1, 0.1], [0, 0.45, 0], '#2b2f36')] }),
  suitcase: (o) => ({ parts: [B([1.4, 1.8, 0.6], [0, -0.6, 0], o.color || '#3f6fd8'), B([0.5, 0.1, 0.12], [0, 0.35, 0], '#2b2f36')] }),
  flowers_bunch: (o) => ({ parts: [C(0.05, 0.05, 1.0, [0, 0, 0], '#3f9a3c'), ...['#ff6b8a', '#ffd34a', '#ffffff', '#b07cff', '#ff9a3c'].map((c, i) => S(0.18, [Math.sin(i * 1.3) * 0.22, 0.6 + (i % 2) * 0.1, Math.cos(i * 1.3) * 0.22], c))] }),
  sign_held: (o) => ({ parts: [C(0.05, 0.05, 2.4, [0, 0.4, 0], '#b8834f'), B([2.2, 1.3, 0.08], [0, 1.9, 0], o.color || '#ffffff')] }),
  toilet_paper: (o) => ({ parts: [C(0.35, 0.35, 0.5, [0, 0, 0], '#ffffff', [90, 0, 0]), C(0.12, 0.12, 0.52, [0, 0, 0], '#c9935a', [90, 0, 0])] }),
  cash_stack: (o) => ({ parts: [B([1.2, 0.4, 0.6], [0, 0, 0], '#6fcf6a'), B([0.3, 0.42, 0.62], [0, 0, 0], '#3e9a43')] }),
  crown: (o) => ({ parts: [C(0.6, 0.6, 0.4, [0, 0, 0], '#f2c230'), ...[0, 1, 2, 3, 4].map((i) => ({ shape: 'cone', size: [0.14, 0.4], pos: [Math.sin(i * 1.256) * 0.55, 0.38, Math.cos(i * 1.256) * 0.55], color: '#f2c230' }))] }),
  grill: (o) => ({ parts: [{ shape: 'dome', size: [1.4], pos: [0, 2.6, 0], rot: [180, 0, 0], color: '#2b2f36' }, C(1.4, 1.4, 0.1, [0, 2.62, 0], '#55595f'), ...[[-0.8, -0.8], [0.8, -0.8], [0, 0.9]].map(([x, z]) => C(0.07, 0.07, 2.6, [x, 1.3, z], '#2b2f36')), S(0.25, [0.3, 2.75, 0.2], '#8a3a22'), S(0.25, [-0.4, 2.75, -0.2], '#8a3a22')] }),
  bbq_food: (o) => ({ parts: [C(0.3, 0.3, 0.12, [0, 0, 0], '#6b3a1f'), C(0.3, 0.3, 0.12, [0.7, 0, 0.2], '#6b3a1f')] }),
  car_toy: (o) => ({ parts: [B([1.2, 0.4, 0.6], [0, 0.3, 0], o.color || '#e8473c'), B([0.6, 0.3, 0.55], [0, 0.6, 0], o.color || '#e8473c')] }),
  dog: (o) => { const c = o.color || '#c9935a'; return { parts: [B([1.6, 0.9, 0.8], [0, 1.0, 0], c), B([0.8, 0.8, 0.8], [1.0, 1.5, 0], c), B([0.4, 0.3, 0.5], [1.5, 1.35, 0], shadeHex(c)), B([0.2, 0.5, 0.15], [0.9, 2.0, 0.3], shadeHex(c)), B([0.2, 0.5, 0.15], [0.9, 2.0, -0.3], shadeHex(c)), ...[[-0.6, -0.3], [-0.6, 0.3], [0.6, -0.3], [0.6, 0.3]].map(([x, z]) => B([0.25, 0.6, 0.25], [x, 0.3, z], c)), C(0.08, 0.05, 0.7, [-0.95, 1.5, 0], c, [0, 0, 40]), S(0.08, [1.42, 1.65, 0.25], '#111'), S(0.08, [1.42, 1.65, -0.25], '#111')] }; },
  cat: (o) => { const c = o.color || '#f29a3c'; return { parts: [B([1.3, 0.7, 0.6], [0, 0.75, 0], c), B([0.7, 0.65, 0.65], [0.85, 1.2, 0], c), { shape: 'cone', size: [0.14, 0.35], pos: [0.7, 1.65, 0.2], color: c }, { shape: 'cone', size: [0.14, 0.35], pos: [1.0, 1.65, -0.2], color: c }, ...[[-0.45, -0.2], [-0.45, 0.2], [0.45, -0.2], [0.45, 0.2]].map(([x, z]) => B([0.18, 0.45, 0.18], [x, 0.22, z], c)), C(0.06, 0.05, 1.0, [-0.85, 1.3, 0], c, [0, 0, 30]), S(0.07, [1.2, 1.3, 0.2], '#111'), S(0.07, [1.2, 1.3, -0.2], '#111')] }; },
  stinkcloud: (o) => ({ parts: [S(0.9, [0, 0, 0], o.color || '#9bd65a'), S(0.7, [0.8, 0.2, 0.1], o.color || '#9bd65a'), S(0.6, [-0.7, 0.1, 0.2], o.color || '#9bd65a'), S(0.5, [0.2, 0.6, 0], o.color || '#b6e07a')] }),
};
function shadeHex(h) { const n = parseInt(h.slice(1), 16); const f = (v) => Math.max(0, Math.round(v * 0.75)); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
export const PROP_NAMES = Object.keys(PROPS);
