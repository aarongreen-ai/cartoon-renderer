// Places for the town stories. Each builder fills a Group whose stage (where people stand) is around the origin,
// x from -10..10 and z from 0 (front) back to -14. The engine moves each set far apart, bakes static meshes, and shows one at a time.
import * as THREE from 'three';
import { rng, townHall, voxelClouds } from './world.js';
import { buildProp, PROPS } from './props.js';
import * as D from './detail.js';
import { moreSets } from './sets2.js';
import { horrorSets, decayDress } from './sets3.js';
export { decayDress };
const { M, TM, T, put, G } = D;

const P = (g, name, x, y, z, ry, s, opts) => { const spec = typeof name === 'string' ? PROPS[name] : name; if (!spec) return null; const o = buildProp(typeof spec === 'function' ? spec(opts || {}) : spec); o.position.set(x, y, z); o.rotation.y = ry || 0; if (s) o.scale.multiplyScalar(s); g.add(o); return o; };
const WALLS = ['#f6d7a0', '#a8d8ff', '#ffc2cf', '#c9f2b0', '#ffe08a', '#d7c2ff', '#ffb98a', '#bfeee8', '#f4f1ea'];
const ROOFS = ['#c8503b', '#3f5fb8', '#6a4fa1', '#2f7f5a', '#4a4f63', '#8a4a2e'];
const DOORS = ['#3f7ad8', '#e8473c', '#2f8f5a', '#f2c230', '#8a4fd1', '#1d1d22'];
const CARS = ['#e8473c', '#3f6fd8', '#f2c230', '#43b06a', '#ffffff', '#8a4fd1', '#2b2f36'];

function ground(g, size, z) { put(g, G.box(size, 0.2, size), D.TM(T.grass(), size / 10, size / 10, { roughness: 1 }), 0, -0.12, z || -80, 0, 0, 0, false); }
function streetLamp(g, x, z, night, withLight) {
  const grp = D.grp(g, x, z); const pole = M('#2e4a3a', { metalness: 0.3, roughness: 0.5 });
  put(grp, G.cyl(0.32, 0.4, 0.8, 10), pole, 0, 0.4, 0); put(grp, G.cyl(0.13, 0.18, 9.6, 10), pole, 0, 5.2, 0);
  put(grp, G.box(0.18, 0.18, 2.2), pole, 0, 9.9, x < 0 ? 0 : 0); put(grp, G.cyl(0.5, 0.7, 0.8, 10), pole, 0, 10.2, 0);
  put(grp, G.sph(0.55, 14), M('#fff6cf', { emissive: '#ffe08a', emissiveIntensity: night ? 2.6 : 0.3 }), 0, 9.6, 0, 0, 0, 0, false);
  if (night && withLight) { const l = new THREE.PointLight('#ffd98a', 22, 22, 1.7); l.position.set(0, 9.2, 0); grp.add(l); }
}
// one house lot facing +z: yard, fence, path, mailbox, bushes, flowers, house
function lot(g, x, z, rot, o) {
  const r = rng(o.seed); const L = D.grp(g, x, z, rot);
  const d = 13 + Math.floor(r() * 3), w = 15 + Math.floor(r() * 5), floors = r() < 0.6 ? 2 : 1, garage = w > 17 && r() < 0.6;
  D.homeHouse(L, 0, -6.5 - d / 2, { w, d, floors, wall: WALLS[Math.floor(r() * WALLS.length)], roof: ROOFS[Math.floor(r() * ROOFS.length)], door: DOORS[Math.floor(r() * DOORS.length)], shutter: ['#3f6fd8', '#2f7f5a', '#1d1d22', '#ffffff', '#c0392b'][Math.floor(r() * 5)], style: r() < 0.25 ? 'brick' : 'siding', garage, night: o.night, seed: o.seed, porch: !garage || r() < 0.5 });
  const doorX = garage ? -w * 0.22 : 0;
  put(L, G.box(3, 0.08, 6.4), TM(T.concrete(), 0.6, 1.2), garage ? -w * 0.22 : 0, 0.05, -3.4, 0, 0, 0, false);
  if (o.fence !== false) D.picketFence(L, -w / 2 - 2, w / 2 + 2, -0.4, (garage ? -w * 0.22 : 0) - 1.8, (garage ? -w * 0.22 : 0) + 1.8);
  if (garage) put(L, G.box(7, 0.1, 6.5), TM(T.concrete(), 1, 1), w * 0.22, 0.06, -3.3, 0, 0, 0, false);
  D.mailbox(L, o.fence === false ? -w / 2 + 1 : (garage ? -w * 0.22 : 0) + 2.6, 0.4, ['#2f5fc4', '#1d1d22', '#c0392b'][Math.floor(r() * 3)]);
  [-1, 1].forEach((s) => { const bx = s * (w / 2 - 2.5); if (!(garage && s > 0)) D.bush(L, bx, -7.2, 0.8, ['#4fa944', '#3f9a3c', '#5cbf52'][Math.floor(r() * 3)]); });
  D.flowers(L, -w / 2 + 1, -6.2, -w / 2 + 5, -5.2, 10, o.seed * 3);
  if (r() < 0.55) (r() < 0.5 ? D.treeRound : D.treePine)(L, (r() < 0.5 ? -1 : 1) * (w / 2 + 1.5), -3.5, 0.9 + r() * 0.3, ['#4fb84a', '#5cc24f', '#3fa84a', '#6cc24a'][Math.floor(r() * 4)]);
  if (r() < 0.25) D.bike(L, 3.5, -2.2, ['#e8473c', '#3f6fd8', '#f2c230'][Math.floor(r() * 3)], 0.4);
  return { w, d, doorX };
}

