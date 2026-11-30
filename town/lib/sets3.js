// Horror places and the "decay" dressing (broken and boarded windows, dead trees, dry lawns, litter, flickering lamps).
// Same contract as sets2: each builder returns { stage, camBox?, interior?, aerial?, defaultLook?, flicker? }.
import * as THREE from 'three';
import { rng } from './world.js';
import * as D from './detail.js';
const { M, TM, T, put, G } = D;

const canvasT = (key, w, h, draw) => { const k = '__' + key; if (canvasT[k]) return canvasT[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (canvasT[k] = t); };
const brokenGlass = () => canvasT('broken', 256, 256, (g, w, h) => {
  g.fillStyle = '#10141c'; g.fillRect(0, 0, w, h); const r = rng(5);
  g.fillStyle = '#04060a'; g.beginPath(); g.moveTo(90, 60); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const d = 40 + r() * 50; g.lineTo(120 + Math.cos(a) * d, 120 + Math.sin(a) * d); } g.fill();
  g.strokeStyle = 'rgba(200,215,235,0.75)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2; g.beginPath(); g.moveTo(120, 120); let x = 120, y = 120; for (let k = 0; k < 4; k++) { x += Math.cos(a + (r() - 0.5) * 0.6) * 30; y += Math.sin(a + (r() - 0.5) * 0.6) * 30; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = 'rgba(160,190,220,0.18)'; g.fillRect(0, 0, 60, 256); g.fillRect(200, 0, 56, 256);
});
const deadGrass = () => canvasT('deadgrass', 256, 256, (g, w, h) => { g.fillStyle = '#8a7a4e'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#7a6a40', '#9a8a5a', '#6a5e3a', '#a8946a', '#5a5232'][i % 5]; g.fillRect(r() * w, r() * h, 2, 4 + r() * 5); } });
const damask = (a, b) => canvasT('damask' + a + b, 256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 256; x += 64) { g.beginPath(); g.ellipse(x + 16, y + 32, 10, 22, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x + 16, y + 32, 20, 8, 0, 0, Math.PI * 2); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.25)'; const r = rng(3); for (let i = 0; i < 18; i++) { g.fillRect(r() * w, r() * h, 4 + r() * 30, 40 + r() * 120); } });
const carpet = () => canvasT('carpet', 256, 256, (g, w, h) => { g.fillStyle = '#5a1a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8963a'; g.lineWidth = 6; for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.beginPath(); g.moveTo(x + 32, y + 6); g.lineTo(x + 58, y + 32); g.lineTo(x + 32, y + 58); g.lineTo(x + 6, y + 32); g.closePath(); g.stroke(); } g.fillStyle = '#2a0a10'; for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) g.fillRect(x + 28, y + 28, 8, 8); });
const plank = (g, x, y, z, w, rz, color) => put(g, G.box(w, 0.6, 0.18), M(color || '#7a5a3a', { roughness: 0.95 }), x, y, z, 0, 0, rz || 0);
function deadTree(g, x, z, s, seed) {
  const t = D.grp(g, x, z); t.scale.setScalar(s || 1); const m = M('#3e342c', { roughness: 1 }); const r = rng(seed || Math.round(x * 7 + z * 3));
  put(t, G.cyl(0.45, 0.8, 9, 7), m, 0, 4.5, 0);
  const branch = (px, py, pz, len, a, b, th, depth) => { const dir = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); const mid = new THREE.Vector3(px, py, pz).add(dir.clone().multiplyScalar(len / 2)); const geo = G.cyl(th * 0.6, th, len, 5); const o = put(t, geo, m, mid.x, mid.y, mid.z); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); if (depth > 0) { const e = new THREE.Vector3(px, py, pz).add(dir.multiplyScalar(len)); for (let k = 0; k < 2; k++) branch(e.x, e.y, e.z, len * 0.65, a + (r() - 0.5) * 1.6, b + (r() - 0.3) * 0.5, th * 0.6, depth - 1); } };
  for (let k = 0; k < 4; k++) branch(0, 6 + r() * 2.5, 0, 3.5 + r() * 1.5, r() * Math.PI * 2, 0.5 + r() * 0.5, 0.35, 2);
  return t;
}
function tombstone(g, x, z, kind, rot, r) {
  const s = D.grp(g, x, z, rot || 0); const st = M(['#8a8f96', '#7a7f86', '#9aa0a6'][Math.floor(r() * 3)], { roughness: 0.95, name: 'shell' }); const tilt = (r() - 0.5) * 0.25;
  if (kind === 0) { put(s, D.G.rbox(2.2, 3.0, 0.5, 0.2), st, 0, 1.5, 0, 0, 0, tilt); put(s, G.cyl(1.1, 1.1, 0.5, 16, 1, false, 0, Math.PI), st, 0, 3.0, 0, Math.PI / 2, 0, tilt); }
  else if (kind === 1) { put(s, D.G.rbox(0.5, 4.0, 0.5, 0.1), st, 0, 2.0, 0, 0, 0, tilt); put(s, D.G.rbox(2.2, 0.5, 0.5, 0.1), st, 0, 2.8, 0, 0, 0, tilt); }
  else put(s, D.G.rbox(2.6, 1.6, 0.6, 0.15), st, 0, 0.8, 0, -0.1, 0, tilt);
  put(s, G.box(2.4, 0.1, 4), M('#4a4a36', { roughness: 1 }), 0, 0.06, 2.2, 0, 0, 0, false);
}
function ironFence(g, x0, x1, z, gapFrom, gapTo) { const m = M('#1a1c20', { metalness: 0.4, roughness: 0.6, name: 'shell' }); put(g, G.box(Math.abs(x1 - x0), 0.2, 0.2), m, (x0 + x1) / 2, 4.4, z, 0, 0, 0, false); put(g, G.box(Math.abs(x1 - x0), 0.2, 0.2), m, (x0 + x1) / 2, 1.0, z, 0, 0, 0, false); for (let x = x0; x <= x1; x += 0.9) { if (gapFrom != null && x > gapFrom && x < gapTo) continue; put(g, G.cyl(0.06, 0.06, 5, 5), m, x, 2.5, z, 0, 0, 0, false); put(g, new THREE.ConeGeometry(0.14, 0.4, 5), m, x, 5.15, z, 0, 0, 0, false); } }
function cobweb(g, x, y, z, rot, s) { const w = D.grp(g, x, z, rot || 0); w.position.y = y; w.scale.setScalar(s || 1); const m = M('#e8e8e8', { transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 1 }); for (let i = 0; i < 6; i++) put(w, G.box(0.03, 3, 0.03), m, Math.sin(i * 0.3) * 1.5 - 0.7, -1.2, Math.cos(i * 0.3) * 0.2, 0, 0, i * 0.3 - 0.75, false); for (let k = 1; k < 4; k++) put(w, new THREE.TorusGeometry(k * 0.7, 0.02, 3, 12, Math.PI / 2), m, 0, 0, 0, 0, 0, Math.PI, false); }
function sheetFurniture(g, x, z, w, h, d, rot) { const s = D.grp(g, x, z, rot || 0); const m = M('#e8e4da', { roughness: 1 }); put(s, D.G.rbox(w, h, d, 0.6), m, 0, h / 2, 0); put(s, D.G.rbox(w + 0.6, 0.5, d + 0.6, 0.25), m, 0, 0.25, 0); }
function hangingBulb(g, x, y, z) { put(g, G.cyl(0.03, 0.03, 3, 4), M('#222'), x, y + 1.5, z, 0, 0, 0, false); put(g, G.sph(0.35, 10), M('#fff2c0', { emissive: '#ffd27a', emissiveIntensity: 2.4 }), x, y - 0.1, z, 0, 0, 0, false); const l = new THREE.PointLight('#ffd9a0', 24, 30, 1.6); l.position.set(x, y - 0.4, z); g.add(l); }
function mannequinProp(g, x, z, rot, pose) { const m = D.grp(g, x, z, rot || 0); const sk = M('#e8d6bd', { roughness: 0.25 }); put(m, G.cyl(0.12, 0.12, 2.4, 8), M('#2b2f36'), 0, 1.2, 0); put(m, G.cyl(0.9, 0.9, 0.15, 16), M('#2b2f36'), 0, 0.08, 0); put(m, D.G.rbox(2, 2.6, 1, 0.25), sk, 0, 4.0, 0); put(m, G.sph(0.66, 16), sk, 0, 6.1, 0); [-1, 1].forEach((s) => put(m, D.G.rbox(0.8, 2.6, 0.8, 0.2), sk, s * 1.45, 3.8, pose ? -0.4 * s : 0, pose ? -0.5 * (s + 1) : 0, 0, s * 0.1)); put(m, D.G.rbox(2, 1.0, 1, 0.2), M(['#7a2a3a', '#2a3a5a', '#3a5a3a'][Math.floor(Math.abs(x * 3)) % 3]), 0, 2.7, 0); }

