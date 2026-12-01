// Town story engine: window.EP (episode spec + word timings) -> renderAt(t). Everything is a pure function of t.
// Times come only from word anchors resolved against the narration timings, so a re-recorded voice re-times the film.
import * as THREE from 'three';
import { makeStage, lightRig, voxelClouds, hills, LOOKS, rng } from './world.js';
import { makeAvatar, makeMonster, poseAvatar, POSES, EXPRS, setOutfit, setWear } from './avatar.js';
import { buildProp, applyEffects, makeRain, PROPS } from './props.js';
import { SETS, decayDress } from './sets.js';
import { bake } from './detail.js';

const EP = window.EP;
const W = EP.width || 720, H = EP.height || 1280;
const stage = makeStage(document.getElementById('c'), W, H, Object.assign({}, EP.quality_opts || {}, (window.__perf || {})));
const { scene, camera, composer } = stage;
const rig = lightRig(stage);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ---------- timing
const WORDS = EP.words || [];            // [{w, s, e, line}]
const LINES = EP.lines || [];            // [{text, speaker, s, e, w0, w1}]
const DUR = EP.duration || ((WORDS.length ? WORDS[WORDS.length - 1].e : 5) + 1.2);
const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9']/g, '');
function T(a, dflt) {
  if (a == null) return dflt == null ? 0 : dflt;
  if (typeof a === 'string') { if (a === 'start') return 0; if (a === 'end') return DUR; a = { word: a }; }
  const L = a.line != null ? LINES[clamp(a.line | 0, 0, LINES.length - 1)] : null;
  let t;
  if (a.word != null) {
    const want = norm(a.word); let n = a.n || 1, hit = null;
    const w0 = L ? L.w0 : 0, w1 = L ? L.w1 : WORDS.length - 1;
    for (let i = w0; i <= w1; i++) if (norm(WORDS[i].w) === want || (want.length > 3 && norm(WORDS[i].w).startsWith(want))) { if (--n <= 0) { hit = WORDS[i]; break; } }
    if (!hit && L) hit = WORDS[L.w0];
    t = hit ? (a.end ? hit.e : hit.s) : (dflt || 0);
  } else if (L) t = a.end ? L.e : L.s;
  else t = dflt || 0;
  if (a.words_after) { const i = WORDS.findIndex((w) => w.s >= t - 1e-4); const j = clamp(i + (a.words_after | 0), 0, WORDS.length - 1); if (i >= 0) t = WORDS[j].s; }
  return Math.max(0, t - (a.lead ? 0.12 : 0));
}

