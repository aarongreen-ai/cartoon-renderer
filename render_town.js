#!/usr/bin/env node
// Renders a town story ("In this town...") on the render machine.
// usage: node render_town.js episodes/town/<id>.json out.mp4 [--fake-timing]
// The episode carries narration lines and, from n8n, voice: { src: repo path of the ElevenLabs mp3, alignment: {characters, character_start_times_seconds, character_end_times_seconds} }.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const [, , epPath, outMp4] = process.argv;
const fake = process.argv.includes('--fake-timing');
const here = __dirname;
const ep = JSON.parse(fs.readFileSync(epPath, 'utf8'));
const work = path.join(here, 'work_town');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(path.join(work, 'dl'), { recursive: true });
const proj = path.join(work, 'proj');
const TEMPO = ep.tempo || (ep.theme === 'horror' ? 1.08 : 1.15);    // overall speed-up, like the reels
const PITCH = ep.pitch || (ep.theme === 'horror' ? 1.0 : 1.17);    // brighter, squeakier cartoon narrator (a pitch effect on an adult voice)
const MAX_GAP = 0.24;              // longest pause kept between words
const sh = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 }).toString();
const dur = (f) => parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));

async function dl(src, file) {
  if (!/^https?:/i.test(src)) { fs.copyFileSync(path.join(here, src), file); return file; }
  let last = '';
  for (let i = 0; i < 9; i++) {
    try { const r = await fetch(src); if (!r.ok) throw new Error('HTTP ' + r.status); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return file; }
    catch (e) { last = e.message; console.log('download retry', i + 1, src, last); await new Promise((r) => setTimeout(r, 5000 + i * 2500)); }
  }
  throw new Error('download failed ' + src + ' ' + last);
}

