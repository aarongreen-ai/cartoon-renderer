// Renderer, lighting, sky, post-processing and procedural town pieces. Deterministic: no clocks, no Math.random.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const mat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o || {}));
const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r == null ? Math.min(w, h, d) * 0.08 : r);
const add = (parent, geo, m, x, y, z, shadow) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = shadow !== false; o.receiveShadow = true; parent.add(o); return o; };

export function makeStage(canvas, W, H) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.6, 0.86); composer.addPass(bloom);
  const vignette = new ShaderPass({ uniforms: { tDiffuse: { value: null }, amount: { value: 0.32 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); float d=distance(vUv,vec2(0.5)); c.rgb*=1.0-amount*smoothstep(0.35,0.85,d); gl_FragColor=c; }' });
  composer.addPass(vignette);
  composer.addPass(new OutputPass());
  return { renderer, scene, camera, composer, bloom, vignette };
}

export function daylight(scene, o) {
  o = Object.assign({ sky: ['#4aa3ff', '#bfe6ff'], sun: '#fff3dc', sunI: 2.6, hemi: 1.1, night: false }, o);
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, o.sky[0]); gr.addColorStop(1, o.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const skyM = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), skyM); scene.add(sky);
  scene.fog = new THREE.Fog(o.sky[1], 40, 150);
  const hemi = new THREE.HemisphereLight(o.night ? '#6a7bd8' : '#dff1ff', o.night ? '#1b1630' : '#b9a27c', o.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun, o.sunI); sun.position.set(18, 30, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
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
  const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat('#ffffff', { map: t, roughness: 0.85 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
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