// ---------- sets: each built once, far apart, shown one at a time
const setObjs = {};
(EP.sets || [{ id: 'main', type: 'street' }]).forEach((s, i) => {
  const g = new THREE.Group(); g.position.set(i * 3000, 0, 0); scene.add(g);
  const look0 = s.look || EP.look || null;
  const builder = SETS[s.type] || SETS.street;
  const info = builder(g, Object.assign({ seed: 11 + i * 7, night: /night/.test(look0 || ''), look: look0 || '' }, s.opts || {})) || {};
  if (s.opts && s.opts.decay) { const u0 = info.update, u1 = decayDress(g, info, s.opts, !!info.interior); info.update = u0 ? (t) => { u0(t); u1(t); } : u1; }
  const look = look0 || info.defaultLook || (info.interior ? 'indoor' : 'day');
  if (!info.interior && !info.plain) {
    const deco = new THREE.Group(); g.add(deco); voxelClouds(deco, 4 + i, 16); hills(deco);
    const hillTint = { snow: '#f2f6fb', desert: '#e0c48a' }[look];
    if (hillTint) { const hm = new THREE.MeshStandardMaterial({ color: hillTint, roughness: 1 }); deco.traverse((m) => { if (!m.isMesh || !m.material || !m.material.color) return; const h = {}; m.material.color.getHSL(h); if (h.h > 0.2 && h.h < 0.45 && h.s > 0.2) m.material = hm; }); }
  }
  const obstacles = collectObstacles(g); // footprints people can't stand inside (houses, walls, furniture)
  bake(g); // merge static meshes per material
  const statics = []; g.traverse((o) => { if (o.isMesh && !(o.material && (o.material.transparent || o.material.name === 'shell')) && o.geometry.attributes.position.count > 30) statics.push(o); });
  g.visible = false;
  setObjs[s.id] = { g, spec: s, info, look, interior: !!info.interior, origin: g.position.clone(), statics, obstacles };
});
const firstSet = Object.keys(setObjs)[0];
function collectObstacles(g) {
  g.updateMatrixWorld(true); const bx = new THREE.Box3(), list = [], grid = new Map(), C = 8, o = g.position;
  g.traverse((m) => {
    if (!m.isMesh || (m.material && m.material.transparent) || m.userData.walkable) return;
    bx.setFromObject(m); const h = bx.max.y - bx.min.y, w = bx.max.x - bx.min.x, d = bx.max.z - bx.min.z;
    if (h < 1.0 || bx.min.y > 1.6 || w * d > 2500 || (w < 0.25 && d < 0.25)) return;
    const r = { x0: bx.min.x - o.x, x1: bx.max.x - o.x, z0: bx.min.z - o.z, z1: bx.max.z - o.z }; list.push(r);
    for (let cx = Math.floor(r.x0 / C); cx <= Math.floor(r.x1 / C); cx++) for (let cz = Math.floor(r.z0 / C); cz <= Math.floor(r.z1 / C); cz++) { const k = cx + ',' + cz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(r); }
  });
  return { list, grid, C };
}
// push a standing person out of any obstacle footprint (nearest side)
function resolvePos(setId, x, z, rad) {
  const ob = SO(setId).obstacles; if (!ob || !ob.list.length) return [x, z];
  for (let it = 0; it < 4; it++) {
    let moved = false; const cand = new Set();
    for (let cx = Math.floor((x - rad) / ob.C); cx <= Math.floor((x + rad) / ob.C); cx++) for (let cz = Math.floor((z - rad) / ob.C); cz <= Math.floor((z + rad) / ob.C); cz++) (ob.grid.get(cx + ',' + cz) || []).forEach((r) => cand.add(r));
    for (const r of cand) {
      if (x > r.x0 - rad && x < r.x1 + rad && z > r.z0 - rad && z < r.z1 + rad) {
        const pl = x - (r.x0 - rad), pr = (r.x1 + rad) - x, pb = z - (r.z0 - rad), pf = (r.z1 + rad) - z, m = Math.min(pl, pr, pb, pf);
        if (m === pf) z = r.z1 + rad; else if (m === pl) x = r.x0 - rad; else if (m === pr) x = r.x1 + rad; else z = r.z0 - rad;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return [x, z];
}
function zoneY(so, x, z) { const i = so.info; let y = 0; (i.wade || []).forEach((w) => { if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) y = -w.depth; }); const sy = i.standY; if (sy && x > sy.x0 && x < sy.x1 && z > sy.z0 && z < sy.z1) y = sy.y; return y; }
const NO_COLLIDE = ['sit', 'sitdesk', 'sleep', 'lie', 'kneel', 'beg'];
function placed(c, st) { if (NO_COLLIDE.includes(st.pose) || (st.fxNow && st.fxNow.float > 2)) return st.pos; const sc = (c.a.userData.p.scale || 1) * ((st.fxNow && st.fxNow.scale) || 1); return resolvePos(st.set, st.pos[0], st.pos[1], 1.05 * Math.min(sc, 2.5)); }
const SO = (id) => setObjs[id] || setObjs[firstSet];

// ---------- cast
const cast = {};
(EP.cast || []).forEach((c, i) => {
  const a = c.monster ? makeMonster(c.monster.kind, { color: c.monster.color, size: c.monster.size, seed: i * 1.7 + 0.3 }) : makeAvatar(Object.assign({ seed: i * 1.7 + 0.3 }, c.avatar || {}));
  const s = SO(c.set); s.g.add(a);
  cast[c.id] = { id: c.id, a, spec: c, set: c.set || firstSet, home: [(c.at || [0, 0])[0], (c.at || [0, 0])[1]] };
});
// crowds: random townsfolk, optional spread of effect values
const SKINS = ['#f5cd9e', '#e8b98a', '#c98d63', '#8a5a3a', '#f0c49a', '#a8714a', '#ffd9b5'];
const SHIRTS = ['#e84d8a', '#7a4fd1', '#ff8a2b', '#3cbf7a', '#2f6fe0', '#f2c230', '#e8473c', '#43b0c9', '#ffffff', '#1d1d22'];
const HAIRS = ['short', 'spiky', 'long', 'bun', 'curly', 'swoop', 'bald', 'short', 'long'];
const HCOL = ['#2a1a12', '#5a3620', '#e0b55f', '#b0532a', '#1b1210', '#7a7a7a', '#ff8ad6', '#3f6fd8'];
const PRINTS = [null, null, 'star', 'stripe', 'stripes', 'bolt', 'heart', 'overalls', 'tie'];
(EP.crowds || []).forEach((cr, ci) => {
  let a = (cr.seed || ci * 13 + 5) >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ar = cr.area || [-12, -30, 12, -6], n = clamp(cr.count || 10, 1, 40);
  const pick = (L) => L[Math.floor(r() * L.length)];
  for (let i = 0; i < n; i++) {
    const p = { skin: pick(SKINS), shirt: pick(SHIRTS), hair: pick(HAIRS), hairColor: pick(HCOL), print: pick(PRINTS), printColor: pick(['#ffffff', '#ffd23a', '#111111', '#e8473c']), pants: pick(['#2b3346', '#3a5a8a', '#5a3b22', '#1d1d22', '#6a6f7a']), glasses: r() < 0.15, hat: r() < 0.12 ? pick(['cap', 'beanie']) : null, hatColor: pick(SHIRTS), seed: r() * 10 };
    const av = makeAvatar(p); const s = SO(cr.set); s.g.add(av);
    const x = lerp(ar[0], ar[2], r()), z = lerp(ar[1], ar[3], r());
    const id = (cr.id || 'crowd' + ci) + ':' + i; const v = r();
    av.userData.crowd = true;
    cast[id] = { id, a: av, set: cr.set || firstSet, home: [x, z], crowd: cr.id || 'crowd' + ci, rv: v, turn: (r() - 0.5) * 0.9, spec: { pose: cr.pose } };
  }
});
const castIds = Object.keys(cast);
const members = (who) => { if (!who) return []; if (who === 'all') return castIds; if (cast[who]) return [who]; return castIds.filter((k) => cast[k].crowd === who); };

// ---------- props
const props = {};
(EP.props || []).forEach((p, i) => {
  const spec = typeof p.prop === 'string' ? (PROPS[p.prop] ? PROPS[p.prop](p.opts || {}) : null) : p.prop;
  if (!spec) return;
  const o = buildProp(spec); if (EP.theme === 'horror') o.traverse((m) => { if (m.isMesh && m.material && m.material.emissiveIntensity > 0.5) m.material.emissiveIntensity = 0.5; }); const at = p.at || [0, 0, 0]; o.position.set(at[0], at[1] || 0, at[2] || 0); o.rotation.y = (p.rot || 0) * Math.PI / 180; if (p.scale) o.scale.multiplyScalar(p.scale);
  SO(p.set).g.add(o);
  if (!p.at) o.visible = false;
  props[p.id || 'prop' + i] = { o, spec: p, handOnly: !p.at, base: o.scale.x, t0: p.from ? T(p.from) : -1, t1: p.until ? T(p.until) : 1e9, set: p.set || firstSet, holder: p.held_by || null };
});
// rains: objects falling from the sky between anchors
const rains = (EP.rains || []).map((r, i) => { const spec = typeof r.prop === 'string' ? (PROPS[r.prop] ? PROPS[r.prop](r.opts || {}) : null) : r.prop; const g = makeRain({ prop: spec, count: clamp(r.count || 40, 4, 120), w: r.w || 40, d: r.d || 40, z: r.z || -10, h: 34, speed: r.speed || 7, seed: i + 3 }); SO(r.set).g.add(g); return { g, t0: T(r.from), t1: r.until ? T(r.until) : 1e9 }; });

// ---------- acts -> per-character state at time t (replayed in order)
const ACTS = (EP.acts || []).map((a, i) => Object.assign({}, a, { t0: T(a.at), t1: a.until ? T(a.until) : null, i })).sort((x, y) => x.t0 - y.t0 || x.i - y.i);
const speakerWords = {}; LINES.forEach((L) => { if (L.speaker && cast[L.speaker]) for (let k = L.w0; k <= L.w1; k++) (speakerWords[L.speaker] = speakerWords[L.speaker] || []).push(WORDS[k]); });
function stateOf(id, t) {
  const c = cast[id];
  const st = { outfit: c.spec.outfit || null, wear: c.spec.wear || [], pos: c.home.slice(), set: c.set, pose: c.spec.pose || null, expr: c.spec.expr || 'neutral', face: c.spec.face != null ? c.spec.face : 'cam', fx: {}, fxFrom: {}, fxT: -9, hold: c.spec.hold || null, walking: null, hidden: !!c.spec.hidden, poseUntil: null };
  for (const a of ACTS) {
    if (a.t0 > t) break;
    if (!members(a.who).includes(id)) continue;
    if (a.set || a.at_pos) st.teleport = a.t0;
    if (a.set) st.set = a.set;
    if (a.at_pos) st.pos = a.at_pos.slice();
    if (a.pose !== undefined || a.expr || a.fx) st.changed = a.t0;
    if (a.pose !== undefined || a.hold !== undefined) st.modeT = a.t0;
    if (a.pose !== undefined) { st.pose = a.pose; st.poseUntil = a.t1; st.poseT0 = a.t0; }
    if (a.expr) st.expr = a.expr;
    if (a.face !== undefined) st.face = a.face;
    if (a.hold !== undefined) st.hold = a.hold;
    if (a.show) st.hidden = false; if (a.hide) st.hidden = true;
    if (a.outfit !== undefined) st.outfit = a.outfit;
    if (a.wear !== undefined) st.wear = a.wear;
    if (a.fx) {
      const nf = Object.assign({}, st.fx);
      for (const k in a.fx) { let v = a.fx[k]; if (Array.isArray(v) && c.crowd != null) v = lerp(v[0], v[1], c.rv); else if (Array.isArray(v)) v = (v[0] + v[1]) / 2; if (typeof v === 'string' && c.crowd != null) v = v.replace('{n}', String(Math.round(lerp((a.fx.n || [1, 99])[0], (a.fx.n || [1, 99])[1], c.rv)))); nf[k] = v; }
      st.fxFrom = curFx(st, a.t0); st.fx = nf; st.fxT = a.t0;
    }
    if (a.walkTo || a.runTo) {
      const to = a.walkTo || a.runTo, run = !!a.runTo, from = st.pos.slice();
      const d = Math.hypot(to[0] - from[0], to[1] - from[1]); const sp = run ? 9 : 4.5;
      const t1 = a.t1 != null ? Math.max(a.t1, a.t0 + 0.3) : a.t0 + Math.max(0.4, d / sp);
      st.modeT = a.t0;
      if (t < t1) { const u = (t - a.t0) / (t1 - a.t0); const ue = u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.6; // ease in and out
        st.pos = [lerp(from[0], to[0], ue), lerp(from[1], to[1], ue)]; st.walking = { run, dir: Math.atan2(to[0] - from[0], to[1] - from[1]), phase: (d * ue) / (run ? 5.2 : 3.4) }; }
      else { st.pos = to.slice(); st.walking = null; st.modeT = t1; }
    }
  }
  if (st.poseUntil != null && t >= st.poseUntil) { st.pose = null; st.modeT = Math.max(st.modeT || 0, st.poseUntil); }
  st.fxNow = curFx(st, t);
  return st;
}
function curFx(st, t) { const u = ease((t - st.fxT) / 0.6), o = Object.assign({}, st.fx); ['float', 'scale'].forEach((k) => { const a = st.fxFrom[k] != null ? st.fxFrom[k] : (k === 'scale' ? 1 : 0), b = st.fx[k] != null ? st.fx[k] : (k === 'scale' ? 1 : 0); o[k] = lerp(a, b, u); }); return o; }
function talking(id, t) { const ws = speakerWords[id]; if (!ws) return 0; for (const w of ws) if (t >= w.s && t < w.e) return 0.35 + 0.65 * Math.abs(Math.sin((t - w.s) * 14)); return 0; }

// ---------- shots and camera
const SHOTS = (EP.shots || [{ cam: 'wide' }]).map((s, i) => Object.assign({}, s, { t0: i === 0 ? 0 : T(s.at), i })).sort((a, b) => a.t0 - b.t0);
SHOTS.forEach((s, i) => { s.t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : DUR; });
function worldPos(id, t) { const st = stateOf(id, t), c = cast[id]; const o = SO(st.set).origin; const sc = (c.a.userData.p.scale || 1) * (st.fxNow.scale || 1); const q = placed(c, st); return { p: new THREE.Vector3(o.x + q[0], (st.fxNow.float || 0), o.z + q[1]), h: 5.3 * sc, set: st.set, st }; }
function framing(shot, t) {
  const s = SO(shot.set); const o = s.origin; const cam = String(shot.cam || 'wide');
  const [kind, arg] = cam.split(':');
  const present = castIds.filter((k) => !cast[k].crowd && stateOf(k, t).set === (shot.set || firstSet) && !stateOf(k, t).hidden);
  const ids = (arg ? arg.split(',') : present).filter((k) => cast[k]);
  const P = ids.map((k) => worldPos(k, t));
  const center = P.length ? P.reduce((a, b) => a.add(b.p.clone().setY(b.p.y + b.h * 0.62)), new THREE.Vector3()).multiplyScalar(1 / P.length) : new THREE.Vector3(o.x, 3.5, o.z - 4);
  const hMax = P.length ? Math.max(...P.map((q) => q.h)) : 5.3;
  let spread = 0; P.forEach((q) => { spread = Math.max(spread, Math.abs(q.p.x - center.x) * 2, Math.abs(q.p.z - center.z)); });
  const side = shot.side != null ? shot.side : ((shot.i % 2) ? -1 : 1);
  let from, to, fov = 40;
  if (shot.from && shot.to) { from = V(shot.from).add(o); to = V(shot.to).add(o); fov = shot.fov || 40; }
  else if (kind === 'aerial') { const a = s.info.aerial || { from: [0, 55, 45], to: [0, 0, -20] }; from = V(a.from).add(o); to = V(a.to).add(o); fov = 50; }
  else if (kind === 'establish') { from = new THREE.Vector3(o.x + side * 10, 9, o.z + 34); to = new THREE.Vector3(o.x, 5, o.z - 18); fov = 52; }
  else if (kind === 'close') { const d = 8.6 * hMax / 5.3; from = center.clone().add(new THREE.Vector3(side * d * 0.18, hMax * 0.08, d)); to = center.clone().add(new THREE.Vector3(0, hMax * 0.2, 0)); fov = 38; }
  else if (kind === 'scare') { const d = 3.9 * hMax / 5.3; from = center.clone().add(new THREE.Vector3(side * d * 0.06, hMax * 0.3, d)); to = center.clone().add(new THREE.Vector3(0, hMax * 0.33, 0)); fov = 46; }
  else if (kind === 'medium') { const d = 17 * hMax / 5.3 + spread * 0.9; from = center.clone().add(new THREE.Vector3(side * d * 0.22, hMax * 0.05, d)); to = center.clone().add(new THREE.Vector3(0, -hMax * 0.06, 0)); fov = 38; }
  else if (kind === 'two') { const d = 15 + spread * 1.25; from = center.clone().add(new THREE.Vector3(side * d * 0.25, 0.6, d)); to = center.clone().add(new THREE.Vector3(0, -0.5, 0)); fov = 40; }
  else if (kind === 'low') { const d = 11 * hMax / 5.3 + spread; from = center.clone().add(new THREE.Vector3(side * 1.5, -hMax * 0.5, d)); to = center.clone().add(new THREE.Vector3(0, hMax * 0.12, 0)); fov = 48; }
  else if (kind === 'high') { const d = 10 + spread; from = center.clone().add(new THREE.Vector3(side * 2, 12, d * 0.8)); to = center.clone().add(new THREE.Vector3(0, -2, 0)); fov = 44; }
  else if (kind === 'over') { // over the shoulder of the first id, looking at the second
    const A = P[0] ? P[0].p : center, B = P[1] ? P[1].p.clone().setY(P[1].p.y + P[1].h * 0.7) : center; const dir = B.clone().sub(A).setY(0).normalize();
    from = A.clone().add(new THREE.Vector3(-dir.z * 1.6 * side, 5.6, dir.x * 1.6 * side)).add(dir.clone().multiplyScalar(-4)); to = B; fov = 38;
  }
  else if (kind === 'prop') { const pr = props[arg]; let pp = center, sz = 3; if (pr) { const bx = new THREE.Box3().setFromObject(pr.o); pp = bx.getCenter(new THREE.Vector3()); const v = bx.getSize(new THREE.Vector3()); sz = Math.max(v.x, v.y, v.z, 1.5); } const d = Math.max(7, sz * 3.4); from = pp.clone().add(new THREE.Vector3(side * d * 0.15, d * 0.12, d)); to = pp.clone(); fov = 36; }
  else { const d = 16 + spread * 0.9; from = center.clone().add(new THREE.Vector3(side * d * 0.25, 1.6, d)); to = center.clone().add(new THREE.Vector3(0, -0.4, 0)); fov = 46; }
  // single-person shots: if they are turned toward someone or something, swing the camera round to see their face
  if (['close', 'medium', 'low', 'scare'].includes(kind) && ids.length === 1 && !(shot.from && shot.to)) {
    const a = faceDirOf(ids[0], t);
    if (a != null) { const off = from.clone().sub(to); const r = Math.hypot(off.x, off.z); const ang = a + side * 0.45; from = to.clone().add(new THREE.Vector3(Math.sin(ang) * r, off.y, Math.cos(ang) * r)); }
  }
  // single-person shots: if someone else stands between the camera and the subject, swing round until the view is clear (chosen once per shot)
  if (['close', 'medium', 'low', 'high', 'scare'].includes(kind) && ids.length === 1 && !(shot.from && shot.to)) {
    if (shot.swing === undefined) {
      shot.swing = 0; const t0 = shot.t0 + 0.02; const me = worldPos(ids[0], t0).p;
      const others = castIds.filter((k) => k !== ids[0] && stateOf(k, t0).set === (shot.set || firstSet) && !stateOf(k, t0).hidden).map((k) => worldPos(k, t0).p);
      const blocked = (f) => others.some((q) => { const ax = f.x - me.x, az = f.z - me.z, L2 = ax * ax + az * az; const u = Math.max(0, Math.min(1, ((q.x - me.x) * ax + (q.z - me.z) * az) / L2)); const dx = me.x + ax * u - q.x, dz = me.z + az * u - q.z; return u > 0.08 && Math.hypot(dx, dz) < 1.6; });
      for (const a of [0, 0.5, -0.5, 0.95, -0.95, 1.4, -1.4]) { const off = from.clone().sub(to); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); if (!blocked(to.clone().add(off))) { shot.swing = a; break; } }
    }
    if (shot.swing) { const off = from.clone().sub(to); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), shot.swing); from = to.clone().add(off); }
  }
  return { from, to, fov };
}
function faceDirOf(id, t) {
  const st = stateOf(id, t); if (st.walking) return st.walking.dir;
  const f = st.face; if (typeof f === 'number') return f * Math.PI / 180;
  if (f && cast[f]) { const a = worldPos(id, t).p, b = worldPos(f, t).p; return Math.atan2(b.x - a.x, b.z - a.z); }
  if (f === 'away') return Math.PI; return null;
}
const ray = new THREE.Raycaster();
function camAt(t) {
  let s = SHOTS[0]; for (const x of SHOTS) if (x.t0 <= t) s = x;
  const u = (t - s.t0) / Math.max(0.1, s.t1 - s.t0);
  // frame on the shot's start and end positions so walking people stay in frame
  const A = framing(s, s.t0 + 0.01), B = framing(s, Math.min(s.t1 - 0.01, s.t0 + 0.01 + (s.t1 - s.t0)));
  const e = ease(u), from = A.from.clone().lerp(B.from, e * (s.follow === false ? 0 : 1)), to = A.to.clone().lerp(B.to, e * (s.follow === false ? 0 : 1));
  const off = from.clone().sub(to); let fov = A.fov;
  const mv = s.move || 'drift';
  if (mv === 'push') off.multiplyScalar(lerp(1.1, (s.cam || '').startsWith('close') ? 0.9 : 0.8, e));
  else if (mv === 'pull') off.multiplyScalar(lerp(0.85, 1.2, e));
  else if (mv === 'zoom') fov = lerp(fov * 1.25, fov * 0.8, ease(clamp(u * 3, 0, 1)));
  else if (mv === 'orbit') off.applyAxisAngle(new THREE.Vector3(0, 1, 0), lerp(-0.25, 0.25, e));
  else if (mv === 'rise') { off.y += lerp(-2, 6, e); }
  else if (mv === 'drift') off.multiplyScalar(lerp(1.08, 0.9, e));
  const isScare = String(s.cam || '').startsWith('scare');
  if (isScare) off.multiplyScalar(lerp(2.4, 0.85, ease(clamp(u * (s.t1 - s.t0) / 0.35, 0, 1))));
  let pos = to.clone().add(off);
  if (isScare && t - s.t0 < 0.8) { const k = 0.35 * (1 - (t - s.t0) / 0.8); pos.x += Math.sin(t * 73) * k; pos.y += Math.sin(t * 59) * k; to.x += Math.sin(t * 41) * k * 0.5; }
  if (mv === 'pan') { const sv = new THREE.Vector3(off.z, 0, -off.x).normalize().multiplyScalar(lerp(-3, 3, e)); pos.add(sv); to.add(sv); }
  if (s.fx === 'shake' || (s.shake_at && Math.abs(t - T(s.shake_at)) < 0.5)) { const k = 0.25; pos.x += Math.sin(t * 61) * k; pos.y += Math.sin(t * 47) * k; }
  // gentle handheld drift
  pos.x += Math.sin(t * 0.83 + s.i) * 0.07 + Math.sin(t * 2.1) * 0.02; pos.y += Math.sin(t * 1.17 + s.i * 2) * 0.05; to.x += Math.sin(t * 0.61 + s.i) * 0.04;
  pos.y = Math.max(pos.y, 0.7);
  { const so3 = SO(s.set), cb = so3.info.camBox, o3 = so3.origin; if (cb) { if (cb.x) pos.x = clamp(pos.x, o3.x + cb.x[0], o3.x + cb.x[1]); if (cb.z) pos.z = clamp(pos.z, o3.z + cb.z[0], o3.z + cb.z[1]); if (cb.y) pos.y = clamp(pos.y, cb.y[0], cb.y[1]); } }
  // never park the camera inside furniture or a building
  { const o4 = SO(s.set).origin; if (pos.y < 9) { const q = resolvePos(s.set, pos.x - o4.x, pos.z - o4.z, 0.7); pos.x = q[0] + o4.x; pos.z = q[1] + o4.z; } }
  // if a wall or house sits between the camera and the subject, move the camera in front of it
  // (worked out once per shot from its start, middle and end, so the camera never pops mid-shot)
  if (s.lim === undefined && SO(s.set).info.noOcclude) s.lim = null;
  if (s.lim === undefined) { s.lim = null; let lim = Infinity; for (const f of [0.02, 0.5, 0.98]) { const c = camAt(s.t0 + (s.t1 - s.t0) * f); const dir = c.pos.clone().sub(c.to); const dist = dir.length(); ray.set(c.to, dir.normalize()); ray.far = dist; const hit = ray.intersectObjects(SO(s.set).statics, false)[0]; if (hit && hit.distance > 6) lim = Math.min(lim, hit.distance - 0.6); } s.lim = lim; }
  if (s.lim && s.lim < Infinity) { const dir = pos.clone().sub(to); if (dir.length() > s.lim) pos.copy(to).add(dir.normalize().multiplyScalar(s.lim)); }
  const so = SO(s.set); if (so.interior) { pos.x = clamp(pos.x, so.origin.x - 13, so.origin.x + 13); pos.y = Math.min(pos.y, 11); }
  // cut punch: start each shot a touch closer
  const punch = 1 - 0.07 * Math.max(0, 1 - (t - s.t0) / 0.3); pos = to.clone().add(pos.clone().sub(to).multiplyScalar(punch));
  return { shot: s, pos, to, fov };
}

