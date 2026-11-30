// Blocky toy avatar with classic block proportions (units ~ studs): legs 1x2x1, torso 2x2x1, arms 1x2x1 flush, rounded drum head.
// Original design: generic block-figure style, simple face. Everything is posed from (state) each frame.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = {};
const rbox = (w, h, d, r) => { const k = 'b' + [w, h, d, r].join(','); return cache[k] || (cache[k] = new RoundedBoxGeometry(w, h, d, 4, r)); };
// rounded drum (the classic block head): lathe profile with rounded top and bottom edges
function drum(r, h, e) {
  const k = 'd' + [r, h, e].join(','); if (cache[k]) return cache[k];
  const pts = []; const n = 8;
  pts.push(new THREE.Vector2(0, -h / 2));
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * (Math.PI / 2); pts.push(new THREE.Vector2(r - e + Math.cos(a) * e, -h / 2 + e + Math.sin(a) * e)); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); pts.push(new THREE.Vector2(r - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e)); }
  pts.push(new THREE.Vector2(0, h / 2));
  const g = new THREE.LatheGeometry(pts, 48);
  // UVs for a face decal: map the angle around +Z to u, height to v
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const ang = Math.atan2(x, z); uv.setXY(i, 0.5 + ang / (Math.PI * 1.15), (y + h / 2) / h); }
  uv.needsUpdate = true; g.computeVertexNormals();
  return (cache[k] = g);
}
const plastic = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.45, metalness: 0.0 }, o || {}));

// ---------- face texture: simple block-toy face. Expressions add brows, change eyes and mouth.
const faceCache = {};
export const EXPRS = ['neutral', 'happy', 'sad', 'angry', 'shocked', 'worried', 'smug', 'cry', 'determined', 'blank', 'stare', 'jawdrop', 'sideeye', 'disgust', 'sweat', 'laughing', 'starstruck', 'crazy', 'sleepy', 'cringe', 'blush', 'evil', 'terrified', 'scream', 'hollow', 'possessed', 'grin'];
function faceTexture(skin, expr, mouth, blink) {
  const key = [skin, expr, mouth, blink].join('|');
  if (faceCache[key]) return faceCache[key];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 512, 256);
  const ink = '#111'; const cx = 256;
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
  const ey = 112, ex = 34, big = expr === 'shocked' ? 1.35 : 1;
  const special = drawSpecial(g, expr, mouth, blink, cx, ey, ex, ink, skin);
  if (special) { const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 8; return (faceCache[key] = t2); }
  [-1, 1].forEach((s) => {
    const x = cx + s * ex;
    if (blink || expr === 'happy') { g.lineWidth = 7; g.beginPath(); if (blink) { g.moveTo(x - 10, ey); g.lineTo(x + 10, ey); } else g.arc(x, ey + 6, 10, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; }
    g.beginPath(); g.ellipse(x, ey, 8 * big, 14 * big, 0, 0, Math.PI * 2); g.fill();
    if (expr === 'shocked' || expr === 'worried' || expr === 'cry') { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2, ey - 5, 3, 0, Math.PI * 2); g.fill(); g.fillStyle = ink; }
  });
  // brows as [inner, outer] offsets in px (negative = higher)
  const brows = { sad: [-9, 3], worried: [-11, 1], cry: [-11, 1], angry: [9, -6], determined: [6, -4], shocked: [-9, -9], smug: [2, -5] }[expr];
  if (brows) { g.lineWidth = 8; [-1, 1].forEach((s) => { const x = cx + s * ex; g.beginPath(); g.moveTo(x - s * 14, ey - 25 + brows[0]); g.lineTo(x + s * 14, ey - 25 + brows[1]); g.stroke(); }); }
  if (expr === 'cry') { g.fillStyle = '#6cc4ff'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * ex, ey + 30, 5, 12, 0, 0, Math.PI * 2); g.fill(); }); g.fillStyle = ink; }
  const my = 160; g.lineWidth = 6;
  if (mouth > 0 || expr === 'shocked') {
    const h = expr === 'shocked' ? 16 + mouth * 3 : 5 + mouth * 6, w = expr === 'shocked' ? 11 : 18 + mouth * 2;
    g.fillStyle = '#3a0d12'; g.beginPath(); g.ellipse(cx, my, w, h, 0, 0, Math.PI * 2); g.fill();
    if (h > 9) { g.fillStyle = '#fff'; g.fillRect(cx - w * 0.6, my - h + 2, w * 1.2, 4); }
  } else if (expr !== 'blank') {
    g.beginPath();
    if (expr === 'sad' || expr === 'cry' || expr === 'worried') g.arc(cx, my + 18, 18, Math.PI * 1.2, Math.PI * 1.8);
    else if (expr === 'angry' || expr === 'determined') { g.moveTo(cx - 14, my + 2); g.lineTo(cx + 14, my); }
    else if (expr === 'smug') { g.moveTo(cx - 16, my + 2); g.quadraticCurveTo(cx + 6, my + 8, cx + 20, my - 8); }
    else g.arc(cx, my - 14, 22, Math.PI * 0.22, Math.PI * 0.78);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return (faceCache[key] = tex);
}

