// Places for the town stories. Each builder fills a Group whose stage (where people stand) is around the origin,
// x from -10..10 and z from 0 (front) back to -14. The engine moves each set far apart and shows one at a time.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, mat, house, tree, lamp, car, bunting, townHall, voxelClouds } from './world.js';
import { buildProp, PROPS } from './props.js';

const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r == null ? Math.min(w, h, d) * 0.06 : r);
const add = (g, geo, m, x, y, z, shadow) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = shadow !== false; o.receiveShadow = true; g.add(o); return o; };
const P = (g, name, x, y, z, ry, s, opts) => { const spec = typeof name === 'string' ? PROPS[name] : name; if (!spec) return null; const o = buildProp(typeof spec === 'function' ? spec(opts || {}) : spec); o.position.set(x, y, z); o.rotation.y = ry || 0; if (s) o.scale.multiplyScalar(s); g.add(o); return o; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const wood = (c1, c2) => canvasTex(256, 256, (g) => { g.fillStyle = c1; g.fillRect(0, 0, 256, 256); g.fillStyle = c2; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 3); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 60 : 140; x < 256; x += 200) g.fillRect(x, y, 3, 32); });
const grassM = () => mat('#6cc35a', { roughness: 1 });

function room(g, o) {
  // floor, back wall, side walls (open to the camera), ceiling trim
  o = Object.assign({ w: 30, d: 20, h: 12, wall: '#f4e3c8', floor: ['#c98f5b', '#a8713f'], trim: '#ffffff' }, o);
  const ft = wood(o.floor[0], o.floor[1]); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(4, 3);
  add(g, new THREE.BoxGeometry(o.w, 0.4, o.d + 10), mat('#ffffff', { map: ft, roughness: 0.7 }), 0, -0.2, -o.d / 2 + 5, false);
  const wm = mat(o.wall, { roughness: 0.9 });
  add(g, new THREE.BoxGeometry(o.w, o.h, 0.6), wm, 0, o.h / 2, -o.d, false);
  [-1, 1].forEach((s) => add(g, new THREE.BoxGeometry(0.6, o.h, o.d + 10), wm, s * o.w / 2, o.h / 2, -o.d / 2 + 5, false));
  add(g, new THREE.BoxGeometry(o.w, 0.6, 0.3), mat(o.trim), 0, 0.3, -o.d + 0.45, false);
  add(g, new THREE.BoxGeometry(o.w, o.h * 0.04, 0.3), mat(o.trim), 0, o.h - 0.3, -o.d + 0.45, false);
  return o;
}
function windowOn(g, x, y, z, w, h, night) {
  add(g, rb(w + 0.8, h + 0.8, 0.4), mat('#ffffff'), x, y, z, false);
  add(g, new THREE.BoxGeometry(w, h, 0.2), mat(night ? '#1c2a5c' : '#9ad7ff', { emissive: night ? '#0a1030' : '#bfe8ff', emissiveIntensity: night ? 0.3 : 0.6 }), x, y, z + 0.12, false);
  add(g, new THREE.BoxGeometry(0.2, h, 0.3), mat('#ffffff'), x, y, z + 0.2, false); add(g, new THREE.BoxGeometry(w, 0.2, 0.3), mat('#ffffff'), x, y, z + 0.2, false);
}
function chalkTex(text) { return canvasTex(1024, 512, (g) => { g.fillStyle = '#2f5a3c'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#8a5a34'; g.lineWidth = 30; g.strokeRect(0, 0, 1024, 512); g.fillStyle = '#f4f4ee'; g.font = '64px "Archivo Black", Arial'; g.textAlign = 'center'; String(text || 'RULE #1').split('\n').slice(0, 3).forEach((l, i) => g.fillText(l.slice(0, 22), 512, 170 + i * 110)); }); }
function signTex(text, bg, fg) { return canvasTex(1024, 256, (g) => { g.fillStyle = bg || '#c0392b'; g.fillRect(0, 0, 1024, 256); g.fillStyle = fg || '#fff'; g.font = '120px "Archivo Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(text || '').slice(0, 14), 512, 136); }); }

export const SETS = {
  // the main street (road along z, houses both sides, town hall at the far end)
  street(g, o) {
    const r = rng(o.seed || 9), RW = 16, SW = 6, L = 150;
    add(g, new THREE.BoxGeometry(400, 0.1, 400), grassM(), 0, -0.15, -100, false);
    add(g, new THREE.BoxGeometry(RW, 0.2, L + 40), mat('#4b4f58', { roughness: 0.95 }), 0, 0, -L / 2 + 10, false);
    for (let z = 20; z > -L; z -= 8) add(g, new THREE.BoxGeometry(0.5, 0.05, 4), mat('#f4f4f4'), 0, 0.13, z, false);
    [-1, 1].forEach((s) => add(g, new THREE.BoxGeometry(SW, 0.6, L + 40), mat('#d9d6cf', { roughness: 0.9 }), s * (RW / 2 + SW / 2), 0.3, -L / 2 + 10, false));
    for (let z = 6, i = 0; z > -L + 10; z -= 17, i++) {
      [-1, 1].forEach((s) => {
        const w = 13 + r() * 3, h = 9 + r() * 7;
        house(g, s * (RW / 2 + SW + w / 2 + 1), z, { w, h, d: 12, rot: s > 0 ? -Math.PI / 2 : Math.PI / 2, color: ['#f6d7a0', '#a8d8ff', '#ffc2cf', '#c9f2b0', '#ffe08a', '#d7c2ff', '#ffb98a'][Math.floor(r() * 7)], roof: ['#d0533c', '#3f6fd8', '#8a4fd1', '#2f8f5a', '#c0392b', '#e07b2a'][Math.floor(r() * 6)], glow: o.night ? 1.6 : 0.15 });
        if (i % 2 === 0) tree(g, s * (RW / 2 + SW - 1.2), z - 8, 1.6 + r() * 0.4);
        else lamp(g, s * (RW / 2 + 1.2), z - 8, !!o.night);
      });
      if (r() < 0.45) car(g, (r() < 0.5 ? -1 : 1) * (RW / 2 - 2.8), z - 4, ['#e8473c', '#3f6fd8', '#f2c230', '#43b06a', '#ffffff'][Math.floor(r() * 5)], 0);
      if (o.fair && i % 2 === 1 && z > -70) bunting(g, -RW / 2 - SW, RW / 2 + SW, 12, z, i);
    }
    townHall(g, 0, -L - 4);
    return { stage: [0, 0, 0], aerial: { from: [0, 70, 60], to: [0, 0, -70] } };
  },
  fair(g, o) { const r = SETS.street(g, Object.assign({}, o, { fair: true })); P(g, 'ferris', 30, 0, -40, 0.4, 1.6); P(g, 'stall', -10, 0.6, -18, Math.PI / 2, 1); P(g, 'stall', 10, 0.6, -26, -Math.PI / 2, 1, { color: '#3f6fd8' }); P(g, 'balloons', -9, 0.6, -6, 0, 1); return r; },
  // a suburban house front: lawn, porch, path, mailbox, fence, sidewalk and road in front
  housefront(g, o) {
    add(g, new THREE.BoxGeometry(300, 0.1, 300), grassM(), 0, -0.1, -60, false);
    add(g, new THREE.BoxGeometry(300, 0.2, 14), mat('#4b4f58', { roughness: 0.95 }), 0, 0, 14, false);
    add(g, new THREE.BoxGeometry(300, 0.5, 5), mat('#d9d6cf'), 0, 0.25, 4.5, false);
    house(g, 0, -20, { w: 20, h: 13, d: 14, color: o.wall || '#f6e08a', roof: o.roof || '#4a4f63', glow: o.night ? 1.6 : 0.15 });
    add(g, new THREE.BoxGeometry(8, 0.8, 4), mat('#ffffff'), 0, 0.4, -11, false);
    add(g, new THREE.BoxGeometry(3, 0.12, 9), mat('#e2ddd2'), 0, 0.06, -4.5, false);
    P(g, 'mailbox', 6, 0.5, 2, 0, 1); P(g, 'bush', -6, 0, -10, 0, 1.2); P(g, 'bush', 6.5, 0, -10.5, 0, 1); P(g, 'fence', -14, 0, 1.5, 0, 1); P(g, 'fence', 14, 0, 1.5, 0, 1);
    house(g, -32, -20, { w: 18, h: 11, d: 14, color: '#a8d8ff', roof: '#c0392b', glow: o.night ? 1.6 : 0.15 }); house(g, 32, -20, { w: 18, h: 12, d: 14, color: '#ffc2cf', roof: '#2f8f5a', glow: o.night ? 1.6 : 0.15 });
    tree(g, -18, -6, 2); tree(g, 19, -8, 1.8); lamp(g, -9, 3.5, !!o.night);
    return { stage: [0, 0, 0], aerial: { from: [0, 40, 40], to: [0, 0, -10] } };
  },
  home(g, o) { // living room
    const R = room(g, { wall: o.wall || '#f4e3c8' });
    windowOn(g, -8, 6.5, -R.d + 0.4, 6, 5, o.night); windowOn(g, 8, 6.5, -R.d + 0.4, 6, 5, o.night);
    P(g, 'sofa', 0, 0, -16, 0, 1.2, { color: o.accent || '#d86a5a' }); P(g, 'lamp_floor', 7.5, 0, -16, 0, 1, { on: !!o.night }); P(g, 'plant', -12, 0, -17, 0, 1.3); P(g, 'rug', 0, 0.05, -9, 0, 1.4); P(g, 'frame', -2, 8.5, -R.d + 0.4, 0, 1); P(g, 'frame', 3, 8.2, -R.d + 0.4, 0, 0.8, { color: '#f3c6c6' }); P(g, 'tv', -11, 0, -6, Math.PI / 2, 1);
    return { stage: [0, 0, -2], interior: true };
  },
  kitchen(g, o) {
    const R = room(g, { wall: o.wall || '#eef4f0' });
    windowOn(g, 0, 7, -R.d + 0.4, 7, 4.5, o.night);
    for (let x = -13; x <= 13; x += 4.4) { add(g, rb(4.2, 4, 3), mat(o.accent || '#5a8f6a'), x, 2, -R.d + 2, false); add(g, new THREE.BoxGeometry(4.4, 0.4, 3.4), mat('#e9e4da'), x, 4.2, -R.d + 2, false); }
    P(g, 'fridge', 13, 0, -14, 0, 1); P(g, 'table', 0, 0, -7, 0, 1.3); P(g, 'chair', -4, 0, -7, Math.PI / 2, 1.1); P(g, 'chair', 4, 0, -7, -Math.PI / 2, 1.1);
    return { stage: [0, 0, -1], interior: true };
  },
  bedroom(g, o) {
    const R = room(g, { wall: o.wall || '#cfe3f7' });
    windowOn(g, 6, 6.5, -R.d + 0.4, 6, 5, o.night);
    P(g, 'bed', -6, 0, -14, 0, 1.2, { color: o.accent || '#5a7fc4' }); P(g, 'desk', 9, 0, -15, 0, 1); P(g, 'lamp_floor', -12, 0, -16, 0, 0.9, { on: !!o.night });
    return { stage: [0, 0, -1], interior: true };
  },
  school(g, o) {
    const R = room(g, { wall: o.wall || '#f2ecd8', floor: ['#e8e2d4', '#d8d0c0'] });
    const cb = add(g, new THREE.BoxGeometry(16, 6, 0.3), mat('#ffffff', { map: chalkTex(o.board || 'RULE #1') }), 0, 6.5, -R.d + 0.5, false);
    windowOn(g, -12, 6.5, -R.d + 0.4, 4, 5, o.night); windowOn(g, 12, 6.5, -R.d + 0.4, 4, 5, o.night);
    P(g, 'clock', 0, 10.4, -R.d + 0.5, 0, 1);
    for (let row = 0; row < 3; row++) for (let c = -1; c <= 1; c++) if (!(row === 0 && c === 0)) P(g, 'desk_school', c * 7, 0, -6 - row * 5 + 8, 0, 1);
    P(g, 'desk', -9, 0, -15, 0, 1.1);
    return { stage: [0, 0, -2], interior: true };
  },
  store(g, o) {
    const R = room(g, { wall: o.wall || '#fbefe0', floor: ['#f1e8d8', '#e0d4c0'] });
    add(g, new THREE.BoxGeometry(14, 2.6, 0.3), mat('#ffffff', { map: signTex(o.sign || 'STORE', o.accent || '#c0392b') }), 0, 10, -R.d + 0.5, false);
    [-11, 11].forEach((x) => P(g, 'shelf', x, 0, -14, 0, 1.2)); P(g, 'shelf', -5, 0, -17, 0, 1.2); P(g, 'shelf', 5, 0, -17, 0, 1.2);
    P(g, 'counter', 0, 0, -9, 0, 1.2);
    return { stage: [0, 0, 0], interior: true };
  },
  park(g, o) {
    add(g, new THREE.BoxGeometry(400, 0.1, 400), grassM(), 0, -0.05, -80, false);
    add(g, new THREE.CylinderGeometry(9, 9, 0.12, 40), mat('#4aa8e8', { roughness: 0.2, metalness: 0.1 }), 14, 0.02, -22, false);
    const path = add(g, new THREE.BoxGeometry(5, 0.08, 120), mat('#e3cf9f'), -2, 0.02, -30, false);
    P(g, 'bench', -7, 0, -6, Math.PI / 2, 1.1); P(g, 'bench', 4, 0, -14, -Math.PI / 2, 1.1); P(g, 'slide', -14, 0, -20, 0.4, 1.2); P(g, 'swing', 12, 0, -6, -0.3, 1.2);
    const r = rng(5); for (let i = 0; i < 18; i++) tree(g, (r() - 0.5) * 120, -20 - r() * 70, 1.4 + r() * 1.2, ['#4fb84a', '#5cc24f', '#3fa84a', '#7ccf5a'][i % 4]);
    lamp(g, -5, -2, !!o.night); lamp(g, 6, -26, !!o.night);
    return { stage: [0, 0, 0], aerial: { from: [0, 50, 40], to: [0, 0, -30] } };
  },
  void(g, o) { // plain colour backdrop for title cards and symbolic moments
    add(g, new THREE.BoxGeometry(400, 0.1, 400), mat(o.floor || '#e9e2d2', { roughness: 1 }), 0, -0.05, -50, false);
    return { stage: [0, 0, 0], plain: true };
  },
};
export const SET_NAMES = Object.keys(SETS);
