// More places for town stories. Built with the same detail kit; registered into SETS by sets.js.
// Every builder returns { stage, camBox?, interior?, aerial?, wade? }. wade zones lower people standing in water.
import * as THREE from 'three';
import { rng } from './world.js';
import * as D from './detail.js';
const { M, TM, T, put, G } = D;

const shade = (hex, k) => { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + k))); return '#' + c.getHexString(); };
const signTex = (text, bg, fg) => T.sign(text, bg || '#c0392b', fg || '#ffffff');
const water = (o) => M(o && o.color || '#3fb4f0', { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.78, emissive: '#1f7fc0', emissiveIntensity: 0.25 });
function chair(g, x, z, rot, color) { const c = D.grp(g, x, z, rot); const m = M(color || '#c98f5b'); put(c, G.box(2.2, 0.3, 2.2), m, 0, 2, 0); put(c, G.box(2.2, 2.6, 0.3), m, 0, 3.3, -1); [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([a, b]) => put(c, G.box(0.22, 1.9, 0.22), M('#5a3b22'), a, 0.95, b)); return c; }
function table(g, x, z, w, d, color) { const t = D.grp(g, x, z); const m = TM(T.wood(color || '#b8834f'), w / 6, d / 6); put(t, G.box(w, 0.35, d), m, 0, 3.2, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(t, G.box(0.3, 3.1, 0.3), M(shade(color || '#b8834f', -0.15)), a * (w / 2 - 0.4), 1.55, b * (d / 2 - 0.4))); return t; }
function palm(g, x, z, s) { const p = D.grp(g, x, z); p.scale.setScalar(s || 1); const trunk = M('#a8794a', { roughness: 0.9 }); for (let i = 0; i < 7; i++) put(p, G.cyl(0.42 - i * 0.03, 0.48 - i * 0.03, 1.5, 8), trunk, Math.sin(i * 0.3) * 0.4 * i * 0.2, 0.75 + i * 1.45, 0, 0, 0, -0.05 * i); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = put(p, G.box(0.9, 0.12, 5), M(i % 2 ? '#3fa84a' : '#4fb84a', { roughness: 0.9 }), Math.sin(a) * 2, 10.2, Math.cos(a) * 2, 0.45, a, 0); } for (let i = 0; i < 3; i++) put(p, G.sph(0.45, 8), M('#6b4a2a'), Math.sin(i * 2) * 0.5, 9.8, Math.cos(i * 2) * 0.5); return p; }
function umbrella(g, x, z, color) { const u = D.grp(g, x, z); put(u, G.cyl(0.1, 0.1, 6.5, 6), M('#e9e4d8'), 0, 3.25, 0); for (let i = 0; i < 8; i++) put(u, new THREE.ConeGeometry(3.6, 1.4, 8, 1, true, i * Math.PI / 4, Math.PI / 4), M(i % 2 ? '#ffffff' : (color || '#e8473c'), { side: THREE.DoubleSide, roughness: 0.8 }), 0, 6.6, 0, 0, 0, 0); return u; }
function lounger(g, x, z, rot, color) { const l = D.grp(g, x, z, rot); const m = M(color || '#ffffff'); put(l, G.box(2.4, 0.3, 6), m, 0, 1.2, 0.6); put(l, G.box(2.4, 0.3, 2.6), m, 0, 2.0, -2.8, -0.6, 0, 0); [[-1, -1.8], [1, -1.8], [-1, 3], [1, 3]].forEach(([a, b]) => put(l, G.box(0.2, 1.1, 0.2), M('#9aa1ab'), a, 0.55, b)); put(l, G.box(2.0, 0.12, 4.6), M(color === '#ffffff' ? '#43b0c9' : '#ffffff'), 0, 1.4, 0.8, 0, 0, 0, false); return l; }
function seatRow(g, x, z, n, color, rot) { const s = D.grp(g, x, z, rot); for (let i = 0; i < n; i++) { put(s, D.G.rbox(2.2, 0.6, 2.2, 0.2), M(color || '#c0392b'), (i - (n - 1) / 2) * 2.5, 1.9, 0); put(s, D.G.rbox(2.2, 2.4, 0.5, 0.2), M(color || '#c0392b'), (i - (n - 1) / 2) * 2.5, 3.2, -1.0); } put(s, G.box(n * 2.5, 1.6, 2.2), M('#2b2f36'), 0, 0.8, 0); return s; }
function cow(g, x, z, rot) { const c = D.grp(g, x, z, rot); const w = M('#ffffff', { roughness: 0.9 }), b = M('#2b2f36', { roughness: 0.9 }); put(c, D.G.rbox(4.4, 2.4, 2.2, 0.3), w, 0, 3.0, 0); put(c, D.G.rbox(1.6, 1.0, 2.25, 0.2), b, -0.8, 3.4, 0); put(c, D.G.rbox(1.8, 1.7, 1.6, 0.3), w, 2.8, 3.6, 0); put(c, D.G.rbox(0.9, 0.8, 1.3, 0.2), M('#f3b6b6'), 3.7, 3.1, 0); [[-1.6, -0.7], [-1.6, 0.7], [1.6, -0.7], [1.6, 0.7]].forEach(([a, d]) => put(c, G.box(0.6, 1.8, 0.6), w, a, 0.9, d)); [-0.6, 0.6].forEach((d) => put(c, new THREE.ConeGeometry(0.15, 0.6, 6), M('#e9e4d8'), 2.9, 4.7, d)); put(c, G.sph(0.12, 6), b, 3.5, 3.9, 0.55); put(c, G.sph(0.12, 6), b, 3.5, 3.9, -0.55); return c; }
function pig(g, x, z, rot) { const p = D.grp(g, x, z, rot); const m = M('#f7a8b8', { roughness: 0.8 }); put(p, D.G.rbox(2.6, 1.6, 1.6, 0.4), m, 0, 1.6, 0); put(p, D.G.rbox(1.2, 1.2, 1.3, 0.3), m, 1.6, 1.9, 0); put(p, G.cyl(0.35, 0.35, 0.3, 10), M('#f08aa0'), 2.3, 1.8, 0, 0, 0, Math.PI / 2); [[-0.8, -0.5], [-0.8, 0.5], [0.8, -0.5], [0.8, 0.5]].forEach(([a, d]) => put(p, G.box(0.4, 0.8, 0.4), m, a, 0.4, d)); return p; }
function chicken(g, x, z, rot) { const c = D.grp(g, x, z, rot); const m = M('#ffffff'); put(c, G.sph(0.6, 10), m, 0, 0.9, 0); put(c, G.sph(0.38, 10), m, 0.5, 1.5, 0); put(c, new THREE.ConeGeometry(0.12, 0.3, 6), M('#f2a23a'), 0.9, 1.5, 0, 0, 0, -Math.PI / 2); put(c, G.box(0.1, 0.3, 0.3), M('#e8473c'), 0.5, 1.9, 0); return c; }
function hay(g, x, z, rot) { put(g, G.cyl(1.4, 1.4, 2.6, 16), M('#e2c15a', { roughness: 1 }), x, 1.4, z, 0, rot || 0, Math.PI / 2); }
function torch(g, x, y, z, night) { put(g, G.cyl(0.12, 0.08, 1.4, 6), M('#5a3b22'), x, y, z); put(g, G.sph(0.32, 8), M('#ffb13a', { emissive: '#ff8a1a', emissiveIntensity: 2.2 }), x, y + 0.9, z, 0, 0, 0, false); const l = new THREE.PointLight('#ff9a3a', 14, 18, 1.6); l.position.set(x, y + 1.2, z); g.add(l); }
function stalactite(g, x, y, z, s, up) { put(g, new THREE.ConeGeometry(0.6 * s, 3 * s, 6), M('#6a6370', { roughness: 1, flatShading: true }), x, y, z, up ? 0 : Math.PI, 0, 0); }
function crystal(g, x, z, color, s) { const c = D.grp(g, x, z); for (let i = 0; i < 4; i++) put(c, new THREE.ConeGeometry(0.4 * (s || 1), 2.2 * (s || 1) * (1 - i * 0.15), 5), M(color || '#7fd3ff', { emissive: color || '#7fd3ff', emissiveIntensity: 1.1, roughness: 0.2, flatShading: true }), Math.sin(i * 2) * 0.5, 1 * (s || 1), Math.cos(i * 2) * 0.5, Math.sin(i) * 0.3, 0, Math.cos(i * 3) * 0.3, false); return c; }
function shopFront(g, x, z, w, h, color, name, rot) {
  const s = D.grp(g, x, z, rot); const wall = TM(T.brick(color), w / 8, h / 8);
  put(s, G.box(w, h, 10), wall, 0, h / 2, -5);
  put(s, G.box(w - 1, 0.4, 0.8), M('#ffffff'), 0, 7.6, 0.2, 0, 0, 0, false);
  put(s, G.box(w * 0.8, 1.8, 0.3), M('#ffffff', { map: signTex(name, shade(color, -0.25), '#ffffff') }), 0, 9.0, 0.2, 0, 0, 0, false);
  put(s, G.box(w - 2, 5.4, 0.15), M('#bfe8ff', { roughness: 0.05, metalness: 0.2, emissive: '#cfeeff', emissiveIntensity: 0.35 }), -1, 3.6, 0.08, 0, 0, 0, false);
  put(s, G.box(3, 6.6, 0.2), M(shade(color, -0.3)), w / 2 - 2.2, 3.3, 0.12, 0, 0, 0, false);
  for (let i = 0; i < Math.floor(w / 2.2); i++) put(s, G.box(2.2, 0.15, 3), M(i % 2 ? '#ffffff' : shade(color, 0.1)), -w / 2 + 1.1 + i * 2.2, 7.2, 1.4, 0.35, 0, 0, false);
  for (let f = 1; f < Math.floor(h / 7); f++) for (let i = 0; i < 3; i++) put(s, G.box(2.6, 3.4, 0.2), M('#a9d8f5', { emissive: '#cfeeff', emissiveIntensity: 0.25 }), -w / 3 + i * w / 3, 4 + f * 7, 0.08, 0, 0, 0, false);
  return s;
}

