// Detail kit for the town: procedural textures, cached materials, houses at human scale, street furniture,
// foliage and interior dressing. Sizes are in avatar units: a person is about 5.3 tall, a door about 6.6.
// Everything is deterministic (seeded rng) and static pieces are merged per material by bake() to keep draw calls low.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './world.js';

// ---------- textures
const TEX = {};
function canvasTex(key, w, h, draw) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (TEX[key] = t);
}
const shade = (hex, k) => { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + k))); return '#' + c.getHexString(); };
function speckle(g, w, h, cols, n, r, s) { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const x = r() * w, y = r() * h, z = s * (0.5 + r()); g.fillRect(x, y, z, z); } }
export const T = {
  grass: () => canvasTex('grass', 256, 256, (g, w, h) => { const r = rng(4); g.fillStyle = '#5dbb4f'; g.fillRect(0, 0, w, h); speckle(g, w, h, ['#4fa944', '#6cc95a', '#57b24a', '#78d064'], 1400, r, 3); g.strokeStyle = '#479c3c'; g.lineWidth = 2; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 5 - r() * 5); g.stroke(); } }),
  snow: () => canvasTex('snow', 256, 256, (g, w, h) => { const r = rng(8); g.fillStyle = '#f6f9fd'; g.fillRect(0, 0, w, h); speckle(g, w, h, ['#e6eef8', '#ffffff', '#dfe8f4', '#eef4fb'], 1800, r, 3); }),
  asphalt: () => canvasTex('asphalt', 256, 256, (g, w, h) => { const r = rng(5); g.fillStyle = '#4d525b'; g.fillRect(0, 0, w, h); speckle(g, w, h, ['#454950', '#585d66', '#3f434a', '#62666e'], 2600, r, 2); g.strokeStyle = 'rgba(30,32,36,0.6)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += r() * 18; g.lineTo(x, y); } g.stroke(); } }),
  concrete: () => canvasTex('concrete', 256, 256, (g, w, h) => { const r = rng(6); g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, w, h); speckle(g, w, h, ['#cfcac1', '#e0ddd6', '#c8c3ba'], 1600, r, 2); g.fillStyle = '#b5b0a6'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }),
  siding: (c) => canvasTex('siding' + c, 256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = shade(c, -0.12); g.fillRect(0, y + 28, w, 4); g.fillStyle = shade(c, 0.06); g.fillRect(0, y, w, 3); } }),
  brick: (c) => canvasTex('brick' + c, 256, 256, (g, w, h) => { const r = rng(7); g.fillStyle = '#d9cfc0'; g.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = row % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = shade(c, (r() - 0.5) * 0.12); g.fillRect(x + 3, y + 3, 58, 26); } }),
  shingles: (c) => canvasTex('shingles' + c, 256, 256, (g, w, h) => { const r = rng(8); g.fillStyle = shade(c, -0.15); g.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = row % 2 ? -24 : 0; x < w; x += 48) { g.fillStyle = shade(c, (r() - 0.5) * 0.1); g.fillRect(x + 2, y, 44, 28); } }),
  wood: (c) => canvasTex('wood' + c, 512, 512, (g, w, h) => { const r = rng(9); for (let y = 0; y < h; y += 64) { g.fillStyle = shade(c, (r() - 0.5) * 0.08); g.fillRect(0, y, w, 64); g.fillStyle = shade(c, -0.18); g.fillRect(0, y + 61, w, 3); for (let x = (y / 64) % 2 ? 90 : 300; x < w; x += 400) g.fillRect(x, y, 3, 64); g.strokeStyle = shade(c, -0.07); g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); const yy = y + 8 + r() * 48; g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 10, w * 0.6, yy + (r() - 0.5) * 10, w, yy); g.stroke(); } } }),
  tiles: (a, b) => canvasTex('tiles' + a + b, 256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); } g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }),
  subway: (c) => canvasTex('subway' + c, 256, 256, (g, w, h) => { g.fillStyle = shade(c, -0.12); g.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = row % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = c; g.fillRect(x + 2, y + 2, 60, 28); } }),
  wallpaper: (a, b, kind) => canvasTex('wp' + a + b + kind, 256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; if (kind === 'dots') { for (let y = 16; y < h; y += 32) for (let x = (y / 32) % 2 ? 32 : 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } } else if (kind === 'diamond') { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 32, y + 8); g.lineTo(x + 56, y + 32); g.lineTo(x + 32, y + 56); g.lineTo(x + 8, y + 32); g.closePath(); g.fill(); } } else { for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 22, h); } }),
  rug: (a, b) => canvasTex('rug' + a + b, 256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 14; g.strokeRect(20, 20, w - 40, h - 40); g.lineWidth = 6; g.strokeRect(46, 46, w - 92, h - 92); g.fillStyle = b; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, h / 2, 14 + i * 12, 0, 7); g.lineWidth = 4; g.stroke(); } }),
  windows: (c) => canvasTex('bldg' + c, 128, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 12; y < h - 10; y += 28) for (let x = 10; x < w - 10; x += 28) { g.fillStyle = '#9fc6e0'; g.fillRect(x, y, 16, 18); } }),
  garage: (c) => canvasTex('garage' + c, 128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = shade(c, -0.12); for (let y = 0; y < h; y += 32) g.fillRect(0, y + 28, w, 4); }),
  art: (seed) => canvasTex('art' + seed, 128, 96, (g, w, h) => { const r = rng(seed); g.fillStyle = ['#f6e7c8', '#cfe6f5', '#f3d0d8', '#d9f0cf'][seed % 4]; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = ['#e8473c', '#3f6fd8', '#f2c230', '#43b06a', '#8a4fd1'][Math.floor(r() * 5)]; if (r() < 0.5) { g.beginPath(); g.arc(r() * w, r() * h, 10 + r() * 22, 0, 7); g.fill(); } else g.fillRect(r() * w * 0.7, r() * h * 0.7, 20 + r() * 40, 14 + r() * 30); } }),
  sign: (text, bg, fg) => canvasTex('sign' + text + bg + fg, 512, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '64px "Archivo Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(text).slice(0, 16), w / 2, h / 2 + 4); }),
};
function rep(t, u, v) { const k = t.uuid + '|' + u.toFixed(2) + '|' + v.toFixed(2); if (TEX[k]) return TEX[k]; const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; return (TEX[k] = c); }

// ---------- cached materials (same look -> same material, so bake() can merge)
const MATS = {};
export function M(color, o) {
  o = o || {}; const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (MATS[key]) return MATS[key];
  const p = Object.assign({ color, roughness: 0.75, metalness: 0 }, o); return (MATS[key] = new THREE.MeshStandardMaterial(p));
}
export const TM = (tex, u, v, o) => M('#ffffff', Object.assign({ map: rep(tex, u, v) }, o || {}));
const GEO = {};
const rbox = (w, h, d, r) => { const k = ['rb', w, h, d, r].join(); return GEO[k] || (GEO[k] = new RoundedBoxGeometry(w, h, d, 2, r == null ? Math.min(w, h, d) * 0.08 : r)); };
const box = (w, h, d) => { const k = ['b', w, h, d].join(); return GEO[k] || (GEO[k] = new THREE.BoxGeometry(w, h, d)); };
const cyl = (a, b, h, s) => { const k = ['c', a, b, h, s].join(); return GEO[k] || (GEO[k] = new THREE.CylinderGeometry(a, b, h, s || 14)); };
const sph = (r, s) => { const k = ['s', r, s].join(); return GEO[k] || (GEO[k] = new THREE.SphereGeometry(r, s || 14, Math.max(6, Math.round((s || 14) * 0.7)))); };
export function put(parent, geo, m, x, y, z, rx, ry, rz, shadow) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = shadow !== false; o.receiveShadow = true; parent.add(o); return o; }
export const G = { rbox, box, cyl, sph };

