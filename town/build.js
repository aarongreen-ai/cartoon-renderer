#!/usr/bin/env node
// Builds a HyperFrames project for a town story.
// usage: node town/build.js episode.json outDir [--fake-timing]
// episode.json: { narration:[{text, speaker?, words?:[{w,s,e}]}], keywords, look, sets, cast, crowds, props, rains, acts, shots, flashes,
//                 voice:{src}, music:{src,vol}, sfx_resolved:[{t,src,vol}] }
const fs = require('fs');
const path = require('path');
const [, , epFile, outDir] = process.argv;
const fake = process.argv.includes('--fake-timing');
const ep = JSON.parse(fs.readFileSync(epFile, 'utf8'));
const here = __dirname, repo = path.join(here, '..');

fs.mkdirSync(path.join(outDir, 'lib'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'assets', 'fonts'), { recursive: true });
fs.cpSync(path.join(here, 'lib'), path.join(outDir, 'lib'), { recursive: true });
fs.copyFileSync(path.join(repo, 'assets', 'fonts', 'archivo-black-latin-400-normal.woff2'), path.join(outDir, 'assets', 'fonts', 'archivo-black.woff2'));

const lines = ep.narration || [];
if (fake) {
  let t = 0.3;
  lines.forEach((ln) => {
    ln.words = ln.text.split(/\s+/).filter(Boolean).map((w) => { const d = 0.17 + Math.min(0.42, w.length * 0.04); const o = { w, s: t, e: t + d }; t += d + 0.04; return o; });
    t += 0.22;
  });
}
const words = [], L = [];
lines.forEach((ln, i) => {
  const w0 = words.length;
  (ln.words || []).forEach((w) => words.push({ w: w.w, s: +w.s, e: +w.e, line: i }));
  const w1 = words.length - 1;
  L.push({ text: ln.text, speaker: ln.speaker || null, w0, w1, s: words[w0] ? words[w0].s : 0, e: words[w1] ? words[w1].e : 0 });
});
ep.words = words; ep.lines = L;
if (!ep.duration) ep.duration = Math.round(((words.length ? words[words.length - 1].e : 4) + (ep.tail || 1.4)) * 100) / 100;
const D = ep.duration;
ep.width = ep.width || 720; ep.height = ep.height || 1280;

const audio = [];
if (ep.voice && ep.voice.src) audio.push(`<audio id="voice" src="${ep.voice.src}" data-start="0" data-volume="1"></audio>`);
if (ep.music && ep.music.src) audio.push(`<audio id="music" src="${ep.music.src}" data-start="0" data-duration="${D}" data-volume="${ep.music.vol || 0.18}"></audio>`);
(ep.sfx_resolved || []).forEach((s, i) => audio.push(`<audio id="sfx${i}" src="${s.src}" data-start="${(+s.t).toFixed(3)}" data-volume="${s.vol || 0.5}"></audio>`));

const W = ep.width, H = ep.height, s = W / 720;
const ser = ep.series && ep.series.part ? ep.series : null; const esc = (x) => String(x).replace(/[<>&"]/g, '').toUpperCase();
const html = `<!doctype html>
<html><head><meta charset="utf-8">
<style>
@font-face{font-family:'Archivo Black';src:url('assets/fonts/archivo-black.woff2') format('woff2')}
html,body{margin:0;background:#000}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden}
#c{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
#cap{position:absolute;left:${40 * s}px;right:${110 * s}px;top:${770 * s}px;text-align:center;font-family:'Archivo Black';font-size:${54 * s}px;line-height:1.08;color:#fff;-webkit-text-stroke:${12 * s}px #111;paint-order:stroke fill;letter-spacing:0.5px}
#cap .k{color:#ffe14a}
#flash{position:absolute;inset:0;opacity:0;pointer-events:none}
#prev{position:absolute;left:${44 * s}px;top:${120 * s}px;font-family:'Archivo Black';font-size:${40 * s}px;color:#fff;letter-spacing:3px;opacity:0;-webkit-text-stroke:${8 * s}px #000;paint-order:stroke fill}
#prev:before{content:'';display:inline-block;width:${22 * s}px;height:${22 * s}px;border-radius:50%;background:#e8342c;margin-right:${14 * s}px;vertical-align:middle}
#part{position:absolute;left:${40 * s}px;right:${110 * s}px;top:${150 * s}px;text-align:center;font-family:'Archivo Black';color:#fff;opacity:0;-webkit-text-stroke:${10 * s}px #000;paint-order:stroke fill}
#part .t{display:block;font-size:${50 * s}px;line-height:1.05}
#part .n{display:inline-block;margin-top:${12 * s}px;font-size:${34 * s}px;color:#ff4a3a;letter-spacing:4px}
#endcard{position:absolute;inset:0;opacity:0;background:rgba(0,0,0,0.78);display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Archivo Black';font-size:${60 * s}px;line-height:1.1;color:#fff;padding:0 ${70 * s}px}
#endcard span{color:#ff4a3a}
</style>
<script type="importmap">{"imports":{"three":"./lib/three/three.module.js","three/addons/":"./lib/three/addons/"}}</script>
</head><body>
<div id="root" data-composition-id="root" data-width="${W}" data-height="${H}" data-start="0" data-duration="${D}" data-no-timeline>
<canvas id="c" width="${W}" height="${H}"></canvas><div id="flash"></div><div id="cap"></div>${ser ? `<div id="prev">PREVIOUSLY</div><div id="part"><span class="t">${esc(ep.title || '')}</span><span class="n">PART ${ser.part} OF ${ser.of || 3}</span></div><div id="endcard"><div>${esc(ser.end_text || (ser.part < (ser.of || 3) ? 'PART ' + (ser.part + 1) + ' TOMORROW' : 'THE END'))}</div></div>` : ''}
${audio.join('\n')}
</div>
<script>window.EP = ${JSON.stringify(ep)};
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.fonts = document.fonts.ready;</script>
<script type="module" src="lib/engine.js"></script>
</body></html>`;
fs.writeFileSync(path.join(outDir, 'index.html'), html);
fs.writeFileSync(path.join(outDir, 'episode.resolved.json'), JSON.stringify(ep, null, 1));
console.log(JSON.stringify({ ok: true, duration: D, words: words.length }));