function shirtTexture(base, kind, accent) {
  const k = 's' + [base, kind, accent].join(','); if (cache[k]) return cache[k];
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(88, 0); g.lineTo(128, 40); g.lineTo(168, 0); g.fill();
  g.fillStyle = accent || '#ffd23a';
  if (kind === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 62, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(128 + Math.cos(a) * r, 130 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (kind === 'stripe') { g.fillRect(0, 108, 256, 34); }
  else if (kind === 'stripes') { for (let y = 40; y < 256; y += 56) g.fillRect(0, y, 256, 24); }
  else if (kind === 'bolt') { g.beginPath(); g.moveTo(140, 50); g.lineTo(96, 140); g.lineTo(132, 140); g.lineTo(112, 216); g.lineTo(168, 116); g.lineTo(130, 116); g.closePath(); g.fill(); }
  else if (kind === 'heart') { g.beginPath(); g.moveTo(128, 196); g.bezierCurveTo(30, 132, 66, 50, 128, 100); g.bezierCurveTo(190, 50, 226, 132, 128, 196); g.fill(); }
  else if (kind === 'overalls') { g.fillStyle = accent || '#4a6fb5'; g.fillRect(56, 120, 144, 136); g.fillRect(64, 0, 24, 130); g.fillRect(168, 0, 24, 130); }
  else if (kind === 'tie') { g.beginPath(); g.moveTo(118, 30); g.lineTo(138, 30); g.lineTo(146, 190); g.lineTo(128, 214); g.lineTo(110, 190); g.closePath(); g.fill(); }
  else if (kind && kind.startsWith('text:')) { g.font = 'bold 56px Archivo Black, Arial'; g.textAlign = 'center'; g.fillText(kind.slice(5).slice(0, 6), 128, 150); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (cache[k] = t);
}

// params: { skin, shirt, print, printColor, sleeves:'long', pants, shoes, hair: 'spiky'|'short'|'long'|'bun'|'bald'|'curly'|'swoop', hairColor, hat: null|'cap'|'beanie'|'party'|'top', hatColor, glasses, scale (kid 0.8), seed }
export function makeAvatar(p) {
  p = Object.assign({ skin: '#f5cd9e', shirt: '#2f6fe0', pants: '#2b3346', shoes: null, hair: 'short', hairColor: '#5a3620', scale: 1, seed: 0 }, p);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; };
  const skinM = plastic(p.skin), shirtM = plastic(p.shirt), pantsM = plastic(p.pants);
  const legs = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.5, 2, 0); const l = mesh(rbox(0.98, 2, 0.98, 0.07), pantsM); l.position.y = -1; g.add(l); if (p.shoes) { const sh = mesh(rbox(1.0, 0.34, 1.02, 0.07), plastic(p.shoes)); sh.position.y = -1.84; g.add(sh); } body.add(g); return g; });
  const torso = new THREE.Group(); torso.position.y = 2; body.add(torso);
  const front = plastic('#ffffff', { map: shirtTexture(p.shirt, p.print, p.printColor) });
  const tm = mesh(rbox(2, 2, 1, 0.08), [shirtM, shirtM, shirtM, shirtM, front, shirtM]); tm.position.y = 1; torso.add(tm);
  const arms = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 1.5, 1.82, 0); const sleeve = mesh(rbox(0.98, 0.8, 0.98, 0.07), shirtM); sleeve.position.y = -0.22; g.add(sleeve); const a = mesh(rbox(0.96, 1.24, 0.96, 0.07), p.sleeves === 'long' ? shirtM : skinM); a.position.y = -1.2; g.add(a); g.userData.sleeve = sleeve; torso.add(g); return g; });
  const neck = new THREE.Group(); neck.position.y = 2; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.62; neck.add(head);
  const faceM = plastic('#ffffff', { map: faceTexture(p.skin, 'neutral', 0, false) });
  head.add(mesh(drum(0.66, 1.2, 0.22), faceM));
  const hairM = plastic(p.hairColor, { roughness: 0.6, side: THREE.DoubleSide });
  const H = (geo, x, y, z, rx, ry, rz, sx, sy, sz) => { const o = mesh(geo, hairM); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) o.scale.set(sx, sy, sz); head.add(o); return o; };
  if (p.hair !== 'bald' && p.hat !== 'top') {
    // one smooth piece: a sphere cap tilted back, so the hairline sits on the forehead and the back covers the nape
    const cap = H(new THREE.SphereGeometry(0.75, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.6), 0, 0.12, -0.02, -0.42, 0, 0);
    if (p.hair === 'spiky') for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; H(new THREE.ConeGeometry(0.2, 0.55, 6), Math.sin(a) * 0.5, 0.74 - Math.abs(a) * 0.08, Math.cos(a) * 0.12 - 0.05, -0.45 + Math.cos(a) * 0.15, 0, -a * 0.5); }
    if (p.hair === 'swoop') { const sw = H(new THREE.SphereGeometry(0.5, 24, 14), 0.18, 0.6, 0.32, 0, 0, -0.35); sw.scale.set(1.25, 0.5, 0.75); }
    if (p.hair === 'curly') for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; H(new THREE.SphereGeometry(0.28, 12, 10), Math.sin(a) * 0.6, 0.5 + Math.cos(a * 3) * 0.05 + (Math.cos(a) > 0.3 ? 0.08 : -0.08), Math.cos(a) * 0.55 - 0.1); }
    if (p.hair === 'long') { H(rbox(1.36, 1.55, 0.36, 0.16), 0, -0.25, -0.48); [-1, 1].forEach((s) => H(rbox(0.26, 1.2, 0.7, 0.12), s * 0.69, -0.2, -0.12)); }
    if (p.hair === 'bun') H(new THREE.SphereGeometry(0.34, 18, 14), 0, 0.7, -0.5);
    if (p.hair === 'short') { const t = H(new THREE.SphereGeometry(0.5, 20, 12), 0, 0.62, 0.18); t.scale.set(1.2, 0.36, 0.8); }
  }
  if (p.hat) {
    const hatM = plastic(p.hatColor || '#d33');
    const T = (geo, x, y, z) => { const o = mesh(geo, hatM); o.position.set(x, y, z); head.add(o); return o; };
    if (p.hat === 'cap') { const cr = T(new THREE.SphereGeometry(0.74, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.3, 0); cr.scale.y = 0.72; T(rbox(1.0, 0.08, 0.6, 0.04), 0, 0.33, 0.72); }
    if (p.hat === 'beanie') { const b = T(new THREE.SphereGeometry(0.76, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.22, 0); b.scale.y = 0.95; }
    if (p.hat === 'party') { const c = T(new THREE.ConeGeometry(0.36, 0.9, 20), 0.15, 1.05, 0); c.rotation.z = -0.25; }
    if (p.hat === 'top') { T(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 28), 0, 1.0, 0); T(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 28), 0, 0.56, 0); }
  }
  if (p.glasses) { const gm = plastic('#151515', { roughness: 0.25 }); [-1, 1].forEach((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), gm); r.position.set(s * 0.24, 0.07, 0.66); head.add(r); }); }
  root.scale.setScalar(p.scale);
  root.userData = { p, body, torso, arms, legs, head, neck, faceM, skinM, shirtM, pantsM, front, height: 5.3 * p.scale, wearing: {}, outfitKey: '' };
  return root;
}