export const SETS = {
  // main street: road along z, houses both sides, a cross street, town hall at the far end
  street(g, o) {
    const r = rng(o.seed || 9), RW = 16, SW = 6, Z0 = 34, Z1 = -175, night = !!o.night;
    ground(g, 500, -100);
    put(g, G.box(RW, 0.2, Z0 - Z1), TM(T.asphalt(), RW / 8, (Z0 - Z1) / 8, { roughness: 0.95 }), 0, 0, (Z0 + Z1) / 2, 0, 0, 0, false);
    for (let z = Z0 - 4; z > Z1; z -= 9) if (z > -52 || z < -72) put(g, G.box(0.45, 0.05, 4.5), M('#f2e6a0'), 0, 0.13, z, 0, 0, 0, false);
    [-1, 1].forEach((s) => {
      put(g, G.box(SW, 0.6, Z0 - Z1), TM(T.concrete(), SW / 5, (Z0 - Z1) / 5, { roughness: 0.9 }), s * (RW / 2 + SW / 2), 0.3, (Z0 + Z1) / 2, 0, 0, 0, false);
      put(g, G.box(0.5, 0.65, Z0 - Z1), M('#bdb8ae'), s * (RW / 2 + 0.25), 0.32, (Z0 + Z1) / 2, 0, 0, 0, false);
    });
    // cross street at z -62 with crosswalks, stop signs and a traffic light
    put(g, G.box(400, 0.22, RW), TM(T.asphalt(), 50, 2), 0, 0.01, -62, 0, 0, 0, false);
    D.crosswalk(g, 0, -52, RW, 0); D.crosswalk(g, 0, -72, RW, 0); D.crosswalk(g, -14.5, -62, RW - 2, Math.PI / 2); D.crosswalk(g, 14.5, -62, RW - 2, Math.PI / 2);
    D.trafficLight(g, 11, -51, Math.PI); D.trafficLight(g, -11, -73, 0); D.streetSign(g, -12, -50.5, 'MAIN ST', 'MAPLE AVE');
    // lots on both sides
    let n = 0;
    for (let z = Z0 - 12; z > Z1 + 25; z -= 22) {
      if (z < -48 && z > -78) continue; // cross street
      [-1, 1].forEach((s) => { n++; lot(g, s * (RW / 2 + SW), z, s < 0 ? Math.PI / 2 : -Math.PI / 2, { seed: (o.seed || 9) * 31 + n, night }); });
    }
    // street furniture
    let li = 0;
    for (let z = Z0 - 2; z > Z1 + 20; z -= 22) { [-1, 1].forEach((s) => { streetLamp(g, s * (RW / 2 + 1.0), z - (s > 0 ? 11 : 0), night, z > -30 && li++ < 4); }); }
    for (let z = Z0 - 6; z > Z1 + 30; z -= 44) { D.hydrant(g, RW / 2 + 1.4, z - 5); D.trashcan(g, -(RW / 2 + 1.6), z - 16, ['#3f7a4a', '#3f5fb8'][Math.floor(r() * 2)]); }
    D.busStop(g, -(RW / 2 + 4.2), -20, Math.PI / 2); D.newsBox(g, RW / 2 + 1.5, -28, '#3f6fd8', -Math.PI / 2); D.newsBox(g, RW / 2 + 1.5, -30, '#e8473c', -Math.PI / 2); D.bench(g, RW / 2 + 3.6, -36, -Math.PI / 2); D.planter(g, -(RW / 2 + 3), -40); D.bikeRack(g, RW / 2 + 3.5, -6, -Math.PI / 2);
    D.manhole(g, 3, -14); D.manhole(g, -3, -96);
    for (let z = Z0 - 10; z > Z1 + 20; z -= 30) D.powerPole(g, RW / 2 + SW + 1, z);
    for (let z = Z0 - 10; z > Z1 + 50; z -= 30) D.wires(g, RW / 2 + SW + 1, z, z - 30, 16.9);
    // parked cars along the curbs
    for (let z = Z0 - 18, i = 0; z > Z1 + 30; z -= 19, i++) { if ((z < -44 && z > -80) || (z < 12 && z > -24)) continue; if (r() < 0.55) D.carDetailed(g, (i % 2 ? 1 : -1) * (RW / 2 - 2.6), z, CARS[Math.floor(r() * CARS.length)], r() < 0.5 ? 0 : Math.PI); }
    if (o.fair) for (let z = 10, i = 0; z > -46; z -= 14, i++) { D.stringLights(g, -RW / 2 - SW, RW / 2 + SW, 13, z, i); }
    townHall(g, 0, Z1 - 4);
    // depth: back rows of trees and a distant skyline
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; (i % 3 ? D.treePine : D.treeRound)(g, s * (52 + r() * 30), 20 - i * 8, 1.1 + r() * 0.5, ['#3f8f4a', '#4fa944', '#2f7f4a'][i % 3]); }
    D.skyline(g, -260, 4);
    return { stage: [0, 0, 0], aerial: { from: [0, 64, 58], to: [0, 0, -70] }, camBox: { x: [-6.5, 6.5] } };
  },
  fair(g, o) {
    const res = SETS.street(g, Object.assign({}, o, { fair: true }));
    P(g, 'ferris', 34, 0, -38, 0.4, 1.7); D.tent(g, -11, -16, '#e8473c', Math.PI / 2); D.tent(g, 11, -26, '#3f6fd8', -Math.PI / 2); D.tent(g, -11, -36, '#43b06a', Math.PI / 2);
    P(g, 'balloons', -9, 0.6, -6, 0, 1); P(g, 'balloons', 9.5, 0.6, -12, 0, 1); P(g, 'stall', 10, 0.6, -40, -Math.PI / 2, 1, { color: '#f2c230' });
    return res;
  },
  housefront(g, o) {
    const night = /night/.test(o.look || '') || !!o.night;
    ground(g, 400, -60);
    put(g, G.box(400, 0.2, 16), TM(T.asphalt(), 50, 2), 0, 0, 16, 0, 0, 0, false);
    put(g, G.box(400, 0.6, 6), TM(T.concrete(), 80, 1.2), 0, 0.3, 5, 0, 0, 0, false);
    put(g, G.box(400, 0.65, 0.5), M('#bdb8ae'), 0, 0.32, 8.2, 0, 0, 0, false);
    const lotSeed = (o.seed || 5) * 7;
    const L = lot(g, 0, 2, 0, { seed: lotSeed, night, fence: false });
    lot(g, -30, 2, 0, { seed: lotSeed + 1, night }); lot(g, 30, 2, 0, { seed: lotSeed + 2, night });
    streetLamp(g, -9, 6.5, night, true); D.hydrant(g, 11, 6.5); D.carDetailed(g, 12, 14, '#3f6fd8', Math.PI / 2); D.trashcan(g, -13, 4, '#3f7a4a');
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; D.treePine(g, s * (20 + i * 6), -40 - (i % 3) * 8, 1.2, '#3f8f4a'); }
    D.skyline(g, -200, 9);
    return { stage: [0, 0, 0], aerial: { from: [0, 40, 42], to: [0, 0, -12] }, camBox: { z: [3.5, 60] } };
  },
  home(g, o) {
    const R = room(g, Object.assign({ paper: ['#f4e3c8', '#efd6b0', 'stripes'] }, o));
    D.couch(g, 0, -16.5, o.accent || '#d86a5a'); D.coffeeTable(g, 0, -10.5); put(g, G.box(14, 0.06, 9), M('#ffffff', { map: T.rug('#e7b04a', '#b8452c') }), 0, 0.05, -11, 0, 0, 0, false);
    D.tvStand(g, -14.5, -7, Math.PI / 2, !!o.night); D.floorLamp(g, 8, -17, !!o.night); D.plantPot(g, -10, -18, 1.3); D.plantPot(g, 14, -18, 1.1);
    D.bookshelf(g, 14.8, -8, 11, -Math.PI / 2); D.frameArt(g, -3, 10, -R.d + 0.5, 4, 3, 2); D.frameArt(g, 3, 10.4, -R.d + 0.5, 3, 4, 7);
    D.wallShelf(g, -9, 8.8, -R.d + 0.3, 4); D.ceilingLamp(g, 0, 15, -10, !!o.night); D.doorInterior(g, -16.9, -16, Math.PI / 2, '#c9935a'); D.switchPlate(g, -16.8, 5, -12.6);
    return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
  },
  kitchen(g, o) {
    const R = room(g, Object.assign({ paper: ['#eef4f0', '#e1ebe4', 'dots'], floor: 'tiles', noWindows: true }, o));
    D.kitchenRun(g, -16.5, 8, -R.d, o.accent || '#5a8f6a', !!o.night); D.fridge(g, 12.5, -18.2, 0);
    put(g, G.box(9, 0.35, 5), TM(T.wood('#b8834f'), 1, 0.6), 0, 3.4, -7); [[-4, -9], [4, -9], [-4, -5], [4, -5]].forEach(([a, b]) => put(g, G.box(0.3, 3.2, 0.3), M('#8a5a34'), a, 1.6, b));
    P(g, 'chair', -6, 0, -7, Math.PI / 2, 1.15); P(g, 'chair', 6, 0, -7, -Math.PI / 2, 1.15);
    put(g, G.cyl(0.9, 0.6, 0.6, 14), M('#f2efe8'), 0, 3.9, -7, 0, 0, 0, false); D.ceilingLamp(g, 0, 15, -7, !!o.night); D.frameArt(g, 15.5, 9, -6, 3, 3, 13, -Math.PI / 2); D.plantPot(g, -15, -6, 1.0);
    return { stage: [0, 0, -1], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
  },
  bedroom(g, o) {
    const R = room(g, Object.assign({ paper: ['#cfe3f7', '#bcd5ee', 'diamond'] }, o));
    D.bedDetailed(g, -6, -14.4, o.accent || '#5a7fc4'); D.nightstand(g, -11.6, -18, !!o.night); D.nightstand(g, -0.4, -18, !!o.night);
    D.deskSetup(g, 10, -17.5, 0); D.officeChair(g, 10, -14.5, Math.PI); put(g, G.box(12, 0.06, 8), M('#ffffff', { map: T.rug('#f3c6c6', '#a8445a') }), -4, 0.05, -8, 0, 0, 0, false);
    D.frameArt(g, -6, 11, -R.d + 0.5, 6, 3.6, 17); D.frameArt(g, 15.5, 9, -10, 3, 4, 19, -Math.PI / 2); D.wallShelf(g, 10, 10.5, -R.d + 0.3, 6); D.plantPot(g, 15, -6, 0.9);
    put(g, G.box(3, 1.2, 2.5), M('#8a4fd1', { roughness: 1 }), 6, 0.6, -6, 0, 0.4, 0); D.doorInterior(g, -16.9, -6, Math.PI / 2, '#ffffff');
    return { stage: [0, 0, -1], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
  },
  school(g, o) {
    const R = room(g, Object.assign({ paper: ['#f2ecd8', '#e8dfc4', 'stripes'], floor: 'tiles', tiles: ['#e8e2d4', '#d8d0c0'] }, o));
    const board = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#2f5a3c'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = '#8a5a34'; x.lineWidth = 30; x.strokeRect(0, 0, 1024, 512); x.fillStyle = '#f4f4ee'; x.font = '64px "Archivo Black", Arial'; x.textAlign = 'center'; String(o.board || 'RULE #1').split('\n').slice(0, 3).forEach((l, i) => x.fillText(l.slice(0, 22), 512, 170 + i * 110)); return c; })()); board.colorSpace = THREE.SRGBColorSpace;
    put(g, G.box(17, 6.5, 0.3), M('#ffffff', { map: board }), 0, 7.5, -R.d + 0.5, 0, 0, 0, false);
    P(g, 'clock', 0, 12.4, -R.d + 0.5, 0, 1);
    for (let row = 0; row < 2; row++) for (let c = -1; c <= 1; c++) D.deskSetup(g, c * 9.5, -10.5 - row * 5.5, Math.PI);
    D.bookshelf(g, 15, -15, 23, -Math.PI / 2); D.bookshelf(g, -15, -15, 29, Math.PI / 2); D.frameArt(g, -11, 9, -R.d + 0.5, 3, 4, 31); D.frameArt(g, 11, 9, -R.d + 0.5, 3, 4, 37); D.plantPot(g, 12, -19, 1.1);
    for (let i = -1; i <= 1; i++) D.panelLight(g, i * 9, 15.5, -10);
    return { stage: [0, 0, -2], interior: true, camBox: { x: [-13, 13], z: [-9, 60], y: [1, 13] } };
  },
  store(g, o) {
    const R = room(g, Object.assign({ paper: ['#fbefe0', '#f4e4cc', 'stripes'], floor: 'tiles', tiles: ['#f1e8d8', '#e0d4c0'] }, o));
    put(g, G.box(16, 2.8, 0.3), M('#ffffff', { map: T.sign(o.sign || 'STORE', o.accent || '#c0392b', '#ffffff') }), 0, 13, -R.d + 0.5, 0, 0, 0, false);
    D.storeShelf(g, -12, -16, 3); D.storeShelf(g, 12, -16, 4); D.storeShelf(g, -6, -10.5, 5, Math.PI / 2); D.storeShelf(g, 6, -10.5, 6, -Math.PI / 2);
    D.drinkFridge(g, 0, -19, 0); D.checkout(g, 12, -1, -0.5); D.hangingSign(g, -9, 11, -10, 'SNACKS', '#e8473c'); D.hangingSign(g, 9, 11, -10, 'DRINKS', '#3f6fd8');
    for (let i = -1; i <= 1; i++) D.panelLight(g, i * 10, 15.5, -9);
    put(g, G.box(3.2, 1.8, 2.2), M('#c0392b', { roughness: 0.5 }), -13, 0.9, -3, 0, 0.3, 0); put(g, G.box(3.4, 0.2, 2.4), M('#9aa1ab'), -13, 1.9, -3, 0, 0.3, 0, false);
    return { stage: [0, 0, 0], interior: true, camBox: { x: [-13, 13], z: [-6, 60], y: [1, 13] } };
  },
  park(g, o) {
    const r = rng(5), night = !!o.night; ground(g, 500, -80);
    const path = M('#e3cf9f', { map: D.T.concrete(), roughness: 1 });
    put(g, G.box(5, 0.08, 140), TM(T.concrete(), 1, 28, { color: '#f0dcae' }), -2, 0.03, -40, 0, 0, 0, false);
    put(g, G.box(80, 0.08, 5), TM(T.concrete(), 16, 1, { color: '#f0dcae' }), 0, 0.03, -24, 0, 0, 0, false);
    D.fountain(g, -2, -24); D.bench(g, -8, -6, Math.PI / 2); D.bench(g, 4.5, -14, -Math.PI / 2); D.bench(g, 8, -30, Math.PI);
    P(g, 'slide', -18, 0, -16, 0.4, 1.2); P(g, 'swing', 16, 0, -8, -0.3, 1.2); D.picnicTable(g, 18, -30, 0.3); D.picnicTable(g, -20, -34, -0.2);
    put(g, G.cyl(10, 10, 0.12, 40), M('#4aa8e8', { roughness: 0.15, metalness: 0.1, emissive: '#1f5f99', emissiveIntensity: 0.15 }), 24, 0.04, -50, 0, 0, 0, false);
    for (let i = 0; i < 5; i++) { put(g, G.sph(0.6, 10), M('#ffffff'), 20 + i * 2, 0.5, -48 - (i % 2) * 2, 0, 0, 0, false); put(g, G.sph(0.35, 8), M('#2f8f5a'), 20.5 + i * 2, 1.1, -48 - (i % 2) * 2, 0, 0, 0, false); }
    D.flowers(g, -9, -30, -5, -19, 40, 11); D.flowers(g, 1, -30, 5, -19, 40, 12); D.flowers(g, -14, -4, -10, 2, 18, 13);
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 140, z = -14 - r() * 90; if (Math.abs(x + 2) < 7 || (Math.abs(z + 24) < 6)) continue; (r() < 0.5 ? D.treeRound : D.treePine)(g, x, z, 0.9 + r() * 0.6, ['#4fb84a', '#5cc24f', '#3fa84a', '#7ccf5a'][i % 4]); }
    for (let i = 0; i < 10; i++) D.rock(g, (r() - 0.5) * 60, -10 - r() * 50, 0.6 + r());
    for (let i = 0; i < 8; i++) D.bush(g, (r() - 0.5) * 50, -6 - r() * 40, 0.7 + r() * 0.4);
    streetLamp(g, -5.5, -2, night, true); streetLamp(g, 2, -32, night, true); D.trashcan(g, -6, -12, '#3f7a4a');
    D.skyline(g, -220, 7);
    return { stage: [0, 0, 0], aerial: { from: [0, 52, 42], to: [0, 0, -30] } };
  },
  void(g, o) { put(g, G.box(400, 0.1, 400), M(o.floor || '#e9e2d2', { roughness: 1 }), 0, -0.05, -50, 0, 0, 0, false); return { stage: [0, 0, 0], plain: true }; },
};
Object.assign(SETS, moreSets({ room, ground, streetLamp, lot, P, street: SETS.street }));
Object.assign(SETS, horrorSets({ room, ground, streetLamp, lot }));

