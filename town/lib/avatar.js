// Blocky toy avatar (original design, Roblox-like proportions). Everything is posed from (state) each frame.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const geoCache = {};
const rbox = (w, h, d, r) => { const k = [w, h, d, r].join(','); return geoCache[k] || (geoCache[k] = new RoundedBoxGeometry(w, h, d, 4, r)); };
const mat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0.0 }, o || {}));

// ---------- face texture (eyes, brows, mouth) drawn on a canvas, cached per expression + mouth
const faceCache = {};
export const EXPRS = ['neutral', 'happy', 'sad', 'angry', 'shocked', 'worried', 'smug', 'cry', 'determined'];
function faceTexture(skin, expr, mouth, blink) {
  const key = [skin, expr, mouth, blink].join('|');
  if (faceCache[key]) return faceCache[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 256, 256);
  const ink = '#1b1416';
  // brows
  const brow = { neutral: [0, 0], happy: [-6, 4], sad: [10, -14], angry: [-14, 16], shocked: [-18, -2], worried: [10, -16], smug: [4, -8], cry: [12, -16], determined: [-10, 12] }[expr] || [0, 0];
  g.strokeStyle = ink; g.lineWidth = 11; g.lineCap = 'round';
  [-1, 1].forEach((s) => { const x = 128 + s * 46; const yIn = 84 + brow[1] * 0.6 * 1, yOut = 84 - brow[1] * 0.2 + brow[0]; g.beginPath(); g.moveTo(x - s * 22, expr === 'smug' && s > 0 ? yIn - 10 : yIn); g.lineTo(x + s * 22, expr === 'smug' && s > 0 ? yOut - 12 : yOut); g.stroke(); });
  // eyes
  const er = expr === 'shocked' ? 22 : 17;
  [-1, 1].forEach((s) => {
    const x = 128 + s * 44, y = 118;
    if (blink || expr === 'happy') { g.beginPath(); g.lineWidth = 9; if (blink) { g.moveTo(x - 16, y); g.lineTo(x + 16, y); } else { g.arc(x, y + 8, 16, Math.PI * 1.15, Math.PI * 1.85); } g.stroke(); return; }
    g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, er * 0.78, er, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5, y - 7, er * 0.32, 0, Math.PI * 2); g.fill();
    if (expr === 'angry' || expr === 'determined') { g.fillStyle = skin; g.beginPath(); g.moveTo(x - 30, y - 34); g.lineTo(x + 30, y - 34); g.lineTo(x + s * 30, y - 6); g.closePath(); g.fill(); }
    if (expr === 'smug') { g.fillStyle = skin; g.fillRect(x - 30, y - 34, 60, 26); }
  });
  if (expr === 'cry') { g.fillStyle = '#7cc8ff'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(128 + s * 44, 158, 7, 16, 0, 0, Math.PI * 2); g.fill(); }); }
  // cheeks
  g.fillStyle = 'rgba(240,110,110,0.28)'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(128 + s * 74, 160, 18, 10, 0, 0, Math.PI * 2); g.fill(); });
  // mouth: 0 closed, 1..3 open amounts
  g.strokeStyle = ink; g.fillStyle = '#5a1620'; g.lineWidth = 8;
  const my = 186;
  if (mouth > 0 || expr === 'shocked') {
    const h = expr === 'shocked' ? 26 + mouth * 4 : 8 + mouth * 9, w = expr === 'shocked' ? 18 : 28 + mouth * 2;
    g.beginPath(); g.ellipse(128, my, w, h, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (h > 14) { g.fillStyle = '#ffffff'; g.fillRect(128 - w * 0.7, my - h + 3, w * 1.4, Math.min(8, h * 0.3)); }
  } else {
    g.beginPath();
    if (expr === 'sad' || expr === 'cry' || expr === 'worried') g.arc(128, my + 22, 26, Math.PI * 1.2, Math.PI * 1.8);
    else if (expr === 'angry' || expr === 'determined') { g.moveTo(104, my + 2); g.lineTo(152, my); }
    else if (expr === 'smug') { g.moveTo(106, my + 4); g.quadraticCurveTo(140, my + 10, 156, my - 8); }
    else g.arc(128, my - 14, 26, Math.PI * 0.2, Math.PI * 0.8);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return (faceCache[key] = tex);
}

function decalTexture(kind, bg, fg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.fillStyle = fg;
  if (kind === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 34 : 80, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (kind === 'bolt') { g.beginPath(); g.moveTo(140, 40); g.lineTo(90, 140); g.lineTo(130, 140); g.lineTo(110, 220); g.lineTo(170, 110); g.lineTo(130, 110); g.closePath(); g.fill(); }
  else if (kind === 'heart') { g.beginPath(); g.moveTo(128, 200); g.bezierCurveTo(20, 130, 60, 40, 128, 96); g.bezierCurveTo(196, 40, 236, 130, 128, 200); g.fill(); }
  else if (kind === 'stripes') { for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 32); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

// params: { skin, shirt, pants, shoes, hair: 'spiky'|'short'|'long'|'bun'|'bald'|'curly', hairColor, hat: null|'cap'|'beanie'|'party', hatColor, decal: null|'star'|'bolt'|'heart'|'stripes', decalColor, height: 1 (0.75 kid .. 1.1 tall), glasses }
export function makeAvatar(p) {
  p = Object.assign({ skin: '#f3c9a4', shirt: '#2f6fe0', pants: '#2b3346', shoes: '#f2f2f2', hair: 'spiky', hairColor: '#6b3e22', height: 1 }, p);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skinM = mat(p.skin), shirtM = mat(p.shirt), pantsM = mat(p.pants), shoeM = mat(p.shoes, { roughness: 0.5 });
  const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; };
  // legs (pivot at hip)
  const legs = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.26, 1.0, 0); const leg = mesh(rbox(0.5, 0.92, 0.52, 0.08), pantsM); leg.position.y = -0.46; g.add(leg); const shoe = mesh(rbox(0.54, 0.16, 0.6, 0.06), shoeM); shoe.position.set(0, -0.92, 0.03); g.add(shoe); body.add(g); return g; });
  // torso
  const torso = new THREE.Group(); torso.position.y = 1.0; body.add(torso);
  const tmats = [shirtM, shirtM, shirtM, shirtM, p.decal ? mat('#ffffff', { map: decalTexture(p.decal, p.shirt, p.decalColor || '#ffd23a') }) : shirtM, shirtM];
  const torsoMesh = mesh(rbox(1.04, 1.0, 0.54, 0.1), tmats); torsoMesh.position.y = 0.5; torso.add(torsoMesh);
  // arms (pivot at shoulder)
  const arms = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.76, 0.9, 0); const sleeve = mesh(rbox(0.48, 0.44, 0.5, 0.08), shirtM); sleeve.position.y = -0.18; g.add(sleeve); const arm = mesh(rbox(0.46, 0.62, 0.48, 0.08), skinM); arm.position.y = -0.66; g.add(arm); torso.add(g); return g; });
  // head
  const neck = new THREE.Group(); neck.position.y = 1.0; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.5; neck.add(head);
  const faceM = mat('#ffffff', { map: faceTexture(p.skin, 'neutral', 0, false) });
  const hm = [skinM, skinM, skinM, skinM, faceM, skinM];
  const headMesh = mesh(rbox(0.9, 0.9, 0.86, 0.22), hm); head.add(headMesh);
  const hairM = mat(p.hairColor, { roughness: 0.7 });
  if (p.hair !== 'bald') {
    const cap = mesh(rbox(0.96, 0.34, 0.92, 0.16), hairM); cap.position.set(0, 0.36, -0.02); head.add(cap);
    if (p.hair === 'spiky' || p.hair === 'curly') for (let i = 0; i < 7; i++) { const sp = mesh(new THREE.ConeGeometry(0.14, 0.34, 6), hairM); const a = (i / 6 - 0.5) * 1.6; sp.position.set(Math.sin(a) * 0.36, 0.56, Math.cos(a) * 0.2 - 0.06); sp.rotation.set(-0.3 + Math.cos(a) * 0.2, 0, -a * 0.5); head.add(sp); }
    const back = mesh(rbox(0.96, p.hair === 'long' ? 1.1 : 0.62, 0.3, 0.12), hairM); back.position.set(0, p.hair === 'long' ? -0.12 : 0.12, -0.36); head.add(back);
    if (p.hair === 'bun') { const bun = mesh(new THREE.SphereGeometry(0.22, 16, 12), hairM); bun.position.set(0, 0.6, -0.2); head.add(bun); }
    const fringe = mesh(rbox(0.9, 0.16, 0.2, 0.06), hairM); fringe.position.set(0, 0.3, 0.38); head.add(fringe);
  }
  if (p.hat) {
    const hatM = mat(p.hatColor || '#d33', { roughness: 0.55 });
    if (p.hat === 'cap') { const crown = mesh(new THREE.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatM); crown.scale.set(1, 0.7, 1); crown.position.y = 0.34; head.add(crown); const brim = mesh(rbox(0.7, 0.06, 0.42, 0.03), hatM); brim.position.set(0, 0.36, 0.5); head.add(brim); }
    if (p.hat === 'beanie') { const b = mesh(new THREE.SphereGeometry(0.52, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatM); b.scale.set(1, 0.9, 1); b.position.y = 0.28; head.add(b); }
    if (p.hat === 'party') { const cone = mesh(new THREE.ConeGeometry(0.26, 0.6, 18), hatM); cone.position.set(0.1, 0.8, 0); cone.rotation.z = -0.2; head.add(cone); }
  }
  if (p.glasses) { const gm = mat('#111', { roughness: 0.3 }); [-1, 1].forEach((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), gm); r.position.set(s * 0.2, 0.06, 0.44); head.add(r); }); }
  const s = p.height || 1;
  root.scale.setScalar(s);
  root.userData = { p, body, torso, arms, legs, head, neck, faceM, height: 2.95 * s };
  return root;
}

