// Renderer, lighting, sky, post-processing and procedural town pieces. Deterministic: no clocks, no Math.random.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const mat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o || {}));
const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r == null ? Math.min(w, h, d) * 0.08 : r);
const add = (parent, geo, m, x, y, z, shadow) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = shadow !== false; o.receiveShadow = true; parent.add(o); return o; };

export function makeStage(canvas, W, H, q) {
  q = Object.assign({ shadows: true, samples: 0, fxaa: true, shadowSize: 1024, bloom: true }, q || {});  // MSAA doubles software-GL cost; FXAA looks the same here
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = !!q.shadows; renderer.shadowMap.type = q.softShadows === false ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 900);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: q.samples, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = q.bloom ? new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.6, 0.86) : null; if (bloom) composer.addPass(bloom);
  const vignette = new ShaderPass({ uniforms: { tDiffuse: { value: null }, amount: { value: 0.32 }, gray: { value: 0 }, grain: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float amount; uniform float gray; uniform float grain; uniform vec3 tint; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); } void main(){ vec4 c=texture2D(tDiffuse,vUv); float d=distance(vUv,vec2(0.5)); c.rgb*=1.0-amount*smoothstep(0.35,0.85,d); float l=dot(c.rgb,vec3(0.299,0.587,0.114)); c.rgb=mix(c.rgb, vec3(l)*vec3(1.06,1.0,0.88), gray); c.rgb*=tint; c.rgb+=(h(vUv*731.0+grain)-0.5)*0.035*step(0.001,grain); gl_FragColor=c; }' });
  composer.addPass(vignette);
  composer.addPass(new OutputPass());
  if (q.fxaa) { const fx = new ShaderPass(FXAAShader); fx.material.uniforms.resolution.value.set(1 / W, 1 / H); composer.addPass(fx); }
  return { renderer, scene, camera, composer, bloom, vignette, q };
}

export function daylight(scene, o) {
  o = Object.assign({ sky: ['#4aa3ff', '#bfe6ff'], sun: '#fff3dc', sunI: 2.6, hemi: 1.1, night: false }, o);
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, o.sky[0]); gr.addColorStop(1, o.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const skyM = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyM); scene.add(sky);
  scene.fog = new THREE.Fog(o.sky[1], o.fogNear || 170, o.fogFar || 700);
  const hemi = new THREE.HemisphereLight(o.night ? '#6a7bd8' : '#dff1ff', o.night ? '#1b1630' : '#b9a27c', o.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun, o.sunI); sun.position.set(40, 70, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 160; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);
  return { sky, hemi, sun };
}

export function clouds(scene, seed) {
  const r = rng(seed || 3), m = mat('#ffffff', { roughness: 1, emissive: '#dfefff', emissiveIntensity: 0.35, fog: false });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(); const n = 4 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) add(g, new THREE.SphereGeometry(2 + r() * 2.2, 16, 12), m, k * 2.4 - n, r() * 1.2, r() * 1.5, false);
    g.position.set(-80 + r() * 160, 30 + r() * 22, -70 - r() * 50); g.scale.y = 0.65; scene.add(g);
  }
}