// an open-front room: textured floor, wallpapered walls with wainscot, trim, windows with curtains
function room(g, o) {
  o = Object.assign({ w: 34, d: 22, h: 16, wall: null, trim: '#ffffff' }, o);
  const p = o.paper; const wallA = o.wall || p[0];
  const floorM = o.floor === 'tiles' ? TM(T.tiles(...(o.tiles || ['#f4f1ea', '#d8d2c6'])), o.w / 6, (o.d + 10) / 6) : TM(T.wood('#c98f5b'), o.w / 10, (o.d + 10) / 10);
  put(g, G.box(o.w, 0.4, o.d + 10), floorM, 0, -0.2, -o.d / 2 + 5, 0, 0, 0, false);
  const paper = TM(T.wallpaper(wallA, p[1], p[2]), o.w / 8, o.h / 8, { roughness: 0.95 }), paperS = TM(T.wallpaper(wallA, p[1], p[2]), (o.d + 10) / 8, o.h / 8, { roughness: 0.95 });
  put(g, G.box(o.w, o.h, 0.6), paper, 0, o.h / 2, -o.d, 0, 0, 0, false);
  [-1, 1].forEach((s) => put(g, G.box(0.6, o.h, o.d + 10), paperS, s * o.w / 2, o.h / 2, -o.d / 2 + 5, 0, 0, 0, false));
  const wains = M(o.trim === '#ffffff' ? '#f7f3ea' : o.trim, { roughness: 0.6 }), trim = M(o.trim, { roughness: 0.5 });
  put(g, G.box(o.w, 3.6, 0.2), wains, 0, 1.8, -o.d + 0.4, 0, 0, 0, false); put(g, G.box(o.w, 0.3, 0.35), trim, 0, 3.65, -o.d + 0.45, 0, 0, 0, false); put(g, G.box(o.w, 0.6, 0.35), trim, 0, 0.3, -o.d + 0.5, 0, 0, 0, false);
  [-1, 1].forEach((s) => { put(g, G.box(0.2, 3.6, o.d + 10), wains, s * (o.w / 2 - 0.4), 1.8, -o.d / 2 + 5, 0, 0, 0, false); put(g, G.box(0.35, 0.3, o.d + 10), trim, s * (o.w / 2 - 0.45), 3.65, -o.d / 2 + 5, 0, 0, 0, false); put(g, G.box(0.35, 0.6, o.d + 10), trim, s * (o.w / 2 - 0.5), 0.3, -o.d / 2 + 5, 0, 0, 0, false); });
  put(g, G.box(o.w, 0.5, 0.5), trim, 0, o.h - 0.25, -o.d + 0.5, 0, 0, 0, false);
  if (!o.noWindows) [-10, 10].forEach((x) => { const night = !!o.night; put(g, G.box(6.4, 6.4, 0.3), trim, x, 8.6, -o.d + 0.45, 0, 0, 0, false); put(g, G.box(5.6, 5.6, 0.2), M(night ? '#1c2a5c' : '#9ad7ff', { emissive: night ? '#0a1030' : '#cfeeff', emissiveIntensity: night ? 0.3 : 0.8 }), x, 8.6, -o.d + 0.55, 0, 0, 0, false); put(g, G.box(0.2, 5.6, 0.3), trim, x, 8.6, -o.d + 0.65, 0, 0, 0, false); put(g, G.box(5.6, 0.2, 0.3), trim, x, 8.6, -o.d + 0.65, 0, 0, 0, false); put(g, G.box(6.8, 0.3, 0.8), trim, x, 5.3, -o.d + 0.7, 0, 0, 0, false); D.curtains(g, x, 8.8, -o.d + 0.4, 5.6, 6.6, o.curtain || ['#d86a5a', '#5a7fc4', '#e7b04a'][Math.abs(x) % 3]); });
  return o;
}
export const SET_NAMES = Object.keys(SETS).filter((k) => !k.startsWith('_'));