// ---------- merge static meshes per material (huge draw-call saving in software GL)
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map(); const kill = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.dynamic || o.isInstancedMesh || Array.isArray(o.material)) return;
    let p = o.parent; while (p && p !== root) { if (p.userData.dynamic) return; p = p.parent; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid + (o.castShadow ? 's' : 'n');
    if (!groups.has(key)) groups.set(key, { m: o.material, cast: o.castShadow, geos: [] });
    groups.get(key).geos.push(g); kill.push(o);
  });
  kill.forEach((o) => o.parent.remove(o));
  for (const { m, cast, geos } of groups.values()) {
    for (let i = 0; i < geos.length; i += 400) { const merged = mergeGeometries(geos.slice(i, i + 400), false); if (!merged) continue; const mesh = new THREE.Mesh(merged, m); mesh.castShadow = cast; mesh.receiveShadow = true; root.add(mesh); }
  }
  // drop empty groups left behind
  const empties = []; root.traverse((o) => { if (o !== root && o.type === 'Group' && !o.children.length) empties.push(o); }); empties.forEach((o) => o.parent && o.parent.remove(o));
  return root;
}

// ---------- foliage
export function flowers(parent, x0, z0, x1, z1, n, seed, cols) {
  const r = rng(seed || 1); cols = cols || ['#ff6b8a', '#ffd34a', '#ffffff', '#b07cff', '#ff9a3c'];
  const stem = M('#3f9a3c');
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(); put(parent, cyl(0.04, 0.04, 0.6, 5), stem, x, 0.3, z, 0, 0, 0, false); put(parent, sph(0.18, 8), M(cols[Math.floor(r() * cols.length)]), x, 0.66, z, 0, 0, 0, false); }
}
export function bush(parent, x, z, s, color) { const m = M(color || '#4fa944', { roughness: 0.9 }), m2 = M(shade(color || '#4fa944', 0.07), { roughness: 0.9 }); s = s || 1; put(parent, sph(1.3 * s, 14), m, x, 1.0 * s, z); put(parent, sph(1.0 * s, 12), m2, x + 1.1 * s, 0.8 * s, z + 0.3 * s); put(parent, sph(0.95 * s, 12), m2, x - 1.0 * s, 0.75 * s, z + 0.2 * s); }
export function hedge(parent, x, z, len, rot) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot || 0; parent.add(g); put(g, rbox(len, 2.2, 1.6, 0.6), M('#3f9a3c', { roughness: 0.95 }), 0, 1.1, 0); return g; }
export function treeRound(parent, x, z, s, color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); parent.add(g);
  const c = color || '#4fb84a';
  put(g, cyl(0.45, 0.65, 5, 10), M('#8a5a34', { map: rep(T.wood('#8a5a34'), 0.5, 2) }), 0, 2.5, 0);
  put(g, cyl(0.18, 0.25, 2.4, 8), M('#8a5a34'), 0.8, 4.8, 0, 0, 0, -0.7);
  [[0, 7.4, 0, 3.0, 0], [1.9, 6.4, 0.6, 2.1, 0.06], [-1.9, 6.6, -0.4, 2.2, -0.05], [0.4, 9.0, -0.3, 2.1, 0.08], [-0.6, 6.2, 1.6, 1.8, 0.03]].forEach(([a, b, d, rr, k]) => put(g, sph(rr, 16), M(shade(c, k), { roughness: 0.85 }), a, b, d));
  return g;
}
export function treePine(parent, x, z, s, color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); parent.add(g);
  put(g, cyl(0.35, 0.5, 3, 8), M('#7a4f2e'), 0, 1.5, 0);
  [[3.2, 3.6, 4.2], [2.6, 3.2, 6.6], [1.9, 2.8, 8.8], [1.1, 2.2, 10.6]].forEach(([r, h, y], i) => put(g, new THREE.ConeGeometry(r, h, 10), M(shade(color || '#2f8f4a', i * 0.03), { roughness: 0.9 }), 0, y, 0));
  return g;
}