// ---------- 0. keep the writer's directions inside what the engine knows
const SET_TYPES = ['street', 'fair', 'housefront', 'home', 'kitchen', 'bedroom', 'school', 'store', 'park', 'void', 'downtown', 'pool', 'beach', 'cave', 'tunnel', 'bus', 'car', 'diner', 'gym', 'office', 'restroom', 'hospital', 'farm', 'campsite', 'rooftop', 'theater', 'club', 'courtroom', 'gasstation', 'snowtown', 'deserttown', 'beachtown', 'forest', 'cornfield', 'graveyard', 'oldhouse', 'hauntedhouse', 'basement', 'attic', 'hallway', 'mall', 'motel'];
const LOOKS = ['day', 'morning', 'sunset', 'night', 'indoor', 'indoor_night', 'gloom', 'cave', 'tunnel', 'club', 'snow', 'desert', 'fog', 'fognight', 'storm', 'redmoon', 'dark'];
const CAMS = ['wide', 'medium', 'close', 'two', 'low', 'high', 'over', 'aerial', 'establish', 'prop', 'scare'];
const MONSTERS = ['tall', 'shadow', 'mannequin', 'smiler', 'brute', 'doll', 'scarecrow', 'ghost'];
const MOVES = ['push', 'pull', 'zoom', 'orbit', 'rise', 'pan', 'drift', 'none'];
const SHAPES = ['box', 'sphere', 'cyl', 'hex', 'cone', 'torus', 'dome'];
const HAIRS = ['spiky', 'short', 'long', 'bun', 'bald', 'curly', 'swoop'];
const HATS = ['cap', 'beanie', 'party', 'top'];
const isCol = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const num = (x, a, b, d) => { x = +x; return isFinite(x) ? Math.max(a, Math.min(b, x)) : d; };
const outfitOf = (o) => { if (!o || typeof o !== 'object') return null; const r = {}; ['shirt', 'pants', 'printColor'].forEach((k) => { if (isCol(o[k])) r[k] = o[k]; }); if (o.shirtless) r.shirtless = true; if (o.pantsless) r.pantsless = true; if (typeof o.print === 'string' || o.print === null) r.print = o.print; return r; };
const wearOf = (w) => (Array.isArray(w) ? w : w ? [w] : []).slice(0, 6).map((x) => (typeof x === 'string' ? x : x && typeof x.name === 'string' ? { name: x.name, color: isCol(x.color) ? x.color : undefined } : null)).filter(Boolean);
function sanitize(ep) {
  const nL = (ep.narration || []).length;
  ep.narration = (ep.narration || []).filter((l) => l && l.text).slice(0, 24).map((l) => ({ text: String(l.text).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim(), speaker: l.speaker || null })).filter((l) => l.text);
  const fixA = (a) => { if (a === 'start' || a === 'end') return a; if (!a || typeof a !== 'object') return 'start'; if (a.line != null) a.line = Math.max(0, Math.min(nL - 1, a.line | 0)); return a; };
  ep.sets = (ep.sets || []).filter((s) => s && s.id).slice(0, 4).map((s) => ({ id: String(s.id), type: SET_TYPES.includes(s.type) ? s.type : 'street', look: LOOKS.includes(s.look) ? s.look : undefined, opts: Object.fromEntries(Object.entries(s.opts || {}).filter(([k, v]) => ['wall', 'roof', 'accent', 'board', 'sign', 'floor', 'color', 'seats', 'tent'].includes(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 40)]).concat(Array.isArray((s.opts || {}).signs) ? [['signs', s.opts.signs.slice(0, 14).map((x) => String(x).slice(0, 14))]] : []).concat((s.opts || {}).decay ? [['decay', true]] : [])) }));
  if (!ep.sets.length) ep.sets = [{ id: 'street', type: 'street', look: 'day' }];
  const setIds = ep.sets.map((s) => s.id), okSet = (s) => (setIds.includes(s) ? s : setIds[0]);
  const av = (a) => { a = a || {}; const o = {}; ['skin', 'shirt', 'pants', 'shoes', 'hairColor', 'hatColor', 'printColor'].forEach((k) => { if (isCol(a[k])) o[k] = a[k]; }); if (HAIRS.includes(a.hair)) o.hair = a.hair; if (HATS.includes(a.hat)) o.hat = a.hat; if (a.glasses) o.glasses = true; if (a.sleeves === 'long') o.sleeves = 'long'; if (typeof a.print === 'string' && /^(star|stripe|stripes|bolt|heart|overalls|tie|text:.{1,6})$/.test(a.print)) o.print = a.print; o.scale = num(a.scale, 0.9, 1.3, 1); return o; }; // everyone is an adult
  ep.cast = (ep.cast || []).filter((c) => c && c.id).slice(0, 8).map((c) => ({ id: String(c.id), name: c.name, set: okSet(c.set), at: [num((c.at || [])[0], -14, 14, 0), num((c.at || [])[1], -30, 12, 0)], hidden: !!c.hidden, pose: c.pose || null, expr: c.expr || null, face: c.face, avatar: av(c.avatar), outfit: outfitOf(c.outfit), wear: wearOf(c.wear), monster: c.monster && MONSTERS.includes(c.monster.kind || c.monster) ? { kind: c.monster.kind || c.monster, color: isCol(c.monster.color) ? c.monster.color : undefined, size: num(c.monster.size, 0.7, 1.6, 1) } : undefined }));
  const ids = ep.cast.map((c) => c.id);
  ep.crowds = (ep.crowds || []).filter((c) => c).slice(0, 3).map((c, i) => ({ id: String(c.id || 'crowd' + i), set: okSet(c.set), count: num(c.count, 1, 30, 10), area: Array.isArray(c.area) && c.area.length === 4 ? c.area.map((v) => num(v, -60, 20, 0)) : [-12, -34, 12, -14], seed: c.seed | 0 || i + 3 }));
  const who = new Set(['all', ...ids, ...ep.crowds.map((c) => c.id)]);
  const part = (p) => p && SHAPES.includes(p.shape) && { shape: p.shape, size: (p.size || []).slice(0, 3).map((v) => num(v, 0.02, 30, 1)), pos: (p.pos || [0, 0, 0]).slice(0, 3).map((v) => num(v, -40, 40, 0)), rot: (p.rot || [0, 0, 0]).slice(0, 3).map((v) => num(v, -360, 360, 0)), color: isCol(p.color) ? p.color : '#cccccc', glow: !!p.glow };
  const propSpec = (x) => typeof x === 'string' ? x : x && Array.isArray(x.parts) ? { parts: x.parts.map(part).filter(Boolean).slice(0, 40) } : null;
  ep.props = (ep.props || []).filter((p) => p && p.prop).slice(0, 16).map((p, i) => ({ id: String(p.id || 'prop' + i), set: okSet(p.set), prop: propSpec(p.prop), opts: p.opts && typeof p.opts === 'object' ? p.opts : {}, at: Array.isArray(p.at) ? p.at.slice(0, 3).map((v) => num(v, -60, 60, 0)) : undefined, rot: num(p.rot, -360, 360, 0), scale: num(p.scale, 0.1, 6, 1), from: p.from ? fixA(p.from) : undefined, until: p.until ? fixA(p.until) : undefined, spin: p.spin ? num(p.spin, -6, 6, 1) : undefined, bob: !!p.bob, pop_in: !!p.pop_in })).filter((p) => p.prop);
  ep.rains = (ep.rains || []).filter((r) => r && r.prop).slice(0, 3).map((r) => ({ set: okSet(r.set), prop: propSpec(r.prop), count: num(r.count, 4, 90, 40), from: fixA(r.from), until: r.until ? fixA(r.until) : undefined })).filter((r) => r.prop);
  ep.acts = (ep.acts || []).filter((a) => a && who.has(a.who)).slice(0, 80).map((a) => { a.at = fixA(a.at); if (a.until) a.until = fixA(a.until); if (a.set) a.set = okSet(a.set); ['walkTo', 'runTo', 'at_pos'].forEach((k) => { if (a[k]) a[k] = [num(a[k][0], -14, 14, 0), num(a[k][1], -40, 12, 0)]; }); if (a.outfit !== undefined) a.outfit = outfitOf(a.outfit); if (a.wear !== undefined) a.wear = wearOf(a.wear); if (a.fx) { const f = {}; const r = (v, lo, hi) => Array.isArray(v) ? [num(v[0], lo, hi, lo), num(v[1], lo, hi, hi)] : num(v, lo, hi, null); if (a.fx.float != null) f.float = r(a.fx.float, 0, 14); if (a.fx.scale != null) f.scale = r(a.fx.scale, 0.2, 3); if (a.fx.glow !== undefined) f.glow = isCol(a.fx.glow) ? a.fx.glow : null; if (a.fx.label !== undefined) f.label = String(a.fx.label || '').slice(0, 10); if (isCol(a.fx.labelColor)) f.labelColor = a.fx.labelColor; if (Array.isArray(a.fx.n)) f.n = [a.fx.n[0] | 0, a.fx.n[1] | 0]; a.fx = f; } return a; });
  ep.shots = (ep.shots || []).filter((s) => s).slice(0, 30).map((s, i) => { s.at = i === 0 ? 'start' : fixA(s.at); s.set = okSet(s.set); const [k, arg] = String(s.cam || 'wide').split(':'); s.cam = CAMS.includes(k) ? (arg ? k + ':' + arg : k) : 'wide'; if (k === 'prop' && !ep.props.some((p) => p.id === arg)) s.cam = 'wide'; if (!MOVES.includes(s.move)) s.move = 'drift'; if (s.look && !LOOKS.includes(s.look)) delete s.look; delete s.from; delete s.to; s.flicker = !!s.flicker; return s; });
  if (!ep.shots.length) ep.shots = [{ at: 'start', set: setIds[0], cam: 'establish', move: 'push' }];
  ep.flashes = (ep.flashes || []).slice(0, 6).map((f) => ({ at: fixA(f.at), color: isCol(f.color) ? f.color : '#ffffff' }));
  ep.sfx = (ep.sfx || []).filter((x) => x && x.at && x.name).slice(0, 12).map((x) => ({ at: fixA(x.at), name: String(x.name), vol: num(x.vol, 0.05, 1, 0.4) }));
  ep.keywords = (ep.keywords || []).slice(0, 8);
  if (ep.series && typeof ep.series === 'object') { const sr = ep.series; ep.series = { part: Math.max(1, Math.min(9, sr.part | 0 || 1)), of: Math.max(1, Math.min(9, sr.of | 0 || 3)), recap_lines: Math.max(0, Math.min(nL - 2, sr.recap_lines | 0)), end_text: typeof sr.end_text === 'string' ? sr.end_text.slice(0, 40) : undefined }; } else delete ep.series;
  ep.theme = ep.theme === 'horror' ? 'horror' : undefined;
  return ep;
}