// state: { expr, talk (0..1), blink, walk (phase or null), wave (0..1), point, armsUp, headTurn, headTilt, bob, jump, lookAt }
export function poseAvatar(a, st, t) {
  const u = a.userData, p = u.p;
  const mouth = st.talk > 0.66 ? 3 : st.talk > 0.33 ? 2 : st.talk > 0.06 ? 1 : 0;
  u.faceM.map = faceTexture(p.skin, st.expr || 'neutral', mouth, !!st.blink);
  // idle breathing + sway
  const br = Math.sin(t * 2.2 + (p.seed || 0)) * 0.02;
  u.torso.position.y = 1.0 + br * 0.5;
  u.head.rotation.set(st.headTilt || 0, st.headTurn || 0, Math.sin(t * 1.3) * 0.03 + (st.talk > 0.06 ? Math.sin(t * 9) * 0.04 : 0));
  // arms + legs
  let la = 0, ra = 0, laZ = 0.06, raZ = -0.06, ll = 0, rl = 0;
  if (st.walk != null) { const w = Math.sin(st.walk * Math.PI * 2); la = w * 0.5; ra = -w * 0.5; ll = -w * 0.6; rl = w * 0.6; u.body.position.y = Math.abs(Math.cos(st.walk * Math.PI * 2)) * 0.06; }
  else u.body.position.y = 0;
  if (st.talk > 0.06 && st.walk == null) { ra = -0.25 + Math.sin(t * 5) * 0.15; raZ = -0.12; }
  if (st.wave) { raZ = -2.6; ra = 0; raZ += Math.sin(t * 12) * 0.35 * st.wave; }
  if (st.point) { ra = -1.5; raZ = -0.1; }
  if (st.armsUp) { la = 0; ra = 0; laZ = 2.7; raZ = -2.7; }
  if (st.cross) { la = -1.2; ra = -1.2; laZ = -0.9; raZ = 0.9; }
  if (st.facepalm) { ra = -2.4; raZ = 0.5; }
  u.arms[0].rotation.set(la, 0, laZ); u.arms[1].rotation.set(ra, 0, raZ);
  u.legs[0].rotation.set(ll, 0, 0); u.legs[1].rotation.set(rl, 0, 0);
  if (st.jump) u.body.position.y += st.jump;
}