// ---------- captions (word-by-word, groups of up to 3 words, one colored keyword)
const capEl = document.getElementById('cap');
const KEY = new Set((EP.keywords || []).map(norm));
const GROUPS = []; { let cur = []; WORDS.forEach((w, i) => { cur.push(i); const brk = /[.!?,]$/.test(w.w) || cur.length >= 3 || cur.map((k) => WORDS[k].w).join(' ').length > 15 || (WORDS[i + 1] && WORDS[i + 1].line !== w.line); if (brk) { GROUPS.push(cur); cur = []; } }); if (cur.length) GROUPS.push(cur); }
let lastCap = '';
function caption(t) {
  let html = '';
  for (const g of GROUPS) { const s = WORDS[g[0]].s, e = WORDS[g[g.length - 1]].e + 0.15; if (t >= s && t < e) { html = g.filter((k) => WORDS[k].s <= t + 0.02).map((k) => { const w = WORDS[k].w.replace(/[<>&]/g, ''); return KEY.has(norm(w)) ? '<span class="k">' + w + '</span>' : w; }).join(' '); break; } }
  if (html !== lastCap) { capEl.innerHTML = html; lastCap = html; }
}
// full-screen flash overlay for scene beats
const flashEl = document.getElementById('flash');
const FLASHES = (EP.flashes || []).map((f) => ({ t: T(f.at), color: f.color || '#ffffff' }));