// state: { expr, talk (0..1), blink, walk (phase in cycles or null), run, pose name or flags (wave, point, armsUp, cross, facepalm, reach, sit),
//          headTurn, headTilt, jump, lean, from (another state to blend from), blend (0..1), squash (0..1 since a change) }
function anglesFor(st, t, p) {
  const ph = t * 1.7 + p.seed;
  const A = { la: 0, ra: 0, laZ: 0, raZ: 0, ll: 0, rl: 0, by: 0, lean: st.lean || 0, tilt: st.headTilt || 0, lie: 0, look: 0, sway: 0, twist: 0, headBob: 0 };
  if (st.walk != null) {
    const c = st.walk * Math.PI * 2, w = Math.sin(c), amp = st.run ? 1.05 : 0.62;
    A.la = w * amp; A.ra = -w * amp; A.ll = -w * amp * 0.95; A.rl = w * amp * 0.95;
    A.laZ = -0.08; A.raZ = 0.08; A.by = Math.abs(Math.cos(c)) * (st.run ? 0.32 : 0.14) - (st.run ? 0.1 : 0.03);
    A.lean = st.run ? 0.22 : 0.06; A.twist = w * (st.run ? 0.1 : 0.06); A.headBob = -Math.abs(Math.cos(c)) * 0.04;
  } else {
    A.la = Math.sin(ph) * 0.09 + Math.sin(t * 0.7 + p.seed * 3) * 0.05; A.ra = -Math.sin(ph * 1.1 + 1) * 0.09;
    A.laZ = -0.06 - Math.max(0, Math.sin(t * 0.9 + p.seed)) * 0.08; A.raZ = 0.06 + Math.max(0, Math.sin(t * 0.8 + p.seed * 2)) * 0.08;
    A.look = Math.sin(t * 0.55 + p.seed * 5) * 0.22 + Math.sin(t * 1.3 + p.seed) * 0.06; A.sway = Math.sin(t * 1.1 + p.seed * 2) * 0.025;
  }
  if (st.talk > 0.06 && st.walk == null && !st.wave && !st.point) A.ra = -0.3 + Math.sin(t * 4 + p.seed) * 0.18;
  if (st.wave) { A.raZ = 2.7 + Math.sin(t * 11) * 0.3; A.ra = 0; }
  if (st.point) A.ra = -1.55;
  if (st.armsUp) { A.laZ = -2.8; A.raZ = 2.8; A.la = A.ra = 0; }
  if (st.cross) { A.la = A.ra = -1.3; A.laZ = 0.6; A.raZ = -0.6; }
  if (st.facepalm) { A.ra = -2.6; A.raZ = -0.45; }
  if (st.reach) A.la = A.ra = -1.45;
  if (st.sit) { A.ll = A.rl = -1.57; A.by = -0.9; }
  const k = st.pose && POSES[st.pose];
  if (k) { const r = k(t + p.seed, st); for (const key in r) A[key === 'tilt' ? 'tilt' : key] = r[key]; if (r.lie) A.look = 0; }
  return A;
}
const backOut = (u) => { const c = 1.6; u = Math.min(1, Math.max(0, u)); return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export function poseAvatar(a, st, t) {
  const u = a.userData, p = u.p;
  const mouth = st.talk > 0.66 ? 3 : st.talk > 0.33 ? 2 : st.talk > 0.06 ? 1 : 0;
  u.faceM.map = p.monster ? monsterFace(p.monster, mouth, p.mcolor) : faceTexture(p.skin, st.expr || 'neutral', mouth, !!st.blink);
  if (u.glowFace) u.faceM.emissiveMap = u.faceM.map;
  if (u.ghostFace) u.ghostFace.material.map = monsterFace('ghost', mouth);
  let A = anglesFor(st, t, p);
  if (st.from && st.blend != null && st.blend < 1) { // ease from the previous pose, with a little overshoot
    const B = anglesFor(st.from, t, p), e = backOut(st.blend), e2 = st.blend * st.blend * (3 - 2 * st.blend);
    const C = {}; for (const k in A) C[k] = B[k] + (A[k] - B[k]) * (k === 'lie' || k === 'by' ? e2 : e); A = C;
  }
  const ph = t * 1.7 + p.seed;
  u.torso.rotation.set(A.lean, A.twist, 0);
  u.torso.scale.set(1, 1 + Math.sin(t * 2.3 + p.seed) * 0.012, 1); // breathing
  u.head.rotation.set(A.tilt, (st.headTurn || 0) + A.look - A.twist * 0.8, Math.sin(ph) * 0.02 + (st.talk > 0.06 ? Math.sin(t * 8 + p.seed) * 0.03 : 0));
  u.head.position.y = (u.headY0 != null ? u.headY0 : (u.headY0 = u.head.position.y)) + A.headBob;
  u.arms[0].rotation.set(A.la, 0, A.laZ); u.arms[1].rotation.set(A.ra, 0, A.raZ);
  u.legs[0].rotation.set(A.ll, 0, 0); u.legs[1].rotation.set(A.rl, 0, 0);
  u.body.position.y = A.by + (st.jump || 0) + (u.hover ? u.hover + Math.sin(t * 1.6 + p.seed) * 0.3 : 0);
  u.body.rotation.set(A.lie, 0, A.sway);
  if (Math.abs(A.lie) > 0.01) { const k = Math.min(1, Math.abs(A.lie) / (Math.PI / 2)); u.body.position.y += 0.5 * k; u.body.position.z = (A.lie > 0 ? -1.4 : 2.6) * k; } else u.body.position.z = 0;
  // squash and stretch right after a change of pose or expression
  const sq = st.squash != null && st.squash < 1 ? Math.sin(st.squash * Math.PI * 2) * (1 - st.squash) * 0.09 : 0;
  u.body.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
  // something held in the right hand (a prop object passed in st.holdObj)
  if (st.holdObj !== u.held) { if (u.held) u.arms[1].remove(u.held); u.held = st.holdObj || null; if (u.held) { u.held.position.set(0, -1.95, 0.35); u.arms[1].add(u.held); } }
}
// named poses: arm/leg angles as functions of time. Names are what the writer uses.
const sw = (t, f, a) => Math.sin(t * f) * a;
export const POSES = {
  shrug: (t) => ({ la: -0.35, ra: -0.35, laZ: -0.55, raZ: 0.55, tilt: 0.12 }),
  think: (t) => ({ ra: -2.25, raZ: -0.55, la: -0.9, laZ: 0.45, tilt: -0.12 }),
  clap: (t) => ({ la: -1.35, ra: -1.35, laZ: 0.25 + sw(t, 18, 0.22), raZ: -0.25 - sw(t, 18, 0.22) }),
  cheer: (t) => ({ laZ: -2.7 + sw(t, 10, 0.25), raZ: 2.7 - sw(t, 10, 0.25), la: 0, ra: 0, by: Math.abs(Math.sin(t * 7)) * 0.7 }),
  phone: (t) => ({ ra: -2.7, raZ: -0.75, tilt: 0.05 }),
  hold: (t) => ({ la: -1.25, ra: -1.25, laZ: 0.2, raZ: -0.2 }),
  present: (t) => ({ ra: -1.2, raZ: 0.6 }),
  hips: (t) => ({ la: 0.15, ra: 0.15, laZ: -0.7, raZ: 0.7 }),
  scared: (t) => ({ la: -2.4, ra: -2.4, laZ: 0.35 + sw(t, 30, 0.06), raZ: -0.35 - sw(t, 30, 0.06), by: -0.2, lean: 0.2 }),
  cower: (t) => ({ la: -2.6, ra: -2.6, laZ: 0.45, raZ: -0.45, ll: -1.0, rl: -1.0, by: -0.75, lean: 0.45, tilt: 0.3 }),
  kneel: (t) => ({ ll: -1.57, rl: 0, by: -0.95, la: -0.4, ra: -0.4 }),
  sad: (t) => ({ la: 0.05, ra: 0.05, lean: 0.18, tilt: 0.35 }),
  dance: (t) => ({ laZ: -1.4 + sw(t, 8, 0.9), raZ: 1.4 + sw(t, 8, 0.9), ll: sw(t, 8, 0.4), rl: -sw(t, 8, 0.4), by: Math.abs(Math.sin(t * 8)) * 0.3, tilt: sw(t, 4, 0.15) }),
  pointUp: (t) => ({ ra: 0, raZ: 2.9, tilt: -0.3 }),
  hug: (t) => ({ la: -1.4, ra: -1.4, laZ: -0.45, raZ: 0.45 }),
  beg: (t) => ({ la: -1.5, ra: -1.5, laZ: 0.15, raZ: -0.15, ll: -1.57, rl: -1.57, by: -1.9, lean: 0.1, tilt: -0.25 }),
  sleep: (t) => ({ lie: -Math.PI / 2, la: 0, ra: 0, ll: 0, rl: 0 }),
  lie: (t) => ({ lie: -Math.PI / 2, la: 0, ra: 0, ll: 0, rl: 0 }),
  sitdesk: (t) => ({ ll: -1.57, rl: -1.57, by: -0.9, la: -1.2, ra: -1.2 }),
  angry: (t) => ({ la: 0.1, ra: 0.1, laZ: -0.25 + sw(t, 20, 0.05), raZ: 0.25 - sw(t, 20, 0.05), lean: 0.1 }),
  stretch: (t) => ({ laZ: -2.9, raZ: 2.9, la: 0, ra: 0, by: 0.1 }),
  facepalm: (t) => ({ ra: -2.6, raZ: -0.45, tilt: 0.25 }),
  eat: (t) => { const k = (Math.sin(t * 5) + 1) / 2; return { ra: -1.7 - k * 0.75, raZ: -0.35 - k * 0.15, la: -0.5, laZ: 0.2, tilt: 0.05 - k * 0.08 }; },
  drink: (t) => ({ ra: -2.55, raZ: -0.55, tilt: -0.3, la: 0.1 }),
  carry: (t) => ({ la: -0.9, ra: -0.9, laZ: 0.35, raZ: -0.35, lean: -0.05 }),
  throw: (t) => { const k = (t * 2.2) % 1; return { ra: k < 0.5 ? 2.4 - k * 2 : -1.6, raZ: 0.2, lean: k < 0.5 ? -0.1 : 0.15 }; },
  type: (t) => ({ la: -1.3 + Math.sin(t * 14) * 0.05, ra: -1.3 + Math.sin(t * 13 + 1) * 0.05, laZ: 0.25, raZ: -0.25, tilt: 0.2 }),
  laugh: (t) => ({ la: 0.1, ra: -0.9, raZ: -0.5, lean: -0.12 + Math.sin(t * 12) * 0.05, tilt: -0.25 + Math.sin(t * 12) * 0.06, by: Math.abs(Math.sin(t * 12)) * 0.08 }),
  sneak: (t) => ({ la: -0.9, ra: -0.9, laZ: -0.3, raZ: 0.3, ll: Math.sin(t * 4) * 0.4, rl: -Math.sin(t * 4) * 0.4, by: -0.4 + Math.abs(Math.sin(t * 4)) * 0.1, lean: 0.25, tilt: -0.1 }),
  flex: (t) => ({ laZ: -1.6, raZ: 1.6, la: -0.2, ra: -0.2, lean: -0.08, tilt: -0.1 }),
  sniff: (t) => ({ ra: -2.3, raZ: -0.6, tilt: -0.25 + Math.sin(t * 9) * 0.05, lean: 0.12 }),
  lurk: (t) => ({ la: -0.55 + sw(t, 1.3, 0.05), ra: -0.5 - sw(t, 1.2, 0.05), laZ: 0.1, raZ: -0.1, lean: 0.42, tilt: -0.35 + sw(t, 0.9, 0.05), by: -0.25 }),
  lunge: (t) => ({ la: -1.55, ra: -1.55, laZ: -0.25, raZ: 0.25, lean: 0.4, ll: 0.5, rl: -0.6, by: -0.3, tilt: -0.3 }),
  twitch: (t) => { const j = Math.floor(t * 3.3); const r = Math.sin(j * 91.7) * 43758.5; const k = r - Math.floor(r); return { tilt: k > 0.6 ? 0.55 : -0.1, la: 0.05, ra: k > 0.8 ? -0.7 : 0.05, laZ: -0.05, raZ: 0.05, lean: 0.05 }; },
  stiff: (t) => ({ la: 0, ra: 0, laZ: -0.02, raZ: 0.02, ll: 0, rl: 0, lean: 0, tilt: 0, look: 0, sway: 0 }),
  hide: (t) => ({ la: -2.9, ra: -2.9, laZ: 0.6, raZ: -0.6, ll: -1.3, rl: -1.3, by: -1.2, lean: 0.6, tilt: 0.4 }),
  peek: (t) => ({ la: -0.3, ra: -1.2, raZ: -0.3, lean: 0.15, tilt: 0.1 }),
  crawl: (t) => ({ lie: 1.25, la: -1.25 + sw(t, 4, 0.35), ra: -1.25 - sw(t, 4, 0.35), ll: 1.1 - sw(t, 4, 0.3), rl: 1.1 + sw(t, 4, 0.3), by: -0.9, tilt: -1.0 }),
  flashlight: (t) => ({ ra: -1.45, raZ: -0.12, la: -0.2, laZ: 0.15, lean: 0.06 }),
  gag: (t) => ({ ra: -2.4, raZ: -0.5, la: -0.6, laZ: 0.3, lean: 0.3 + Math.sin(t * 10) * 0.04, tilt: 0.3 }),
};
export const POSE_NAMES = Object.keys(POSES).concat(['walk', 'run', 'wave', 'point', 'armsUp', 'cross', 'reach', 'sit', 'jump']);

// big cartoon reactions for bystanders and punchlines
function drawSpecial(g, expr, mouth, blink, cx, ey, ex, ink, skin) {
  const eye = (x, rx, ry, px, py, pr) => { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x + px, ey + py, pr, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px + pr * 0.35, ey + py - pr * 0.4, pr * 0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = ink; };
  const mouthO = (w, h, y) => { g.fillStyle = '#3a0d12'; g.beginPath(); g.ellipse(cx, y || 165, w, h, 0, 0, Math.PI * 2); g.fill(); if (h > 12) { g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(cx, (y || 165) + h * 0.5, w * 0.6, h * 0.35, 0, 0, Math.PI * 2); g.fill(); } g.fillStyle = ink; };
  const line = (x0, y0, x1, y1, w) => { g.lineWidth = w || 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round';
  switch (expr) {
    case 'stare': [-1, 1].forEach((s) => eye(cx + s * 40, 24, 30, 0, 2, 9)); if (mouth) mouthO(12, 6 + mouth * 4); else line(cx - 10, 168, cx + 10, 168, 5); return true;
    case 'jawdrop': [-1, 1].forEach((s) => eye(cx + s * 40, 22, 28, 0, -3, 7)); [-1, 1].forEach((s) => line(cx + s * 40 - 16, ey - 42, cx + s * 40 + 16, ey - 46, 6)); mouthO(22, 34, 182); return true;
    case 'sideeye': [-1, 1].forEach((s) => { eye(cx + s * 38, 20, 13, 11, 1, 7); line(cx + s * 38 - 20, ey - 16, cx + s * 38 + 20, ey - 14, 6); }); line(cx - 16, 165, cx + 12, 160, 6); return true;
    case 'disgust': [-1, 1].forEach((s) => { line(cx + s * 34 - 12, ey - 4 + (s < 0 ? 4 : 0), cx + s * 34 + 12, ey + (s < 0 ? 0 : 4), 7); line(cx + s * 34 - s * 14, ey - 18, cx + s * 34 + s * 14, ey - 28, 7); }); g.beginPath(); g.lineWidth = 6; g.moveTo(cx - 22, 162); g.quadraticCurveTo(cx - 8, 150, cx, 162); g.quadraticCurveTo(cx + 8, 174, cx + 22, 160); g.stroke(); g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(cx + 6, 174, 9, 12, 0, 0, Math.PI * 2); g.fill(); return true;
    case 'sweat': [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 34, ey, 8, 14, 0, 0, Math.PI * 2); g.fill(); line(cx + s * 34 - s * 14, ey - 30, cx + s * 34 + s * 14, ey - 22, 7); }); line(cx - 16, 165, cx - 6, 160, 5); line(cx - 6, 160, cx + 4, 166, 5); line(cx + 4, 166, cx + 16, 160, 5); g.fillStyle = '#7fd3ff'; g.beginPath(); g.moveTo(cx + 78, ey - 40); g.quadraticCurveTo(cx + 92, ey - 6, cx + 78, ey); g.quadraticCurveTo(cx + 64, ey - 6, cx + 78, ey - 40); g.fill(); return true;
    case 'laughing': [-1, 1].forEach((s) => { g.lineWidth = 7; g.beginPath(); g.moveTo(cx + s * 34 - 12, ey - 6); g.lineTo(cx + s * 34 + 4 * s, ey + 2); g.lineTo(cx + s * 34 - 12, ey + 10); g.stroke(); }); g.fillStyle = '#3a0d12'; g.beginPath(); g.moveTo(cx - 28, 150); g.quadraticCurveTo(cx, 205, cx + 28, 150); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 22, 150, 44, 6); g.fillStyle = '#7fd3ff'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 52, ey + 16, 5, 10, 0, 0, Math.PI * 2); g.fill(); }); return true;
    case 'starstruck': [-1, 1].forEach((s) => { const x = cx + s * 38, y = ey; g.fillStyle = '#ffcf1a'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }); g.fillStyle = ink; mouthO(16, 12 + mouth * 3); return true;
    case 'crazy': eye(cx - 40, 26, 30, 6, 8, 6); eye(cx + 36, 14, 16, -4, -3, 5); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 24, 162); g.quadraticCurveTo(cx, 186, cx + 26, 156); g.stroke(); return true;
    case 'sleepy': [-1, 1].forEach((s) => { g.lineWidth = 6; g.beginPath(); g.arc(cx + s * 34, ey - 4, 12, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }); mouthO(8, 6); return true;
    case 'cringe': [-1, 1].forEach((s) => { g.lineWidth = 7; g.beginPath(); g.moveTo(cx + s * 34 - s * 12, ey - 8); g.lineTo(cx + s * 34 + s * 6, ey); g.lineTo(cx + s * 34 - s * 12, ey + 8); g.stroke(); }); g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.rect(cx - 26, 152, 52, 20); g.fill(); g.stroke(); line(cx, 152, cx, 172, 3); line(cx - 26, 162, cx + 26, 162, 3); return true;
    case 'blush': [-1, 1].forEach((s) => { g.lineWidth = 7; g.beginPath(); g.arc(cx + s * 34, ey + 6, 10, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }); g.fillStyle = 'rgba(255,90,120,0.55)'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 58, ey + 30, 18, 10, 0, 0, Math.PI * 2); g.fill(); }); g.fillStyle = ink; g.lineWidth = 5; g.beginPath(); g.arc(cx, 150, 12, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); return true;
    case 'terrified': [-1, 1].forEach((s) => { eye(cx + s * 40, 25, 31, 0, 0, 5); line(cx + s * 40 - s * 18, ey - 46, cx + s * 40 + s * 14, ey - 40, 6); }); mouthO(15 + mouth * 2, 20 + mouth * 3, 178); return true;
    case 'scream': [-1, 1].forEach((s) => { eye(cx + s * 40, 22, 26, 0, -2, 5); line(cx + s * 40 - s * 18, ey - 42, cx + s * 40 + s * 14, ey - 34, 7); }); mouthO(24, 40, 186); return true;
    case 'hollow': g.fillStyle = '#050505'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 38, ey, 19, 25, 0, 0, Math.PI * 2); g.fill(); }); g.fillStyle = 'rgba(0,0,0,0.25)'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 38, ey + 30, 16, 8, 0, 0, Math.PI * 2); g.fill(); }); g.fillStyle = ink; if (mouth) mouthO(10, 6 + mouth * 4); else line(cx - 12, 168, cx + 12, 168, 4); return true;
    case 'possessed': [-1, 1].forEach((s) => { g.fillStyle = '#f4f4ee'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.ellipse(cx + s * 38, ey, 20, 24, 0, 0, Math.PI * 2); g.fill(); g.stroke(); line(cx + s * 38 - s * 16, ey - 34, cx + s * 38 + s * 14, ey - 26, 7); }); g.fillStyle = ink; if (mouth) mouthO(12, 8 + mouth * 4); else line(cx - 16, 166, cx + 16, 166, 5); return true;
    case 'grin': [-1, 1].forEach((s) => eye(cx + s * 38, 18, 22, 0, 0, 8)); g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 66, 148); g.quadraticCurveTo(cx, 214, cx + 66, 148); g.quadraticCurveTo(cx, 168, cx - 66, 148); g.fill(); g.stroke(); for (let i = -4; i <= 4; i++) line(cx + i * 13, 152 + Math.abs(i) * -1.5 + 6, cx + i * 13, 168 + (16 - Math.abs(i) * 4), 3); return true;
    case 'evil': [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 34, ey + 2, 8, 10, 0, 0, Math.PI * 2); g.fill(); line(cx + s * 34 - s * 16, ey - 24, cx + s * 34 + s * 14, ey - 12, 8); }); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 28, 152); g.quadraticCurveTo(cx, 180, cx + 28, 150); g.stroke(); return true;
  }
  return false;
}
// ---------- outfit changes mid-story: { shirt, pants, print, printColor, shirtless, pantsless } (null restores the original)
export function setOutfit(a, o) {
  const u = a.userData, p = u.p; const key = JSON.stringify(o || {}); if (key === u.outfitKey) return; u.outfitKey = key; o = o || {};
  const shirt = o.shirtless ? p.skin : (o.shirt || p.shirt), pants = o.pantsless ? p.skin : (o.pants || p.pants);
  u.shirtM.color.set(shirt); u.pantsM.color.set(pants);
  u.front.map = shirtTexture(shirt, o.shirtless ? null : (o.print !== undefined ? o.print : p.print), o.printColor || p.printColor); u.front.needsUpdate = true;
}
// ---------- things people wear (built once per person, shown while worn)
const WEAR = {
  towel: (c) => [{ on: 'body', geo: rbox(2.18, 1.35, 1.18, 0.12), y: 1.6, color: c || '#f4f4f4' }, { on: 'body', geo: rbox(0.5, 1.2, 0.2, 0.08), x: 0.55, y: 1.65, z: 0.6, color: c || '#f4f4f4', rz: 0.12 }],
  bathrobe: (c) => [{ on: 'torso', geo: rbox(2.12, 2.06, 1.12, 0.1), y: 1, color: c || '#f4f4f4' }, { on: 'body', geo: rbox(2.2, 1.5, 1.2, 0.12), y: 1.25, color: c || '#f4f4f4' }, { on: 'torso', geo: rbox(2.16, 0.2, 1.16, 0.05), y: 0.25, color: '#d8d0c0' }, ...[-1, 1].map((s) => ({ on: 'arm' + (s < 0 ? 0 : 1), geo: rbox(1.04, 1.7, 1.04, 0.08), y: -0.65, color: c || '#f4f4f4' }))],
  boxers: (c) => [{ on: 'body', geo: rbox(2.04, 0.6, 1.04, 0.06), y: 1.75, color: c || '#e8473c' }, { on: 'leg0', geo: rbox(1.02, 0.6, 1.02, 0.06), y: -0.35, color: c || '#e8473c' }, { on: 'leg1', geo: rbox(1.02, 0.6, 1.02, 0.06), y: -0.35, color: c || '#e8473c' }],
  apron: (c) => [{ on: 'torso', geo: rbox(1.7, 2.2, 0.1, 0.04), y: 0.95, z: 0.53, color: c || '#ffffff' }, { on: 'body', geo: rbox(1.7, 1.0, 0.1, 0.04), y: 1.55, z: 0.55, color: c || '#ffffff' }],
  cape: (c) => [{ on: 'torso', geo: rbox(2.2, 3.4, 0.12, 0.05), y: 0.2, z: -0.62, rx: 0.12, color: c || '#c0392b' }],
  tutu: (c) => [{ on: 'body', geo: new THREE.CylinderGeometry(1.25, 1.7, 0.45, 20), y: 1.85, color: c || '#ff9ad6' }],
  sunglasses: (c) => [{ on: 'head', geo: rbox(1.25, 0.32, 0.12, 0.06), y: 0.08, z: 0.66, color: c || '#111111' }],
  shades: (c) => WEAR.sunglasses(c),
  crown: (c) => [{ on: 'head', geo: new THREE.CylinderGeometry(0.62, 0.6, 0.42, 5, 1, true), y: 0.82, color: c || '#f2c230', side: true }],
  chef_hat: (c) => [{ on: 'head', geo: new THREE.CylinderGeometry(0.56, 0.5, 0.7, 20), y: 0.98, color: '#ffffff' }, { on: 'head', geo: new THREE.SphereGeometry(0.7, 20, 12), y: 1.45, color: '#ffffff' }],
  cowboy_hat: (c) => [{ on: 'head', geo: new THREE.CylinderGeometry(0.5, 0.58, 0.6, 20), y: 0.95, color: c || '#8a5a34' }, { on: 'head', geo: new THREE.CylinderGeometry(1.15, 1.15, 0.08, 24), y: 0.68, color: c || '#8a5a34' }],
  party_hat: (c) => [{ on: 'head', geo: new THREE.ConeGeometry(0.36, 0.9, 20), y: 1.05, x: 0.15, rz: -0.25, color: c || '#ff6bd6' }],
  headphones: (c) => [{ on: 'head', geo: new THREE.TorusGeometry(0.72, 0.07, 8, 24, Math.PI), y: 0.1, color: c || '#2b2f36' }, ...[-1, 1].map((s) => ({ on: 'head', geo: rbox(0.25, 0.5, 0.45, 0.08), x: s * 0.72, y: 0.05, color: c || '#2b2f36' }))],
  halo: (c) => [{ on: 'head', geo: new THREE.TorusGeometry(0.5, 0.07, 8, 28), y: 1.25, rx: Math.PI / 2, color: '#ffe27a', glow: true }],
  horns: (c) => [-1, 1].map((s) => ({ on: 'head', geo: new THREE.ConeGeometry(0.15, 0.55, 10), x: s * 0.4, y: 0.85, rz: -s * 0.4, color: c || '#c0392b' })),
  bandana: (c) => [{ on: 'head', geo: new THREE.CylinderGeometry(0.71, 0.71, 0.22, 28), y: 0.38, color: c || '#c0392b' }],
  mustache: (c) => [{ on: 'head', geo: rbox(0.6, 0.12, 0.08, 0.04), y: -0.2, z: 0.66, color: c || '#3a2a1a' }],
  beard: (c) => [{ on: 'head', geo: rbox(1.1, 0.6, 0.4, 0.15), y: -0.45, z: 0.45, color: c || '#3a2a1a' }],
  mask: (c) => [{ on: 'head', geo: rbox(1.2, 0.3, 0.1, 0.06), y: 0.1, z: 0.66, color: c || '#111111' }],
  clown_nose: (c) => [{ on: 'head', geo: new THREE.SphereGeometry(0.12, 12, 10), y: -0.05, z: 0.7, color: '#ff2a2a' }],
  chain: (c) => [{ on: 'torso', geo: new THREE.TorusGeometry(0.55, 0.06, 6, 24), y: 1.62, z: 0.25, rx: 1.2, color: c || '#f2c230', metal: true }],
  tie: (c) => [{ on: 'torso', geo: rbox(0.28, 1.2, 0.05, 0.03), y: 1.2, z: 0.53, color: c || '#c0392b' }],
  bowtie: (c) => [{ on: 'torso', geo: rbox(0.6, 0.25, 0.08, 0.04), y: 1.85, z: 0.53, color: c || '#c0392b' }],
  backpack: (c) => [{ on: 'torso', geo: rbox(1.5, 1.7, 0.6, 0.15), y: 1.0, z: -0.8, color: c || '#3f6fd8' }],
  scarf: (c) => [{ on: 'torso', geo: new THREE.TorusGeometry(0.62, 0.18, 8, 24), y: 2.0, rx: Math.PI / 2, color: c || '#e8473c' }, { on: 'torso', geo: rbox(0.35, 0.9, 0.12, 0.05), x: 0.4, y: 1.45, z: 0.55, color: c || '#e8473c' }],
  sombrero: (c) => [{ on: 'head', geo: new THREE.ConeGeometry(0.55, 0.8, 20), y: 1.1, color: c || '#e0b060' }, { on: 'head', geo: new THREE.CylinderGeometry(1.6, 1.6, 0.08, 28), y: 0.72, color: c || '#e0b060' }],
  wig: (c) => [{ on: 'head', geo: new THREE.SphereGeometry(0.95, 20, 14), y: 0.45, z: -0.15, color: c || '#ff8ad6' }],
  diving_goggles: (c) => [{ on: 'head', geo: rbox(1.0, 0.4, 0.2, 0.1), y: 0.1, z: 0.66, color: c || '#5ab4ff' }],
  life_jacket: (c) => [{ on: 'torso', geo: rbox(2.15, 1.8, 1.15, 0.2), y: 1.05, color: c || '#ff8a2b' }],
  sash: (c) => [{ on: 'torso', geo: rbox(0.35, 2.6, 1.12, 0.04), y: 1.0, rz: 0.75, color: c || '#c0392b' }],
  medal: (c) => [{ on: 'torso', geo: new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), y: 1.3, z: 0.55, rx: Math.PI / 2, color: c || '#f2c230', metal: true }],
};
export const WEAR_NAMES = Object.keys(WEAR);
// wear: array of names (or {name, color}); everything else hidden
export function setWear(a, list) {
  const u = a.userData; const want = new Set();
  (list || []).forEach((w) => { const name = typeof w === 'string' ? w : w && w.name; const color = typeof w === 'object' && w ? w.color : null; if (!WEAR[name]) return; const k = name + '|' + (color || ''); want.add(k);
    if (!u.wearing[k]) { u.wearing[k] = WEAR[name](color).map((d) => { const parent = d.on === 'body' ? u.body : d.on === 'torso' ? u.torso : d.on === 'head' ? u.head : d.on.startsWith('arm') ? u.arms[+d.on[3]] : u.legs[+d.on[3]]; const m = new THREE.Mesh(d.geo, plastic(d.color, Object.assign(d.glow ? { emissive: d.color, emissiveIntensity: 0.9 } : {}, d.metal ? { metalness: 0.7, roughness: 0.25 } : {}, d.side ? { side: THREE.DoubleSide } : {}))); m.position.set(d.x || 0, d.y || 0, d.z || 0); m.rotation.set(d.rx || 0, d.ry || 0, d.rz || 0); m.castShadow = true; parent.add(m); return m; }); } });
  for (const k in u.wearing) { const on = want.has(k); u.wearing[k].forEach((m) => { m.visible = on; }); }
  // hats hide hair that would poke through
}