function brickTex(c1, c2, w, h) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = c2; g.fillRect(0, 0, 256, 256); g.fillStyle = c1; for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) g.fillRect(x + 2, y + 2, 60, 28); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, h); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function ground(scene, o) {
  o = Object.assign({ tile: ['#f1dcb6', '#e2c79a'], grass: '#5cc25a' }, o);
  const t = brickTex(o.tile[0], o.tile[1], 30, 30);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(o.size || 120, o.size || 120), mat('#ffffff', { map: t, roughness: 0.85 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(o.grass, { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; grass.receiveShadow = true; scene.add(grass);
  return g;
}

// A toy house: body, gable roof, door, windows that glow a little
export function house(scene, x, z, o) {
  o = Object.assign({ w: 7, h: 5.5, d: 6, color: '#f4d36b', roof: '#c8503b', trim: '#ffffff', door: '#3f7ad8', rot: 0, glow: 0.25 }, o);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = o.rot; scene.add(g);
  add(g, rb(o.w, o.h, o.d, 0.12), mat(o.color), 0, o.h / 2, 0);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-o.w / 2 - 0.5, 0); roofShape.lineTo(0, o.h * 0.55); roofShape.lineTo(o.w / 2 + 0.5, 0); roofShape.lineTo(-o.w / 2 - 0.5, 0);
  const roof = add(g, new THREE.ExtrudeGeometry(roofShape, { depth: o.d + 0.8, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }), mat(o.roof, { roughness: 0.6 }), 0, o.h, -o.d / 2 - 0.4);
  add(g, rb(1.5, 2.6, 0.2, 0.06), mat(o.door), 0, 1.3, o.d / 2 + 0.05);
  add(g, rb(0.18, 0.18, 0.12, 0.05), mat('#f6c84a', { metalness: 0.4, roughness: 0.3 }), 0.5, 1.3, o.d / 2 + 0.18, false);
  const winM = mat('#bfe8ff', { emissive: '#ffe7a8', emissiveIntensity: o.glow, roughness: 0.2 });
  [[-o.w * 0.3, o.h * 0.55], [o.w * 0.3, o.h * 0.55], [-o.w * 0.3, o.h * 0.22], [o.w * 0.3, o.h * 0.22]].forEach(([wx, wy]) => {
    add(g, rb(1.5, 1.4, 0.14, 0.05), mat(o.trim), wx, wy, o.d / 2 + 0.04, false);
    add(g, rb(1.2, 1.1, 0.1, 0.04), winM, wx, wy, o.d / 2 + 0.1, false);
  });
  return g;
}

export function tree(scene, x, z, s, color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); scene.add(g);
  add(g, new THREE.CylinderGeometry(0.28, 0.36, 2.4, 10), mat('#8a5a34'), 0, 1.2, 0);
  const m = mat(color || '#4fb84a', { roughness: 0.8 });
  [[0, 3.2, 0, 1.6], [0.8, 2.6, 0.3, 1.1], [-0.8, 2.7, -0.2, 1.15], [0, 4.1, 0, 1.0]].forEach(([a, b, c, r]) => add(g, new THREE.SphereGeometry(r, 18, 14), m, a, b, c));
  return g;
}

export function lamp(scene, x, z, on) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  add(g, new THREE.CylinderGeometry(0.1, 0.14, 4.2, 10), mat('#2e4a3a', { metalness: 0.3 }), 0, 2.1, 0);
  add(g, new THREE.SphereGeometry(0.42, 18, 14), mat('#fff6cf', { emissive: '#ffe08a', emissiveIntensity: on ? 2.2 : 0.4 }), 0, 4.45, 0, false);
  if (on) { const l = new THREE.PointLight('#ffd98a', 8, 9, 2); l.position.set(0, 4.4, 0); g.add(l); }
  return g;
}

export function streetLights(scene, x0, x1, y, z, seed) { // string of party bulbs
  const r = rng(seed || 7), cols = ['#ff5a5a', '#ffd34a', '#5ad1ff', '#a46bff', '#6bff8f'];
  for (let i = 0; i <= 14; i++) { const u = i / 14; const x = x0 + (x1 - x0) * u; const yy = y - Math.sin(u * Math.PI) * 0.8; add(scene, new THREE.SphereGeometry(0.14, 10, 8), mat(cols[Math.floor(r() * cols.length)], { emissive: cols[i % cols.length], emissiveIntensity: 2.5 }), x, yy, z, false); }
}

// Camera helper: shot = { from:[x,y,z], to:[x,y,z], fov, end:{from,to,fov} } eased by u
export function setCam(camera, shot, u) {
  const e = u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  const f = shot.from, tt = shot.to, f2 = (shot.end && shot.end.from) || f, t2 = (shot.end && shot.end.to) || tt;
  camera.position.set(f[0] + (f2[0] - f[0]) * e, f[1] + (f2[1] - f[1]) * e, f[2] + (f2[2] - f[2]) * e);
  camera.lookAt(tt[0] + (t2[0] - tt[0]) * e, tt[1] + (t2[1] - tt[1]) * e, tt[2] + (t2[2] - tt[2]) * e);
  const fov0 = shot.fov || 40, fov1 = (shot.end && shot.end.fov) || fov0; camera.fov = fov0 + (fov1 - fov0) * e; camera.updateProjectionMatrix();
}

// ---------- Town street: a road receding into the distance with houses, sidewalks, props and a town hall at the end.
const PAL = { walls: ['#f6d7a0', '#a8d8ff', '#ffc2cf', '#c9f2b0', '#ffe08a', '#d7c2ff', '#ffb98a', '#bfeee8'], roofs: ['#d0533c', '#3f6fd8', '#8a4fd1', '#2f8f5a', '#c0392b', '#e07b2a', '#4a4f63'] };
export function voxelClouds(scene, seed, n) {
  const r = rng(seed || 2), m = mat('#ffffff', { roughness: 1, emissive: '#eaf4ff', emissiveIntensity: 0.25, fog: false });
  for (let i = 0; i < (n || 14); i++) {
    const g = new THREE.Group(); const k = 4 + Math.floor(r() * 5);
    for (let j = 0; j < k; j++) { const s = 3 + r() * 3; add(g, new THREE.BoxGeometry(s, s * 0.8, s), m, j * 3 - k * 1.5, r() * 2, r() * 3, false); }
    g.position.set(-120 + r() * 240, 45 + r() * 30, -60 - r() * 140); scene.add(g);
  }
}
export function car(scene, x, z, color, rot) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot || 0; scene.add(g);
  add(g, rb(4.2, 1.4, 8.4, 0.35), mat(color, { roughness: 0.35 }), 0, 1.4, 0);
  add(g, rb(3.6, 1.4, 4.4, 0.35), mat(color, { roughness: 0.35 }), 0, 2.6, -0.4);
  add(g, rb(3.7, 1.0, 4.0, 0.2), mat('#9fd6f5', { roughness: 0.1, metalness: 0.2 }), 0, 2.6, -0.4, false);
  [[-1.9, 2.6], [1.9, 2.6], [-1.9, -2.6], [1.9, -2.6]].forEach(([a, b]) => { const w = add(g, new THREE.CylinderGeometry(0.85, 0.85, 0.7, 18), mat('#222', { roughness: 0.9 }), a, 0.85, b); w.rotation.z = Math.PI / 2; });
  return g;
}
export function bunting(scene, x0, x1, y, z, seed) {
  const r = rng(seed || 5), cols = ['#ff5a5a', '#ffd34a', '#5ab4ff', '#7cdc6a', '#ff8ad6', '#a46bff'];
  const n = Math.round(Math.abs(x1 - x0) / 1.6);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, yy = y - Math.sin(u * Math.PI) * 1.4; const f = add(scene, new THREE.ConeGeometry(0.55, 1.2, 3), mat(cols[i % cols.length], { side: THREE.DoubleSide }), x, yy - 0.6, z, false); f.rotation.z = Math.PI; f.rotation.y = r() * 0.3; }
}
export function townHall(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  add(g, rb(34, 14, 14, 0.2), mat('#f2efe8'), 0, 7, 0);
  add(g, rb(36, 1.2, 15, 0.1), mat('#d8d2c4'), 0, 14.4, 0);
  for (let i = 0; i < 8; i++) add(g, new THREE.CylinderGeometry(0.7, 0.8, 11, 16), mat('#ffffff'), -12.6 + i * 3.6, 5.5, 7.8);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-18, 0); roofShape.lineTo(0, 5); roofShape.lineTo(18, 0); roofShape.lineTo(-18, 0);
  add(g, new THREE.ExtrudeGeometry(roofShape, { depth: 2, bevelEnabled: false }), mat('#e9e4d8'), 0, 15, 7.2);
  add(g, rb(6, 10, 6, 0.1), mat('#f2efe8'), 0, 20, 0);
  const clk = add(g, new THREE.CylinderGeometry(2, 2, 0.4, 32), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.2 }), 0, 21, 3.1, false); clk.rotation.x = Math.PI / 2;
  add(g, new THREE.ConeGeometry(4.6, 6, 4), mat('#3f6fd8'), 0, 28, 0).rotation.y = Math.PI / 4;
  return g;
}
export function hills(scene) {
  const m = mat('#7cc36a', { roughness: 1 }), m2 = mat('#9bd48a', { roughness: 1 });
  [[-140, -230, 70], [-40, -260, 90], [80, -240, 80], [180, -220, 70]].forEach(([x, z, r], i) => { const h = add(scene, new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? m : m2, x, -8, z, false); h.scale.y = 0.45; });
}
// opts: { length, bunting, night, seed }
export function townStreet(scene, o) {
  o = Object.assign({ length: 150, seed: 9, bunting: true }, o);
  const r = rng(o.seed), RW = 16, SW = 6;
  // road + dashes
  add(scene, new THREE.BoxGeometry(RW, 0.2, o.length + 40), mat('#4b4f58', { roughness: 0.95 }), 0, 0.0, -o.length / 2 + 10, false).receiveShadow = true;
  for (let z = 20; z > -o.length; z -= 8) add(scene, new THREE.BoxGeometry(0.5, 0.05, 4), mat('#f4f4f4', { roughness: 0.8 }), 0, 0.13, z, false);
  // sidewalks with curbs
  [-1, 1].forEach((s) => {
    add(scene, new THREE.BoxGeometry(SW, 0.6, o.length + 40), mat('#d9d6cf', { roughness: 0.9 }), s * (RW / 2 + SW / 2), 0.3, -o.length / 2 + 10, false).receiveShadow = true;
    for (let z = 20; z > -o.length; z -= 4) add(scene, new THREE.BoxGeometry(SW, 0.02, 0.12), mat('#bcb8af'), s * (RW / 2 + SW / 2), 0.62, z, false);
  });
  // houses along both sides
  for (let z = 6, i = 0; z > -o.length + 10; z -= 17, i++) {
    [-1, 1].forEach((s) => {
      const w = 13 + r() * 3, h = 9 + r() * 7;
      house(scene, s * (RW / 2 + SW + w / 2 + 1), z, { w, h, d: 12, rot: s > 0 ? -Math.PI / 2 : Math.PI / 2, color: PAL.walls[Math.floor(r() * PAL.walls.length)], roof: PAL.roofs[Math.floor(r() * PAL.roofs.length)], glow: o.night ? 1.4 : 0.15 });
      if (i % 2 === 0) tree(scene, s * (RW / 2 + SW - 1.2), z - 8, 1.6 + r() * 0.4, ['#4fb84a', '#5cc24f', '#3fa84a'][Math.floor(r() * 3)]);
      else lamp(scene, s * (RW / 2 + 1.2), z - 8, !!o.night);
    });
    if (r() < 0.45) car(scene, (r() < 0.5 ? -1 : 1) * (RW / 2 - 2.8), z - 4, ['#e8473c', '#3f6fd8', '#f2c230', '#43b06a', '#ffffff'][Math.floor(r() * 5)], 0);
    if (o.bunting && i % 2 === 1 && z > -60) bunting(scene, -RW / 2 - SW, RW / 2 + SW, 12, z, i);
  }
  townHall(scene, 0, -o.length - 4);
  hills(scene);
}