// ---------- street furniture
export function hydrant(p, x, z, rot) { const g = grp(p, x, z, rot); const m = M('#e8473c', { roughness: 0.4 }); put(g, cyl(0.42, 0.48, 2.2, 12), m, 0, 1.1, 0); put(g, sph(0.45, 12), m, 0, 2.25, 0); put(g, cyl(0.2, 0.2, 1.4, 8), m, 0, 1.4, 0, 0, 0, Math.PI / 2); put(g, cyl(0.6, 0.6, 0.2, 12), M('#b8352c'), 0, 0.1, 0); return g; }
export function trashcan(p, x, z, color) { const g = grp(p, x, z); const m = M(color || '#3f7a4a', { roughness: 0.5 }); put(g, cyl(0.9, 0.8, 2.8, 14), m, 0, 1.4, 0); put(g, cyl(1.0, 1.0, 0.25, 14), M(shade(color || '#3f7a4a', -0.1)), 0, 2.9, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(g, box(0.12, 2.6, 0.05), M(shade(color || '#3f7a4a', -0.08)), Math.sin(a) * 0.88, 1.4, Math.cos(a) * 0.88, 0, a, 0, false); } return g; }
export function streetSign(p, x, z, a, b, rot) { const g = grp(p, x, z, rot); put(g, cyl(0.12, 0.12, 9, 8), M('#8a9099', { metalness: 0.5, roughness: 0.4 }), 0, 4.5, 0); put(g, box(4, 0.9, 0.1), M('#ffffff', { map: T.sign(a || 'MAIN ST', '#2f7a4a', '#ffffff') }), 1.7, 8.4, 0, 0, 0, 0, false); put(g, box(4, 0.9, 0.1), M('#ffffff', { map: T.sign(b || 'ELM AVE', '#2f7a4a', '#ffffff') }), 0, 7.3, 1.7, 0, Math.PI / 2, 0, false); return g; }
export function stopSign(p, x, z, rot) { const g = grp(p, x, z, rot); put(g, cyl(0.1, 0.1, 6.5, 8), M('#8a9099', { metalness: 0.5 }), 0, 3.25, 0); const s = put(g, cyl(1.0, 1.0, 0.12, 8), M('#ffffff', { map: T.sign('STOP', '#d6302b', '#ffffff') }), 0, 6.6, 0.1, Math.PI / 2, 0, Math.PI / 8, false); return g; }
export function trafficLight(p, x, z, rot) { const g = grp(p, x, z, rot); const pole = M('#3a3f47', { metalness: 0.4, roughness: 0.4 }); put(g, cyl(0.2, 0.25, 11, 8), pole, 0, 5.5, 0); put(g, box(0.25, 0.25, 7), pole, 0, 10.8, 3.4); put(g, rbox(1.1, 3.0, 1.0, 0.2), M('#2b2f36'), 0, 9.6, 6.2); ['#ff4a3c', '#ffcf3a', '#3cff7a'].forEach((c, i) => put(g, sph(0.36, 10), M(c, { emissive: c, emissiveIntensity: i === 2 ? 1.6 : 0.15 }), 0, 10.6 - i * 0.95, 6.75, 0, 0, 0, false)); return g; }
export function powerPole(p, x, z) { const g = grp(p, x, z); const m = M('#6b4a2e', { map: rep(T.wood('#6b4a2e'), 0.3, 3) }); put(g, cyl(0.3, 0.4, 18, 8), m, 0, 9, 0); put(g, box(6, 0.4, 0.4), m, 0, 16.5, 0); [-2.6, 0, 2.6].forEach((a) => put(g, cyl(0.12, 0.12, 0.6, 6), M('#e9e4d8'), a, 17, 0)); return g; }
export function wires(p, x, z0, z1, h) { const m = M('#25282d'); const n = 10; for (const a of [-2.6, 0, 2.6]) for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; const y0 = h - Math.sin(u0 * Math.PI) * 1.4, y1 = h - Math.sin(u1 * Math.PI) * 1.4; const za = z0 + (z1 - z0) * u0, zb = z0 + (z1 - z0) * u1; const len = Math.hypot(zb - za, y1 - y0); const c = put(p, cyl(0.04, 0.04, len, 4), m, x + a, (y0 + y1) / 2, (za + zb) / 2, Math.atan2(zb - za, y1 - y0), 0, 0, false); } }
export function bench(p, x, z, rot) { const g = grp(p, x, z, rot); const w = M('#b8834f', { map: rep(T.wood('#b8834f'), 1, 0.3) }), iron = M('#2b2f36', { metalness: 0.4, roughness: 0.4 }); for (let i = 0; i < 3; i++) put(g, box(6.4, 0.18, 0.55), w, 0, 2.1, -0.65 + i * 0.65); for (let i = 0; i < 2; i++) put(g, box(6.4, 0.5, 0.15), w, 0, 2.9 + i * 0.7, -1.05, -0.15, 0, 0); [-2.8, 2.8].forEach((a) => { put(g, box(0.2, 2.1, 1.8), iron, a, 1.05, -0.1); put(g, box(0.2, 1.8, 0.2), iron, a, 3.1, -1.1); }); return g; }
export function busStop(p, x, z, rot) { const g = grp(p, x, z, rot); const fr = M('#3a3f47', { metalness: 0.4 }); [-3.5, 3.5].forEach((a) => put(g, box(0.25, 7.5, 0.25), fr, a, 3.75, -1.3)); put(g, box(7.6, 0.3, 3.2), fr, 0, 7.6, -0.2); put(g, box(7, 5.8, 0.1), M('#bfe8ff', { transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 3.9, -1.3, 0, 0, 0, false); put(g, box(2.4, 3.6, 0.15), M('#ffffff', { map: T.art(21), emissive: '#ffffff', emissiveIntensity: 0.25 }), 2.2, 4.2, -1.2, 0, 0, 0, false); bench(g, -0.8, 0.2, 0).scale.setScalar(0.8); return g; }
export function newsBox(p, x, z, color, rot) { const g = grp(p, x, z, rot); put(g, rbox(1.6, 3, 1.4, 0.12), M(color || '#3f6fd8', { roughness: 0.4 }), 0, 1.5, 0); put(g, box(1.2, 0.8, 0.05), M('#e9f4ff', { roughness: 0.1 }), 0, 2.2, 0.72, 0, 0, 0, false); return g; }
export function planter(p, x, z) { const g = grp(p, x, z); put(g, rbox(2.6, 1.6, 2.6, 0.2), M('#c9bfae', { map: rep(T.concrete(), 1, 1) }), 0, 0.8, 0); put(g, box(2.2, 0.2, 2.2), M('#5a3b22'), 0, 1.55, 0, 0, 0, 0, false); flowers(g, -0.9, -0.9, 0.9, 0.9, 10, Math.round(x * 7 + z), null); g.children.slice(-20).forEach((c) => { c.position.y += 1.5; }); bush(g, 0, 0, 0.45); g.children.slice(-3).forEach((c) => { c.position.y += 1.5; }); return g; }
export function bikeRack(p, x, z, rot) { const g = grp(p, x, z, rot); const m = M('#8a9099', { metalness: 0.6, roughness: 0.3 }); for (let i = 0; i < 3; i++) { const t = put(g, new THREE.TorusGeometry(0.9, 0.08, 6, 16, Math.PI), m, -1.6 + i * 1.6, 0.2, 0, 0, Math.PI / 2, 0); } bike(g, 0, 0.9, '#e8473c'); return g; }
export function bike(p, x, z, color, rot) { const g = grp(p, x, z, rot); const tire = M('#1f2226'), fr = M(color || '#3f6fd8', { roughness: 0.4 }); [-1.3, 1.3].forEach((a) => put(g, new THREE.TorusGeometry(0.85, 0.12, 6, 20), tire, a, 0.95, 0, 0, Math.PI / 2, 0)); put(g, cyl(0.07, 0.07, 2.6, 6), fr, 0, 1.5, 0, 0, 0, Math.PI / 2 - 0.15); put(g, cyl(0.07, 0.07, 1.4, 6), fr, -0.5, 1.2, 0, 0, 0, 0.6); put(g, cyl(0.07, 0.07, 1.4, 6), fr, 0.7, 1.4, 0, 0, 0, -0.3); put(g, box(0.7, 0.15, 0.3), M('#1f2226'), -0.4, 2.15, 0); put(g, cyl(0.06, 0.06, 1.2, 6), M('#2b2f36'), 1.0, 2.3, 0, Math.PI / 2, 0, 0); return g; }
export function manhole(p, x, z) { put(p, cyl(1.1, 1.1, 0.06, 18), M('#3b3e44', { metalness: 0.4, roughness: 0.5 }), x, 0.13, z, 0, 0, 0, false); }
export function crosswalk(p, x, z, width, rot) { const g = grp(p, x, z, rot); const m = M('#f2f2ee', { roughness: 0.8 }); for (let i = -Math.floor(width / 2.4); i <= Math.floor(width / 2.4); i++) put(g, box(1.2, 0.05, 4.5), m, i * 2.4, 0.13, 0, 0, 0, 0, false); return g; }
function grp(p, x, z, rot) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot || 0; p.add(g); return g; }
export { grp };

// ---------- cars
export function carDetailed(p, x, z, color, rot) {
  const g = grp(p, x, z, rot); const body = M(color, { roughness: 0.3, metalness: 0.15 }); const glass = M('#2c3e52', { roughness: 0.1, metalness: 0.3 }); const dark = M('#1d2025');
  put(g, rbox(4.4, 1.5, 9.4, 0.45), body, 0, 1.45, 0); put(g, rbox(3.9, 1.5, 5.0, 0.45), body, 0, 2.75, -0.6);
  put(g, box(3.6, 1.1, 0.1), glass, 0, 2.8, 1.95, -0.35, 0, 0, false); put(g, box(3.6, 1.0, 0.1), glass, 0, 2.8, -3.15, 0.35, 0, 0, false);
  [-1, 1].forEach((s) => { put(g, box(0.1, 1.0, 4.2), glass, s * 1.96, 2.8, -0.6, 0, 0, 0, false); put(g, box(0.06, 0.12, 0.5), dark, s * 2.22, 1.9, 0.6, 0, 0, 0, false); });
  put(g, rbox(4.5, 0.5, 0.4, 0.15), dark, 0, 0.95, 4.75); put(g, rbox(4.5, 0.5, 0.4, 0.15), dark, 0, 0.95, -4.75);
  [-1.5, 1.5].forEach((a) => { put(g, sph(0.38, 10), M('#fff8d8', { emissive: '#fff2c0', emissiveIntensity: 0.6 }), a, 1.6, 4.65, 0, 0, 0, false); put(g, box(0.8, 0.35, 0.1), M('#d6302b', { emissive: '#ff3020', emissiveIntensity: 0.4 }), a, 1.7, -4.72, 0, 0, 0, false); });
  [[-2.05, 3], [2.05, 3], [-2.05, -3], [2.05, -3]].forEach(([a, b]) => { put(g, cyl(0.95, 0.95, 0.75, 18), M('#1f2226', { roughness: 0.9 }), a, 0.95, b, 0, 0, Math.PI / 2); put(g, cyl(0.5, 0.5, 0.78, 12), M('#c8ccd2', { metalness: 0.6, roughness: 0.3 }), a, 0.95, b, 0, 0, Math.PI / 2, false); });
  return g;
}

// ---------- houses at human scale (front faces +z before rotation)
const STOREY = 7.6;
export function homeHouse(p, x, z, o) {
  o = Object.assign({ w: 18, d: 14, floors: 2, wall: '#f6d7a0', roof: '#c8503b', trim: '#ffffff', door: '#3f7ad8', shutter: '#3f6fd8', style: 'siding', rot: 0, night: false, seed: 1, garage: false, porch: true, chimney: true }, o);
  const r = rng(o.seed); const g = grp(p, x, z, o.rot); const H = o.floors * STOREY + 0.9;
  const wallTex = o.style === 'brick' ? T.brick(o.wall) : T.siding(o.wall);
  const W = TM(wallTex, o.w / 8, H / 8, { roughness: 0.85 }), trim = M(o.trim, { roughness: 0.6 });
  put(g, box(o.w + 0.4, 0.9, o.d + 0.4), TM(T.concrete(), o.w / 8, 0.2), 0, 0.45, 0);
  put(g, box(o.w, H - 0.9, o.d), W, 0, 0.9 + (H - 0.9) / 2, 0);
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => put(g, box(0.5, H - 0.9, 0.5), trim, a * o.w / 2, 0.9 + (H - 0.9) / 2, b * o.d / 2, 0, 0, 0, false));
  if (o.floors > 1) put(g, box(o.w + 0.2, 0.35, o.d + 0.2), trim, 0, 0.9 + STOREY, 0, 0, 0, 0, false);
  // roof
  const ov = 1.0, rh = Math.min(o.w * 0.42, 8.5); const sh = new THREE.Shape(); sh.moveTo(-o.w / 2 - ov, 0); sh.lineTo(0, rh); sh.lineTo(o.w / 2 + ov, 0); sh.lineTo(-o.w / 2 - ov, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: o.d + ov * 2, bevelEnabled: false }); rg.computeBoundingBox();
  const roofM = TM(T.shingles(o.roof), (o.w + 2) / 6, (o.d + 2) / 6, { roughness: 0.8 });
  // UVs of ExtrudeGeometry follow world units, so scale the texture down
  roofM.map = rep(T.shingles(o.roof), 0.12, 0.12);
  put(g, rg, roofM, 0, H, -o.d / 2 - ov);
  [-1, 1].forEach((s) => put(g, box(Math.hypot(o.w / 2 + ov, rh) + 0.2, 0.35, 0.3), trim, s * (o.w / 4 + ov / 2), H + rh / 2, o.d / 2 + ov + 0.05, 0, 0, -s * Math.atan2(rh, o.w / 2 + ov), false));
  if (o.chimney) { put(g, box(1.8, rh + 2.5, 1.8), TM(T.brick('#b5563c'), 0.4, 1), o.w * 0.28, H + rh / 2 + 0.6, -o.d * 0.15); put(g, box(2.1, 0.4, 2.1), M('#8a8a8a'), o.w * 0.28, H + rh + 1.9, -o.d * 0.15, 0, 0, 0, false); }
  // front: door, windows, porch, garage
  const fz = o.d / 2; const doorX = o.garage ? -o.w * 0.22 : (r() < 0.5 ? -o.w * 0.18 : 0);
  door(g, doorX, fz, o.door, trim, o.night);
  if (o.porch) { put(g, box(6.4, 0.5, 3.2), TM(T.concrete(), 1, 0.5), doorX, 0.6, fz + 1.6); put(g, box(5.4, 0.3, 1.2), TM(T.concrete(), 1, 0.3), doorX, 0.15, fz + 3.6); put(g, box(7, 0.35, 3.8), trim, doorX, 8.2, fz + 1.6); [-1, 1].forEach((s) => put(g, cyl(0.22, 0.22, 7.4, 10), trim, doorX + s * 3.0, 4.6, fz + 3.2)); lampBox(g, doorX + 2.2, 6.4, fz + 0.2, o.night); }
  const winM = M(o.night ? '#ffd98a' : '#a9d8f5', { emissive: o.night ? '#ffc870' : '#cfeeff', emissiveIntensity: o.night ? 1.1 : 0.25, roughness: 0.15, metalness: 0.1 });
  const slots = o.garage ? [o.w * 0.25] : (doorX === 0 ? [-o.w * 0.3, o.w * 0.3] : [o.w * 0.18, o.w * 0.36]);
  if (o.garage) { put(g, box(7.4, 6.2, 0.3), M(o.trim), o.w * 0.22, 3.0 + 0.9, fz + 0.08, 0, 0, 0, false); put(g, box(6.8, 5.8, 0.2), TM(T.garage('#f4f1ea'), 1, 1.4), o.w * 0.22, 3.0 + 0.9, fz + 0.2, 0, 0, 0, false); put(g, box(7, 0.1, 6), TM(T.concrete(), 1, 1), o.w * 0.22, 0.06, fz + 3, 0, 0, 0, false); }
  for (let f = 0; f < o.floors; f++) {
    const y = 0.9 + f * STOREY + 4.4; const xs = f === 0 ? slots : (o.w > 15 ? [-o.w * 0.3, 0, o.w * 0.3] : [-o.w * 0.25, o.w * 0.25]);
    for (const wx of xs) { if (f === 0 && o.garage && wx === o.w * 0.25) continue; win(g, wx, y, fz, winM, trim, M(o.shutter, { roughness: 0.6 }), f === 0); }
    // side windows (houses are often seen at an angle from the street)
    [-1, 1].forEach((s) => winSide(g, s * o.w / 2, y, 0, s, winM, trim));
  }
  put(g, box(0.9, 0.5, 0.1), M('#2b2f36'), doorX + 2.4, 7.6, fz + 0.1, 0, 0, 0, false); // house number plate
  return g;
}
function door(g, x, z, color, trim, night) {
  put(g, box(4.0, 7.3, 0.3), trim, x, 0.9 + 3.6, z + 0.05, 0, 0, 0, false);
  put(g, box(3.2, 6.6, 0.25), M(color, { roughness: 0.5 }), x, 0.9 + 3.3, z + 0.18, 0, 0, 0, false);
  const pm = M(shade(color, -0.08), { roughness: 0.5 }); put(g, box(2.3, 2.2, 0.08), pm, x, 0.9 + 4.9, z + 0.33, 0, 0, 0, false); put(g, box(2.3, 2.2, 0.08), pm, x, 0.9 + 1.9, z + 0.33, 0, 0, 0, false);
  put(g, sph(0.2, 10), M('#f2c230', { metalness: 0.7, roughness: 0.25 }), x + 1.1, 0.9 + 3.2, z + 0.42, 0, 0, 0, false);
  put(g, box(3.2, 0.06, 1.4), M('#8a5a34'), x, 0.95, z + 1.0, 0, 0, 0, false);
}
function win(g, x, y, z, glass, trim, shutterM, box1) {
  put(g, box(3.8, 4.0, 0.3), trim, x, y, z + 0.05, 0, 0, 0, false);
  put(g, box(3.2, 3.4, 0.1), glass, x, y, z + 0.16, 0, 0, 0, false);
  put(g, box(0.16, 3.4, 0.18), trim, x, y, z + 0.22, 0, 0, 0, false); put(g, box(3.2, 0.16, 0.18), trim, x, y, z + 0.22, 0, 0, 0, false);
  put(g, box(4.2, 0.3, 0.7), trim, x, y - 2.1, z + 0.3, 0, 0, 0, false);
  [-1, 1].forEach((s) => { put(g, box(1.2, 4.0, 0.15), shutterM, x + s * 2.6, y, z + 0.1, 0, 0, 0, false); for (let k = 0; k < 5; k++) put(g, box(1.0, 0.08, 0.06), M('#000000', { transparent: true, opacity: 0.12 }), x + s * 2.6, y - 1.6 + k * 0.8, z + 0.2, 0, 0, 0, false); });
  if (box1) { put(g, box(3.6, 0.7, 0.9), M('#8a5a34'), x, y - 2.65, z + 0.55, 0, 0, 0, false); flowersAt(g, x - 1.6, z + 0.35, x + 1.6, z + 0.8, y - 2.3, 7); }
}
function winSide(g, x, y, z, s, glass, trim) { put(g, box(0.3, 4.0, 3.8), trim, x + s * 0.05, y, z, 0, 0, 0, false); put(g, box(0.1, 3.4, 3.2), glass, x + s * 0.16, y, z, 0, 0, 0, false); put(g, box(0.18, 0.16, 3.2), trim, x + s * 0.22, y, z, 0, 0, 0, false); }
function flowersAt(g, x0, z0, x1, z1, y, n) { const r = rng(Math.round(x0 * 13 + y * 7)); const cols = ['#ff6b8a', '#ffd34a', '#ffffff', '#b07cff']; for (let i = 0; i < n; i++) put(g, sph(0.24, 8), M(cols[i % 4]), x0 + (x1 - x0) * (i + 0.5) / n, y + r() * 0.2, z0 + (z1 - z0) * r(), 0, 0, 0, false); }
function lampBox(g, x, y, z, night) { put(g, box(0.5, 0.9, 0.5), M('#2b2f36'), x, y, z + 0.25, 0, 0, 0, false); put(g, box(0.36, 0.6, 0.36), M('#fff1c4', { emissive: '#ffd27a', emissiveIntensity: night ? 2.0 : 0.3 }), x, y, z + 0.3, 0, 0, 0, false); }