// ---------- monsters: original blocky horror figures built on the same rig, so every pose and walk works.
// kind: tall | shadow | mannequin | smiler | brute | doll | scarecrow | ghost. color overrides the main body color.
const MONSTERS = {
  tall: { scale: 1.75, skin: '#2c313b', shirt: '#1d2028', pants: '#1d2028', hair: 'bald', limb: 0.55, torso: [0.72, 0.75], armLen: 1.45, head: [0.85, 1.2, 0.85], glow: true },
  shadow: { scale: 1.15, skin: '#07070a', shirt: '#07070a', pants: '#07070a', hair: 'bald', glow: true, rough: 1 },
  mannequin: { scale: 1.08, skin: '#e8d6bd', shirt: '#e8d6bd', pants: '#e8d6bd', hair: 'bald', gloss: true, joints: true },
  smiler: { scale: 1.05, skin: '#d6d9d3', shirt: '#2a2a31', pants: '#1c1c22', hair: 'long', hairColor: '#0c0c0e', sleeves: 'long' },
  brute: { scale: 1.8, skin: '#7f8f62', shirt: '#7a5a3a', pants: '#5a4a3a', hair: 'bald', limb: 1.35, torso: [1.45, 1.3], armLen: 1.12, head: [1.12, 0.92, 1.1], glow: true },
  doll: { scale: 0.9, skin: '#f4ebe4', shirt: '#7a2a3a', pants: '#f4ebe4', hair: 'curly', hairColor: '#4a2a16', head: [1.4, 1.4, 1.4], dress: true, gloss: true },
  scarecrow: { scale: 1.25, skin: '#c9a46a', shirt: '#6a4a8a', pants: '#4a5a7a', hair: 'bald', sleeves: 'long', straw: true, hat: true },
  ghost: { scale: 1.1, skin: '#f2f4f8', shirt: '#f2f4f8', pants: '#f2f4f8', hair: 'bald', sleeves: 'long', sheet: true },
};
export const MONSTER_NAMES = Object.keys(MONSTERS);
export function makeMonster(kind, o) {
  o = o || {}; const d = MONSTERS[kind] || MONSTERS.shadow; const col = o.color;
  const a = makeAvatar({ seed: o.seed || 0, skin: col && !d.sheet ? col : d.skin, shirt: col && (kind === 'shadow' || kind === 'tall' || kind === 'mannequin') ? col : d.shirt, pants: col && (kind === 'shadow' || kind === 'tall' || kind === 'mannequin') ? col : d.pants, hair: d.hair, hairColor: d.hairColor || '#111', sleeves: d.sleeves, scale: (o.size || 1) * d.scale });
  const u = a.userData; u.p.monster = kind; u.p.mcolor = col && !d.sheet ? col : d.skin; u.monster = kind;
  const tm = u.torso.children.find((c) => c.isMesh);
  if (d.torso) { tm.scale.set(d.torso[0], 1, d.torso[1]); u.arms.forEach((g, i) => { g.position.x = (i ? 1 : -1) * (1.0 * d.torso[0] + 0.5 * (d.limb || 1)); }); }
  if (d.limb) { u.arms.forEach((g) => g.scale.set(d.limb, d.armLen || 1, d.limb)); u.legs.forEach((g, i) => { g.scale.set(d.limb, 1, d.limb); g.position.x = (i ? 1 : -1) * 0.5 * Math.max(0.7, d.limb); }); }
  else if (d.armLen) u.arms.forEach((g) => g.scale.y = d.armLen);
  if (d.head) u.head.scale.set(d.head[0], d.head[1], d.head[2]);
  if (d.head && d.head[1] > 1.2) u.head.position.y += 0.3;
  if (d.gloss) a.traverse((m) => { if (m.isMesh && m.material && !Array.isArray(m.material)) { m.material.roughness = 0.22; } });
  if (d.rough) a.traverse((m) => { if (m.isMesh && m.material && !Array.isArray(m.material)) { m.material.roughness = 1; } });
  if (d.glow) { u.glowFace = true; u.faceM.emissive = new THREE.Color('#ffffff'); u.faceM.emissiveIntensity = 1.6; }
  const add = (parent, geo, color, x, y, z, rx, ry, rz, extra) => { const m = new THREE.Mesh(geo, plastic(color, extra)); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; parent.add(m); return m; };
  if (d.joints) { const jm = '#b9a68e'; u.arms.forEach((g) => add(g, new THREE.TorusGeometry(0.5, 0.05, 6, 20), jm, 0, -0.62, 0, Math.PI / 2)); u.legs.forEach((g) => add(g, new THREE.TorusGeometry(0.5, 0.05, 6, 20), jm, 0, -1.0, 0, Math.PI / 2)); add(u.neck, new THREE.CylinderGeometry(0.3, 0.34, 0.3, 14), jm, 0, 0.05, 0); }
  if (d.dress) { add(u.body, new THREE.CylinderGeometry(1.15, 1.75, 1.4, 22), col || d.shirt, 0, 1.45, 0); add(u.body, new THREE.CylinderGeometry(1.78, 1.8, 0.18, 22), '#f4ece0', 0, 0.76, 0); add(u.torso, rbox(2.06, 0.3, 1.06, 0.08), '#f4ece0', 0, 1.85, 0); }
  if (d.straw) { u.arms.forEach((g) => { for (let k = 0; k < 4; k++) add(g, new THREE.ConeGeometry(0.12, 0.6, 5), '#e8c95a', (k - 1.5) * 0.2, -1.95, (k % 2 - 0.5) * 0.3, Math.PI); }); for (let k = 0; k < 6; k++) add(u.torso, new THREE.ConeGeometry(0.12, 0.5, 5), '#e8c95a', (k - 2.5) * 0.3, 0.05, 0.4, Math.PI); add(u.torso, rbox(0.7, 0.6, 0.05, 0.05), '#b0533a', -0.4, 1.2, 0.53); add(u.torso, rbox(0.5, 0.5, 0.05, 0.05), '#4a8a5a', 0.5, 0.5, 0.53); }
  if (d.hat) { add(u.head, new THREE.CylinderGeometry(0.5, 0.62, 0.55, 18), '#b89a50', 0, 0.9, 0); add(u.head, new THREE.CylinderGeometry(1.3, 1.3, 0.07, 22), '#b89a50', 0, 0.66, 0, 0.12); }
  if (d.sheet) {
    const pts = []; for (let i = 0; i <= 16; i++) { const v = i / 16; pts.push(new THREE.Vector2(0.9 + v * 0.75 + Math.pow(1 - v, 6) * 0.0, 4.3 - v * 4.0)); }
    pts.unshift(new THREE.Vector2(0.0, 4.6)); pts.splice(1, 0, new THREE.Vector2(0.7, 4.55));
    const geo = new THREE.LatheGeometry(pts, 36); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < 0.5) { const ang = Math.atan2(pos.getX(i), pos.getZ(i)); pos.setY(i, y + Math.sin(ang * 7) * 0.22); } } geo.computeVertexNormals();
    const sm = plastic('#f4f6fa', { transparent: true, opacity: 0.88, emissive: '#cfe0ff', emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const sheet = new THREE.Mesh(geo, sm); sheet.castShadow = true; u.body.add(sheet);
    u.legs.forEach((g) => (g.visible = false)); tm.visible = false; u.arms.forEach((g) => g.scale.set(0.7, 0.85, 0.7));
    u.head.visible = false; u.sheetFace = sheet; u.hover = 1.0;
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ map: monsterFace('ghost', 0), transparent: true })); fm.position.set(0, 3.85, 1.36); fm.rotation.x = -0.12; u.body.add(fm); u.ghostFace = fm;
  }
  return a;
}
const mfCache = {};
export function monsterFace(kind, mouth, skin) {
  const key = [kind, mouth, skin].join('|'); if (mfCache[key]) return mfCache[key];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const cx = 256, ey = 112; g.lineCap = 'round';
  if (kind === 'ghost') { g.clearRect(0, 0, 512, 256); g.fillStyle = '#111'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * 70, 100, 34, 52, 0, 0, Math.PI * 2); g.fill(); }); g.beginPath(); g.ellipse(cx, 200, 26 + mouth * 3, 30 + mouth * 6, 0, 0, Math.PI * 2); g.fill(); }
  else {
    g.fillStyle = skin || '#888'; g.fillRect(0, 0, 512, 256);
    const dot = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    if (kind === 'tall') { [-1, 1].forEach((s) => dot(cx + s * 30, ey + 4, 7, 9, '#ffffff')); if (mouth) dot(cx, 175, 6, 4 + mouth * 6, '#000'); }
    else if (kind === 'shadow') { [-1, 1].forEach((s) => { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx + s * 40, ey, 15, 9, s * 0.35, 0, Math.PI * 2); g.fill(); }); if (mouth) { g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(cx - 48 + i * 12, 170 + (i % 2 ? -6 - mouth * 2 : 6 + mouth * 2)); g.stroke(); } }
    else if (kind === 'mannequin') { g.fillStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.ellipse(cx, 140, 8, 20, 0, 0, Math.PI * 2); g.fill(); [-1, 1].forEach((s) => { g.fillStyle = 'rgba(0,0,0,0.06)'; g.beginPath(); g.ellipse(cx + s * 38, ey, 20, 12, 0, 0, Math.PI * 2); g.fill(); }); }
    else if (kind === 'smiler') { [-1, 1].forEach((s) => { dot(cx + s * 40, ey - 4, 22, 28, '#050505'); dot(cx + s * 40, ey - 4, 3, 3, '#ffffff'); }); g.fillStyle = '#1a0606'; g.beginPath(); g.moveTo(cx - 92, 150); g.quadraticCurveTo(cx, 236 + mouth * 6, cx + 92, 150); g.quadraticCurveTo(cx, 176, cx - 92, 150); g.fill(); g.fillStyle = '#f2efe4'; for (let i = -6; i <= 6; i++) { const x = cx + i * 13; const top = 150 + 26 * (1 - Math.pow(i / 7, 2)) * 0.95; g.fillRect(x - 5, top - 2, 10, 14); g.fillRect(x - 5, top + 22 + mouth * 3, 10, 12); } }
    else if (kind === 'brute') { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(cx - 90, ey - 34, 180, 26); [-1, 1].forEach((s) => dot(cx + s * 36, ey + 2, 10, 7, '#ff2a1a')); g.fillStyle = '#1a0c08'; g.fillRect(cx - 50, 160, 100, 14 + mouth * 6); g.fillStyle = '#f0ead0'; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(cx + s * 40, 174 + mouth * 6); g.lineTo(cx + s * 32, 140); g.lineTo(cx + s * 24, 174 + mouth * 6); g.fill(); }); }
    else if (kind === 'doll') { [-1, 1].forEach((s) => { dot(cx + s * 42, ey, 20, 20, '#0a0a0a'); g.strokeStyle = '#555'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + s * 42 - 6, ey - 6); g.lineTo(cx + s * 42 + 6, ey + 6); g.moveTo(cx + s * 42 + 6, ey - 6); g.lineTo(cx + s * 42 - 6, ey + 6); g.stroke(); dot(cx + s * 70, ey + 40, 18, 10, 'rgba(230,90,110,0.5)'); }); g.strokeStyle = '#7a2a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 20, 170); g.lineTo(cx + 20, 170); for (let i = -2; i <= 2; i++) { g.moveTo(cx + i * 8, 164); g.lineTo(cx + i * 8, 176 + mouth * 3); } g.stroke(); }
    else if (kind === 'scarecrow') { g.fillStyle = 'rgba(90,60,20,0.18)'; for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 512, 2); [-1, 1].forEach((s) => { g.fillStyle = '#1a1208'; g.beginPath(); g.moveTo(cx + s * 40 - 18, ey + 14); g.lineTo(cx + s * 40 + 18, ey + 14); g.lineTo(cx + s * 40, ey - 18); g.fill(); }); g.strokeStyle = '#1a1208'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 50, 172); for (let i = 0; i <= 10; i++) g.lineTo(cx - 50 + i * 10, 172 + (i % 2 ? 8 + mouth * 3 : -4)); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (mfCache[key] = t);
}