// words from ElevenLabs character alignment, line by line (lines were joined with single spaces)
function wordsFromAlignment(lines, al) {
  const ch = al.characters, st = al.character_start_times_seconds, en = al.character_end_times_seconds;
  const words = []; let cur = null;
  let inTag = false;
  for (let i = 0; i < ch.length; i++) {
    if (ch[i] === '[') { inTag = true; continue; } if (inTag) { if (ch[i] === ']') inTag = false; continue; }
    if (/\s/.test(ch[i])) { if (cur) { words.push(cur); cur = null; } continue; }
    if (!cur) cur = { w: '', s: st[i], e: en[i] }; cur.w += ch[i]; cur.e = en[i];
  }
  if (cur) words.push(cur);
  let k = 0;
  lines.forEach((ln) => { const n = ln.text.split(/\s+/).filter(Boolean).length; /* text here is already free of [tags] */ ln.words = words.slice(k, k + n).map((w) => ({ w: w.w, s: w.s, e: w.e })); k += n; });
}

(async () => {
  sanitize(ep);
  fs.mkdirSync(path.join(proj, 'assets'), { recursive: true });
  const L = ep.narration;
  // ---------- 1. voice: cut long pauses, speed up, lift pitch, level
  if (!fake && ep.voice && ep.voice.src && ep.voice.alignment) {
    const raw = await dl(ep.voice.src, path.join(work, 'dl', 'voice_raw.mp3'));
    wordsFromAlignment(L, ep.voice.alignment);
    const all = L.flatMap((l) => l.words);
    // keep-ranges: drop the middle of any gap longer than the allowed pause.
    // Horror keeps room to breathe: a beat between lines and after full stops, and evens out each line's speed.
    const HORR = ep.theme === 'horror';
    const lineOf = new Map(); L.forEach((l, li) => l.words.forEach((w) => lineOf.set(w, li)));
    const gapMax = (w0, w1) => (!HORR ? MAX_GAP : lineOf.get(w0) !== lineOf.get(w1) ? 0.62 : /[.?!]["')]*$/.test(w0.w || '') ? 0.42 : 0.2);
    const keep = []; let a = Math.max(0, all[0].s - 0.15), segLine = lineOf.get(all[0]);
    for (let i = 1; i < all.length; i++) {
      const g0 = all[i - 1].e, g1 = all[i].s, mg = gapMax(all[i - 1], all[i]), newLine = HORR && lineOf.get(all[i]) !== lineOf.get(all[i - 1]);
      if (g1 - g0 > mg) { keep.push([a, g0 + mg / 2, segLine]); a = g1 - mg / 2; segLine = lineOf.get(all[i]); }
      else if (newLine) { const m = (g0 + g1) / 2; keep.push([a, m, segLine]); a = m; segLine = lineOf.get(all[i]); }
    }
    keep.push([a, all[all.length - 1].e + 0.35, segLine]);
    const lf = L.map((l) => { const ch = l.words.reduce((n, w) => n + String(w.w || '').length, 0); const sp = l.words.reduce((n, w) => n + Math.max(0.05, w.e - w.s), 0); return ch / Math.max(0.3, sp); });
    const med = lf.slice().sort((x, y) => x - y)[Math.floor(lf.length / 2)];
    const fac = lf.map((c) => (HORR ? Math.min(1.15, Math.max(0.87, med / c)) : 1));
    const remap = (t) => { let out = 0; for (const [x, y, li] of keep) { const f = fac[li] || 1; if (t <= x) return out; if (t <= y) return out + (t - x) / f; out += (y - x) / f; } return out; };
    const filt = keep.map(([x, y, li], i) => `[0:a]atrim=${x.toFixed(3)}:${y.toFixed(3)},asetpts=PTS-STARTPTS${(fac[li] || 1) !== 1 ? ',atempo=' + fac[li].toFixed(4) : ''},afade=t=in:d=0.015,areverse,afade=t=in:d=0.03,areverse[s${i}]`).join(';') + ';' + keep.map((_, i) => `[s${i}]`).join('') + `concat=n=${keep.length}:v=0:a=1[c];[c]aresample=44100,asetrate=${Math.round(44100 * PITCH)},aresample=44100,atempo=${(TEMPO / PITCH).toFixed(4)},loudnorm=I=-14:TP=-1.5:LRA=9[o]`;
    sh('ffmpeg', ['-v', 'error', '-i', raw, '-filter_complex', filt, '-map', '[o]', '-ar', '44100', '-b:a', '160k', '-y', path.join(proj, 'assets', 'voice.mp3')]);
    L.forEach((ln) => ln.words.forEach((w) => { w.s = remap(w.s) / TEMPO; w.e = remap(w.e) / TEMPO; }));
    ep.voice = { src: 'assets/voice.mp3' };
    ep.duration = Math.round((dur(path.join(proj, 'assets', 'voice.mp3')) + (ep.series ? 2.4 : 1.2)) * 100) / 100;
  } else {
    let t = 0.3;
    L.forEach((ln) => { ln.words = ln.text.split(/\s+/).filter(Boolean).map((w) => { const d = 0.17 + Math.min(0.42, w.length * 0.04); const o = { w, s: t, e: t + d }; t += d + 0.04; return o; }); t += 0.22; });
    delete ep.voice; ep.duration = Math.round((t + (ep.series ? 2.4 : 1.2)) * 100) / 100;
  }

  // ---------- 2. music and sound effects (repo files under assets/, or URLs from the n8n sound library)
  const lib = Object.assign({}, ep.sfx_library || {});
  fs.readdirSync(path.join(here, 'assets', 'sfx')).forEach((f) => { const k = f.replace(/\.mp3$/, ''); if (!lib[k]) lib[k] = 'assets/sfx/' + f; });
  const words = L.flatMap((l, i) => l.words.map((w) => Object.assign({ line: i }, w)));
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9']/g, '');
  const T = (a) => { if (a === 'start') return 0; if (a === 'end') return ep.duration; const ln = a.line != null ? L[a.line] : null; const pool = ln ? ln.words : words; if (a.word) { const tg = norm(a.word); let n = a.n || 1; for (const w of pool) { const nw = norm(w.w); if (nw === tg || (tg.length > 3 && nw.startsWith(tg))) if (--n <= 0) return a.end ? w.e : w.s; } } return ln && ln.words[0] ? (a.end ? ln.words[ln.words.length - 1].e : ln.words[0].s) : 0; };
  const res = [];
  ep.sfx.forEach((x) => { if (lib[x.name]) res.push({ name: x.name, t: T(x.at), vol: x.vol }); });
  // horror pacing: even out the cutting. Drop shots shorter than 0.9s (scares, prop close-ups and the ending keep theirs), and break up shots longer than 4.6s with a closer angle.
  if (ep.theme === 'horror' && ep.shots.length > 2) {
    const at = (s) => (s.at == null ? 0 : T(s.at));
    let sh = ep.shots.map((s) => ({ s, t: at(s) })).sort((x, y) => x.t - y.t);
    const isScare = (s) => String(s.cam || '').startsWith('scare');
    for (let pass = 0; pass < 3; pass++) {
      const out = [];
      sh.forEach((x, i) => { const nx = sh[i + 1]; const len = (nx ? nx.t : ep.duration) - x.t; if (i > 0 && len < 0.9 && !isScare(x.s) && !String(x.s.cam).startsWith('prop') && i < sh.length - 2) return; out.push(x); });
      sh = out;
    }
    const closer = { wide: 'medium', establish: 'medium', aerial: 'medium', medium: 'close', two: 'close', over: 'close', low: 'close', high: 'medium', close: 'medium', prop: 'medium' };
    const words2 = L.flatMap((l, li) => l.words.map((w) => ({ li, w })));
    const add = [];
    sh.forEach((x, i) => {
      const end = sh[i + 1] ? sh[i + 1].t : ep.duration - 2.4; if (end - x.t < 4.6 || isScare(x.s)) return;
      const [kind, ids] = String(x.s.cam || 'wide').split(':');
      let who = ids ? ids.split(',')[0] : null;
      if (!who || kind === 'prop') { const c = (ep.cast || []).find((c) => c.set === x.s.set && !c.monster) || (ep.cast || []).find((c) => c.set === x.s.set); who = c && c.id; }
      if (!who) return;
      const mid = x.t + (end - x.t) / 2; const near = words2.reduce((b, o) => (Math.abs(o.w.s - mid) < Math.abs(b.w.s - mid) ? o : b), words2[0]);
      if (near.w.s - x.t < 1.6 || end - near.w.s < 1.6) return;
      const k = L[near.li].words.filter((w) => norm(w.w) === norm(near.w.w)).indexOf(near.w) + 1;
      add.push({ s: { at: { line: near.li, word: near.w.w.replace(/[^\w']/g, ''), n: k }, set: x.s.set, cam: (closer[kind] || 'medium') + ':' + who, move: 'push', look: x.s.look, flicker: x.s.flicker }, t: near.w.s });
    });
    ep.shots = sh.concat(add).sort((x, y) => x.t - y.t).map((x) => x.s);
    ep.shots[0] = Object.assign({}, ep.shots[0], { at: 'start' });
  }
  // horror beats: a sting and a flash on every jump scare, thunder with the lightning in storm scenes
  const shotT = ep.shots.map((s, i) => ({ s, t0: T(s.at), t1: i + 1 < ep.shots.length ? T(ep.shots[i + 1].at) : ep.duration }));
  shotT.forEach(({ s, t0 }) => { if (String(s.cam).startsWith('scare')) { res.push({ name: 'jump_scare', t: Math.max(0, t0 - 0.05), vol: 0.75 }); ep.flashes.push({ at: s.at, color: '#ffffff' }); } });
  const setLook = Object.fromEntries(ep.sets.map((x) => [x.id, x.look]));
  shotT.forEach(({ s, t0, t1 }) => { if ((s.look || setLook[s.set]) !== 'storm') return; for (let k = 1; k < 40; k++) { const st = 5.9 * k - 1.7; if (st >= t0 && st < t1) res.push({ name: 'thunder', t: st + 0.35, vol: 0.45 }); } });
  // a soft whoosh on every change of place, pop on flashes
  let last = null; ep.shots.forEach((s, i) => { if (i && s.set !== last && lib.whoosh) res.push({ name: 'whoosh', t: Math.max(0, T(s.at) - 0.1), vol: 0.2 }); last = s.set; });
  const got = {};
  for (const r of res) { if (!got[r.name]) { got[r.name] = `assets/sfx_${r.name}.mp3`; await dl(lib[r.name], path.join(proj, got[r.name])); } r.src = got[r.name]; }
  ep.sfx_resolved = res.map((r) => ({ src: r.src, t: Math.max(0, r.t), vol: r.vol }));
  const defMusic = ep.theme === 'horror' ? 'assets/sfx/ambience_horror.mp3' : 'assets/music/town_default.mp3';
  const mus = ep.music && (ep.music.src || ep.music.url) ? (ep.music.src || ep.music.url) : (fs.existsSync(path.join(here, defMusic)) ? defMusic : null);
  if (mus) {
    const m0 = await dl(mus, path.join(work, 'dl', 'music_src.mp3'));
    // loop the bed under the whole video with a fade at the end
    sh('ffmpeg', ['-v', 'error', '-stream_loop', '-1', '-i', m0, '-t', ep.duration.toFixed(2), '-af', `afade=t=out:st=${Math.max(0, ep.duration - 1.5).toFixed(2)}:d=1.5`, '-ar', '44100', '-b:a', '128k', '-y', path.join(proj, 'assets', 'music.mp3')]);
    ep.music = { src: 'assets/music.mp3', vol: (ep.music && ep.music.vol) || (ep.theme === 'horror' ? 0.42 : 0.16) };
  } else delete ep.music;

  // ---------- 3. build, check, render
  const epOut = path.join(work, 'episode.json');
  fs.writeFileSync(epOut, JSON.stringify(ep));
  console.log(sh('node', [path.join(here, 'town', 'build.js'), epOut, proj]));
  if (process.argv.includes('--build-only')) { console.log('built', proj, ep.duration); return; }
  const hf = path.join(here, 'node_modules', '.bin', 'hyperframes');
  let check = ''; try { check = sh(hf, ['check', proj, '--json']); } catch (e) { check = (e.stdout || '').toString(); }
  fs.writeFileSync(path.join(here, 'check.json'), check);
  execFileSync(hf, ['render', proj, '--output', outMp4, '--quality', ep.quality || 'looks', '--quiet'], { stdio: 'inherit' });
  fs.writeFileSync(path.join(here, 'timing.json'), JSON.stringify({ duration: ep.duration }));
  console.log('done', outMp4, ep.duration);
})().catch((e) => { console.error(e); process.exit(1); });