export function moreSets(ctx) {
  const { room, ground, streetLamp, lot, P } = ctx;
  const S = {
    // a busier town centre: shops both sides, taxis, a bus stop, a plaza with a statue
    downtown(g, o) {
      const r = rng(o.seed || 21), RW = 16, SW = 7, night = !!o.night;
      put(g, G.box(500, 0.2, 500), TM(T.concrete(), 60, 60), 0, -0.12, -100, 0, 0, 0, false);
      put(g, G.box(RW, 0.22, 240), TM(T.asphalt(), RW / 8, 30), 0, 0, -80, 0, 0, 0, false);
      for (let z = 30; z > -190; z -= 9) put(g, G.box(0.45, 0.05, 4.5), M('#f2e6a0'), 0, 0.14, z, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(SW, 0.6, 240), TM(T.concrete(), SW / 4, 48), s * (RW / 2 + SW / 2), 0.3, -80, 0, 0, 0, false));
      const names = (o.signs || ['BURGERS', 'LAUNDRY', 'PAWN SHOP', 'PIZZA', 'NAILS', 'PHARMACY', 'BOOKS', 'BANK', 'TACOS', 'GYM', 'DONUTS', 'CAFE', 'TOYS', 'HARDWARE']);
      const cols = ['#b5563c', '#c97a4a', '#8a5a4a', '#a8a29a', '#c9b08a', '#7a8aa0', '#b84a5a', '#6a9a7a'];
      let k = 0; for (let z = 24; z > -180; z -= 14) [-1, 1].forEach((s) => { const w = 13, h = 14 + Math.floor(r() * 3) * 7; shopFront(g, s * (RW / 2 + SW + 0.2), z, w, h, cols[Math.floor(r() * cols.length)], names[k++ % names.length], s < 0 ? Math.PI / 2 : -Math.PI / 2); });
      for (let z = 20; z > -170; z -= 22) [-1, 1].forEach((s) => streetLamp(g, s * (RW / 2 + 1), z - (s > 0 ? 11 : 0), night, z > -30));
      D.busStop(g, -(RW / 2 + 4), -16, Math.PI / 2); D.newsBox(g, RW / 2 + 1.5, -24, '#e8473c', -Math.PI / 2); D.hydrant(g, RW / 2 + 1.4, -8); D.trashcan(g, -(RW / 2 + 1.5), -30); D.bench(g, RW / 2 + 4, -34, -Math.PI / 2); D.planter(g, -(RW / 2 + 3.5), -44); D.planter(g, RW / 2 + 3.5, -50);
      D.crosswalk(g, 0, 14, RW, 0); D.trafficLight(g, RW / 2 + 1, 18, Math.PI); D.streetSign(g, -(RW / 2 + 1.2), 16, 'MAIN ST', 'MARKET ST');
      for (let z = -40, i = 0; z > -170; z -= 18, i++) if (r() < 0.6) D.carDetailed(g, (i % 2 ? 1 : -1) * (RW / 2 - 2.6), z, i % 3 === 0 ? '#f2c230' : ['#e8473c', '#3f6fd8', '#ffffff', '#2b2f36'][i % 4], i % 2 ? Math.PI : 0);
      D.skyline(g, -240, 13); D.skyline(g, -300, 17);
      return { stage: [0, 0, 0], aerial: { from: [0, 70, 50], to: [0, 0, -70] }, camBox: { x: [-7, 7] } };
    },
    // public pool: tiled deck around a sunken pool, diving board, loungers, umbrellas, lifeguard chair
    pool(g, o) {
      const PW = 22, PD = 26, cz = -16; const deck = TM(T.tiles('#f4f1ea', '#e3ddd0'), 6, 6);
      const grass = TM(T.grass(), 40, 40, { roughness: 1 }); [[-260, 0, 440, 500], [260, 0, 440, 500]].forEach(([x, y, w, d]) => put(g, G.box(w, 0.2, d), grass, x, -0.12, -80, 0, 0, 0, false)); put(g, G.box(80, 0.2, 200), grass, 0, -0.12, -150, 0, 0, 0, false); put(g, G.box(80, 0.2, 200), grass, 0, -0.12, 105, 0, 0, 0, false);
      put(g, G.box(80, 0.4, 16), deck, 0, -0.2, cz + PD / 2 + 8, 0, 0, 0, false); put(g, G.box(80, 0.4, 20), deck, 0, -0.2, cz - PD / 2 - 10, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(29, 0.4, PD), deck, s * (PW / 2 + 14.5), -0.2, cz, 0, 0, 0, false));
      const tile = TM(T.tiles('#6fd0f0', '#5ac0e8'), 6, 1);
      put(g, G.box(PW, 0.3, PD), TM(T.tiles('#6fd0f0', '#5ac0e8'), 6, 6), 0, -4.2, cz, 0, 0, 0, false);
      [-1, 1].forEach((s) => { put(g, G.box(0.4, 4.2, PD), tile, s * PW / 2, -2.1, cz, 0, 0, 0, false); put(g, G.box(PW, 4.2, 0.4), tile, 0, -2.1, cz + s * PD / 2, 0, 0, 0, false); });
      put(g, G.box(PW, 0.1, PD), water(), 0, -0.7, cz, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(PW + 1.2, 0.3, 0.8), M('#ffffff'), 0, 0.1, cz + s * (PD / 2 + 0.2), 0, 0, 0, false)); [-1, 1].forEach((s) => put(g, G.box(0.8, 0.3, PD + 1.2), M('#ffffff'), s * (PW / 2 + 0.2), 0.1, cz, 0, 0, 0, false));
      for (let i = 0; i < 5; i++) put(g, G.box(0.2, 0.25, PD - 2), M('#2f6fe0'), -PW / 2 + 3 + i * 4, -4.0, cz, 0, 0, 0, false);
      const db = D.grp(g, 0, cz - PD / 2 - 1); put(db, G.box(1.6, 2, 2.4), M('#ffffff'), 0, 1, -2); put(db, G.box(1.4, 0.25, 7), M('#2f6fe0'), 0, 2.1, 1.5);
      const lg = D.grp(g, PW / 2 + 5, cz); put(lg, G.box(3, 0.3, 2.4), M('#ffffff'), 0, 6, 0); [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]].forEach(([a, b]) => put(lg, G.box(0.25, 6, 0.25), M('#ffffff'), a, 3, b)); put(lg, G.box(3, 2.4, 0.2), M('#e8473c'), 0, 7.4, -1.1); umbrella(lg, 0, 0, '#e8473c').position.y = 2;
      [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) lounger(g, s * (PW / 2 + 6 + (i % 2) * 6), cz - 8 + i * 8, s < 0 ? Math.PI / 2 : -Math.PI / 2, ['#ffffff', '#f2c230', '#e8473c'][i]); umbrella(g, s * (PW / 2 + 9), cz - 4, s < 0 ? '#3f6fd8' : '#43b06a'); });
      put(g, new THREE.TorusGeometry(1.2, 0.45, 10, 20), M('#ff8ad6', { roughness: 0.4 }), -4, -0.55, cz + 3, Math.PI / 2, 0, 0, false); put(g, new THREE.TorusGeometry(1.0, 0.4, 10, 20), M('#f2c230', { roughness: 0.4 }), 5, -0.55, cz - 6, Math.PI / 2, 0, 0, false);
      for (let x = -40; x <= 40; x += 2.2) put(g, G.box(0.15, 4, 0.15), M('#9aa1ab', { metalness: 0.6 }), x, 2, cz - PD / 2 - 19, 0, 0, 0, false); put(g, G.box(80, 0.15, 0.15), M('#9aa1ab', { metalness: 0.6 }), 0, 3.9, cz - PD / 2 - 19, 0, 0, 0, false);
      for (let i = 0; i < 6; i++) palm(g, -36 + i * 14, cz - PD / 2 - 24, 1.1);
      put(g, G.box(12, 6, 5), TM(T.brick('#e8e0d0'), 2, 1), -22, 3, cz - PD / 2 - 14); put(g, G.box(10, 1.6, 0.2), M('#ffffff', { map: signTex('POOL', '#2f6fe0', '#ffffff') }), -22, 5, cz - PD / 2 - 11.4, 0, 0, 0, false);
      return { stage: [0, 0, 0], aerial: { from: [0, 45, 38], to: [0, 0, -16] }, wade: [{ x0: -PW / 2, x1: PW / 2, z0: cz - PD / 2, z1: cz + PD / 2, depth: 2.9 }] };
    },
    beach(g, o) {
      put(g, G.box(400, 0.2, 120), M('#f2dca0', { roughness: 1, map: T.concrete() }), 0, -0.12, 20, 0, 0, 0, false);
      put(g, G.box(400, 0.2, 400), water({ color: '#2fa0e0' }), 0, -0.5, -220, 0, 0, 0, false);
      put(g, G.box(400, 0.15, 14), water({ color: '#6fd0f0' }), 0, -0.3, -36, 0, 0, 0, false);
      for (let i = 0; i < 8; i++) put(g, G.box(30 + i * 3, 0.1, 0.5), M('#ffffff', { transparent: true, opacity: 0.7 }), (i - 4) * 18, -0.2, -30 - (i % 3) * 3, 0, 0, 0, false);
      [[-10, -10, '#e8473c'], [8, -14, '#43b06a'], [18, -4, '#3f6fd8']].forEach(([x, z, c]) => { umbrella(g, x, z, c); put(g, G.box(3, 0.08, 6), M(c), x + 2, 0.02, z + 1, 0, 0.2, 0, false); });
      lounger(g, -14, -4, 0.3, '#ffffff'); lounger(g, 13, -10, -0.3, '#f2c230');
      for (let i = 0; i < 9; i++) palm(g, -60 + i * 15, 18 + (i % 2) * 6, 1 + (i % 3) * 0.12);
      const tw = D.grp(g, -24, -14); [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].forEach(([a, b]) => put(tw, G.box(0.3, 7, 0.3), M('#ffffff'), a, 3.5, b)); put(tw, G.box(4.4, 3, 4.4), M('#e8473c'), 0, 8.5, 0); put(tw, new THREE.ConeGeometry(3.6, 2, 4), M('#ffffff'), 0, 11, 0, 0, Math.PI / 4, 0);
      const pier = D.grp(g, 30, -20); put(pier, G.box(6, 0.4, 60), TM(T.wood('#b8834f'), 1, 10), 0, 1.5, -20); for (let z = 8; z > -50; z -= 6) [-2.8, 2.8].forEach((a) => put(pier, G.cyl(0.3, 0.3, 4, 8), M('#8a5a34'), a, 0, z));
      D.picnicTable(g, 22, 4, 0.2); put(g, G.box(1.2, 1, 1), M('#43b0c9'), -6, 0.5, -2, 0, 0.4, 0); put(g, G.sph(0.9, 14), M('#ffffff', { map: T.art(3) }), 4, 0.9, -6, 0, 0, 0, false);
      for (let i = 0; i < 12; i++) D.rock(g, -50 + i * 9, 30, 0.8 + (i % 3) * 0.4);
      return { stage: [0, 0, 0], aerial: { from: [0, 40, 50], to: [0, 0, -20] }, wade: [{ x0: -200, x1: 200, z0: -400, z1: -30, depth: 2.2 }] };
    },
    // dark rock cave with crystals, stalactites, torches and a pool
    cave(g, o) {
      const rock = M('#5e5866', { roughness: 1, flatShading: true }), rock2 = M('#4e4956', { roughness: 1, flatShading: true }); const r = rng(31);
      put(g, G.box(80, 0.4, 70), M('#4a4450', { roughness: 1, map: T.concrete() }), 0, -0.2, -20, 0, 0, 0, false);
      for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 1.4 + Math.PI * 0.8, rad = 22 + r() * 4; const x = Math.cos(a) * rad, z = Math.sin(a) * rad - 16; const s = 4 + r() * 5; put(g, new THREE.DodecahedronGeometry(s, 0), i % 2 ? rock : rock2, x, s * 0.6, z, r(), r(), r()); }
      put(g, new THREE.SphereGeometry(30, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#3a3540', { roughness: 1, side: THREE.BackSide, flatShading: true }), 0, 0, -16, 0, 0, 0, false);
      for (let i = 0; i < 24; i++) stalactite(g, (r() - 0.5) * 40, 16 + r() * 6, -16 + (r() - 0.5) * 36, 0.7 + r() * 1.2, false);
      for (let i = 0; i < 10; i++) stalactite(g, (r() - 0.5) * 36, 1.2, -18 + (r() - 0.5) * 26, 0.5 + r() * 0.8, true);
      ['#7fd3ff', '#c47fff', '#7fffb0', '#ff7fd3'].forEach((c, i) => crystal(g, -14 + i * 9, -26 + (i % 2) * 6, c, 1 + (i % 2) * 0.5));
      torch(g, -10, 4, -6, true); torch(g, 10, 4, -10, true); torch(g, 0, 5, -30, true);
      put(g, G.cyl(6, 6, 0.1, 24), water({ color: '#2a7fb0' }), 8, 0.05, -22, 0, 0, 0, false);
      put(g, G.box(3, 2, 2), TM(T.wood('#8a5a34'), 1, 1), -6, 1, -18); put(g, G.box(3.2, 0.3, 2.2), M('#f2c230', { metalness: 0.6, roughness: 0.3 }), -6, 2.2, -18); for (let i = 0; i < 6; i++) put(g, G.cyl(0.4, 0.4, 0.12, 10), M('#f2c230', { metalness: 0.7, roughness: 0.25, emissive: '#7a5a00', emissiveIntensity: 0.3 }), -6 + (i - 3) * 0.6, 2.45 + (i % 2) * 0.12, -18 + (i % 3) * 0.3, 0.4, 0, 0, false);
      return { stage: [0, 0, -2], camBox: { x: [-14, 14], z: [-30, 10], y: [1, 13] }, defaultLook: 'cave' };
    },
    // a tiled tunnel (subway or road) with lights down both walls
    tunnel(g, o) {
      const L = 160, W = 22, H = 13; const tile = TM(T.subway(o.wall || '#e8e4d8'), L / 8, 2);
      put(g, G.box(W, 0.4, L), TM(T.concrete(), 4, 30), 0, -0.2, -L / 2 + 20, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(0.6, H, L), tile, s * W / 2, H / 2, -L / 2 + 20, 0, 0, 0, false));
      put(g, new THREE.CylinderGeometry(W / 2, W / 2, L, 24, 1, true, Math.PI / 2, Math.PI), M(o.wall || '#d8d4c8', { side: THREE.BackSide, roughness: 0.9 }), 0, H, -L / 2 + 20, Math.PI / 2, 0, 0, false);
      for (let z = 16; z > -L + 20; z -= 10) [-1, 1].forEach((s) => put(g, G.box(0.3, 0.6, 4), M('#fff6d8', { emissive: '#ffe7a0', emissiveIntensity: 1.6 }), s * (W / 2 - 0.4), H - 1.5, z, 0, 0, 0, false));
      [-2.2, 2.2].forEach((x) => put(g, G.box(0.4, 0.4, L), M('#8a9099', { metalness: 0.7, roughness: 0.3 }), x, 0.2, -L / 2 + 20, 0, 0, 0, false)); for (let z = 16; z > -L + 20; z -= 2.4) put(g, G.box(6.4, 0.2, 0.8), M('#5a3b22'), 0, 0.05, z, 0, 0, 0, false);
      [-1, 1].forEach((s) => { for (let z = 8; z > -60; z -= 26) put(g, G.box(0.1, 4, 8), M('#ffffff', { map: T.art(Math.abs(Math.round(z)) + (s > 0 ? 5 : 0)) }), s * (W / 2 - 0.35), 4.5, z, 0, 0, 0, false); });
      put(g, G.box(0.1, 2, 6), M('#ffffff', { map: signTex(o.sign || 'MAIN ST', '#2f6fe0') }), -(W / 2 - 0.35), 8, -4, 0, Math.PI / 2, 0, false);
      const l1 = new THREE.PointLight('#fff2d0', 18, 30, 1.5); l1.position.set(0, H - 2, -4); g.add(l1);
      return { stage: [0, 0, 0], camBox: { x: [-9, 9], y: [1, H - 1] }, defaultLook: 'tunnel' };
    },
    // inside a city bus: rows of seats, poles, windows, the driver's seat at the front
    bus(g, o) {
      const W = 16, L = 46, H = 10; const body = M(o.color || '#f2c230', { roughness: 0.5 });
      put(g, G.box(W, 0.4, L), M('#5a5f68', { roughness: 0.9 }), 0, -0.2, -L / 2 + 8, 0, 0, 0, false);
      [-1, 1].forEach((s) => { put(g, G.box(0.5, 3.2, L), body, s * W / 2, 1.6, -L / 2 + 8, 0, 0, 0, false); put(g, G.box(0.5, 1.4, L), body, s * W / 2, H - 0.7, -L / 2 + 8, 0, 0, 0, false); put(g, G.box(0.2, H - 4.6, L), M('#bfe8ff', { transparent: true, opacity: 0.35, emissive: '#cfeeff', emissiveIntensity: 0.4 }), s * W / 2, 3.2 + (H - 4.6) / 2, -L / 2 + 8, 0, 0, 0, false); for (let z = 6; z > -L + 8; z -= 6) put(g, G.box(0.6, H - 4.6, 0.4), body, s * W / 2, 3.2 + (H - 4.6) / 2, z, 0, 0, 0, false); });
      put(g, G.box(W, 0.5, L), M('#f4f1ea'), 0, H, -L / 2 + 8, 0, 0, 0, false); for (let z = 4; z > -L + 8; z -= 8) put(g, G.box(4, 0.2, 1.2), M('#ffffff', { emissive: '#fffaf0', emissiveIntensity: 1.2 }), 0, H - 0.3, z, 0, 0, 0, false);
      put(g, G.box(W, H, 0.5), body, 0, H / 2, -L + 8, 0, 0, 0, false); put(g, G.box(W - 2, 4, 0.3), M('#bfe8ff', { transparent: true, opacity: 0.4 }), 0, 6, -L + 8.3, 0, 0, 0, false);
      for (let z = -4; z > -L + 14; z -= 9) [-1, 1].forEach((s) => { seatRow(g, s * 6.2, z, 3, o.seats || '#3f6fd8', s < 0 ? Math.PI / 2 : -Math.PI / 2); });
      for (let z = 2; z > -L + 10; z -= 8.4) [-1, 1].forEach((s) => put(g, G.cyl(0.12, 0.12, H, 8), M('#f2c230', { metalness: 0.5, roughness: 0.3 }), s * 2.8, H / 2, z, 0, 0, 0, false));
      put(g, G.cyl(0.08, 0.08, L, 6), M('#c8ccd2', { metalness: 0.6 }), -3.5, H - 1.4, -L / 2 + 8, Math.PI / 2, 0, 0, false); put(g, G.cyl(0.08, 0.08, L, 6), M('#c8ccd2', { metalness: 0.6 }), 3.5, H - 1.4, -L / 2 + 8, Math.PI / 2, 0, 0, false);
      put(g, G.box(8, 0.8, 0.2), M('#111111', { map: signTex(o.sign || '42 DOWNTOWN', '#111111', '#ffb13a') }), 0, H - 1.6, -L + 8.5, 0, 0, 0, false);
      // the view outside: a strip of town scrolling past is suggested by a painted backdrop
      [-1, 1].forEach((s) => put(g, G.box(0.1, 20, L * 2), M('#ffffff', { map: T.windows('#cfd8e6') }), s * (W / 2 + 12), 8, -L / 2 + 8, 0, 0, 0, false));
      ground(g, 300, -40);
      return { stage: [0, 0, -4], interior: true, camBox: { x: [-6.5, 6.5], z: [-36, 7], y: [2, H - 1.2] }, defaultLook: 'indoor' };
    },
    // inside a car (toy scale so people fit): two front seats, back seat, dashboard, windshield
    car(g, o) {
      // seen from just outside the windshield: hood at the bottom of the frame, pillars and roof edge framing the people
      const c = o.color || '#e8473c'; const body = M(c, { roughness: 0.3, metalness: 0.2, name: 'shell' });
      const seat = M(o.seats || '#2b2f36', { roughness: 0.8 }), trim = M('#1d2026', { roughness: 0.6, name: 'shell' }), chrome = M('#d8dde4', { metalness: 0.8, roughness: 0.25, name: 'shell' });
      const glass = M('#cfe8ff', { transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3 });
      // floor and lower body sides
      put(g, G.box(17, 0.4, 24), M('#3a3f47'), 0, -0.2, -4, 0, 0, 0, false);
      [-1, 1].forEach((s) => { put(g, D.G.rbox(0.8, 3.8, 24, 0.35), body, s * 8.6, 1.9, -4); put(g, G.box(0.1, 4.4, 15), glass, s * 8.5, 6.0, -5, 0, 0, 0, false); put(g, G.box(0.5, 4.4, 0.6), trim, s * 8.6, 6.0, -1.6, 0, 0, 0, false); });
      // roof: ends at the top of the windshield, rounded edge
      put(g, D.G.rbox(17.6, 0.7, 16, 0.3), body, 0, 8.6, -6.4);
      put(g, D.G.rbox(17.2, 0.5, 1.0, 0.2), trim, 0, 8.3, 1.4);
      // windshield frame: two slanted pillars, glass with a couple of reflection streaks, wipers
      const tilt = Math.atan2(4.6, 6.2), len = Math.hypot(4.6, 6.2);
      [-1, 1].forEach((s) => put(g, D.G.rbox(0.7, len, 0.7, 0.25), body, s * 8.4, 5.6, 4.6, -tilt, 0, 0));
      put(g, G.box(16.2, len, 0.1), glass, 0, 5.6, 4.6, -tilt, 0, 0, false);
      [-3.5, 3.0].forEach((x) => put(g, G.box(5.2, 0.14, 0.2), trim, x, 2.6, 7.9, 0, 0, 0.12, false));
      // dashboard inside the glass, wheel, a screen and a dangling air freshener
      put(g, D.G.rbox(16, 1.2, 2.6, 0.4), M('#2b2f36', { roughness: 0.6, name: 'shell' }), 0, 2.0, 6.1);
      put(g, new THREE.TorusGeometry(1.1, 0.16, 8, 24), M('#15171b'), -4, 2.75, 4.0, -0.9, 0, 0, false); put(g, G.cyl(0.12, 0.12, 1.4, 6), M('#15171b'), -4, 2.6, 4.9, 0.6, 0, 0, false);
      put(g, G.box(2.4, 1.0, 0.1), M('#4a9cff', { emissive: '#4a9cff', emissiveIntensity: 0.6 }), 1.6, 3.0, 5.2, -0.3, 0, 0, false);
      put(g, G.cyl(0.02, 0.02, 1.2, 4), M('#222'), 0, 7.4, 2.2, 0, 0, 0, false); put(g, new THREE.ConeGeometry(0.35, 0.8, 3), M('#43b06a'), 0, 6.5, 2.2, Math.PI, 0, 0, false);
      put(g, G.box(2.4, 0.5, 0.3), trim, 0, 7.9, 2.0, 0, 0, 0, false);
      // hood: a long rounded panel in front of the windshield, sloping away from the camera's view line
      put(g, D.G.rbox(17.4, 0.9, 4.6, 0.4), body, 0, 1.9, 9.6, 0.12, 0, 0);
      put(g, G.box(17.6, 0.3, 0.4), chrome, 0, 1.5, 11.9, 0, 0, 0, false);
      // side mirrors
      [-1, 1].forEach((s) => { put(g, D.G.rbox(1.8, 1.1, 0.8, 0.3), body, s * 9.9, 4.4, 5.4); put(g, G.box(1.4, 0.8, 0.05), chrome, s * 9.9, 4.4, 5.0, 0, 0, 0, false); });
      // seats facing the camera (people sit on them with pose sit)
      [-4, 4].forEach((x) => { put(g, D.G.rbox(3.6, 1.1, 3.4, 0.35), seat, x, 0.55, 0.4); put(g, D.G.rbox(3.6, 3.6, 0.9, 0.35), seat, x, 2.6, -1.6); put(g, D.G.rbox(1.9, 1.1, 0.8, 0.3), seat, x, 4.9, -1.6); });
      put(g, D.G.rbox(14, 1.1, 3.4, 0.35), seat, 0, 0.55, -8.6); put(g, D.G.rbox(14, 3.4, 0.9, 0.35), seat, 0, 2.5, -10.6);
      put(g, G.box(16, 4, 0.1), glass, 0, 6.2, -15.6, 0.25, 0, 0, false); put(g, D.G.rbox(17, 3.6, 0.8, 0.3), body, 0, 1.9, -16);
      // the road: under and all around the car, receding behind it
      put(g, G.box(60, 0.2, 500), TM(T.asphalt(), 8, 60), 0, -0.15, -100, 0, 0, 0, false);
      for (let z = 60; z > -340; z -= 12) put(g, G.box(0.45, 0.05, 5), M('#f2e6a0'), -14, -0.03, z, 0, 0, 0, false);
      for (let i = 0; i < 14; i++) D.treeRound(g, (i % 2 ? 1 : -1) * (30 + (i % 3) * 8), 40 - i * 22, 1.3);
      put(g, G.box(800, 0.2, 800), TM(T.grass(), 80, 80, { roughness: 1 }), 0, -0.3, -150, 0, 0, 0, false);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-6.5, 6.5], z: [12.5, 30], y: [5.6, 7.8] }, defaultLook: 'day', noOcclude: true, seats: { driver: [-4, 0.4], passenger: [4, 0.4], back: [[-4.5, -8.6], [0, -8.6], [4.5, -8.6]] } };
    },
    diner(g, o) {
      const R = room(g, Object.assign({ paper: ['#f6e6c8', '#e8473c', 'stripes'], floor: 'tiles', tiles: ['#ffffff', '#1d1d22'] }, o));
      const red = M('#d6302b', { roughness: 0.35 });
      put(g, G.box(24, 3.4, 2.6), M('#c8ccd2', { metalness: 0.6, roughness: 0.25 }), 2, 1.7, -14); put(g, G.box(24.4, 0.3, 3.2), M('#ffffff'), 2, 3.55, -14);
      for (let i = 0; i < 7; i++) { const x = -8 + i * 3.4; put(g, G.cyl(0.15, 0.15, 2.6, 8), M('#c8ccd2', { metalness: 0.6 }), x, 1.3, -10.8); put(g, G.cyl(0.9, 0.9, 0.4, 14), red, x, 2.8, -10.8); }
      put(g, G.box(34, 7, 0.4), M('#f4f1ea'), 0, 8, -R.d + 0.3, 0, 0, 0, false); put(g, G.box(12, 2.4, 0.2), M('#ffffff', { map: signTex(o.sign || "MEL'S DINER", '#e8473c', '#ffffff') }), 0, 12.5, -R.d + 0.6, 0, 0, 0, false);
      put(g, G.box(14, 3, 0.15), M('#1d1d22'), -9, 9, -R.d + 0.6, 0, 0, 0, false); put(g, G.box(13, 0.4, 0.2), M('#ffd34a', { emissive: '#ffd34a', emissiveIntensity: 0.5 }), -9, 10, -R.d + 0.7, 0, 0, 0, false);
      [-1, 1].forEach((s) => { const x = s * 14; for (let i = 0; i < 2; i++) { const z = -6 + i * 7; put(g, D.G.rbox(3, 3.6, 1.2, 0.3), red, x, 2, z - 2.2); put(g, D.G.rbox(3, 3.6, 1.2, 0.3), red, x, 2, z + 2.2); table(g, x, z, 3.4, 3, '#e8e4d8'); } });
      D.ceilingLamp(g, -8, 14, -8, true); D.ceilingLamp(g, 8, 14, -8, true);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
    },
    gym(g, o) {
      const R = room(g, Object.assign({ paper: ['#dfe3e8', '#cfd4da', 'stripes'], floor: 'tiles', tiles: ['#3a3f47', '#33373e'], noWindows: true }, o));
      put(g, G.box(30, 8, 0.1), M('#cfe8ff', { roughness: 0.02, metalness: 0.8 }), 0, 6, -R.d + 0.45, 0, 0, 0, false);
      put(g, G.box(12, 2, 0.2), M('#ffffff', { map: signTex(o.sign || 'NO PAIN', '#1d1d22', '#ffd34a') }), 0, 12.5, -R.d + 0.6, 0, 0, 0, false);
      for (let i = 0; i < 3; i++) { const t = D.grp(g, -12 + i * 5, -16); put(t, G.box(3, 1.2, 7), M('#2b2f36'), 0, 0.6, 0); put(t, G.box(2.6, 0.1, 6), M('#15171b'), 0, 1.25, 0.3, 0, 0, 0, false); [-1.3, 1.3].forEach((a) => put(t, G.box(0.2, 4, 0.2), M('#8a9099'), a, 3, -3)); put(t, G.box(3, 1, 0.6), M('#2b2f36'), 0, 5, -3); }
      const rack = D.grp(g, 10, -17); put(rack, G.box(8, 0.3, 1.6), M('#2b2f36'), 0, 2, 0); for (let i = 0; i < 6; i++) { put(rack, G.cyl(0.12, 0.12, 1.6, 6), M('#8a9099', { metalness: 0.7 }), -3 + i * 1.2, 2.4, 0, 0, 0, Math.PI / 2); [-0.7, 0.7].forEach((a) => put(rack, G.cyl(0.4 - i * 0.02, 0.4 - i * 0.02, 0.35, 10), M('#15171b'), -3 + i * 1.2 + a, 2.4, 0, 0, 0, Math.PI / 2)); }
      const bench = D.grp(g, 8, -8); put(bench, G.box(1.6, 0.6, 6), M('#e8473c'), 0, 2, 0); put(bench, G.box(0.4, 1.8, 0.4), M('#2b2f36'), 0, 0.9, 0); [-1.4, 1.4].forEach((a) => put(bench, G.box(0.3, 6, 0.3), M('#8a9099'), a, 3, -2.6)); put(bench, G.cyl(0.12, 0.12, 8, 6), M('#c8ccd2', { metalness: 0.7 }), 0, 5.2, -2.6, 0, 0, Math.PI / 2); [-3.4, 3.4].forEach((a) => put(bench, G.cyl(1.3, 1.3, 0.5, 16), M('#15171b'), a, 5.2, -2.6, 0, 0, Math.PI / 2));
      put(g, G.box(10, 0.15, 8), M('#3f6fd8'), -9, 0.08, -6, 0, 0, 0, false); put(g, G.cyl(0.6, 0.6, 2.4, 10), M('#e8473c'), -13, 1.2, -18); put(g, G.cyl(0.05, 0.05, 5, 4), M('#2b2f36'), -13, 6, -18, 0, 0, 0, false);
      for (let i = -1; i <= 1; i++) D.panelLight(g, i * 10, 15.5, -10);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
    },
    office(g, o) {
      const R = room(g, Object.assign({ paper: ['#e9ecef', '#dfe3e8', 'stripes'], floor: 'tiles', tiles: ['#c9c2b4', '#bdb6a8'] }, o));
      const panel = M('#8a9aa8', { roughness: 0.9 });
      for (let row = 0; row < 2; row++) for (let c = 0; c < 3; c++) { const x = -10 + c * 10, z = -10 - row * 7; [[0, -2.6, 8, 0.3], [-4, 0, 0.3, 5.5], [4, 0, 0.3, 5.5]].forEach(([a, b, w, d]) => put(g, G.box(w, 4.4, d), panel, x + a, 2.2, z + b)); D.deskSetup(g, x, z - 1.2, 0); D.officeChair(g, x, z + 1.2, Math.PI); }
      put(g, G.cyl(0.9, 0.9, 3.2, 14), M('#e9ecef'), 14, 1.6, -6); put(g, G.cyl(0.8, 0.8, 1.8, 14), M('#9fd6ff', { transparent: true, opacity: 0.6 }), 14, 4.1, -6, 0, 0, 0, false);
      put(g, D.G.rbox(3.2, 2.6, 2.4, 0.2), M('#d8dce2'), -14, 2.4, -8); put(g, G.box(3.4, 2.2, 2.4), M('#8a9099'), -14, 1.1 - 0.0, -8);
      D.frameArt(g, 0, 10, -R.d + 0.5, 6, 3, 61); D.plantPot(g, 15, -18, 1.1); D.plantPot(g, -15, -18, 1.1); for (let i = -1; i <= 1; i++) D.panelLight(g, i * 10, 15.5, -10);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
    },
    restroom(g, o) {
      const R = room(g, Object.assign({ paper: ['#e8f0f4', '#d8e4ea', 'stripes'], floor: 'tiles', tiles: ['#ffffff', '#cfd8de'], noWindows: true }, o));
      put(g, G.box(34, 8, 0.1), TM(T.subway('#f4f8fa'), 6, 2), 0, 4, -R.d + 0.4, 0, 0, 0, false);
      for (let i = 0; i < 4; i++) { const x = -14 + i * 5.5; put(g, G.box(0.3, 8, 6), M('#7fa8c8', { roughness: 0.5 }), x - 2.6, 4.5, -18); put(g, G.box(5, 8, 0.3), M('#7fa8c8', { roughness: 0.5 }), x, 4.5, -15, 0, 0, 0, false); put(g, G.cyl(0.9, 0.7, 1.6, 14), M('#ffffff', { roughness: 0.2 }), x, 0.8, -19.8); put(g, G.box(1.8, 2.4, 0.8), M('#ffffff', { roughness: 0.2 }), x, 2.8, -21.2); }
      put(g, G.box(0.3, 8, 6), M('#7fa8c8'), 8.2, 4.5, -18);
      for (let i = 0; i < 3; i++) { const x = 10 + (i - 1) * 0 + i * 0; }
      const sinks = D.grp(g, 14.5, -8, -Math.PI / 2); put(sinks, G.box(14, 3.4, 2.4), M('#c9c2b4'), 0, 1.7, 0); put(sinks, G.box(14.2, 0.3, 2.8), M('#f4f1ea'), 0, 3.5, 0); for (let i = -1; i <= 1; i++) { put(sinks, G.cyl(0.9, 0.8, 0.3, 14), M('#ffffff'), i * 4.4, 3.62, 0, 0, 0, 0, false); put(sinks, G.cyl(0.1, 0.1, 1, 6), M('#c8ccd2', { metalness: 0.7 }), i * 4.4, 4.2, -0.8, 0, 0, 0, false); } put(sinks, G.box(14, 5, 0.1), M('#dff0ff', { roughness: 0.02, metalness: 0.9 }), 0, 7.2, -1.15, 0, 0, 0, false);
      put(g, G.box(1.6, 2.4, 1.0), M('#c8ccd2', { metalness: 0.6 }), 15.5, 6, -16, 0, 0, 0, false); D.trashcan(g, 13, -2, '#9aa1ab');
      put(g, G.box(4, 1, 0.1), M('#ffffff', { map: signTex('WASH HANDS', '#2f6fe0') }), 0, 11, -R.d + 0.5, 0, 0, 0, false);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
    },
    hospital(g, o) {
      const R = room(g, Object.assign({ paper: ['#eef6f4', '#e0ecea', 'stripes'], floor: 'tiles', tiles: ['#e8ecea', '#dce2e0'] }, o));
      for (let i = 0; i < 2; i++) { const x = -8 + i * 16; const b = D.grp(g, x, -15); put(b, G.box(5, 1.6, 9), M('#c8ccd2', { metalness: 0.5 }), 0, 1.6, 0); put(b, D.G.rbox(4.8, 0.8, 8.8, 0.3), M('#ffffff'), 0, 2.8, 0); put(b, D.G.rbox(4.8, 0.5, 5, 0.25), M('#7fc8e8'), 0, 3.2, 1.6); put(b, D.G.rbox(2.6, 0.7, 1.6, 0.3), M('#ffffff'), 0, 3.4, -3.4); put(b, G.box(5.2, 3.6, 0.4), M('#c8ccd2', { metalness: 0.5 }), 0, 2.6, -4.6); const mon = D.grp(g, x + 4, -18); put(mon, G.cyl(0.12, 0.12, 6, 6), M('#8a9099'), 0, 3, 0); put(mon, G.box(2.4, 1.8, 0.6), M('#2b2f36'), 0, 6.5, 0); put(mon, G.box(2.1, 1.4, 0.05), M('#3cff7a', { emissive: '#1fa050', emissiveIntensity: 1 }), 0, 6.5, 0.32, 0, 0, 0, false); }
      put(g, G.box(0.1, 9, 10), M('#9fd6c8', { roughness: 1 }), 0, 5, -14, 0, 0, 0, false); put(g, G.cyl(0.06, 0.06, 12, 6), M('#c8ccd2'), 0, 9.6, -14, Math.PI / 2, 0, 0, false);
      put(g, G.box(4, 1, 0.1), M('#ffffff', { map: signTex('QUIET PLEASE', '#2f8f7a') }), 0, 12, -R.d + 0.5, 0, 0, 0, false); for (let i = -1; i <= 1; i++) D.panelLight(g, i * 10, 15.5, -10);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
    },
    farm(g, o) {
      ground(g, 500, -80); const r = rng(41);
      const barn = D.grp(g, -10, -34); put(barn, G.box(20, 12, 16), TM(T.siding('#c0392b'), 3, 2), 0, 6, 0); const sh = new THREE.Shape(); sh.moveTo(-11, 0); sh.lineTo(-7, 6); sh.lineTo(7, 6); sh.lineTo(11, 0); sh.lineTo(-11, 0); put(barn, new THREE.ExtrudeGeometry(sh, { depth: 17, bevelEnabled: false }), M('#5a5f68'), 0, 12, -8.5); put(barn, G.box(7, 8, 0.4), M('#8a2a20'), 0, 4, 8.1); put(barn, G.box(7.4, 0.4, 0.5), M('#ffffff'), 0, 8.1, 8.2); [[-3.5, 4], [3.5, 4]].forEach(([x, y]) => put(barn, G.box(0.4, 8, 0.5), M('#ffffff'), x, y, 8.2)); put(barn, G.box(3, 3, 0.4), M('#ffffff'), 0, 14, 8.1);
      const silo = D.grp(g, 6, -40); put(silo, G.cyl(4, 4, 18, 18), M('#c8ccd2', { metalness: 0.4 }), 0, 9, 0); put(silo, G.sph(4, 18), M('#8a9099', { metalness: 0.4 }), 0, 18, 0);
      for (let x = -30; x <= 30; x += 3) { put(g, G.box(0.4, 3, 0.4), TM(T.wood('#b8834f'), 0.2, 0.5), x, 1.5, -10); } [1, 2.2].forEach((y) => put(g, G.box(60, 0.3, 0.3), TM(T.wood('#b8834f'), 8, 0.1), 0, y, -10, 0, 0, 0, false));
      cow(g, -4, -16, 0.4); cow(g, 8, -20, -0.6); pig(g, 14, -14, 1.2); pig(g, 16, -17, 0.4); for (let i = 0; i < 5; i++) chicken(g, -14 + i * 2.4, -6 + (i % 2) * 2, r() * 6);
      for (let i = 0; i < 4; i++) hay(g, 18 + (i % 2) * 3, -26 - i * 3, i * 0.3);
      for (let row = 0; row < 6; row++) for (let i = 0; i < 14; i++) put(g, new THREE.ConeGeometry(0.5, 2.2 + r(), 5), M(row % 2 ? '#7cc24a' : '#6cb53f'), 26 + i * 2.2, 1.1, -30 - row * 3, 0, 0, 0, false);
      const tractor = D.grp(g, -24, -18, 0.6); put(tractor, D.G.rbox(6, 3, 4, 0.4), M('#43b06a', { roughness: 0.4 }), 0, 3, 0); put(tractor, G.box(3, 3, 3.6), M('#43b06a'), -1, 5.5, 0); put(tractor, G.box(2.6, 2.2, 3.4), M('#bfe8ff', { transparent: true, opacity: 0.5 }), -1, 5.6, 0, 0, 0, 0, false); [[-2, 2, 2.4], [-2, -2, 2.4], [2.2, 2, 1.5], [2.2, -2, 1.5]].forEach(([x, z, rr]) => put(tractor, G.cyl(rr, rr, 1, 16), M('#1f2226'), x, rr, z, Math.PI / 2, 0, 0)); put(tractor, G.cyl(0.25, 0.25, 2.5, 8), M('#2b2f36'), 2, 6, 1.2);
      for (let i = 0; i < 10; i++) D.treeRound(g, -60 + i * 13, -70 - (i % 3) * 8, 1.4);
      return { stage: [0, 0, 0], aerial: { from: [0, 45, 40], to: [0, 0, -24] } };
    },
    campsite(g, o) {
      const night = /night/.test(o.look || '') || !!o.night; ground(g, 500, -80); const r = rng(51);
      for (let i = 0; i < 40; i++) { const a = Math.PI * (1.05 + r() * 0.9), d = 24 + r() * 50; D.treePine(g, Math.cos(a) * d, Math.sin(a) * d - 20, 1 + r() * 0.8, ['#2f7f4a', '#3f8f4a', '#2a6f40'][i % 3]); }
      const tent = D.grp(g, -10, -16, 0.4); const tm = M(o.tent || '#f2a23a', { roughness: 0.9, side: THREE.DoubleSide }); put(tent, new THREE.ConeGeometry(5, 6, 4, 1, true), tm, 0, 3, 0, 0, Math.PI / 4, 0); put(tent, new THREE.CircleGeometry(1.5, 3), M('#3a2a1a'), 0, 1.2, 3.45, 0, 0, 0, false);
      const fire = D.grp(g, 2, -10); for (let i = 0; i < 6; i++) put(fire, G.cyl(0.25, 0.25, 2.6, 6), M('#6b4a2e'), Math.cos(i) * 0.6, 0.4, Math.sin(i) * 0.6, 0.6, i, 0); for (let i = 0; i < 8; i++) put(fire, G.sph(0.6 - i * 0.04, 8), M(i % 2 ? '#ff8a1a' : '#ffd34a', { emissive: i % 2 ? '#ff6a00' : '#ffb000', emissiveIntensity: 2 }), Math.sin(i * 2) * 0.3, 0.8 + i * 0.25, Math.cos(i * 2) * 0.3, 0, 0, 0, false); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; put(fire, new THREE.DodecahedronGeometry(0.5, 0), M('#8a8a8a', { flatShading: true }), Math.cos(a) * 2, 0.3, Math.sin(a) * 2); }
      if (night) { const l = new THREE.PointLight('#ff9a3a', 30, 30, 1.5); l.position.set(2, 3, -10); g.add(l); }
      [[-5, -6, 0.3], [9, -8, -0.6], [3, -16, 1.4]].forEach(([x, z, a]) => put(g, G.cyl(0.9, 0.9, 6, 12), TM(T.wood('#7a4f2e'), 0.5, 1), x, 0.9, z, 0, a, Math.PI / 2));
      put(g, G.cyl(4, 4, 0.1, 20), water({ color: '#2a7fb0' }), 16, 0.02, -26, 0, 0, 0, false); D.picnicTable(g, 14, -6, 0.3); for (let i = 0; i < 8; i++) D.rock(g, -20 + i * 6, -30 - (i % 2) * 4, 0.8 + (i % 3) * 0.4);
      put(g, G.box(4, 2, 2.4), M('#e8473c'), -14, 1, -6, 0, 0.3, 0); put(g, G.box(4, 0.3, 2.4), M('#ffffff'), -14, 2.1, -6, 0, 0.3, 0, false);
      return { stage: [0, 0, 0], aerial: { from: [0, 36, 34], to: [0, 0, -14] } };
    },
    rooftop(g, o) {
      const night = /night/.test(o.look || '') || !!o.night;
      put(g, G.box(60, 0.6, 50), M('#8a8a8a', { map: T.concrete(), roughness: 1 }), 0, -0.3, -12, 0, 0, 0, false);
      [-1, 1].forEach((s) => put(g, G.box(0.8, 3, 50), TM(T.brick('#a8563c'), 6, 0.4), s * 30, 1.5, -12, 0, 0, 0, false)); put(g, G.box(60, 3, 0.8), TM(T.brick('#a8563c'), 6, 0.4), 0, 1.5, -37, 0, 0, 0, false);
      for (let i = 0; i < 3; i++) { const u = D.grp(g, -18 + i * 9, -28); put(u, G.box(6, 4, 5), M('#c8ccd2', { metalness: 0.4 }), 0, 2, 0); put(u, G.cyl(1.6, 1.6, 0.3, 16), M('#55595f'), 0, 4.2, 0); }
      const wt = D.grp(g, 18, -26); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) put(wt, G.box(0.4, 8, 0.4), M('#5a3b22'), a, 4, b); put(wt, G.cyl(3.4, 3.4, 7, 16), TM(T.wood('#8a5a34'), 2, 1), 0, 11.5, 0); put(wt, new THREE.ConeGeometry(3.8, 2.6, 16), M('#55595f'), 0, 16.3, 0);
      put(g, G.box(5, 7, 5), TM(T.brick('#a8563c'), 1, 1), -22, 3.5, -6); put(g, G.box(2.6, 5.6, 0.2), M('#55595f'), -22, 2.8, -3.4, 0, 0, 0, false);
      D.stringLights(g, -28, 28, 9, -20, 3); D.stringLights(g, -28, 28, 9, -6, 4); for (let i = 0; i < 2; i++) chair(g, 8 + i * 4, -8, Math.PI * 0.9, '#e8e4d8'); put(g, D.G.rbox(10, 0.4, 0.8, 0.1), M('#8a9099'), 0, 0, 0, 0, 0, 0, false);
      D.skyline(g, -120, 23); D.skyline(g, -180, 29); for (let i = 0; i < 8; i++) { const h = 30 + (i % 3) * 14; put(g, G.box(14, h, 14), TM(T.windows(['#c9d3e0', '#d6cfe0', '#e0d6cc'][i % 3]), 1.4, h / 18), (i - 3.5) * 22, -h / 2 + 0.5 - 30, -70 - (i % 2) * 16, 0, 0, 0, false); }
      return { stage: [0, 0, -2], aerial: { from: [0, 30, 36], to: [0, 0, -12] }, camBox: { x: [-28, 28], y: [1.5, 40] } };
    },
    theater(g, o) {
      const R = room(g, Object.assign({ w: 40, d: 26, h: 20, paper: ['#3a1f2a', '#4a2a36', 'diamond'], floor: 'wood', noWindows: true }, o));
      put(g, G.box(36, 3, 14), TM(T.wood('#8a5a34'), 5, 2), 0, 1.5, -19).userData.walkable = true; put(g, G.box(36, 0.4, 0.6), M('#f2c230', { metalness: 0.6 }), 0, 3.1, -12.2);
      [-1, 1].forEach((s) => { for (let i = 0; i < 6; i++) put(g, G.cyl(0.7, 0.7, 17, 10), M('#a8182a', { roughness: 0.9 }), s * (11 + i * 1.2), 11.5, -14 - (i % 2) * 0.4, 0, 0, 0, false); });
      put(g, G.box(40, 3, 1.2), M('#a8182a', { roughness: 0.9 }), 0, 19, -13.5, 0, 0, 0, false); put(g, G.box(40, 0.4, 1.3), M('#f2c230', { metalness: 0.6 }), 0, 17.5, -13.4, 0, 0, 0, false);
      D.T && put(g, G.box(4, 4, 0.2), M('#ffffff', { map: D.T.art(71) }), 0, 10, -R.d + 0.6, 0, 0, 0, false); put(g, D.G.cyl(0.1, 0.1, 4, 6), M('#2b2f36'), 0, 5.2, -15, 0, 0, 0, false); put(g, G.sph(0.4, 8), M('#2b2f36'), 0, 7.4, -15, 0, 0, 0, false);
      for (let row = 0; row < 3; row++) { seatRow(g, -9, 6 + row * 4.5, 4, '#a8182a', 0); seatRow(g, 9, 6 + row * 4.5, 4, '#a8182a', 0); }
      [-12, 12].forEach((x) => { put(g, G.cyl(0.6, 0.9, 1.6, 12), M('#2b2f36'), x, 16, 4, -0.9, 0, 0, false); const l = new THREE.SpotLight('#fff2d0', 30, 60, 0.35, 0.5, 1.2); l.position.set(x, 16, 4); l.target.position.set(0, 3, -16); g.add(l); g.add(l.target); });
      return { stage: [0, 3, -16], interior: true, camBox: { x: [-15, 15], z: [-10, 60], y: [1, 17] }, defaultLook: 'indoor_night', standY: { x0: -18, x1: 18, z0: -26, z1: -12, y: 3 } };
    },
    club(g, o) {
      const R = room(g, Object.assign({ w: 38, d: 24, h: 16, paper: ['#1a1030', '#2a1a48', 'dots'], floor: 'tiles', tiles: ['#2a2a40', '#202036'], noWindows: true }, o));
      const cols = ['#ff3ad6', '#3ad6ff', '#ffd23a', '#7a3aff', '#3aff8a'];
      for (let x = -10; x < 10; x += 2.5) for (let z = -16; z < -2; z += 2.5) { const c = cols[Math.abs(Math.round(x * 3 + z * 7)) % 5]; put(g, G.box(2.4, 0.12, 2.4), M(c, { emissive: c, emissiveIntensity: 0.9 }), x + 1.25, 0.06, z + 1.25, 0, 0, 0, false); }
      const dj = D.grp(g, 0, -20); put(dj, G.box(10, 3.6, 3), M('#15171b', { roughness: 0.3 }), 0, 1.8, 0); put(dj, G.box(10.2, 0.3, 3.2), M('#ff3ad6', { emissive: '#ff3ad6', emissiveIntensity: 1.2 }), 0, 3.7, 0, 0, 0, 0, false); [-2.5, 2.5].forEach((a) => put(dj, G.cyl(1, 1, 0.2, 18), M('#2b2f36'), a, 3.95, 0, 0, 0, 0, false)); [-6.5, 6.5].forEach((a) => { put(dj, G.box(3, 7, 3), M('#15171b'), a, 3.5, 0); [2, 5].forEach((y) => put(dj, G.cyl(1.0, 1.0, 0.2, 16), M('#3a3f47'), a, y, 1.55, Math.PI / 2, 0, 0, false)); });
      put(g, G.sph(1.6, 14), M('#e8eef4', { metalness: 0.95, roughness: 0.15, emissive: '#8090a0', emissiveIntensity: 0.4, flatShading: true }), 0, 13, -9, 0, 0, 0, false); put(g, G.cyl(0.04, 0.04, 2, 4), M('#888'), 0, 15, -9, 0, 0, 0, false);
      const bar = D.grp(g, -15, -10, Math.PI / 2); put(bar, G.box(12, 3.6, 2.6), M('#2a1a48'), 0, 1.8, 0); put(bar, G.box(12.4, 0.3, 3), M('#3ad6ff', { emissive: '#3ad6ff', emissiveIntensity: 0.9 }), 0, 3.75, 0, 0, 0, 0, false); for (let i = 0; i < 8; i++) put(bar, G.cyl(0.2, 0.25, 1, 8), M(cols[i % 5], { emissive: cols[i % 5], emissiveIntensity: 0.5 }), -5 + i * 1.4, 4.4, -0.6, 0, 0, 0, false);
      cols.forEach((c, i) => { const l = new THREE.PointLight(c, 22, 24, 1.6); l.position.set(-12 + i * 6, 12, -8); g.add(l); });
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-14, 14], z: [-9, 60], y: [1, 13] }, defaultLook: 'club' };
    },
    courtroom(g, o) {
      const R = room(g, Object.assign({ w: 36, d: 26, h: 18, paper: ['#e8dcc4', '#dccfb4', 'stripes'], floor: 'wood' }, o));
      const wood = TM(T.wood('#7a4f2e'), 2, 1);
      put(g, G.box(14, 6, 4), wood, 0, 3, -21); put(g, G.box(14.4, 0.4, 4.4), M('#5a3b22'), 0, 6.2, -21); chair(g, 0, -23.5, 0, '#5a3b22').scale.setScalar(1.3);
      put(g, G.cyl(1.4, 1.4, 0.2, 20), M('#f2c230', { metalness: 0.6 }), 0, 12, -R.d + 0.5, Math.PI / 2, 0, 0, false); put(g, G.box(8, 1.4, 0.2), M('#ffffff', { map: signTex('ORDER', '#5a3b22', '#f2c230') }), 0, 9.5, -R.d + 0.6, 0, 0, 0, false);
      put(g, G.box(5, 4, 3), wood, 12, 2, -16); chair(g, 12, -18, 0, '#5a3b22');
      [-9, 9].forEach((x) => { table(g, x, -8, 8, 3.4, '#7a4f2e'); chair(g, x - 2, -5.5, Math.PI, '#5a3b22'); chair(g, x + 2, -5.5, Math.PI, '#5a3b22'); });
      for (let i = 0; i < 3; i++) put(g, G.box(30, 0.4, 0.4), wood, 0, 3, -2 + i * 0.01, 0, 0, 0, false); for (let x = -15; x <= 15; x += 2) put(g, G.box(0.3, 3, 0.3), wood, x, 1.5, -2, 0, 0, 0, false);
      put(g, G.cyl(0.1, 0.1, 10, 6), M('#c8ccd2'), -15, 5, -20, 0, 0, 0, false); put(g, G.box(4, 2.6, 0.05), M('#3f6fd8'), -13, 8.6, -20, 0, 0, 0, false);
      put(g, G.cyl(0.15, 0.15, 1.4, 8), M('#5a3b22'), 1.5, 6.9, -20, 0, 0, Math.PI / 2, false); put(g, G.cyl(0.35, 0.35, 0.9, 10), M('#5a3b22'), 2.2, 6.9, -20, 0, 0, Math.PI / 2, false);
      return { stage: [0, 0, -2], interior: true, camBox: { x: [-14, 14], z: [-9, 60], y: [1, 15] } };
    },
    gasstation(g, o) {
      const night = /night/.test(o.look || '') || !!o.night; ground(g, 500, -60);
      put(g, G.box(80, 0.25, 50), TM(T.asphalt(), 10, 6), 0, 0, -10, 0, 0, 0, false);
      const canopy = D.grp(g, 0, -12); put(canopy, G.box(30, 1.4, 14), M('#ffffff'), 0, 12, 0); put(canopy, G.box(30.2, 0.8, 14.2), M('#e8473c', { emissive: night ? '#e8473c' : '#000', emissiveIntensity: 0.6 }), 0, 11, 0, 0, 0, 0, false); [-12, 12].forEach((x) => [-5, 5].forEach((z) => put(canopy, G.box(0.8, 11, 0.8), M('#e8e4d8'), x, 5.5, z)));
      [-7, 7].forEach((x) => { const p = D.grp(g, x, -12); put(p, G.box(3, 0.6, 6), M('#c8ccd2'), 0, 0.3, 0); put(p, D.G.rbox(2.2, 5.2, 1.6, 0.2), M('#e8473c'), 0, 2.9, 0); put(p, G.box(1.6, 1.0, 0.05), M('#3cff7a', { emissive: '#1fa050', emissiveIntensity: 1 }), 0, 4.1, 0.82, 0, 0, 0, false); put(p, G.cyl(0.1, 0.1, 2.6, 6), M('#15171b'), 1.2, 2.4, 0.5, 0, 0, 0.4); });
      put(g, G.box(24, 9, 12), TM(T.brick('#e8e0d0'), 3, 1), 0, 4.5, -36); put(g, G.box(18, 5, 0.2), M('#bfe8ff', { emissive: '#cfeeff', emissiveIntensity: night ? 1 : 0.3 }), 0, 3.6, -29.9, 0, 0, 0, false); put(g, G.box(14, 2, 0.3), M('#ffffff', { map: signTex(o.sign || 'GAS & SNACKS', '#e8473c') }), 0, 10.2, -29.8, 0, 0, 0, false);
      const sign = D.grp(g, 20, 4); put(sign, G.box(0.8, 14, 0.8), M('#8a9099'), 0, 7, 0); put(sign, G.box(6, 5, 1), M('#ffffff', { map: signTex('$4.99', '#1d1d22', '#ffd34a') }), 0, 15, 0);
      D.carDetailed(g, -7, -4, '#3f6fd8', 0); D.trashcan(g, 0, -12, '#3f7a4a'); D.newsBox(g, -9, -29, '#e8473c'); streetLamp(g, -16, 2, night, true);
      for (let i = 0; i < 8; i++) D.treePine(g, -40 + i * 11, -55, 1.2);
      return { stage: [0, 0, 0], aerial: { from: [0, 36, 40], to: [0, 0, -14] } };
    },
    // the main street, dressed as a different kind of town: opts.theme 'snow' | 'desert' | 'tropical'
    snowtown(g, o) { const res = S._street(g, Object.assign({}, o)); const update = snowDress(g); return Object.assign(res, { defaultLook: 'snow', update }); },
    deserttown(g, o) { const res = S._street(g, Object.assign({}, o)); desertDress(g); return Object.assign(res, { defaultLook: 'desert' }); },
    beachtown(g, o) { const res = S._street(g, Object.assign({}, o)); for (let i = 0; i < 14; i++) palm(g, (i % 2 ? 1 : -1) * (12.5), 20 - i * 12, 1); return res; },
  };
  S._street = ctx.street;
  function snowDress(g) {
    // cover the ground, lawns, sidewalks, roofs and trees in snow
    const grassImg = T.grass().image, concImg = T.concrete().image;
    const snowMat = (u) => D.TM(T.snow(), u, u, { roughness: 0.95 });
    g.traverse((m) => {
      if (!m.isMesh || !m.material || !m.material.color) return;
      const mat = m.material, img = mat.map && mat.map.image;
      if (img === grassImg) { m.material = snowMat(40); return; }
      if (img === concImg && m.position.y > 0.1) { m.material = snowMat(4); return; }
      const hsl = {}; mat.color.getHSL(hsl);
      if (m.geometry.type === 'ExtrudeGeometry' || m.geometry.type === 'ConeGeometry' && hsl.h > 0.2 && hsl.h < 0.45) { m.material = M('#f4f8ff', { roughness: 0.9 }); return; }
      if (hsl.h > 0.2 && hsl.h < 0.45 && hsl.s > 0.3) m.material = M('#eaf2f6', { roughness: 0.9 });
    });
    const r = rng(61), white = M('#ffffff', { roughness: 0.95 });
    // snow banks along both curbs, with gaps, and slush on the road edges
    [-1, 1].forEach((s) => {
      for (let z = 30; z > -170; z -= 7) { if (z < -50 && z > -74) continue; if (r() < 0.18) continue; put(g, D.G.rbox(1.6 + r() * 0.6, 0.9 + r() * 0.7, 5 + r() * 2.5, 0.5), white, s * (9.0 + r() * 0.4), 0.7, z); }
      put(g, G.box(2.2, 0.05, 200), M('#eef3f8', { roughness: 1, transparent: true, opacity: 0.85 }), s * 6.8, 0.14, -70, 0, 0, 0, false);
    });
    for (let i = 0; i < 26; i++) put(g, new THREE.SphereGeometry(1.4 + r() * 1.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), white, (i % 2 ? 1 : -1) * (16 + r() * 14), 0, 26 - i * 7.5, 0, 0, 0, false);
    for (let i = 0; i < 10; i++) { const s = D.grp(g, (r() - 0.5) * 12, -20 - r() * 60); put(s, G.sph(1.4, 12), white, 0, 1.3, 0); put(s, G.sph(1.0, 12), white, 0, 3.2, 0); put(s, G.sph(0.7, 12), white, 0, 4.6, 0); put(s, new THREE.ConeGeometry(0.15, 0.7, 6), M('#ff8a2b'), 0, 4.6, 0.8, Math.PI / 2, 0, 0); put(s, G.sph(0.1, 6), M('#15171b'), 0.25, 4.85, 0.6, 0, 0, 0, false); put(s, G.sph(0.1, 6), M('#15171b'), -0.25, 4.85, 0.6, 0, 0, 0, false); put(s, G.box(1.6, 0.3, 0.3), M('#e8473c'), 0, 3.95, 0.2, 0, 0, 0, false); s.position.x = (i % 2 ? 1 : -1) * (11 + r() * 2); }
    // falling snow (animated, not baked)
    return snowfall(g, { w: 70, d: 110, z: -30, h: 40, n: 2200 });
  }
  function snowfall(g, o) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c); const r = rng(77); const n = o.n;
    const pos = new Float32Array(n * 3), base = [];
    for (let i = 0; i < n; i++) base.push([(r() - 0.5) * o.w, r(), (r() - 0.5) * o.d + o.z, r() * 6.28, 0.6 + r() * 0.8]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: tex, transparent: true, depthWrite: false, sizeAttenuation: true }));
    pts.frustumCulled = false; pts.userData.dynamic = true; g.add(pts);
    const update = (t) => { for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(t * 0.9 + b[3]) * 0.8; pos[i * 3 + 1] = o.h - ((b[1] * o.h + t * 2.6 * b[4]) % o.h); pos[i * 3 + 2] = b[2] + Math.cos(t * 0.7 + b[3]) * 0.5; } geo.attributes.position.needsUpdate = true; };
    update(0); return update;
  }
  function desertDress(g) {
    g.traverse((m) => { if (!m.isMesh || !m.material || !m.material.color) return; const c = m.material.color; const hsl = {}; c.getHSL(hsl); if (hsl.h > 0.2 && hsl.h < 0.45 && hsl.s > 0.3) m.material = M('#e0c48a', { roughness: 1 }); });
    const r = rng(71); for (let i = 0; i < 16; i++) { const c = D.grp(g, (i % 2 ? 1 : -1) * (30 + r() * 30), 20 - i * 12); const m = M('#4f9a4a', { roughness: 0.8 }); put(c, G.cyl(0.8, 0.9, 6, 10), m, 0, 3, 0); put(c, G.cyl(0.5, 0.5, 2.4, 8), m, 1.2, 3.4, 0, 0, 0, Math.PI / 2); put(c, G.cyl(0.5, 0.5, 2.2, 8), m, 2.2, 4.4, 0); put(c, G.cyl(0.45, 0.45, 2, 8), m, -1.1, 2.8, 0, 0, 0, Math.PI / 2); put(c, G.cyl(0.45, 0.45, 1.8, 8), m, -2.0, 3.6, 0); }
  }
  return S;
}