// ---------- per-frame
function poseState(st, t, c) {
  const pose = st.pose, pst = { expr: EXPRS.includes(st.expr) ? st.expr : 'neutral' };
  if (st.walking) { pst.walk = st.walking.phase; pst.run = st.walking.run; }
  else if (pose && POSES[pose]) pst.pose = pose;
  else if (pose) pst[pose] = pose === 'jump' ? Math.abs(Math.sin((t - (st.poseT0 || 0)) * 6)) * 1.4 : true;
  return pst;
}
function blinkAt(t, c) { const per = 2.6 + (c.rv || 0.4) * 2.2, ph = (t + (c.rv || 0) * 7) % per; return ph > per - 0.12 || (ph > per * 0.5 && ph < per * 0.5 + 0.1 && (c.rv || 0) > 0.6); }
// turn smoothly: average where they want to face over the last moment
function smoothYaw(id, st, wp, camPos, t) {
  let sx = 0, sz = 0; const t0 = Math.max(st.teleport != null ? st.teleport : -9, t - 0.3);
  for (let k = 0; k < 5; k++) { const tt = t - k * 0.075; if (tt < t0) break; const s2 = k ? stateOf(id, tt) : st; const a = faceAngle(s2, wp, camPos, tt); const w = 5 - k; sx += Math.sin(a) * w; sz += Math.cos(a) * w; }
  return Math.atan2(sx, sz);
}
function faceAngle(st, wp, camPos, t) {
  if (st.walking) return st.walking.dir;
  const f = st.face;
  if (typeof f === 'number') return f * Math.PI / 180;
  if (f && cast[f]) { const q = worldPos(f, t).p; return Math.atan2(q.x - wp.x, q.z - wp.z); }
  if (f === 'away') return Math.PI;
  return Math.atan2(camPos.x - wp.x, camPos.z - wp.z) * 0.65; // "cam": mostly toward the camera
}
const holdCache = {};
function holdObj(id, name) { if (!name) return null; const k = id + '|' + name; if (!holdCache[k]) { const pr = props[name]; const spec = pr ? null : PROPS[name] ? PROPS[name]({}) : null; holdCache[k] = pr ? pr.o : spec ? buildProp(spec) : null; if (holdCache[k] && !pr) holdCache[k].scale.multiplyScalar(0.6); } return holdCache[k]; }