// ---------- decay dressing, applied to any outdoor set with opts.decay
export function decayDress(g, info, o, indoor) {
  const r = rng((o && o.seed) || 13); const grassImg = T.grass().image;
  const broken = M('#ffffff', { map: brokenGlass(), roughness: 0.3, metalness: 0.2 }), dark = M('#0d1118', { roughness: 0.2, metalness: 0.3 }), dryM = TM(deadGrass(), 40, 40, { roughness: 1 });
  const glass = [];
  g.traverse((m) => {
    if (!m.isMesh || !m.material || !m.material.color) return;
    const mat = m.material, p = m.geometry.parameters || {};
    if (mat.map && mat.map.image === grassImg) { m.material = dryM; return; }
    const isGlass = m.geometry.type === 'BoxGeometry' && ((Math.abs(p.width - 3.2) < 0.01 && Math.abs(p.height - 3.4) < 0.01 && p.depth < 0.2) || (Math.abs(p.depth - 3.2) < 0.01 && Math.abs(p.height - 3.4) < 0.01 && p.width < 0.2) || (Math.abs(p.height - 3.4) < 0.01 && p.depth < 0.2 && p.width > 2.5) || (Math.abs(p.height - 5.4) < 0.01 && p.depth < 0.2));
    if (isGlass && mat.emissive) { glass.push(m); return; }
    const hsl = {}; mat.color.getHSL(hsl);
    if (hsl.h > 0.2 && hsl.h < 0.45 && hsl.s > 0.3 && m.geometry.type !== 'BoxGeometry') m.material = M('#4a4038', { roughness: 1 });
  });
  glass.forEach((m) => {
    const k = r(); const p = m.geometry.parameters; const side = p.width < 0.2;
    if (k < 0.5) m.material = broken; else m.material = dark;
    if (k > 0.55) { const w = side ? p.depth : p.width; for (let i = 0; i < 3; i++) { const pl = new THREE.Mesh(G.box(side ? 0.18 : w + 0.6, 0.6, side ? w + 0.6 : 0.18), M('#7a5a3a', { roughness: 0.95 })); pl.position.set(side ? 0.15 : 0, -1.0 + i * 1.0, side ? 0 : 0.15); pl.rotation.set(side ? (i - 1) * 0.12 : 0, 0, side ? 0 : (i - 1) * 0.12); pl.castShadow = true; m.add(pl); } }
  });
  // litter, dead trees, tape and posters near the camera side of the street
  if (!indoor) {
  const bag = M('#1d1f24', { roughness: 0.4 }), paper = M('#e8e2d0', { roughness: 1 });
  for (let i = 0; i < 18; i++) { const x = (r() < 0.5 ? -1 : 1) * (8.6 + r() * 3), z = 24 - r() * 120; put(g, G.sph(0.8 + r() * 0.4, 8), bag, x, 0.7, z); }
  for (let i = 0; i < 40; i++) put(g, G.box(0.9, 0.03, 0.7), paper, (r() - 0.5) * 30, 0.16, 26 - r() * 110, 0, r() * 3, 0, false);
  for (let i = 0; i < 6; i++) deadTree(g, (i % 2 ? 1 : -1) * (12 + r() * 3), 18 - i * 16, 0.9 + r() * 0.4, 30 + i);
  }
  // flicker every bright lamp in the set
  const lamps = []; g.traverse((m) => { if (m.isMesh && m.material && m.material.emissiveIntensity >= 1.9 && !lamps.includes(m.material)) lamps.push(m.material); });
  const clones = new Map(); g.traverse((m) => { if (m.isMesh && lamps.includes(m.material)) { if (!clones.has(m.material)) clones.set(m.material, m.material.clone()); m.material = clones.get(m.material); } });
  const lights = []; g.traverse((l) => { if (l.isPointLight) lights.push([l, l.intensity]); });
  const mats = [...clones.values()].map((m) => [m, m.emissiveIntensity]);
  return (t) => { const n = Math.floor(t * 9); const x = Math.sin(n * 91.3) * 43758.5; const f = x - Math.floor(x); const on = f > 0.25 ? 1 : f > 0.12 ? 0.35 : 0.05; mats.forEach(([m, i0]) => (m.emissiveIntensity = i0 * on)); lights.forEach(([l, i0]) => (l.intensity = i0 * on)); };
}