export function picketFence(p, x0, x1, z, gapFrom, gapTo) {
  const m = M('#ffffff', { roughness: 0.7 });
  for (let x = x0; x <= x1; x += 1.1) { if (gapFrom != null && x > gapFrom && x < gapTo) continue; put(p, box(0.5, 3.0, 0.18), m, x, 1.5, z, 0, 0, 0, false); put(p, new THREE.ConeGeometry(0.36, 0.5, 4), m, x, 3.2, z, 0, Math.PI / 4, 0, false); }
  const rail = (a, b) => { if (b - a > 0.5) { put(p, box(b - a, 0.25, 0.12), m, (a + b) / 2, 1.0, z - 0.14, 0, 0, 0, false); put(p, box(b - a, 0.25, 0.12), m, (a + b) / 2, 2.3, z - 0.14, 0, 0, 0, false); } };
  if (gapFrom != null) { rail(x0, gapFrom); rail(gapTo, x1); } else rail(x0, x1);
}
export function mailbox(p, x, z, color, rot) { const g = grp(p, x, z, rot); put(g, box(0.35, 3.4, 0.35), M('#8a5a34'), 0, 1.7, 0); put(g, rbox(1.2, 1.1, 2.2, 0.4), M(color || '#2f5fc4', { roughness: 0.4 }), 0, 3.8, 0); put(g, box(0.08, 0.7, 0.35), M('#e8473c'), 0.65, 4.2, 0.4, 0, 0, 0, false); return g; }

