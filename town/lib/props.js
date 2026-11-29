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

// rule effects on an avatar: { float: height, scale: 0.3..3, glow: color, label: text }
export function applyEffects(a, fx, t) {
  const u = a.userData;
  const s0 = u.p.scale || 1;
  a.scale.setScalar(s0 * (fx.scale || 1));
  u.body.position.y += (fx.float || 0) + (fx.float ? Math.sin(t * 2 + (u.p.seed || 0)) * 0.25 : 0);
  if (fx.glow) { if (!u.glow) { u.glow = new THREE.PointLight(fx.glow, 6, 8, 2); u.glow.position.y = 3; a.add(u.glow); } u.glow.color.set(fx.glow); u.glow.intensity = 5 + Math.sin(t * 6) * 1.5; } else if (u.glow) u.glow.intensity = 0;
  if (fx.label) { if (!u.label || u.labelText !== fx.label) { if (u.label) a.remove(u.label); u.label = makeLabel(fx.label, fx.labelColor); u.labelText = fx.label; a.add(u.label); } u.label.position.set(0, 6.3 + (fx.float || 0), 0); u.label.visible = true; } else if (u.label) u.label.visible = false;
}