function renderAt(t) {
  t = clamp(t, 0, DUR);
  const cam = camAt(t); const so = SO(cam.shot.set);
  for (const k in setObjs) setObjs[k].g.visible = setObjs[k] === so;
  const look = cam.shot.look || so.look;
  rig.set(look, [so.origin.x + (cam.to.x - so.origin.x) * 0.6, 0, cam.to.z], cam.pos);
  horrorFx(t, cam, so);
  camera.position.copy(cam.pos); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.to);
  for (const id of castIds) {
    const c = cast[id]; const st = stateOf(id, t); const s = SO(st.set);
    if (c.a.parent !== s.g) s.g.add(c.a);
    c.a.visible = !st.hidden && s === so;
    if (!c.a.visible) continue;
    { const q = placed(c, st); c.a.position.set(q[0], zoneY(s, q[0], q[1]), q[1]); }
    const wp = c.a.getWorldPosition(new THREE.Vector3());
    c.a.rotation.set(0, smoothYaw(id, st, wp, cam.pos, t) + (c.turn || 0), 0);
    const tk = talking(id, t);
    const pst = poseState(st, t, c); pst.talk = tk || (st.pose === 'eat' ? 0.3 + 0.4 * Math.abs(Math.sin(t * 9)) : st.pose === 'laugh' ? 0.8 : 0);
    pst.blink = st.pose === 'sleep' || blinkAt(t, c);
    pst.holdObj = holdObj(id, st.hold);
    setOutfit(c.a, st.outfit); setWear(c.a, st.wear);
    // blend from the previous pose for a moment, unless they just changed place
    if (st.modeT != null && t - st.modeT < 0.34 && !(st.teleport != null && st.teleport >= st.modeT - 1e-3)) { const prev = stateOf(id, st.modeT - 1e-3); pst.from = poseState(prev, t, c); pst.blend = (t - st.modeT) / 0.34; }
    if (st.changed != null && !st.walking && !['sit', 'sleep', 'lie', 'sitdesk', 'kneel', 'beg'].includes(st.pose)) { const d = (t - st.changed) / 0.42; if (d >= 0 && d < 1) { pst.squash = d; pst.jump = (pst.jump || 0) + Math.max(0, Math.sin((d - 0.2) / 0.8 * Math.PI)) * 0.35; } }
    poseAvatar(c.a, pst, t);
    applyEffects(c.a, st.fxNow, t);
    if (c.a.userData.label && /^close/.test(String(cam.shot.cam))) c.a.userData.label.visible = false; // labels sit above the frame in close-ups
    if (c.a.userData.label && c.crowd != null && (+id.split(':').pop()) % 3 !== 0) c.a.userData.label.visible = false; // a few crowd labels read better than a pile-up
  }
  for (const k in props) { const p = props[k]; const home = SO(p.set).g; if (!p.o.parent) { home.add(p.o); const at = p.spec.at || [0, 0, 0]; p.o.position.set(at[0], at[1] || 0, at[2] || 0); } const held = p.o.parent !== home; if (held || p.handOnly) { p.o.visible = held; continue; } p.o.visible = t >= p.t0 && t < p.t1; if (p.spec.spin) p.o.rotation.y = t * p.spec.spin; if (p.spec.bob) p.o.position.y = (p.spec.at[1] || 0) + Math.sin(t * 2) * 0.3; if (p.spec.pop_in && t >= p.t0) p.o.scale.setScalar(p.base * (1 + 0.25 * Math.max(0, 1 - (t - p.t0) / 0.25)) * ease((t - p.t0) / 0.18)); }
  for (const k in setObjs) { const so = setObjs[k]; if (so.g.visible && so.info.update) so.info.update(t); }
  rains.forEach((r) => { r.g.visible = t >= r.t0 && t < r.t1; if (r.g.visible) r.g.userData.update(t - r.t0); });
  composer.render();
  caption(t);
  let fl = 0, fc = '#fff'; FLASHES.forEach((f) => { const d = t - f.t; if (d >= 0 && d < 0.35) { fl = Math.max(fl, 1 - d / 0.35); fc = f.color; } });
  if (flashEl) { flashEl.style.opacity = fl.toFixed(3); flashEl.style.background = fc; }
}
// ---------- horror effects: flickering lights, lightning, rain, recap grade, part and ending cards
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const flick = (t) => { const n = Math.floor(t * 11); const r = hash(n), r2 = hash(Math.floor(t * 1.3) + 9); if (r2 > 0.82 && (t * 1.3) % 1 < 0.35) return 0.25; return r > 0.88 ? 0.35 : r > 0.78 ? 0.7 : 1; };
const strikeAt = (t) => { const d = (t + 1.7) % 5.9; return d < 0.07 ? 1 : d < 0.13 ? 0.15 : d < 0.22 ? 0.8 : d < 0.4 ? 0.8 * (1 - (d - 0.22) / 0.18) : 0; };
const SERIES = EP.series || null; const HORROR = EP.theme === 'horror';
const RECAP_END = SERIES && SERIES.recap_until ? T(SERIES.recap_until) : (SERIES && SERIES.recap_lines ? T({ line: SERIES.recap_lines }) : 0);
const prevEl = document.getElementById('prev'), partEl = document.getElementById('part'), endEl = document.getElementById('endcard');
const rain = (() => { const n = 1600, pos = new Float32Array(n * 6), base = []; const r = rng(5); for (let i = 0; i < n; i++) base.push([(r() - 0.5) * 60, r(), (r() - 0.5) * 60, 0.8 + r() * 0.5]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const L = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#aac4e0', transparent: true, opacity: 0.45, fog: false })); L.frustumCulled = false; scene.add(L); L.visible = false;
  return { L, update(t, c) { const H = 34; for (let i = 0; i < n; i++) { const b = base[i]; const y = H - ((b[1] * H + t * 38 * b[3]) % H); const x = c.x + b[0] + y * 0.08, z = c.z + b[2]; pos.set([x, y, z, x - 0.12, y + 1.6, z], i * 6); } geo.attributes.position.needsUpdate = true; } }; })();
const camLight = new THREE.PointLight('#c8d4ff', 0, 46, 1.3); scene.add(camLight);
function horrorFx(t, cam, so) {
  if (HORROR) { camLight.intensity = 26; camLight.position.copy(cam.pos).add(new THREE.Vector3(0, 2.5, 0)); }
  const L = rig.look(); let ex = rig.base.exposure, hemi = rig.base.hemi;
  if (cam.shot.flicker || so.info.flicker) ex *= flick(t);
  if (L.lightning) { const k = strikeAt(t); ex *= 1 + k * 1.1; hemi += k * 4; }
  stage.renderer.toneMappingExposure = ex; rig.hemi.intensity = hemi;
  rain.L.visible = !!L.rain && !so.interior; if (rain.L.visible) rain.update(t, cam.to);
  const v = stage.vignette.uniforms; const inRecap = t < RECAP_END;
  v.gray.value = inRecap ? 0.88 : 0; v.amount.value = inRecap ? 0.7 : HORROR ? 0.55 : 0.32; v.grain.value = inRecap || HORROR ? (Math.floor(t * 24) % 97) + 1 : 0;
  if (HORROR && !inRecap) v.tint.value.set(0.93, 0.97, 1.06); else v.tint.value.set(1, 1, 1);
  if (prevEl) prevEl.style.opacity = inRecap ? (0.75 + 0.25 * Math.sin(t * 5)).toFixed(2) : '0';
  if (partEl) { const a = t - RECAP_END; partEl.style.opacity = SERIES && a >= 0 && a < 2.6 ? Math.min(1, a / 0.25, (2.6 - a) / 0.3).toFixed(2) : '0'; }
  if (endEl) { const a = t - (DUR - 2.0); endEl.style.opacity = SERIES && a >= 0 ? Math.min(1, a / 0.35).toFixed(2) : '0'; }
}
window.renderAt = renderAt;
window.__town = { DUR, T, SHOTS, cast, stateOf, camAt, worldPos };
window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
renderAt(0);