// One light rig for the whole film; looks switch per shot. center = where the current set's stage is, so shadows follow it.
export const LOOKS = {
  day: { sky: ['#3c9cff', '#cfeeff'], fog: '#cfeeff', hemiSky: '#dff1ff', hemiGround: '#b9a27c', hemi: 1.25, sun: '#fff3dc', sunI: 2.8, sunDir: [40, 70, 30], exposure: 1.05, bloom: 0.35, fill: 0 },
  morning: { sky: ['#7ab8ff', '#ffe9cf'], fog: '#ffe9cf', hemiSky: '#e8f0ff', hemiGround: '#b9a27c', hemi: 1.1, sun: '#ffe2b8', sunI: 2.4, sunDir: [70, 35, 30], exposure: 1.05, bloom: 0.4, fill: 0 },
  sunset: { sky: ['#5b3c9e', '#ff9a5a'], fog: '#ffab72', hemiSky: '#ffd2ad', hemiGround: '#8a6a6a', hemi: 1.3, sun: '#ffb070', sunI: 2.4, sunDir: [60, 40, 20], exposure: 1.1, bloom: 0.55, fill: 0 },
  night: { moon: '#f4f1e0', sky: ['#070b26', '#24306a'], fog: '#1a2250', hemiSky: '#6a7bd8', hemiGround: '#1b1630', hemi: 0.55, sun: '#9fb4ff', sunI: 0.7, sunDir: [-30, 60, 20], exposure: 1.15, bloom: 0.9, fill: 1.0, fillColor: '#ffcf8a', stars: true },
  indoor: { sky: ['#f6efe4', '#f6efe4'], fog: '#f6efe4', hemiSky: '#fff6e8', hemiGround: '#a88a6a', hemi: 1.35, sun: '#fff1da', sunI: 1.6, sunDir: [20, 50, 40], exposure: 1.05, bloom: 0.3, fill: 0.8, fillColor: '#fff2dc' },
  indoor_night: { sky: ['#1a1830', '#1a1830'], fog: '#1a1830', hemiSky: '#ffd9a8', hemiGround: '#3a2a3a', hemi: 0.75, sun: '#ffc98a', sunI: 0.9, sunDir: [10, 40, 30], exposure: 1.1, bloom: 0.7, fill: 1.4, fillColor: '#ffc27a' },
  cave: { sky: ['#0e0c12', '#1a1620'], fog: '#15121a', hemiSky: '#8a7aa8', hemiGround: '#2a2230', hemi: 0.55, sun: '#ffb37a', sunI: 0.5, sunDir: [10, 40, 20], exposure: 1.2, bloom: 0.9, fill: 1.2, fillColor: '#ff9a4a' },
  tunnel: { sky: ['#20232a', '#2a2e36'], fog: '#2a2e36', hemiSky: '#fff2d8', hemiGround: '#4a4a4a', hemi: 0.95, sun: '#fff2d8', sunI: 0.8, sunDir: [0, 50, 20], exposure: 1.1, bloom: 0.6, fill: 0.9, fillColor: '#fff2d0' },
  club: { sky: ['#0a0618', '#140a28'], fog: '#140a28', hemiSky: '#b07aff', hemiGround: '#200a30', hemi: 0.6, sun: '#ff7ad6', sunI: 0.6, sunDir: [10, 40, 30], exposure: 1.15, bloom: 1.0, fill: 1.0, fillColor: '#7a3aff' },
  snow: { sky: ['#6fa6e2', '#eaf2fa'], fog: '#e4edf6', fogNear: 110, fogFar: 520, hemiSky: '#ffffff', hemiGround: '#b8c8da', hemi: 1.3, sun: '#fff6ea', sunI: 2.0, sunDir: [40, 50, 30], exposure: 0.95, bloom: 0.3, fill: 0 },
  desert: { sky: ['#5aa8f0', '#fbe8c0'], fog: '#fbe8c0', hemiSky: '#fff0d0', hemiGround: '#c8a060', hemi: 1.2, sun: '#fff0c8', sunI: 3.0, sunDir: [30, 75, 20], exposure: 1.05, bloom: 0.4, fill: 0 },
  fog: { sky: ['#9aa3ab', '#b8c0c7'], fog: '#b8c0c7', fogNear: 4, fogFar: 78, hemiSky: '#dfe5ea', hemiGround: '#5f646a', hemi: 1.15, sun: '#e8eef2', sunI: 0.7, sunDir: [20, 70, 20], exposure: 1.0, bloom: 0.25, fill: 0 },
  fognight: { sky: ['#222c3c', '#3c485a'], fog: '#364254', fogNear: 4, fogFar: 72, hemiSky: '#a8bad8', hemiGround: '#2a303c', hemi: 1.05, sun: '#b8c8e8', sunI: 0.9, sunDir: [-30, 60, 10], exposure: 1.3, bloom: 0.8, fill: 0.4, fillColor: '#8aa0c8', moon: '#e8eef8' },
  storm: { sky: ['#1f252d', '#3b444f'], fog: '#323a44', fogNear: 25, fogFar: 230, hemiSky: '#9aa8ba', hemiGround: '#1e2228', hemi: 0.65, sun: '#b8c4d4', sunI: 0.5, sunDir: [20, 60, 20], exposure: 1.1, bloom: 0.45, fill: 0.2, fillColor: '#9fb0c8', lightning: true, rain: true },
  redmoon: { sky: ['#1e060c', '#4a1218'], fog: '#3a0e14', fogNear: 30, fogFar: 300, hemiSky: '#e08080', hemiGround: '#2a0c10', hemi: 0.95, sun: '#ff8a74', sunI: 1.1, sunDir: [-40, 50, -30], exposure: 1.25, bloom: 0.9, fill: 0.3, fillColor: '#ff6a5a', stars: true, moon: '#ff4a3a' },
  dark: { sky: ['#0c0e14', '#141822'], fog: '#141822', fogNear: 12, fogFar: 130, hemiSky: '#8a9ac8', hemiGround: '#1a1a22', hemi: 0.75, sun: '#a0b4e0', sunI: 0.55, sunDir: [10, 40, 30], exposure: 1.35, bloom: 0.9, fill: 0.25, fillColor: '#8a9ac8' },
  gloom: { sky: ['#5d6675', '#9aa3ae'], fog: '#9aa3ae', hemiSky: '#c8d0da', hemiGround: '#5a5a5a', hemi: 1.0, sun: '#dfe6ee', sunI: 1.1, sunDir: [20, 70, 20], exposure: 1.0, bloom: 0.2, fill: 0 },
};
export function lightRig(stage) {
  const { scene, renderer, bloom } = stage;
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g2 = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })); scene.add(sky);
  const stars = new THREE.Group(); { const r = rng(77), m = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }); for (let i = 0; i < 260; i++) { const th = r() * Math.PI * 2, ph = 0.08 + r() * 1.2; const s = new THREE.Mesh(new THREE.SphereGeometry(0.6 + r() * 1.2, 6, 4), m); s.position.set(Math.cos(th) * Math.cos(ph) * 560, Math.sin(ph) * 560, Math.sin(th) * Math.cos(ph) * 560); stars.add(s); } const moon = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff7d6', fog: false })); moon.position.set(-200, 260, -420); stars.add(moon); } scene.add(stars);
  scene.fog = new THREE.Fog('#cfeeff', 170, 700);
  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
  const ss = (stage.q && stage.q.shadowSize) || 2048; sun.shadow.mapSize.set(ss, ss); const sc = sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 220; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.PointLight('#ffcf8a', 0, 60, 1.6); scene.add(fill);
  const moonG = new THREE.Group(); scene.add(moonG);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(26, 32, 16), new THREE.MeshBasicMaterial({ color: '#f4f1e0', fog: false })); moon.position.set(-170, 230, -420); moonG.add(moon);
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false, fog: false })); glowS.scale.set(150, 150, 1); moon.add(glowS); moon.visible = false;
  const base = { exposure: 1, hemi: 1, sunI: 1 };
  let cur = '';
  function set(name, center, camPos) {
    const L = LOOKS[name] || LOOKS.day; center = center || [0, 0, 0];
    if (cur !== name) {
      const gr = g2.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, L.sky[0]); gr.addColorStop(1, L.sky[1]); g2.fillStyle = gr; g2.fillRect(0, 0, 4, 256); tex.needsUpdate = true;
      scene.fog.color.set(L.fog); hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemi;
      sun.color.set(L.sun); sun.intensity = L.sunI; renderer.toneMappingExposure = L.exposure; if (bloom) bloom.strength = L.bloom;
      fill.color.set(L.fillColor || '#ffffff'); fill.intensity = (L.fill || 0) * 60; stars.visible = !!L.stars; cur = name;
      scene.fog.near = L.fogNear || 170; scene.fog.far = L.fogFar || 700;
      moon.visible = !!L.moon; if (L.moon) { moon.material.color.set(L.moon); glowS.material.color.set(L.moon); }
      base.exposure = L.exposure; base.hemi = L.hemi; base.sunI = L.sunI;
    }
    sun.position.set(center[0] + L.sunDir[0], center[1] + L.sunDir[1], center[2] + L.sunDir[2]); sun.target.position.set(center[0], center[1], center[2] - 6);
    fill.position.set(center[0], center[1] + 12, center[2] + 8);
    if (camPos) { sky.position.copy(camPos); stars.position.copy(camPos); moonG.position.copy(camPos); }
  }
  return { set, sky, sun, hemi, fill, stars, base, renderer, look: () => LOOKS[cur] || LOOKS.day };
}