export function horrorSets(ctx) {
  const { room, ground, streetLamp, lot } = ctx;
  return {
    // dark woods with a dirt path down the middle, fallen logs, an old well
    forest(g, o) {
      const r = rng(o.seed || 41);
      put(g, G.box(600, 0.2, 600), TM(deadGrass(), 60, 60, { roughness: 1 }), 0, -0.12, -100, 0, 0, 0, false);
      put(g, G.box(6, 0.06, 260), M('#5a4a36', { roughness: 1 }), 0, 0.02, -90, 0, 0, 0, false);
      for (let i = 0; i < 160; i++) { const side = i % 2 ? 1 : -1; const x = side * (8 + Math.pow(r(), 0.7) * 70), z = 40 - r() * 200; if (r() < 0.75) D.treePine(g, x, z, 1.1 + r() * 0.9, ['#1f3a2a', '#24402e', '#2a3a2a'][i % 3]); else deadTree(g, x, z, 1 + r() * 0.5, i); }
      for (let i = 0; i < 14; i++) D.rock(g, (r() < 0.5 ? -1 : 1) * (5 + r() * 14), 20 - r() * 100, 0.6 + r() * 0.8);
      [[-6, -12, 0.3], [7, -32, -0.4], [-9, -50, 0.9]].forEach(([x, z, a]) => put(g, G.cyl(0.8, 0.9, 9, 8), M('#4a3a2c', { roughness: 1 }), x, 0.8, z, 0, a, Math.PI / 2));
      const w = D.grp(g, 9, -22); put(w, G.cyl(2.2, 2.4, 2.6, 14, 1, true), TM(T.brick('#6a6a6a'), 3, 1), 0, 1.3, 0); put(w, G.cyl(1.9, 1.9, 0.1, 14), M('#05070a'), 0, 2.2, 0, 0, 0, 0, false); [-1, 1].forEach((s) => put(w, G.box(0.3, 4.4, 0.3), M('#4a3a2c'), s * 2.2, 3.2, 0)); put(w, G.box(5, 0.3, 0.3), M('#4a3a2c'), 0, 5.3, 0); put(w, new THREE.ConeGeometry(3.4, 1.6, 4), M('#3a2e26'), 0, 6.3, 0, 0, Math.PI / 4, 0);
      return { stage: [0, 0, -4], aerial: { from: [0, 40, 40], to: [0, 0, -20] }, camBox: { x: [-6, 6] }, defaultLook: 'fognight' };
    },
    // tall corn on both sides of a dirt path, a farmhouse far behind, crows on a post
    cornfield(g, o) {
      const r = rng(o.seed || 43);
      put(g, G.box(600, 0.2, 600), M('#5a4a30', { roughness: 1 }), 0, -0.12, -100, 0, 0, 0, false);
      const stalk = M('#7a8a3a', { roughness: 0.9 }), leaf = M('#8a9a44', { roughness: 0.9, side: THREE.DoubleSide }), tassel = M('#d8b85a');
      for (let row = 0; row < 18; row++) for (let i = 0; i < 46; i++) { const side = row % 2 ? 1 : -1; const x = side * (4.5 + Math.floor(row / 2) * 2.4) + (r() - 0.5) * 0.6, z = 34 - i * 3.6 + (r() - 0.5); const h = 7 + r() * 2; put(g, G.cyl(0.12, 0.16, h, 5), stalk, x, h / 2, z, 0, 0, (r() - 0.5) * 0.1); put(g, G.box(0.05, 0.5, 2.6), leaf, x, h * 0.55, z, 0.5, r() * 3, 0.6, false); put(g, G.box(0.05, 0.5, 2.2), leaf, x, h * 0.8, z, -0.5, r() * 3, -0.6, false); put(g, new THREE.ConeGeometry(0.2, 0.9, 5), tassel, x, h + 0.4, z, 0, 0, 0, false); }
      D.homeHouse(g, 30, -150, { w: 20, d: 14, wall: '#d8d0c0', roof: '#5a3a2a', seed: 4, night: !!o.night });
      put(g, G.cyl(0.25, 0.25, 9, 6), M('#4a3a2c'), -3.6, 4.5, -26); put(g, G.box(5, 0.3, 0.3), M('#4a3a2c'), -3.6, 7, -26);
      return { stage: [0, 0, -2], aerial: { from: [0, 45, 30], to: [0, 0, -30] }, camBox: { x: [-3.2, 3.2] }, defaultLook: 'sunset' };
    },
    // old cemetery behind an iron fence, a stone crypt, dead trees, a gravel path
    graveyard(g, o) {
      const r = rng(o.seed || 47);
      put(g, G.box(600, 0.2, 600), TM(deadGrass(), 60, 60, { roughness: 1 }), 0, -0.12, -100, 0, 0, 0, false);
      put(g, G.box(5, 0.06, 90), M('#8a8478', { roughness: 1 }), 0, 0.02, -30, 0, 0, 0, false);
      ironFence(g, -40, 40, 8, -3, 3); [-1, 1].forEach((s) => { put(g, G.box(1.6, 7, 1.6), TM(T.brick('#6a6a6a'), 0.4, 1), s * 3.4, 3.5, 8); put(g, G.sph(0.8, 10), M('#7a7a7a'), s * 3.4, 7.6, 8); });
      for (let row = 0; row < 7; row++) for (let i = 0; i < 6; i++) { const x = (i < 3 ? -1 : 1) * (6 + (i % 3) * 6) + (r() - 0.5) * 1.5, z = 2 - row * 7 + (r() - 0.5) * 2; tombstone(g, x, z, Math.floor(r() * 3), (r() - 0.5) * 0.3, r); }
      const c = D.grp(g, 0, -58); const st = TM(T.brick('#7a7a76'), 2, 2); put(c, G.box(14, 10, 12), st, 0, 5, 0); put(c, new THREE.ConeGeometry(10.5, 4, 4), M('#5a5a56'), 0, 12, 0, 0, Math.PI / 4, 0); put(c, G.box(5, 7.5, 0.4), M('#2a2a2c'), 0, 3.75, 6.1); [-1, 1].forEach((s) => put(c, G.cyl(0.6, 0.6, 9, 12), M('#9a9a94'), s * 4.5, 4.5, 6.6));
      for (let i = 0; i < 8; i++) deadTree(g, (i % 2 ? 1 : -1) * (26 + r() * 10), 4 - i * 9, 1.2 + r() * 0.4, 70 + i);
      return { stage: [0, 0, -6], aerial: { from: [0, 40, 40], to: [0, 0, -24] }, defaultLook: 'fognight' };
    },
    // the creepy house at the end of the street: big, dark, broken windows, a crooked fence, dead trees
    oldhouse(g, o) {
      const r = rng(o.seed || 49);
      put(g, G.box(600, 0.2, 600), TM(deadGrass(), 60, 60, { roughness: 1 }), 0, -0.12, -100, 0, 0, 0, false);
      put(g, G.box(5, 0.08, 30), M('#7a7468', { roughness: 1 }), 0, 0.04, -3, 0, 0, 0, false);
      put(g, G.box(500, 0.22, 16), TM(T.asphalt(), 60, 2), 0, 0, 24, 0, 0, 0, false);
      D.homeHouse(g, 0, -26, { w: 26, d: 18, floors: 3, wall: '#5a5660', roof: '#2a2830', trim: '#8a8690', door: '#3a2a22', shutter: '#2a2830', seed: 3, porch: true, chimney: true });
      put(g, new THREE.ConeGeometry(3.2, 7, 4), M('#2a2830'), 9, 30, -26, 0, Math.PI / 4, 0); put(g, G.box(6, 14, 6), TM(T.siding('#5a5660'), 1, 2), 9, 22, -26);
      const fm = M('#4a4440', { roughness: 1 }); for (let x = -30; x <= 30; x += 1.6) { if (Math.abs(x) < 3) continue; put(g, G.box(0.35, 3 + r() * 0.6, 0.2), fm, x, 1.6, 10, 0, 0, (r() - 0.5) * 0.35); } put(g, G.box(27, 0.25, 0.2), fm, -16.5, 2.3, 10.1, 0, 0, 0.04); put(g, G.box(27, 0.25, 0.2), fm, 16.5, 2.4, 10.1, 0, 0, -0.05);
      for (let i = 0; i < 5; i++) deadTree(g, (i % 2 ? 1 : -1) * (18 + r() * 8), -8 - i * 7, 1.3 + r() * 0.3, 90 + i);
      put(g, G.box(1.6, 1.0, 0.1), M('#ffffff', { map: T.sign('KEEP OUT', '#c8b07a', '#3a1a10') }), 4.5, 2.6, 10.2, 0, 0, -0.08);
      const info = { stage: [0, 0, -2], aerial: { from: [0, 36, 46], to: [0, 0, -18] }, camBox: { z: [-6, 60] }, defaultLook: 'fognight' };
      info.update = decayDress(g, info, o); return info;
    },
    // inside the haunted house: peeling damask walls, sheets over furniture, a stopped clock, cobwebs, a staircase
    hauntedhouse(g, o) {
      const R = room(g, Object.assign({ paper: ['#3a4a3e', '#2a362c', 'stripes'], trim: '#3a2e26', noWindows: true }, o));
      put(g, G.box(34, 16, 0.2), M('#ffffff', { map: damask('#3e4e40', '#2c382e') }), 0, 8, -R.d + 0.35, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(0.2, 16, 32), M('#ffffff', { map: damask('#3e4e40', '#2c382e') }), s * (R.w / 2 - 0.35), 8, -R.d / 2 + 5, 0, 0, 0, false));
      sheetFurniture(g, -8, -10, 9, 3.4, 4); sheetFurniture(g, 9, -12, 4, 4.4, 4, -0.3); sheetFurniture(g, 2, -18, 5, 6, 3);
      const clock = D.grp(g, 14.5, -16, -Math.PI / 2); put(clock, G.box(2.4, 9, 1.6), TM(T.wood('#4a2a1a'), 0.5, 1.5), 0, 4.5, 0); put(clock, G.cyl(0.9, 0.9, 0.1, 20), M('#e8e0c8'), 0, 7.2, 0.82, Math.PI / 2, 0, 0); put(clock, G.box(0.08, 0.7, 0.05), M('#111'), 0, 7.4, 0.9, 0, 0, 0.8, false);
      const fp = D.grp(g, -14.4, -12, Math.PI / 2); put(fp, G.box(7, 6, 1.6), TM(T.brick('#5a4a44'), 1, 1), 0, 3, 0); put(fp, G.box(4, 3.5, 0.4), M('#08080a'), 0, 1.9, 0.7); put(fp, G.box(8, 0.5, 2.2), M('#3a2e26'), 0, 6.2, 0.2);
      for (let i = 0; i < 10; i++) put(g, G.box(6, 0.8, 1.7), TM(T.wood('#4a3424'), 1, 0.3), 9.5, 0.4 + i * 0.85, -12 - i * 1.0);
      [[-6, 9, -R.d + 0.6], [4, 9.5, -R.d + 0.6]].forEach(([x, y, z], i) => { put(g, G.box(3.4, 4.4, 0.3), M('#5a4a2a', { metalness: 0.3 }), x, y, z); put(g, G.box(2.8, 3.8, 0.1), M(i ? '#2a2a3a' : '#3a2a2a'), x, y, z + 0.18, 0, 0, 0, false); put(g, G.sph(0.4, 10), M('#c8c0b0'), x, y + 0.6, z + 0.3, 0, 0, 0, false); });
      cobweb(g, -16.5, 15.5, -21.5, 0, 1.4); cobweb(g, 16.5, 15.5, -21.5, Math.PI / 2, 1.2);
      put(g, G.box(5, 6, 0.3), M('#1a1c22'), 0, 9, -R.d + 0.5); for (let i = 0; i < 3; i++) plank(g, 0, 7.5 + i * 1.5, -R.d + 0.8, 5.6, (i - 1) * 0.15);
      put(g, G.cyl(0.05, 0.05, 3, 4), M('#222'), 0, 14.5, -10, 0, 0, 0, false); const ch = D.grp(g, 0, -10); ch.position.y = 12.6; put(ch, new THREE.TorusGeometry(1.6, 0.1, 6, 16), M('#6a5a3a', { metalness: 0.5 }), 0, 0, 0, Math.PI / 2 - 0.3, 0, 0); for (let i = 0; i < 6; i++) put(ch, G.cyl(0.1, 0.1, 0.5, 6), M('#f2ead8'), Math.cos(i) * 1.6, 0.3 - (i % 2) * 0.5, Math.sin(i) * 1.6);
      const l = new THREE.PointLight('#9ab0d8', 30, 40, 1.4); l.position.set(-4, 12, -6); g.add(l);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] }, defaultLook: 'dark' };
    },
    // concrete basement: furnace, pipes, shelves of jars, a single hanging bulb, stairs coming down
    basement(g, o) {
      const R = room(g, Object.assign({ paper: ['#6a6a66', '#5e5e5a', 'plain'], trim: '#4a4a48', noWindows: true, floor: 'tiles', tiles: ['#5a5a58', '#525250'] }, o));
      const cm = TM(T.concrete(), 6, 3, { roughness: 1 }); put(g, G.box(34, 16, 0.2), cm, 0, 8, -R.d + 0.35, 0, 0, 0, false); [-1, 1].forEach((s) => put(g, G.box(0.2, 16, 32), cm, s * (R.w / 2 - 0.35), 8, -R.d / 2 + 5, 0, 0, 0, false));
      const f = D.grp(g, -10, -17); put(f, D.G.rbox(6, 8, 5, 0.4), M('#7a7268', { metalness: 0.3 }), 0, 4, 0); put(f, G.box(2, 1, 0.2), M('#ff7a2a', { emissive: '#ff5a1a', emissiveIntensity: 1.4 }), 0, 2, 2.55, 0, 0, 0, false); put(f, G.cyl(0.8, 0.8, 8, 10), M('#8a8278', { metalness: 0.4 }), 0, 12, 0);
      const pipe = M('#8a6a4a', { metalness: 0.5, roughness: 0.5 }); put(g, G.cyl(0.35, 0.35, 34, 8), pipe, 0, 14.5, -20, 0, 0, Math.PI / 2, false); put(g, G.cyl(0.25, 0.25, 30, 8), pipe, 15.8, 13.5, -6, Math.PI / 2, 0, 0, false);
      for (let k = 0; k < 2; k++) { const sh = D.grp(g, 14.8, -15 + k * 7, -Math.PI / 2); for (let lv = 0; lv < 4; lv++) put(sh, G.box(6, 0.2, 2), TM(T.wood('#7a5a3a'), 1, 0.3), 0, 1 + lv * 2.4, 0); [-1, 1].forEach((s) => put(sh, G.box(0.2, 9, 2), M('#5a4a3a'), s * 3, 4.5, 0)); const r = rng(7 + k); for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 5; i++) if (r() < 0.75) put(sh, G.cyl(0.35, 0.35, 0.9, 8), M(['#c8a85a', '#8aa05a', '#a85a4a', '#d8d0b8'][Math.floor(r() * 4)], { transparent: true, opacity: 0.85 }), -2.4 + i * 1.2, 1.6 + lv * 2.4, 0); }
      for (let i = 0; i < 12; i++) put(g, G.box(5, 0.5, 1.4), TM(T.wood('#6a4a30'), 1, 0.3), -12, 0.25 + i * 1.1, -2 - i * 1.2);
      put(g, G.box(0.3, 14, 15), M('#5a4a3a'), -14.6, 7, -9);
      put(g, D.G.rbox(3.4, 4, 3.4, 0.3), M('#e8e8e4'), 6, 2, -18); put(g, G.cyl(1.1, 1.1, 0.1, 16), M('#2a2e36'), 6, 2.4, -16.25, Math.PI / 2, 0, 0, false);
      put(g, G.cyl(3, 3, 0.04, 20), M('#1a2028', { roughness: 0.05, metalness: 0.4 }), 2, 0.03, -6, 0, 0, 0, false);
      hangingBulb(g, 0, 11, -9);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] }, defaultLook: 'dark', flicker: true };
    },
    // attic under the roof beams: boxes, an old trunk, a rocking chair, a dress form, a round window with moonlight
    attic(g, o) {
      const wood = TM(T.wood('#7a5a3a'), 4, 4, { roughness: 0.95 });
      put(g, G.box(34, 0.4, 34), TM(T.wood('#6a4a30'), 5, 5), 0, -0.2, -12, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(24, 0.4, 34), wood, s * 8.5, 9.5, -12, 0, 0, s * -0.78, false));
      put(g, G.box(34, 20, 0.4), wood, 0, 8, -28, 0, 0, 0, false);
      for (let z = 2; z > -28; z -= 5) [-1, 1].forEach((s) => put(g, G.box(0.6, 0.6, 24), TM(T.wood('#5a3a24'), 0.3, 3), s * 8.5, 9.0, z, 0, Math.PI / 2, s * -0.78));
      put(g, G.cyl(2, 2, 0.4, 20), M('#2a3040'), 0, 12, -27.7, Math.PI / 2, 0, 0, false); put(g, new THREE.TorusGeometry(2, 0.25, 6, 20), M('#3a2a1a'), 0, 12, -27.6, 0, 0, 0, false); const ml = new THREE.SpotLight('#9ab4e0', 40, 50, 0.5, 0.6, 1.2); ml.position.set(0, 12, -27); ml.target.position.set(-2, 0, -12); g.add(ml); g.add(ml.target);
      const r = rng(5); for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (7 + r() * 4), z = -6 - r() * 18; put(g, D.G.rbox(2.6 + r(), 2 + r(), 2.6, 0.1), M('#b8925a', { roughness: 1 }), x, 1.2, z, 0, r(), 0); }
      const tr = D.grp(g, -5, -18, 0.3); put(tr, D.G.rbox(5, 2.6, 2.8, 0.3), M('#4a2e20'), 0, 1.3, 0); put(tr, G.box(5.1, 0.3, 2.9), M('#b8913a', { metalness: 0.5 }), 0, 1.0, 0); put(tr, G.box(5.1, 0.3, 2.9), M('#b8913a', { metalness: 0.5 }), 0, 2.2, 0);
      const rc = D.grp(g, 6, -14, -0.6); const cw = M('#5a3a24'); put(rc, G.box(2.4, 0.3, 2.4), cw, 0, 2.2, 0); put(rc, G.box(2.4, 3, 0.3), cw, 0, 3.8, -1.1); [-1, 1].forEach((s) => put(rc, new THREE.TorusGeometry(2, 0.12, 6, 20, Math.PI * 0.5), cw, s * 1.1, 2.0, 0, 0, Math.PI / 2, Math.PI * 1.25));
      mannequinProp(g, 10, -21, -0.3);
      cobweb(g, -6, 16, -27.5, 0, 1.2); cobweb(g, 6, 15, -27.5, 0, 1);
      return { stage: [0, 0, -4], interior: true, camBox: { x: [-7, 7], z: [-12, 40], y: [2, 9] }, defaultLook: 'dark' };
    },
    // a long corridor (apartments or a motel wing): doors both sides, flickering ceiling lights, patterned carpet, exit sign
    hallway(g, o) {
      const W = 14, H = 13, L = 90; const wallM = M('#ffffff', { map: damask(o.wall || '#c8b88a', '#b8a476') });
      put(g, G.box(W, 0.4, L), TM(carpet(), 2, L / 7), 0, -0.2, -L / 2 + 10, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(0.4, H, L), wallM, s * W / 2, H / 2, -L / 2 + 10, 0, 0, 0, false));
      put(g, G.box(W, 0.4, L), M('#e8e4da'), 0, H, -L / 2 + 10, 0, 0, 0, false); put(g, G.box(W, H, 0.4), wallM, 0, H / 2, -L + 10, 0, 0, 0, false);
      for (let i = 0; i < 8; i++) [-1, 1].forEach((s) => { const z = 2 - i * 10 - (s > 0 ? 5 : 0); put(g, G.box(0.3, 8, 4.2), M('#5a3a2a'), s * (W / 2 - 0.25), 4, z); put(g, G.box(0.3, 8.4, 4.8), M('#e8e4da'), s * (W / 2 - 0.2), 4.2, z, 0, 0, 0, false); put(g, G.box(0.2, 0.7, 1.1), M('#ffffff', { map: T.sign(String(100 + i * 2 + (s > 0 ? 1 : 0)), '#b8913a', '#2a1a10') }), s * (W / 2 - 0.45), 8.9, z, 0, -s * Math.PI / 2, 0, false); put(g, G.sph(0.18, 8), M('#d8b84a', { metalness: 0.7 }), s * (W / 2 - 0.45), 4, z - 1.5 * s, 0, 0, 0, false); });
      for (let i = 0; i < 8; i++) { const z = -i * 11; put(g, G.box(2.4, 0.2, 1.2), M('#fff6dc', { emissive: '#ffeec0', emissiveIntensity: 2.2 }), 0, H - 0.2, z, 0, 0, 0, false); if (i < 3) { const l = new THREE.PointLight('#ffeed0', 16, 26, 1.6); l.position.set(0, H - 1.2, z); g.add(l); } }
      put(g, G.box(3, 1, 0.2), M('#ffffff', { map: T.sign('EXIT', '#1aa04a', '#ffffff'), emissive: '#1a8a3a', emissiveIntensity: 1.2 }), 0, H - 1.6, -L + 10.4, 0, 0, 0, false);
      const info = { stage: [0, 0, -6], interior: true, camBox: { x: [-5.5, 5.5], z: [-L + 14, 40], y: [2, H - 1.5] }, defaultLook: 'indoor_night' };
      info.update = decayDress(g, info, o, true); return info;
    },
    // a mall after closing: shutters down, a lit store window full of mannequins, an escalator, a dry fountain
    mall(g, o) {
      put(g, G.box(80, 0.4, 120), TM(T.tiles('#e8e4dc', '#d0cac0'), 12, 18), 0, -0.2, -30, 0, 0, 0, false);
      put(g, G.box(80, 0.4, 120), M('#2a2c32'), 0, 24, -30, 0, 0, 0, false);
      [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) { const z = 6 - i * 16; const sf = D.grp(g, s * 20, z, -s * Math.PI / 2); put(sf, G.box(14, 12, 1), M('#d8d2c8'), 0, 6, -0.5); if (!(s < 0 && i === 1)) { for (let k = 0; k < 18; k++) put(sf, G.box(12, 0.5, 0.15), M(k % 2 ? '#9aa0a8' : '#868c94', { metalness: 0.6 }), 0, 0.5 + k * 0.55, 0.1, 0, 0, 0, false); } else { put(sf, G.box(12, 9, 0.1), M('#cfe8ff', { transparent: true, opacity: 0.25, emissive: '#cfe8ff', emissiveIntensity: 0.3 }), 0, 4.8, 0.2, 0, 0, 0, false); for (let m = 0; m < 4; m++) mannequinProp(sf, -4.5 + m * 3, -3, Math.PI + (m - 1.5) * 0.2, m === 2); const l = new THREE.PointLight('#fff2d8', 14, 20, 1.6); l.position.set(0, 9, -3); sf.add(l); } put(sf, G.box(12, 1.6, 0.4), M('#ffffff', { map: T.sign(['SHOES', 'FASHION', 'TOYS', 'MUSIC', 'GAMES', 'CANDY', 'BOOKS', 'PHONES'][i + (s > 0 ? 4 : 0)], '#2a2c32', '#e8e4da') }), 0, 10.8, 0.3, 0, 0, 0, false); } });
      D.fountain(g, 0, -22); D.bench(g, -7, -6, Math.PI / 2); D.bench(g, 7, -36, -Math.PI / 2); D.planter(g, 7, -8); D.planter(g, -7, -38);
      const es = D.grp(g, 0, -46); put(es, G.box(5, 0.6, 26), M('#9aa0a8', { metalness: 0.5 }), 0, 6, 0, -0.45, 0, 0); [-1, 1].forEach((s) => put(es, G.box(0.5, 2.2, 26), M('#2a2c32'), s * 2.7, 7.4, 0, -0.45, 0, 0));
      for (let i = 0; i < 6; i++) put(g, G.box(4, 0.2, 4), M('#f4f0e8', { emissive: '#fff6dc', emissiveIntensity: i % 3 ? 0.4 : 2.0 }), (i % 2 ? 1 : -1) * 6, 23.7, 4 - i * 12, 0, 0, 0, false);
      const info = { stage: [0, 0, -12], interior: true, camBox: { x: [-13, 13], z: [-50, 40], y: [2, 20] }, defaultLook: 'indoor_night' };
      info.update = decayDress(g, info, o, true); return info;
    },
    // a cheap motel room: two beds, an old TV, buzzing neon through the curtains
    motel(g, o) {
      const R = room(g, Object.assign({ paper: ['#c8b890', '#b8a87a', 'stripes'], trim: '#6a5038', noWindows: true }, o));
      put(g, G.box(34, 0.42, 32), TM(carpet(), 5, 5), 0, -0.18, -6, 0, 0, 0, false);
      D.bedDetailed(g, -7, -15, '#7a5a8a'); D.bedDetailed(g, 7, -15, '#7a5a8a'); D.nightstand(g, 0, -19, true);
      const tv = D.grp(g, 14.5, -8, -Math.PI / 2); put(tv, G.box(6, 3, 2.4), TM(T.wood('#5a3a24'), 1, 0.5), 0, 1.5, 0); put(tv, G.box(3.6, 2.8, 2.4), M('#2a2a30'), 0, 4.4, 0); put(tv, G.box(3.0, 2.2, 0.1), M('#d8dce8', { emissive: '#c8d4ff', emissiveIntensity: 0.9 }), 0, 4.4, 1.22, 0, 0, 0, false);
      put(g, G.box(8, 7, 0.3), M('#1a1030', { emissive: '#ff3a8a', emissiveIntensity: 0.4 }), -8, 8, -R.d + 0.5, 0, 0, 0, false); D.curtains(g, -8, 8, -R.d + 0.8, 9, 8, '#8a6a3a');
      const neon = new THREE.PointLight('#ff4a9a', 18, 30, 1.6); neon.position.set(-8, 8, -18); g.add(neon);
      D.doorInterior(g, 10, -R.d + 0.4, 0, '#6a5038'); D.frameArt(g, 0, 10, -R.d + 0.5, 6, 4, 3);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] }, defaultLook: 'indoor_night', flicker: false };
    },
  };
}