// a row of distant buildings for depth behind the houses
export function skyline(p, z, seed) { const r = rng(seed || 3); for (let x = -160; x < 160; x += 14 + r() * 8) { const h = 18 + r() * 34, w = 10 + r() * 8; const c = ['#c9d3e0', '#d6cfe0', '#e0d6cc', '#cfe0d6'][Math.floor(r() * 4)]; put(p, box(w, h, 8), TM(T.windows(c), w / 10, h / 18, { roughness: 0.9 }), x, h / 2, z - r() * 20, 0, 0, 0, false); } }

// ---------- interior dressing
export function curtains(p, x, y, z, w, h, color) { const m = M(color || '#d86a5a', { roughness: 0.95 }); [-1, 1].forEach((s) => { for (let k = 0; k < 3; k++) put(p, cyl(0.28, 0.32, h + 1, 8), m, x + s * (w / 2 + 0.3 + k * 0.45), y - 0.2, z + 0.4, 0, 0, 0, false); }); put(p, cyl(0.08, 0.08, w + 4, 6), M('#8a5a34'), x, y + h / 2 + 0.5, z + 0.5, 0, 0, Math.PI / 2, false); put(p, box(w + 3.6, 1.0, 0.4), m, x, y + h / 2 + 0.2, z + 0.55, 0, 0, 0, false); }
export function bookshelf(p, x, z, seed, rot) { const g = grp(p, x, z, rot); const r = rng(seed || 3); const wood = TM(T.wood('#9a6a3c'), 0.5, 1); put(g, box(5.2, 8.6, 0.3), wood, 0, 4.3, -0.9); [-2.5, 2.5].forEach((a) => put(g, box(0.25, 8.6, 2.0), wood, a, 4.3, 0)); for (let s = 0; s < 5; s++) { const y = 0.3 + s * 2.0; put(g, box(5.0, 0.2, 2.0), wood, 0, y, 0); if (s === 4) break; let xx = -2.2; while (xx < 2.1) { const bw = 0.22 + r() * 0.3, bh = 1.1 + r() * 0.6; if (r() < 0.1) { xx += 0.5; continue; } put(g, box(bw, bh, 1.4), M(['#e8473c', '#3f6fd8', '#f2c230', '#43b06a', '#8a4fd1', '#f0e6d2', '#2b2f36', '#ff8a3c'][Math.floor(r() * 8)]), xx + bw / 2, y + 0.1 + bh / 2, 0.1, 0, 0, r() < 0.1 ? 0.2 : 0, false); xx += bw + 0.03; } } return g; }
export function wallShelf(p, x, y, z, seed) { const r = rng(seed || 5); put(p, box(4.5, 0.2, 1.0), TM(T.wood('#b8834f'), 0.6, 0.2), x, y, z + 0.5, 0, 0, 0, false); for (let i = 0; i < 4; i++) { const t = r(); const xx = x - 1.7 + i * 1.15; if (t < 0.4) put(p, cyl(0.3, 0.25, 0.7, 10), M(['#e8473c', '#f2efe8', '#43b0c9'][i % 3]), xx, y + 0.45, z + 0.5, 0, 0, 0, false); else if (t < 0.7) { put(p, cyl(0.25, 0.2, 0.5, 8), M('#c9935a'), xx, y + 0.35, z + 0.5, 0, 0, 0, false); put(p, sph(0.4, 8), M('#4fa944'), xx, y + 0.85, z + 0.5, 0, 0, 0, false); } else put(p, box(0.9, 0.8, 0.15), M('#ffffff', { map: T.art(seed * 3 + i) }), xx, y + 0.5, z + 0.3, -0.15, 0, 0, false); } }
export function frameArt(p, x, y, z, w, h, seed, rot) { const g = grp(p, x, z, rot); g.position.y = y; put(g, box(w + 0.4, h + 0.4, 0.2), M('#5a3b22'), 0, 0, 0, 0, 0, 0, false); put(g, box(w, h, 0.1), M('#ffffff', { map: T.art(seed) }), 0, 0, 0.1, 0, 0, 0, false); return g; }
export function ceilingLamp(p, x, y, z, on) { put(p, cyl(0.04, 0.04, 2.5, 4), M('#2b2f36'), x, y + 1.25, z, 0, 0, 0, false); put(p, new THREE.ConeGeometry(1.4, 1.2, 16, 1, true), M('#f2efe8', { side: THREE.DoubleSide, emissive: '#ffe0a0', emissiveIntensity: on ? 0.8 : 0.1 }), x, y, z, 0, 0, 0, false); put(p, sph(0.35, 10), M('#fff6d8', { emissive: '#ffe7a0', emissiveIntensity: on ? 2.5 : 0.6 }), x, y - 0.4, z, 0, 0, 0, false); }
export function doorInterior(p, x, z, rot, color) { const g = grp(p, x, z, rot); const trim = M('#ffffff'); put(g, box(4.2, 7.6, 0.4), trim, 0, 3.8, 0); put(g, box(3.4, 7.0, 0.3), M(color || '#c9935a', { map: rep(T.wood(color || '#c9935a'), 0.5, 1) }), 0, 3.5, 0.12); put(g, sph(0.2, 8), M('#f2c230', { metalness: 0.7 }), 1.2, 3.4, 0.35, 0, 0, 0, false); return g; }
export function switchPlate(p, x, y, z) { put(p, box(0.5, 0.8, 0.08), M('#f7f5f0'), x, y, z, 0, 0, 0, false); }
export function plantPot(p, x, z, s) { const g = grp(p, x, z); g.scale.setScalar(s || 1); put(g, cyl(0.9, 0.7, 1.6, 12), M('#d0703c'), 0, 0.8, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(g, new THREE.ConeGeometry(0.35, 2.4, 6), M(i % 2 ? '#3fa84a' : '#4fb84a'), Math.sin(a) * 0.4, 2.6, Math.cos(a) * 0.4, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); } return g; }
export function couch(p, x, z, color, rot) { const g = grp(p, x, z, rot); const c = M(color, { roughness: 0.95 }), c2 = M(shade(color, 0.06), { roughness: 0.95 }); put(g, rbox(10, 1.8, 4, 0.4), c, 0, 1.4, 0); put(g, rbox(10, 3.4, 1.2, 0.5), c, 0, 2.8, -1.6); [-1, 1].forEach((s) => put(g, rbox(1.2, 2.8, 4, 0.5), c, s * 5, 2.0, 0)); for (let i = 0; i < 3; i++) put(g, rbox(2.9, 0.8, 3.0, 0.35), c2, -3 + i * 3, 2.6, 0.3); put(g, rbox(1.8, 1.8, 0.6, 0.3), M('#f2c230', { roughness: 0.95 }), -3.4, 3.4, -0.8, 0.2, 0.2, 0.15); put(g, rbox(1.8, 1.8, 0.6, 0.3), M('#43b0c9', { roughness: 0.95 }), 3.4, 3.4, -0.8, 0.2, -0.2, -0.15); [-4.4, 4.4].forEach((a) => [-1.4, 1.4].forEach((b) => put(g, cyl(0.15, 0.1, 0.5, 6), M('#3a2a1a'), a, 0.25, b))); return g; }
export function coffeeTable(p, x, z) { const g = grp(p, x, z); const w = TM(T.wood('#8a5a34'), 0.6, 0.4); put(g, rbox(6, 0.3, 3, 0.1), w, 0, 1.8, 0); [[-2.7, -1.2], [2.7, -1.2], [-2.7, 1.2], [2.7, 1.2]].forEach(([a, b]) => put(g, box(0.25, 1.7, 0.25), w, a, 0.85, b)); put(g, cyl(0.3, 0.28, 0.6, 10), M('#ffffff'), 1.6, 2.25, 0.4, 0, 0, 0, false); put(g, box(1.6, 0.1, 1.2), M('#e8473c'), -1.2, 2.0, 0, 0, 0.3, 0, false); put(g, box(1.5, 0.1, 1.1), M('#3f6fd8'), -1.1, 2.1, 0.1, 0, -0.1, 0, false); return g; }
export function tvStand(p, x, z, rot, on) { const g = grp(p, x, z, rot); put(g, box(7, 2.2, 2.4), TM(T.wood('#5a3b22'), 0.8, 0.3), 0, 1.1, 0); put(g, rbox(7.4, 4.4, 0.3, 0.1), M('#15171b', { roughness: 0.3 }), 0, 4.6, 0); put(g, box(7.0, 4.0, 0.1), M(on ? '#5fb4ff' : '#20252e', { emissive: on ? '#4a9cff' : '#000000', emissiveIntensity: on ? 0.9 : 0, roughness: 0.1 }), 0, 4.6, 0.17, 0, 0, 0, false); put(g, box(1.4, 0.8, 1.0), M('#2b2f36'), 2.4, 2.6, 0.4); return g; }
export function floorLamp(p, x, z, on) { const g = grp(p, x, z); put(g, cyl(0.7, 0.8, 0.2, 12), M('#2b2f36'), 0, 0.1, 0); put(g, cyl(0.08, 0.08, 6.5, 6), M('#2b2f36'), 0, 3.3, 0); put(g, cyl(0.8, 1.3, 1.6, 14, 1, true), M('#fff1c4', { emissive: '#ffd27a', emissiveIntensity: on ? 1.4 : 0.15, side: THREE.DoubleSide }), 0, 6.9, 0, 0, 0, 0, false); if (on) { const l = new THREE.PointLight('#ffd08a', 10, 16, 1.8); l.position.set(0, 6.6, 0); g.add(l); } return g; }
export function kitchenRun(p, x0, x1, z, accent, night) {
  const cab = M(accent || '#5a8f6a', { roughness: 0.55 }), top = M('#ece7dc', { roughness: 0.35 }), handle = M('#c8ccd2', { metalness: 0.7, roughness: 0.3 });
  for (let x = x0; x < x1 - 0.1; x += 3.4) { put(p, box(3.3, 3.8, 3.0), cab, x + 1.7, 1.9, z + 1.5); put(p, box(1.6, 0.12, 0.12), handle, x + 1.7, 3.2, z + 3.06, 0, 0, 0, false); put(p, box(3.3, 3.0, 1.6), cab, x + 1.7, 9.2, z + 0.8); put(p, box(0.12, 1.2, 0.12), handle, x + 2.9, 8.2, z + 1.66, 0, 0, 0, false); }
  put(p, box(x1 - x0 + 0.2, 0.35, 3.3), top, (x0 + x1) / 2, 3.95, z + 1.6);
  put(p, box(x1 - x0, 3.4, 0.1), TM(T.subway('#f4f1ea'), (x1 - x0) / 6, 0.8), (x0 + x1) / 2, 5.8, z + 0.06, 0, 0, 0, false);
  const sx = (x0 + x1) / 2 - 3; put(p, box(3, 0.1, 2), M('#9aa1ab', { metalness: 0.6, roughness: 0.25 }), sx, 4.15, z + 1.5, 0, 0, 0, false); put(p, cyl(0.1, 0.1, 1.4, 6), handle, sx, 4.8, z + 0.6, 0, 0, 0, false); put(p, cyl(0.08, 0.08, 1.0, 6), handle, sx, 5.5, z + 1.0, Math.PI / 2, 0, 0, false);
  const st = (x0 + x1) / 2 + 4; put(p, box(3.3, 0.1, 2.8), M('#22252a', { roughness: 0.3 }), st, 4.17, z + 1.6, 0, 0, 0, false); [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.7], [0.8, 0.7]].forEach(([a, b]) => put(p, new THREE.TorusGeometry(0.45, 0.06, 6, 16), M('#55595f'), st + a, 4.25, z + 1.6 + b, Math.PI / 2, 0, 0, false));
  put(p, cyl(0.7, 0.6, 0.9, 14), M('#e8473c', { roughness: 0.4 }), st + 0.8, 4.7, z + 1.0, 0, 0, 0, false);
  put(p, rbox(2.4, 1.4, 1.6, 0.15), M('#2b2f36'), (x0 + x1) / 2 + 0.5, 4.85, z + 0.9);
  put(p, cyl(0.9, 0.6, 0.6, 14), M('#f2efe8'), (x0 + x1) / 2 - 7, 4.4, z + 1.6, 0, 0, 0, false); ['#ff4a3c', '#ffd34a', '#7cdc6a', '#ff9a3c'].forEach((c, i) => put(p, sph(0.32, 8), M(c), (x0 + x1) / 2 - 7.3 + (i % 2) * 0.6, 4.85 + Math.floor(i / 2) * 0.3, z + 1.4 + (i % 2) * 0.3, 0, 0, 0, false));
}
export function fridge(p, x, z, rot) { const g = grp(p, x, z, rot); put(g, rbox(3.6, 8.2, 3.2, 0.2), M('#eef1f4', { roughness: 0.25, metalness: 0.1 }), 0, 4.1, 0); put(g, box(3.5, 0.08, 0.1), M('#b7bcc4'), 0, 5.6, 1.62, 0, 0, 0, false); [6.8, 3.8].forEach((y) => put(g, box(0.2, 1.6, 0.3), M('#9aa1ab', { metalness: 0.6 }), 1.4, y, 1.72, 0, 0, 0, false)); ['#e8473c', '#f2c230', '#3f6fd8', '#43b06a'].forEach((c, i) => put(g, box(0.4, 0.4, 0.06), M(c), -1.0 + i * 0.5, 6.6 - (i % 2) * 0.6, 1.62, 0, 0, 0, false)); put(g, box(1.0, 1.3, 0.04), M('#ffffff', { map: T.art(41) }), -0.6, 4.4, 1.63, 0, 0, 0.1, false); return g; }
export function bedDetailed(p, x, z, color, rot) { const g = grp(p, x, z, rot); const wood = TM(T.wood('#8a5a34'), 0.6, 0.6); put(g, box(7, 1.4, 10.4), wood, 0, 0.9, 0); put(g, rbox(6.8, 1.0, 10, 0.3), M('#ffffff'), 0, 2.1, 0); put(g, rbox(7.0, 0.6, 7.0, 0.3), M(color || '#5a7fc4', { map: rep(T.wallpaper(color || '#5a7fc4', shade(color || '#5a7fc4', 0.12), 'stripes'), 1, 1) }), 0, 2.6, 1.5); [-1.6, 1.6].forEach((a) => put(g, rbox(2.8, 0.8, 1.8, 0.35), M('#f8f8f8'), a, 2.9, -3.8)); put(g, box(7.2, 5.2, 0.6), wood, 0, 2.6, -5.2); put(g, box(7.2, 3.4, 0.5), wood, 0, 1.7, 5.2); return g; }
export function nightstand(p, x, z, on) { const g = grp(p, x, z); put(g, box(2.2, 2.6, 2.0), TM(T.wood('#9a6a3c'), 0.3, 0.3), 0, 1.3, 0); put(g, box(1.6, 0.1, 0.1), M('#c8ccd2'), 0, 1.9, 1.02, 0, 0, 0, false); put(g, cyl(0.3, 0.4, 1.2, 10), M('#e8dcc8'), 0, 3.2, 0, 0, 0, 0, false); put(g, cyl(0.5, 0.8, 1.0, 12, 1, true), M('#fff1c4', { emissive: '#ffd27a', emissiveIntensity: on ? 1.2 : 0.1, side: THREE.DoubleSide }), 0, 4.2, 0, 0, 0, 0, false); return g; }
export function deskSetup(p, x, z, rot) { const g = grp(p, x, z, rot); const w = TM(T.wood('#c9a06a'), 0.6, 0.3); put(g, box(6.5, 0.3, 3), w, 0, 3.2, 0); [-3, 3].forEach((a) => put(g, box(0.3, 3.1, 2.8), w, a, 1.55, 0)); put(g, rbox(3.2, 2.0, 0.2, 0.08), M('#15171b'), 0, 4.7, -0.8); put(g, box(3.0, 1.8, 0.05), M('#6fb8ff', { emissive: '#4a9cff', emissiveIntensity: 0.6 }), 0, 4.7, -0.68, 0, 0, 0, false); put(g, box(0.3, 1.2, 0.3), M('#15171b'), 0, 3.9, -0.9, 0, 0, 0, false); put(g, box(2.4, 0.1, 0.9), M('#2b2f36'), 0, 3.4, 0.6, 0, 0, 0, false); put(g, cyl(0.3, 0.28, 0.6, 10), M('#e8473c'), 2.4, 3.65, 0.4, 0, 0, 0, false); return g; }
export function officeChair(p, x, z, rot) { const g = grp(p, x, z, rot); put(g, rbox(2.4, 0.5, 2.4, 0.2), M('#2b2f36'), 0, 2.2, 0); put(g, rbox(2.4, 2.8, 0.4, 0.2), M('#2b2f36'), 0, 3.8, -1.1); put(g, cyl(0.15, 0.15, 1.8, 6), M('#8a9099', { metalness: 0.5 }), 0, 1.1, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; put(g, box(0.2, 0.15, 1.4), M('#2b2f36'), Math.sin(a) * 0.7, 0.2, Math.cos(a) * 0.7, 0, a, 0); } return g; }
export function storeShelf(p, x, z, seed, rot) {
  const g = grp(p, x, z, rot); const r = rng(seed || 2); put(g, box(9, 7.4, 1.0), M('#f1ede6'), 0, 3.7, -1.0);
  for (let s = 0; s < 4; s++) { const y = 0.5 + s * 1.9; put(g, box(9, 0.18, 2.4), M('#d8d2c6'), 0, y, 0); put(g, box(9, 0.4, 0.06), M('#ffe14a'), 0, y - 0.05, 1.22, 0, 0, 0, false); let xx = -4.3; while (xx < 4.1) { const k = r(); const c = ['#e8473c', '#f2c230', '#3f6fd8', '#43b06a', '#ff8ad6', '#ff9a3c', '#8a4fd1', '#ffffff'][Math.floor(r() * 8)]; if (k < 0.45) { const w = 0.7 + r() * 0.4, h = 1.0 + r() * 0.5; for (let d = 0; d < 2; d++) put(g, box(w, h, 0.7), M(c), xx + w / 2, y + 0.1 + h / 2, 0.6 - d * 0.8, 0, 0, 0, false); xx += w + 0.08; } else if (k < 0.8) { for (let d = 0; d < 2; d++) put(g, cyl(0.28, 0.28, 0.9 + r() * 0.3, 10), M(c, { roughness: 0.35, metalness: 0.2 }), xx + 0.3, y + 0.6, 0.6 - d * 0.7, 0, 0, 0, false); xx += 0.66; } else { put(g, cyl(0.25, 0.32, 1.3, 10), M(c, { roughness: 0.15 }), xx + 0.32, y + 0.75, 0.5, 0, 0, 0, false); put(g, cyl(0.12, 0.12, 0.35, 8), M('#2b2f36'), xx + 0.32, y + 1.55, 0.5, 0, 0, 0, false); xx += 0.72; } } }
  put(g, box(9.2, 0.6, 2.6), M('#c9c2b4'), 0, 0.3, 0); return g;
}
export function drinkFridge(p, x, z, rot) { const g = grp(p, x, z, rot); put(g, box(8, 8.4, 3), M('#e8edf2', { roughness: 0.3 }), 0, 4.2, 0); put(g, box(7.4, 7.2, 0.1), M('#cfe8ff', { emissive: '#bfe0ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.55 }), 0, 4.4, 1.52, 0, 0, 0, false); const r = rng(33); for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) put(g, cyl(0.25, 0.25, 1.1, 8), M(['#e8473c', '#43b06a', '#f2c230', '#3f6fd8', '#ff8a3c'][Math.floor(r() * 5)], { emissive: '#ffffff', emissiveIntensity: 0.05 }), -3.2 + i * 0.8, 1.6 + s * 1.75, 0.6, 0, 0, 0, false); return g; }
export function checkout(p, x, z, rot) { const g = grp(p, x, z, rot); put(g, box(9, 3.4, 3), M('#c0392b', { roughness: 0.5 }), 0, 1.7, 0); put(g, box(9.2, 0.3, 3.3), M('#f2efe8'), 0, 3.5, 0); put(g, box(5, 0.1, 1.6), M('#2b2f36', { roughness: 0.9 }), -1.8, 3.7, 0.2, 0, 0, 0, false); put(g, rbox(1.8, 1.4, 1.4, 0.15), M('#3a3f47'), 2.8, 4.4, -0.2); put(g, box(1.5, 0.8, 0.06), M('#7fe0a0', { emissive: '#5fe090', emissiveIntensity: 0.9 }), 2.8, 4.6, 0.52, 0, 0, 0, false); put(g, cyl(0.06, 0.06, 2.4, 6), M('#8a9099'), 4.2, 4.6, 0, 0, 0, 0, false); put(g, box(1.3, 0.9, 0.1), M('#ffffff', { map: T.sign('OPEN', '#43b06a', '#ffffff') }), 4.2, 5.9, 0, 0, 0, 0, false); return g; }
export function hangingSign(p, x, y, z, text, color) { put(p, cyl(0.03, 0.03, 2.5, 4), M('#8a9099'), x - 2, y + 1.6, z, 0, 0, 0, false); put(p, cyl(0.03, 0.03, 2.5, 4), M('#8a9099'), x + 2, y + 1.6, z, 0, 0, 0, false); put(p, box(5.4, 1.4, 0.15), M('#ffffff', { map: T.sign(text, color || '#3f6fd8', '#ffffff') }), x, y, z, 0, 0, 0, false); }
export function panelLight(p, x, y, z) { put(p, box(6, 0.2, 1.4), M('#ffffff', { emissive: '#fffaf0', emissiveIntensity: 1.4 }), x, y, z, 0, 0, 0, false); }
export function fountain(p, x, z) { const g = grp(p, x, z); const st = TM(T.concrete(), 2, 0.4); put(g, cyl(5, 5.4, 1.4, 24), st, 0, 0.7, 0); put(g, cyl(4.5, 4.5, 0.2, 24), M('#5ab4ff', { roughness: 0.1, metalness: 0.2, emissive: '#2a6fb0', emissiveIntensity: 0.2 }), 0, 1.25, 0, 0, 0, 0, false); put(g, cyl(0.6, 0.8, 3.4, 12), st, 0, 2.6, 0); put(g, cyl(2.2, 1.6, 0.5, 18), st, 0, 4.4, 0); put(g, sph(0.5, 10), M('#bfe6ff', { transparent: true, opacity: 0.7, emissive: '#8fd0ff', emissiveIntensity: 0.4 }), 0, 5.2, 0, 0, 0, 0, false); return g; }
export function picnicTable(p, x, z, rot) { const g = grp(p, x, z, rot); const w = TM(T.wood('#b8834f'), 1, 0.3); put(g, box(7, 0.3, 3.2), w, 0, 3.0, 0); [-1, 1].forEach((s) => { put(g, box(7, 0.25, 1.2), w, 0, 1.8, s * 2.6); [-2.6, 2.6].forEach((a) => put(g, box(0.3, 3.0, 0.3), w, a, 1.5, s * 1.0, s * 0.35, 0, 0)); }); return g; }
export function rock(p, x, z, s) { const m = new THREE.DodecahedronGeometry(1, 0); put(p, m, M('#9aa1ab', { roughness: 1, flatShading: true }), x, 0.5 * (s || 1), z, 0.3, x, 0.2).scale.set(1.3 * (s || 1), 0.8 * (s || 1), 1 * (s || 1)); }
export function tent(p, x, z, color, rot) { const g = grp(p, x, z, rot); const c = M(color || '#e8473c', { roughness: 0.8 }), wh = M('#ffffff', { roughness: 0.8 }); [-3.5, 3.5].forEach((a) => [-3, 3].forEach((b) => put(g, cyl(0.15, 0.15, 6, 6), M('#e9e4d8'), a, 3, b))); for (let i = 0; i < 8; i++) put(g, new THREE.ConeGeometry(0.01, 0.01, 3), c, 0, 0, 0, 0, 0, 0, false); const roof = put(g, new THREE.ConeGeometry(5.4, 3.2, 4, 1), c, 0, 7.6, 0, 0, Math.PI / 4, 0); for (let i = 0; i < 8; i++) put(g, box(0.9, 0.9, 0.1), i % 2 ? c : wh, -3.2 + i * 0.9, 5.6, 3.05, 0, 0, Math.PI / 4, false); put(g, box(7, 3.2, 2.6), TM(T.wood('#c9a06a'), 1, 0.5), 0, 1.6, 1.6); return g; }
export function stringLights(p, x0, x1, y, z, seed) { const r = rng(seed || 7), cols = ['#ff5a5a', '#ffd34a', '#5ad1ff', '#a46bff', '#6bff8f']; for (let i = 0; i <= 16; i++) { const u = i / 16; put(p, sph(0.16, 8), M(cols[i % 5], { emissive: cols[i % 5], emissiveIntensity: 1.6 }), x0 + (x1 - x0) * u, y - Math.sin(u * Math.PI) * 0.9, z, 0, 0, 0, false); } }
