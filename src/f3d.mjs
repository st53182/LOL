// Туманный Компас — бой в 3D: поле, фигурки героев и врага, свет фонаря, туман, удары и щиты.
// Только отрисовка: логика боя, карты и зоны прежние, сцена лишь проигрывает события боя (f.fx).
// Два вида: фигурки-портреты на подставках (mode 'fig') и объёмные модели героев и врагов (mode 'model', src/f3d-models.mjs).
// Собирается в public/js/f3d.bundle.js командой «npm run build3d». Связка с игрой — public/js/fight3d.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, PointLight,
  Group, Mesh, Points, Sprite, SpriteMaterial, PlaneGeometry, CircleGeometry, CylinderGeometry,
  DodecahedronGeometry, OctahedronGeometry, ConeGeometry, RingGeometry, IcosahedronGeometry, BoxGeometry,
  TorusGeometry, BufferGeometry, BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, MeshDepthMaterial,
  ShaderMaterial, CanvasTexture, SRGBColorSpace, RepeatWrapping, RGBADepthPacking, PCFShadowMap,
  ACESFilmicToneMapping, AdditiveBlending, NormalBlending, Vector3, Vector2, Raycaster, LineSegments, LineBasicMaterial
} from 'three';
import { buildHero, buildFoe } from './f3d-models.mjs';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BatchedRenderer, ParticleSystem, RenderMode, ConstantValue, IntervalValue, ConstantColor, Gradient, ColorOverLife, SizeOverLife, PiecewiseBezier, Bezier, ApplyForce, Noise, SphereEmitter, CircleEmitter, RotationOverLife, Vector3 as QV3, Vector4 as QV4 } from 'three.quarks';

const now = () => performance.now();
const lerp = (a, b, k) => a + (b - a) * k;
const eo = k => 1 - Math.pow(1 - k, 3);
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const eback = k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function rng(seed) { let a = 7; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const srgb = c => new Color(c).convertLinearToSRGB();

// земли: небо, туман, земля, свет, дальние гряды
const LAND = {
  valley: { sky: ['#0a1215', '#1e2e31', '#34433d'], fog: '#25332f', g: ['#28311f', '#38412b', '#1a2117'], hs: '#9db4ad', hg: '#2c2a1c', moon: '#bcd2e4', ridge: ['#1b2724', '#22302c'] },
  desert: { sky: ['#160f0b', '#46301f', '#87603c'], fog: '#5c4430', g: ['#7e603a', '#957245', '#5f4629'], hs: '#f0d0a0', hg: '#5a4026', moon: '#ffe2b8', ridge: ['#3b2a1b', '#4c3725'] },
  isles: { sky: ['#071016', '#172b33', '#2f4a53'], fog: '#203338', g: ['#2c3230', '#3b4341', '#1c2220'], hs: '#a4c6ce', hg: '#1c282a', moon: '#cbe6f2', ridge: ['#13222a', '#1a2c33'] },
  under: { sky: ['#040506', '#0c1012', '#171b1d'], fog: '#0d1113', g: ['#25211d', '#322c26', '#171412'], hs: '#7a8794', hg: '#1a1410', moon: '#93b6ff', ridge: ['#0b0d0e', '#121517'] }
};
const ZC = { atk: '#ff6b4a', def: '#3ad0c0', skl: '#f2c14e' };
// места героев (x, z) в зависимости от размера отряда; враг стоит напротив
const SLOTS = { 1: [[-1.3, 1.5]], 2: [[-1.75, 1.75], [-.85, 1.15]], 3: [[-2.0, 1.9], [-1.1, 1.4], [-.3, .9]], 4: [[-2.2, 1.95], [-1.35, 1.55], [-.5, 1.1], [-1.6, .45]] };
// у объёмных моделей отряд стоит уступом к врагу, чтобы никто не прятался за спиной товарища
const MSLOTS = { 1: SLOTS[1], 2: [[-1.85, 1.65], [-.95, 1.05]], 3: [[-2.2, 1.85], [-1.35, 1.3], [-.5, .75]], 4: [[-2.55, 2.0], [-1.8, 1.5], [-1.05, 1.0], [-.3, .5]] };
const FOE = new Vector3(1.45, 0, -1.5);
// подручные врага стоят по бокам от него, чуть ближе к героям
const ASLOTS = [[-.05, -.45], [3.0, -.6], [-.75, -1.45]];
const UP = new Vector3(0, 1, 0);

const S = { on: false, raf: 0, figs: {}, els: {}, crys: [], tw: [], land: null, fkey: null, seq: -1, played: null, shake: 0, busy: 0, W: 1, H: 1, last: 0 };
const V = new Vector3(), V2 = new Vector3(), GRAY = new Color(.22, .22, .22), TC = new Color();

/* ---------- холсты и текстуры ---------- */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ctex(c, rep) { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rep, rep); } return t; }
// текстуры частиц: язык пламени, клуб дыма, искра-звёздочка (рисуются один раз на холсте)
function flameTex() {
  const c = cnv(64, 96), x = c.getContext('2d');
  for (let i = 0; i < 7; i++) { const cy = 70 - i * 8, r = 26 - i * 3, g = x.createRadialGradient(32 + (Math.random() - .5) * 6, cy, 0, 32, cy, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 96); }
  const t = new CanvasTexture(c); return t;
}
function smokeTex() {
  const c = cnv(64, 64), x = c.getContext('2d'); const R = rng('smoke');
  for (let i = 0; i < 14; i++) { const px = 16 + R() * 32, py = 16 + R() * 32, r = 8 + R() * 14, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  return new CanvasTexture(c);
}
function starTex() {
  const c = cnv(64, 64), x = c.getContext('2d'); x.translate(32, 32);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64);
  for (const [w, l] of [[3, 31], [2, 20]]) for (let k = 0; k < (l > 25 ? 2 : 2); k++) { x.save(); x.rotate(k * Math.PI / 2 + (l > 25 ? 0 : Math.PI / 4)); const lg = x.createLinearGradient(-l, 0, l, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = lg; x.fillRect(-l, -w / 2, l * 2, w); x.restore(); }
  return new CanvasTexture(c);
}
let SOFT = null;
function soft() {
  if (SOFT) return SOFT; const c = cnv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (SOFT = new CanvasTexture(c));
}
function wispTex(R) {
  const c = cnv(256, 128), x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const px = 40 + R() * 176, py = 40 + R() * 48, r = 18 + R() * 34, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); }
  return new CanvasTexture(c);
}
function groundTex(L, R) {
  const N = 512, c = cnv(N, N), x = c.getContext('2d'); x.fillStyle = L.g[0]; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 700; i++) {
    const px = R() * N, py = R() * N, r = 2 + R() * 24; x.globalAlpha = .05 + R() * .14; x.fillStyle = R() < .5 ? L.g[1] : L.g[2];
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (px + dx < -r || px + dx > N + r || py + dy < -r || py + dy > N + r) continue; x.beginPath(); x.arc(px + dx, py + dy, r, 0, 7); x.fill(); }
  }
  // травинки и камешки
  x.globalAlpha = .35; for (let i = 0; i < 500; i++) { x.fillStyle = R() < .5 ? L.g[1] : L.g[2]; x.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 3); }
  x.globalAlpha = 1; return ctex(c, 10);
}
function patchTex() {
  const c = cnv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(10,8,6,.55)'); g.addColorStop(.7, 'rgba(10,8,6,.25)'); g.addColorStop(1, 'rgba(10,8,6,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return ctex(c);
}
function skyTex(L) {
  const c = cnv(8, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, L.sky[0]); g.addColorStop(.62, L.sky[1]); g.addColorStop(1, L.sky[2]); x.fillStyle = g; x.fillRect(0, 0, 8, 256); return ctex(c);
}
function ridgeTex(col, R, land, top) {
  const c = cnv(1024, 256), x = c.getContext('2d'); x.fillStyle = col; x.beginPath(); x.moveTo(0, 256);
  let y = 130 + R() * 50; const pts = [];
  for (let i = 0; i <= 1024; i += 12) { y += (R() - .5) * (land === 'desert' ? 10 : 26); y = Math.max(60, Math.min(220, y)); pts.push([i, y]); x.lineTo(i, y); }
  x.lineTo(1024, 256); x.fill();
  // ели по гребню в долине, мачты и скалы на островах
  if (land === 'valley' || land === 'isles') for (const [px, py] of pts) if (R() < (land === 'valley' ? .55 : .08)) { const h = 14 + R() * 30, w = h * .35; x.beginPath(); x.moveTo(px - w, py + 4); x.lineTo(px, py - h); x.lineTo(px + w, py + 4); x.fill(); }
  if (top) { x.beginPath(); x.moveTo(0, 0); let t = 30; for (let i = 0; i <= 1024; i += 10) { t += (R() - .5) * 20; t = Math.max(8, Math.min(70, t)); x.lineTo(i, R() < .12 ? t + 30 + R() * 40 : t); } x.lineTo(1024, 0); x.fill(); }
  return ctex(c);
}
const RR = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
function drawCard(c, img, frame, pos) {
  const x = c.getContext('2d'), W = c.width, H = c.height, b = 11, r = 24; x.clearRect(0, 0, W, H);
  RR(x, 0, 0, W, H, r); x.fillStyle = frame; x.fill();
  x.save(); RR(x, b, b, W - 2 * b, H - 2 * b, r - 7); x.clip(); x.fillStyle = '#0c1317'; x.fillRect(0, 0, W, H);
  if (img && img.naturalWidth) {
    const aw = W - 2 * b, ah = H - 2 * b, s = Math.max(aw / img.naturalWidth, ah / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    x.drawImage(img, b + (aw - dw) / 2, b + (ah - dh) * pos, dw, dh);
  } else { x.fillStyle = '#1b262b'; x.beginPath(); x.arc(W / 2, H * .36, W * .17, 0, 7); x.fill(); x.fillRect(W * .26, H * .55, W * .48, H * .4); }
  const g = x.createLinearGradient(0, H * .6, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.restore(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 2; RR(x, b - 4, b - 4, W - 2 * b + 8, H - 2 * b + 8, r - 5); x.stroke();
}
function maskTex(W, H) { const c = cnv(W, H), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); RR(x, 0, 0, W, H, 24); x.fillStyle = '#fff'; x.fill(); return new CanvasTexture(c); }

/* ---------- частицы: искры (свечение) и пыль/пепел (обычные) ---------- */
const PVS = 'attribute vec4 rgba;attribute float size;varying vec4 vC;uniform float k;void main(){vC=rgba;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*k/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}';
const PFS = 'uniform sampler2D map;varying vec4 vC;void main(){float a=texture2D(map,gl_PointCoord).a*vC.a;if(a<.01)discard;gl_FragColor=vec4(vC.rgb,a);}';
class PS {
  constructor(n, blend, map, hdr) {
    this.hdr = hdr || 1;
    this.n = n; this.i = 0; this.p = []; for (let k = 0; k < n; k++) this.p.push({ l: 0 });
    this.pos = new Float32Array(n * 3).fill(-99); this.col = new Float32Array(n * 4); this.sz = new Float32Array(n);
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('rgba', new BufferAttribute(this.col, 4)); g.setAttribute('size', new BufferAttribute(this.sz, 1));
    this.m = new ShaderMaterial({ uniforms: { map: { value: map || soft() }, k: { value: 300 } }, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: blend });
    this.o = new Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5; this.live = 0;
  }
  emit(at, c, cnt, o = {}) {
    const C = srgb(c).multiplyScalar(o.hdr || this.hdr), q = S.reduce ? Math.ceil(cnt / 3) : cnt;
    for (let j = 0; j < q; j++) {
      const P = this.p[this.i]; this.i = (this.i + 1) % this.n;
      const a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = (o.sp == null ? 2 : o.sp) * (.35 + Math.random() * .65), R = o.r || .12;
      P.x = at.x + (Math.random() - .5) * R; P.y = at.y + (Math.random() - .5) * R; P.z = at.z + (Math.random() - .5) * R;
      P.vx = Math.cos(a) * r * s; P.vy = u * s * (o.flat ? .25 : 1) + (o.up || 0); P.vz = Math.sin(a) * r * s;
      P.g = o.g == null ? -4 : o.g; P.L = P.l = (o.life || .8) * (.6 + Math.random() * .6); P.c = C; P.s = (o.size || .1) * (.6 + Math.random() * .8); P.d = o.drag == null ? 1.6 : o.drag; P.a = o.a || 1; P.gr = o.grow || 0;
    }
    this.live = 1.5;
  }
  update(dt) {
    if (this.live <= 0) return; let any = false;
    for (let k = 0; k < this.n; k++) {
      const P = this.p[k]; if (P.l <= 0) { if (this.sz[k]) { this.sz[k] = 0; this.col[k * 4 + 3] = 0; any = true; } continue; }
      any = true; P.l -= dt; const dr = Math.exp(-P.d * dt); P.vx *= dr; P.vz *= dr; P.vy = P.vy * dr + P.g * dt;
      P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt; if (P.y < .03) { P.y = .03; P.vy *= -.25; P.vx *= .6; P.vz *= .6; }
      const f = Math.max(0, P.l / P.L); this.pos[k * 3] = P.x; this.pos[k * 3 + 1] = P.y; this.pos[k * 3 + 2] = P.z;
      this.col[k * 4] = P.c.r; this.col[k * 4 + 1] = P.c.g; this.col[k * 4 + 2] = P.c.b; this.col[k * 4 + 3] = Math.min(1, f * 1.6) * P.a; this.sz[k] = P.s * (1 + P.gr * (1 - f));
    }
    const a = this.o.geometry.attributes; a.position.needsUpdate = a.rgba.needsUpdate = a.size.needsUpdate = true;
    if (!any) this.live -= dt;
  }
}

/* ---------- эффекты на three.quarks: пламя, дым, искры-росчерки, метель, магия ---------- */
const VM = {}, VT = {};
function vtex(k) { return VT[k] || (VT[k] = k === 'flame' ? flameTex() : k === 'smoke' ? smokeTex() : k === 'star' ? starTex() : soft()); }
function vmat(k, add) { const key = k + (add ? '+' : ''); return VM[key] || (VM[key] = new MeshBasicMaterial({ map: vtex(k), transparent: true, depthWrite: false, blending: add ? AdditiveBlending : NormalBlending })); }
const qcol = h => { const c = new Color(h); return new QV3(c.r, c.g, c.b); };
const grad = (cs, as) => new Gradient(cs.map(([h, t]) => [qcol(h), t]), as);
const curve = (a, b, c, d) => new PiecewiseBezier([[new Bezier(a, b, c, d), 0]]);
// один выброс частиц: o.at — где, o.n — сколько разом (или o.rate в секунду в течение o.dur)
function vfx(o) {
  if (!S.vfx) return null; const k = S.reduce ? .35 : S.lite ? .5 : 1, n = Math.max(1, Math.round((o.n || 0) * k));
  const ps = new ParticleSystem({
    duration: o.dur || .2, looping: false, autoDestroy: true, worldSpace: true,
    startLife: new IntervalValue(o.life[0], o.life[1]), startSpeed: new IntervalValue(o.speed[0], o.speed[1]),
    startSize: new IntervalValue(o.size[0], o.size[1]), startRotation: new IntervalValue(0, 6.28), startColor: new ConstantColor(new QV4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(o.rate ? o.rate * k : 0),
    emissionBursts: o.rate ? [] : [{ time: 0, count: new ConstantValue(n), cycle: 1, interval: .01, probability: 1 }],
    shape: o.shape || new SphereEmitter({ radius: o.r || .2, thickness: 1 }),
    material: vmat(o.tex || 'soft', o.add !== false), renderMode: o.mode || RenderMode.BillBoard, speedFactor: o.stretch || 0, renderOrder: 6
  });
  ps.addBehavior(new ColorOverLife(o.col)); ps.addBehavior(new SizeOverLife(o.sz || curve(1, .9, .6, 0)));
  if (o.force) ps.addBehavior(new ApplyForce(new QV3(0, 1, 0), new ConstantValue(o.force)));
  if (o.noise) ps.addBehavior(new Noise(new ConstantValue(o.nf || 1.2), new ConstantValue(o.noise)));
  if (o.spin) ps.addBehavior(new RotationOverLife(new IntervalValue(-o.spin, o.spin)));
  ps.emitter.position.copy(o.at); if (o.scale) ps.emitter.scale.set(o.scale[0], o.scale[1], o.scale[2]); if (o.rotX) ps.emitter.rotation.x = o.rotX;
  S.scene.add(ps.emitter); S.vfx.addSystem(ps); return ps;
}
const FX = {
  fire: (at, k = 1) => vfx({ at, n: 26 * k, life: [.35, .75], speed: [.4, 1.8 * k], size: [.35 * k, .75 * k], r: .25 * k, tex: 'flame', col: grad([['#ffe2a0', 0], ['#ff9a30', .18], ['#ff4a10', .55], ['#6a0e02', 1]], [[.9, 0], [.85, .45], [0, 1]]), sz: curve(.6, 1, .8, 0), force: 2.4, noise: .8, spin: 1.5 }),
  smoke: (at, k = 1, c = '#2a2018', a = .7) => vfx({ at, n: 10 * k, life: [1.2, 2.2], speed: [.15, .7], size: [.6 * k, 1.1 * k], r: .3 * k, tex: 'smoke', add: false, col: grad([[c, 0], [c, 1]], [[0, 0], [a, .15], [0, 1]]), sz: curve(.5, .8, 1, 1.4), force: .5, noise: .3, spin: .6 }),
  sparks: (at, c, k = 1) => vfx({ at, n: 22 * k, life: [.25, .6], speed: [2.5, 6 * k], size: [.05, .09], r: .1, mode: RenderMode.StretchedBillBoard, stretch: .07, col: grad([['#ffffff', 0], [c, .3], [c, 1]], [[1, 0], [0, 1]]), sz: curve(1, 1, .8, 0), force: -7 }),
  glint: (at, c, k = 1) => vfx({ at, n: 2 * k, life: [.2, .35], speed: [0, .1], size: [.7 * k, 1.1 * k], r: .05, tex: 'star', col: grad([['#ffffff', 0], [c, 1]], [[1, 0], [0, 1]]), sz: curve(.4, 1, 1, .2) }),
  magic: (at, c, k = 1) => vfx({ at, n: 18 * k, life: [.6, 1.1], speed: [.4, 1.4], size: [.1, .2], r: .35, tex: 'star', col: grad([['#ffffff', 0], [c, .4], [c, 1]], [[1, 0], [0, 1]]), noise: 2.2, nf: 2, force: .6 }),
  heal: (at, c) => vfx({ at, n: 16, life: [.8, 1.4], speed: [.2, .6], size: [.12, .24], r: .45, tex: 'star', col: grad([['#ffffff', 0], [c, .5], [c, 1]], [[0, 0], [1, .2], [0, 1]]), force: 1.6, noise: .6 }),
  ring: (at, c) => vfx({ at, n: 46, life: [.35, .6], speed: [3, 4.5], size: [.06, .1], shape: new CircleEmitter({ radius: .35, thickness: .1 }), rotX: -Math.PI / 2, mode: RenderMode.StretchedBillBoard, stretch: .08, col: grad([['#ffffff', 0], [c, .3], [c, 1]], [[1, 0], [0, 1]]) }),
  shards: (at, c) => vfx({ at, n: 22, life: [.35, .7], speed: [2, 4.5], size: [.06, .1], r: .2, mode: RenderMode.StretchedBillBoard, stretch: .09, col: grad([['#ffffff', 0], [c, 1]], [[1, 0], [0, 1]]), force: -6 }),
  snow: (at, dur) => vfx({ at, rate: 130, dur, life: [1.2, 1.8], speed: [.05, .2], size: [.07, .14], r: 2, tex: 'star', col: grad([['#ffffff', 0], ['#bfe8ff', 1]], [[0, 0], [1, .15], [0, 1]]), force: -1.4, noise: 1.2, nf: .8 })
};
// огненная стена: ряд очагов пламени поперёк пути едет от заклинателя через врагов
function fireWall(from, to, side, dur) {
  if (!S.vfx) return; const N = S.reduce ? 3 : 7, list = [];
  const FL = grad([['#ffe2a0', 0], ['#ff9a30', .18], ['#ff4a10', .55], ['#6a0e02', 1]], [[.9, 0], [.85, .45], [0, 1]]), SM = grad([['#2a1a12', 0], ['#2a1a12', 1]], [[0, 0], [.5, .2], [0, 1]]);
  for (let i = 0; i < N; i++) {
    const w = (i / (N - 1) - .5) * 4.2;
    list.push([w, vfx({ at: from, rate: 38, dur: dur / 1000, life: [.35, .7], speed: [.1, .6], size: [.45, .85], r: .3, tex: 'flame', col: FL, sz: curve(.6, 1, .8, 0), force: 2.6, noise: .7, spin: 1.2 })]);
    if (i % 2) list.push([w, vfx({ at: from, rate: 7, dur: dur / 1000, life: [1.2, 2], speed: [.1, .4], size: [.8, 1.3], r: .3, tex: 'smoke', add: false, col: SM, sz: curve(.5, .8, 1, 1.4), force: .8, noise: .3, spin: .5 })]);
  }
  tw(dur, k => { const P = V.copy(from).lerp(to, eio(k)); for (const [w, ps] of list) if (ps) ps.emitter.position.set(P.x + side.x * w, .45, P.z + side.z * w); });
}
/* ---------- твины ---------- */
function tw(dur, fn, done, delay) { const t = { s: now() + (delay || 0), dur: S.reduce ? Math.min(dur, 120) : dur, fn, done }; S.tw.push(t); return t; }
function stepTw(t) {
  for (let i = S.tw.length - 1; i >= 0; i--) {
    const w = S.tw[i]; if (!w || t < w.s) continue; const k = Math.min(1, (t - w.s) / w.dur);
    try { w.fn(k); } catch (e) { }
    if (k >= 1) { S.tw.splice(i, 1); if (w.done) try { w.done(); } catch (e) { } }
  }
}

/* ---------- сцена ---------- */
function init() {
  const cv = document.createElement('canvas'); cv.className = 'f3c'; cv.setAttribute('aria-hidden', 'true');
  const r = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
  r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const sc = new Scene(), cam = new PerspectiveCamera(36, 1, .1, 90);
  S.r = r; S.cv = cv; S.scene = sc; S.cam = cam;
  S.hemi = new HemisphereLight('#9db4ad', '#2c2a1c', 1.25); sc.add(S.hemi);
  const moon = new DirectionalLight('#bcd2e4', 2.1); moon.position.set(-3.5, 8, -2.5); moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: .5, far: 30 }); moon.shadow.bias = -.0008; moon.shadow.normalBias = .02;
  sc.add(moon, moon.target); S.moon = moon;
  S.lamp = new PointLight('#ffa65a', 9, 7, 1.3); S.lamp.position.set(-1.9, 1.7, 1.3); sc.add(S.lamp);
  // мягкий свет со стороны зрителя: у объёмных моделей видно лица и одежду (у фигурок-портретов выключен)
  S.fill = new DirectionalLight('#ffe6c8', 0); S.fill.position.set(1.5, 3.5, 7); sc.add(S.fill, S.fill.target);
  S.flamp = new PointLight('#ff5a3c', 6, 6, 1.3); S.flamp.position.set(FOE.x + .4, 2.4, FOE.z - 1.3); sc.add(S.flamp);
  S.spark = new PS(520, AdditiveBlending, null, 1.5); S.dust = new PS(260, NormalBlending); sc.add(S.spark.o, S.dust.o);
  S.fire = new PS(420, AdditiveBlending, flameTex(), 1.25); S.smoke = new PS(180, NormalBlending, smokeTex()); S.star = new PS(240, AdditiveBlending, starTex(), 1.9);
  sc.add(S.fire.o, S.smoke.o, S.star.o); S.ps = [S.spark, S.dust, S.fire, S.smoke, S.star];
  try { S.vfx = new BatchedRenderer(); sc.add(S.vfx); } catch (e) { S.vfx = null; }
  // свечение ярких эффектов (bloom); на слабом телефоне само выключится
  try { S.comp = new EffectComposer(r); S.comp.addPass(new RenderPass(sc, cam)); S.bloom = new UnrealBloomPass(new Vector2(256, 256), .55, .45, .86); S.comp.addPass(S.bloom); S.comp.addPass(new OutputPass()); } catch (e) { S.comp = null; }
  S.fight = new Group(); sc.add(S.fight);
  // касание фигурки = касание её таблички (прикрыть товарища, выбрать себя целью)
  let down = null; cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return; down = null;
    const b = cv.getBoundingClientRect(), ray = new Raycaster(); ray.setFromCamera(new Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), cam);
    const hit = ray.intersectObjects(Object.values(S.figs).map(F => F.front), false)[0]; if (!hit) return;
    const F = Object.values(S.figs).find(x => x.front === hit.object), el = F && S.bf && S.bf.querySelector('#u-' + F.id + '[data-a]'); if (el) el.click();
  });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; window.F3D.failed = true; if (window.F3D.onfail) window.F3D.onfail(); });
  S.ro = new ResizeObserver(() => size()); S.on = true;
}
function size() {
  if (!S.bf) return; const W = Math.max(1, S.bf.clientWidth), H = Math.max(1, S.bf.clientHeight);
  if (W === S.W && H === S.H) return; S.W = W; S.H = H; S.r.setSize(W, H, false); S.cam.aspect = W / H; S.cam.updateProjectionMatrix();
  const k = H * S.r.getPixelRatio() * .5 / Math.tan(S.cam.fov * Math.PI / 360); for (const P of S.ps) P.m.uniforms.k.value = k; if (S.comp) { S.comp.setPixelRatio(S.r.getPixelRatio()); S.comp.setSize(W, H); }
  frame();
}
// кадр: камера сама отходит и сдвигается, пока все фигурки и кристаллы не встанут между верхней строкой и зонами
const DIR = new Vector3(0, .4, 1).normalize();
function frame() {
  const cam = S.cam, tgt = new Vector3(-.1, .7, 0); let d = 9;
  const pts = [];
  for (const id in S.figs) { const F = S.figs[id], hw = F.o.w * .56, x = F.home.x, z = F.home.z, h = F.o.h + .14; pts.push([x - hw, 0, z + .3], [x + hw, 0, z + .3], [x - hw, h, z], [x + hw, h, z]); }
  for (const c of S.crys) pts.push([c.home.x - .2, c.home.y + .32, c.home.z], [c.home.x + .2, c.home.y - .32, c.home.z]);
  if (!pts.length) pts.push([-2.4, 0, 2], [-2.4, 1.3, 2], [2.4, 2.2, -1.5], [2.4, 0, -1.5]);
  const uw = S.bf && S.bf.querySelector('.ulw'), top = 46 + 36 + (uw ? uw.offsetHeight : 0), bot = Math.max(top + 90, S.H - (S.zH || 96) - 4);
  const sx0 = -1 + 16 / S.W, sx1 = 1 - 16 / S.W, sy1 = 1 - 2 * top / S.H, sy0 = 1 - 2 * bot / S.H;
  const R = new Vector3(), U = new Vector3();
  for (let it = 0; it < 10; it++) {
    cam.position.copy(tgt).addScaledVector(DIR, d); cam.lookAt(tgt); cam.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { V.set(p[0], p[1], p[2]).project(cam); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
    const hh = Math.tan(cam.fov * Math.PI / 360) * d, hwd = hh * cam.aspect;
    R.set(1, 0, 0).applyQuaternion(cam.quaternion); U.set(0, 1, 0).applyQuaternion(cam.quaternion);
    tgt.addScaledVector(R, ((x0 + x1) / 2 - (sx0 + sx1) / 2) * hwd * .9).addScaledVector(U, ((y0 + y1) / 2 - (sy0 + sy1) / 2) * hh * .9);
    d = Math.max(4.5, Math.min(22, d * Math.max((x1 - x0) / (sx1 - sx0), (y1 - y0) / (sy1 - sy0)) * 1.02));
  }
  S.camTgt = tgt; S.camPos = tgt.clone().addScaledVector(DIR, d);
}
function disposeTree(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
    for (const m of ms) { for (const key of ['map', 'alphaMap']) if (m[key] && m[key] !== SOFT) m[key].dispose(); m.dispose(); }
    if (n.customDepthMaterial) n.customDepthMaterial.dispose();
  });
}

/* ---------- погода боя: туман гуще, ночь темнее, в грозу вспыхивают молнии ---------- */
// погода боя: у каждой свой слой поверх сцены — клубы тумана у земли, дождь, марево с пылью, светлячки ночью
function weather(w) {
  if (S.field === w && S.wland === S.land) return; S.field = w; S.wland = S.land;
  const L = S.L || LAND.valley;
  if (S.wx) { S.scene.remove(S.wx); disposeTree(S.wx); } S.wx = null; S.rain = null; S.mist = null;
  S.hemiBase = { night: .6, heat: 1.45, storm: .95, fog: 1.1 }[w] || 1.25; S.hemi.intensity = S.hemiBase;
  S.moon.intensity = w === 'night' ? 1.1 : w === 'storm' ? 1.4 : 2.1;
  S.scene.fog = new Fog(w === 'heat' ? '#7a5a36' : w === 'storm' ? '#283034' : L.fog, w === 'fog' ? 9 : w === 'storm' ? 8 : 10, w === 'fog' ? 30 : w === 'storm' ? 30 : 36);
  S.hemi.color.set(w === 'heat' ? '#ffd2a0' : L.hs);
  const g = new Group(); S.wx = g;
  if (w === 'fog') {
    const wt = wispTex(rng('fogwx')), R = rng('fog2'), c = L.fog === '#0d1113' ? '#36414a' : '#b9c6c4'; S.mist = [];
    for (let i = 0; i < (S.reduce ? 10 : 22); i++) {
      const sp = new Sprite(new SpriteMaterial({ map: wt, color: c, transparent: true, opacity: 0, depthWrite: false, fog: false })), wd = 4 + R() * 4.5, z = -4.5 + R() * 7;
      sp.scale.set(wd, wd * .34, 1); sp.position.set(-8 + R() * 17, .12 + R() * .65, z); sp.userData = { v: (.08 + R() * .18) * (R() < .5 ? -1 : 1), o: z > 1.2 ? .07 : .12 + R() * .1, ph: R() * 6 }; sp.renderOrder = 7; g.add(sp); S.mist.push(sp);
    }
  }
  if (w === 'storm') {
    const N = S.reduce ? 120 : 420, pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const x = -9 + Math.random() * 19, y = Math.random() * 9, z = -6 + Math.random() * 10; pos.set([x, y, z, x - .06, y - .45, z], i * 6); }
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3));
    S.rain = new LineSegments(geo, new LineBasicMaterial({ color: '#b8c8d8', transparent: true, opacity: .32, depthWrite: false })); S.rain.frustumCulled = false; g.add(S.rain);
  }
  S.scene.add(g);
}
function weatherTick(s, dt) {
  if (S.mist) for (const sp of S.mist) { const u = sp.userData; sp.position.x += u.v * dt; if (sp.position.x > 9.5) sp.position.x = -9.5; if (sp.position.x < -9.5) sp.position.x = 9.5; sp.material.opacity = lerp(sp.material.opacity, u.o * (.75 + .25 * Math.sin(s * .5 + u.ph)), Math.min(1, dt * 1.2)); sp.material.rotation = Math.sin(s * .1 + u.ph) * .15; }
  if (S.rain) {
    const a = S.rain.geometry.attributes.position, P = a.array, n = P.length / 6, dy = 15 * dt, dx = 2 * dt;
    for (let i = 0; i < n; i++) { const o = i * 6; P[o + 1] -= dy; P[o + 4] -= dy; P[o] -= dx; P[o + 3] -= dx;
      if (P[o + 4] < 0) { if (Math.random() < .12) S.dust.emit(V.set(P[o + 3], .05, P[o + 5]), '#c8d8e8', 1, { sp: .6, g: -3, life: .25, size: .06, a: .5 }); const x = -9 + Math.random() * 19, z = -6 + Math.random() * 10, y = 8 + Math.random() * 2; P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = x - .06; P[o + 4] = y - .45; P[o + 5] = z; } }
    a.needsUpdate = true;
  }
  if (S.reduce) return;
  if (S.field === 'storm' && Math.random() < dt / 5) skyBolt();
  if (S.field === 'heat' && Math.random() < dt * 6) S.dust.emit(V.set(-7 + Math.random() * 15, .1 + Math.random() * .5, -4 + Math.random() * 7), '#d9b080', 1, { sp: .25, up: .25, g: .04, drag: .3, life: 3, size: .07, a: .45 });
  if (S.field === 'night' && Math.random() < dt * 1.5) S.star.emit(V.set(-6 + Math.random() * 12, .3 + Math.random() * 1.4, -3 + Math.random() * 5), '#d8ff8a', 1, { sp: .25, g: .02, drag: .2, life: 3.2, size: .09, hdr: 1.3 });
}
function skyBolt() {
  const x = (Math.random() - .5) * 14, z = -8 - Math.random() * 6, a = new Vector3(x, 9, z), b = new Vector3(x + (Math.random() - .5) * 2, 0, z + 1);
  bolt(a, b, '#dfe8ff', 260); S.hemi.intensity = 3; tw(350, k => { S.hemi.intensity = lerp(3, S.hemiBase || 1.25, k); });
}
/* ---------- окружение земли ---------- */
const flat = (c, o) => new MeshStandardMaterial({ color: c, roughness: .92, metalness: .02, flatShading: true, ...(o || {}) });
function buildEnv(land) {
  if (S.env) { S.scene.remove(S.env); disposeTree(S.env); if (S.scene.background) S.scene.background.dispose(); }
  const L = LAND[land] || LAND.valley, R = rng('land:' + land), g = new Group(); S.env = g; S.land = land; S.L = L;
  S.scene.background = skyTex(L); S.scene.fog = new Fog(L.fog, 10, 36);
  S.hemi.color.set(L.hs); S.hemi.groundColor.set(L.hg); S.moon.color.set(L.moon);
  const ground = new Mesh(new PlaneGeometry(70, 70), new MeshStandardMaterial({ map: groundTex(L, R), roughness: .96, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const patch = new Mesh(new CircleGeometry(4.6, 40), new MeshBasicMaterial({ map: patchTex(), transparent: true, depthWrite: false }));
  patch.rotation.x = -Math.PI / 2; patch.scale.set(1.25, .72, 1); patch.position.set(0, .01, .2); g.add(patch);
  if (land === 'isles') { const w = new Mesh(new PlaneGeometry(70, 40), new MeshStandardMaterial({ color: '#0d2229', roughness: .12, metalness: .55 })); w.rotation.x = -Math.PI / 2; w.position.set(0, .04, -20); g.add(w); }
  // круг из камней вокруг поля, как на игровой доске
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + R() * .1, x = Math.cos(a) * 5.3, z = Math.sin(a) * 3.1 + .1; if (z > 2.2) continue;
    const s = .1 + R() * .14, m = new Mesh(new DodecahedronGeometry(s, 0), flat(land === 'desert' ? '#8a6c48' : '#4a4d47')); m.position.set(x, s * .5, z); m.rotation.set(R() * 3, R() * 3, R() * 3); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  const spot = () => { for (let n = 0; n < 40; n++) { const a = R() * Math.PI * 2, d = 6 + R() * 9, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d - 3; if (z < 2.5) return [x, z]; } return [8, -8]; };
  const rock = (x, z, s, c) => { const m = new Mesh(new DodecahedronGeometry(s, 0), flat(c)); m.scale.set(1 + R() * .6, .55 + R() * .5, 1 + R() * .4); m.position.set(x, s * .3, z); m.rotation.y = R() * 3; m.castShadow = m.receiveShadow = true; g.add(m); };
  if (land === 'valley') {
    for (let i = 0; i < 9; i++) { // мёртвые деревья
      const [x, z] = spot(), t = new Group(), h = 1.8 + R() * 1.6, bark = flat('#2a2119');
      const tr = new Mesh(new CylinderGeometry(.06, .16, h, 6), bark); tr.position.y = h / 2; t.add(tr);
      for (let b = 0; b < 4; b++) { const l = .5 + R() * .7, br = new Mesh(new CylinderGeometry(.02, .06, l, 5), bark); br.position.set(0, h * (.45 + R() * .45), 0); br.rotation.set(R() - .5, R() * 6, .6 + R() * .7); br.translateY(l / 2); t.add(br); }
      t.position.set(x, 0, z); t.rotation.set((R() - .5) * .15, R() * 6, (R() - .5) * .15); t.traverse(n => { n.castShadow = true; }); g.add(t);
    }
    for (let i = 0; i < 10; i++) { const [x, z] = spot(); rock(x, z, .3 + R() * .6, '#4b5049'); }
    for (let i = 0; i < 3; i++) { const [x, z] = spot(), m = new Mesh(new BoxGeometry(.45, 1.5 + R(), .3), flat('#55584f')); m.position.set(x, .7, z); m.rotation.set((R() - .5) * .2, R() * 3, (R() - .5) * .25); m.castShadow = true; g.add(m); }
  } else if (land === 'desert') {
    for (let i = 0; i < 7; i++) { const [x, z] = spot(), m = new Mesh(new IcosahedronGeometry(1.5 + R() * 1.5, 1), flat('#8f6b42')); m.scale.set(1.6, .28, 1); m.position.set(x, 0, z); m.receiveShadow = true; g.add(m); }
    for (let i = 0; i < 8; i++) { const [x, z] = spot(); rock(x, z, .25 + R() * .5, '#7a5a38'); }
    for (let i = 0; i < 3; i++) { // рёбра огромного скелета
      const [x, z] = spot(), rib = new Group(); for (let b = 0; b < 5; b++) { const m = new Mesh(new TorusGeometry(1.1, .06, 5, 14, Math.PI * .9), flat('#d8ccb0')); m.position.set(b * .45, 0, 0); m.rotation.y = Math.PI / 2; rib.add(m); }
      rib.position.set(x, 0, z); rib.rotation.y = R() * 3; rib.traverse(n => { n.castShadow = true; }); g.add(rib);
    }
  } else if (land === 'isles') {
    for (let i = 0; i < 12; i++) { const [x, z] = spot(); rock(x, z, .35 + R() * .8, '#3a4442'); }
    for (let i = 0; i < 2; i++) { const [x, z] = spot(), m = new Mesh(new CylinderGeometry(.06, .09, 3.2, 6), flat('#3a2c22')); m.position.set(x, 1.4, z); m.rotation.z = .3 + R() * .5; m.castShadow = true; g.add(m); }
  } else {
    for (let i = 0; i < 14; i++) { const [x, z] = spot(), h = .8 + R() * 2.2, m = new Mesh(new ConeGeometry(.18 + R() * .25, h, 6), flat('#2e2a26')); m.position.set(x, h / 2, z); m.castShadow = true; g.add(m); }
    for (let i = 0; i < 9; i++) { // светящиеся кристаллы в стенах шахты
      const [x, z] = spot(), c = R() < .5 ? '#5fd0ff' : '#9a7bff', m = new Mesh(new OctahedronGeometry(.18 + R() * .25, 0), new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.3, flatShading: true }));
      m.scale.y = 2; m.position.set(x, .3, z); m.rotation.z = (R() - .5) * .8; g.add(m);
    }
  }
  // дальние гряды в тумане
  L.ridge.forEach((col, i) => { const m = new Mesh(new PlaneGeometry(90, 22), new MeshBasicMaterial({ map: ridgeTex(col, R, land, land === 'under' && i === 1), transparent: true, depthWrite: false, fog: true })); m.position.set(0, 8 - i * .5, -17 - i * 8); m.renderOrder = -2 + i; g.add(m); });
  // клочья тумана над землёй
  S.wisps = []; const wt = wispTex(R);
  for (let i = 0; i < 9; i++) {
    const sp = new Sprite(new SpriteMaterial({ map: wt, color: L.fog === '#0d1113' ? '#2a3238' : '#c9d4d0', transparent: true, opacity: .12 + R() * .12, depthWrite: false, fog: true }));
    const w = 4 + R() * 4; sp.scale.set(w, w * .45, 1); sp.position.set((R() - .5) * 14, .35 + R() * .9, -4 + R() * 6.5); sp.userData.v = (R() - .5) * .25; g.add(sp); S.wisps.push(sp);
  }
  // пылинки в свете фонаря
  const mg = new BufferGeometry(), mp = new Float32Array(90 * 3); for (let i = 0; i < 90; i++) { mp[i * 3] = (R() - .5) * 10; mp[i * 3 + 1] = R() * 3; mp[i * 3 + 2] = (R() - .5) * 6; }
  mg.setAttribute('position', new BufferAttribute(mp, 3));
  const mm = new ShaderMaterial({ uniforms: { map: { value: soft() }, k: { value: 300 } }, vertexShader: 'varying vec4 vC;uniform float k;void main(){vC=vec4(1.0,.82,.55,.45);vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=.05*k/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}', fragmentShader: PFS, transparent: true, depthWrite: false, blending: AdditiveBlending });
  S.motes = new Points(mg, mm); S.motes.frustumCulled = false; g.add(S.motes);
  S.scene.add(g);
}

/* ---------- фигурки ---------- */
function makeFig(o) {
  const g = new Group(), PW = 256, PH = Math.round(256 * o.h / o.w);
  const base = new Mesh(new CylinderGeometry(o.w * .46, o.w * .52, .1, 30), new MeshStandardMaterial({ color: '#1b1612', roughness: .55, metalness: .4 }));
  base.position.y = .05; base.castShadow = base.receiveShadow = true;
  const rim = new Mesh(new CylinderGeometry(o.w * .525, o.w * .525, .035, 30, 1, true), new MeshStandardMaterial({ color: o.col, emissive: o.col, emissiveIntensity: .45, roughness: .35, metalness: .5 }));
  rim.position.y = .085;
  const c = cnv(PW, PH); drawCard(c, null, o.frame, o.pos); const t = ctex(c), mask = maskTex(PW, PH);
  const geo = new PlaneGeometry(o.w, o.h);
  const front = new Mesh(geo, new MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .7, metalness: 0 }));
  front.position.y = o.h / 2; front.castShadow = true;
  front.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, alphaMap: mask, alphaTest: .5 });
  const back = new Mesh(geo, new MeshStandardMaterial({ color: '#2a2019', alphaMap: mask, alphaTest: .5, roughness: .9 }));
  back.rotation.y = Math.PI; back.position.set(0, o.h / 2, -.02);
  const leg = new Mesh(new BoxGeometry(.05, o.h * .55, .05), new MeshStandardMaterial({ color: '#2a2019', roughness: .9 }));
  leg.position.set(0, o.h * .27, -.16); leg.rotation.x = -.35;
  const pivot = new Group(); pivot.position.y = .1; pivot.add(front, back, leg);
  const ring = new Mesh(new RingGeometry(o.w * .62, o.w * .8, 44), new MeshBasicMaterial({ color: o.col, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .02;
  g.add(base, rim, pivot, ring);
  const F = { id: o.id, o, g, pivot, front, ring, rim, t, c, home: new Vector3(), off: new Vector3(), ph: Math.random() * 6, shk: 0, fl: 0, flc: new Color(), fall: 0, die: 0, gone: 0, lift: 0, sc: 1 };
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { drawCard(c, im, o.frame, o.pos); t.needsUpdate = true; };
  im.onerror = () => { if (o.fb && !im.src.endsWith(o.fb)) im.src = o.fb; };
  im.src = o.img; return F;
}
// объёмная фигура: модель из f3d-models, невидимый короб для касаний, кольцо под ногами
function makeModel(o) {
  const g = new Group(), pivot = new Group(), B = o.hero ? buildHero(o.hero) : buildFoe(o.foe), k = o.hero ? 1.38 : 1.3;
  B.root.scale.multiplyScalar(k); B.w *= k; B.h *= k; pivot.add(B.root);
  const hit = new Mesh(new BoxGeometry(B.w, B.h, Math.max(.5, B.w * .7)), new MeshBasicMaterial()); hit.visible = false; hit.position.y = B.h / 2; pivot.add(hit);
  const ring = new Mesh(new RingGeometry(B.w * .5, B.w * .5 + .13, 44), new MeshBasicMaterial({ color: o.col, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .02;
  g.add(pivot, ring);
  return { id: o.id, o: { w: B.w, h: B.h, col: o.col }, g, pivot, front: hit, ring, mats: B.mats, model: B, home: new Vector3(), off: new Vector3(), ph: Math.random() * 6, shk: 0, fl: 0, flc: new Color(), fall: 0, die: 0, gone: 0, lift: 0, sc: 1, act: null, aim: null, walk: 0, yaw0: 0 };
}
// поза модели: замах, защита, приём, удар по ней, рык, радость
function act(F, k, d) { if (F && F.model) F.act = { k, t0: now(), d: S.reduce ? Math.min(d, 200) : d }; }
const yawTo = (F, p) => Math.atan2(p.x - F.home.x, p.z - F.home.z);
function lerpAng(a, b, k) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
function makeCrystal(t) {
  const C = ZC[t] || ZC.atk, geo = new OctahedronGeometry(.17, 0); geo.scale(1, 1.55, 1);
  const m = new Mesh(geo, new MeshStandardMaterial({ color: C, emissive: C, emissiveIntensity: 1.3, roughness: .25, metalness: .2, flatShading: true }));
  m.castShadow = true;
  const halo = new Sprite(new SpriteMaterial({ map: soft(), color: C, transparent: true, opacity: .6, blending: AdditiveBlending, depthWrite: false })); halo.scale.set(.9, .9, 1); m.add(halo);
  return { m, halo, C, t, done: false, home: new Vector3(), off: new Vector3(), ph: Math.random() * 6, pulse: 0, fallK: 0 };
}
function crystalHome(j, F) { const side = j % 2 ? 1 : -1, row = Math.floor(j / 2); return new Vector3(F.home.x + side * (F.o.w / 2 + .38), .72 + row * .62 + (side > 0 ? .16 : 0), F.home.z + .2); }

function clearFight() {
  for (const id in S.figs) { S.fight.remove(S.figs[id].g); disposeTree(S.figs[id].g); }
  for (const c of S.crys) { S.fight.remove(c.m); disposeTree(c.m); }
  S.figs = {}; S.crys = []; S.tw.length = 0; S.shake = 0; S.ci = new Vector3(); S.cf = new Vector3(); S.busy = 0; S.won = 0;
}
function buildCrystals(m) {
  for (const c of S.crys) { S.fight.remove(c.m); disposeTree(c.m); } S.crys = [];
  const F = S.figs.foe; m.zones.forEach((z, j) => { const c = makeCrystal(z.t); c.home.copy(crystalHome(j, F)); c.m.position.copy(c.home); if (z.done) { c.done = true; c.fallK = 1; } S.fight.add(c.m); S.crys.push(c); });
  S.zsig = m.zones.map(z => z.t).join(',');
}
function buildFight(m) {
  clearFight(); const n = Math.min(4, Math.max(1, m.heroes.length)), slots = (S.mode === 'model' ? MSLOTS : SLOTS)[n];
  m.heroes.forEach((h, i) => {
    const s = slots[i] || [-2 - i * .3, 1 - i * .6], F = S.mode === 'model' ? makeModel({ id: h.id, col: h.col, hero: h }) : makeFig({ id: h.id, img: h.img, fb: h.fb, col: h.col, frame: h.col, w: .9, h: 1.18, pos: .16 });
    F.home.set(s[0], 0, s[1]); F.g.position.copy(F.home); F.g.rotation.y = .26;
    // модель стоит вполоборота: и к врагу, и к зрителю
    if (F.model) { F.yaw0 = lerpAng(0, yawTo(F, FOE), .36); F.g.rotation.y = F.yaw0; } if (h.dn) F.fall = 1; S.fight.add(F.g); S.figs[h.id] = F;
  });
  S.figs.foe = makeFoe(m); if (m.over === 'win') S.figs.foe.gone = 1;
  (m.adds || []).forEach((a, i) => {
    const s = ASLOTS[i] || [FOE.x + 1.6, FOE.z + .8], F = makeFig({ id: a.id, img: a.img, fb: a.fb, col: '#d0603e', frame: '#3b2f29', w: .8, h: 1.02, pos: .3 });
    F.add = 1; F.home.set(s[0], 0, s[1]); F.g.position.copy(F.home); F.g.rotation.y = -.26; if (a.done || m.over) F.gone = 1; S.fight.add(F.g); S.figs[a.id] = F;
  });
  buildCrystals(m);
}
function makeFoe(m) {
  const fo = m.foe, sc = fo.boss ? 1.38 : fo.qb ? 1.2 : fo.el ? 1.1 : 1;
  const F = S.mode === 'model' ? makeModel({ id: 'foe', col: fo.boss ? '#f2c14e' : '#ff6b4a', foe: fo }) : makeFig({ id: 'foe', img: fo.img, fb: fo.fb, col: fo.boss ? '#f2c14e' : '#ff6b4a', frame: fo.boss ? '#b8892c' : fo.el ? '#8e3524' : '#3b2f29', w: 1.6 * sc, h: 2.05 * sc, pos: .3 });
  F.home.copy(FOE); F.g.position.copy(F.home); F.g.rotation.y = -.26;
  if (F.model) { F.yaw0 = lerpAng(0, yawTo(F, new Vector3(-1.2, 0, 1.4)), .62); F.g.rotation.y = F.yaw0; }
  S.fight.add(F.g); S.fph2 = !!fo.ph2; return F;
}
// вторая фаза у модели — другой облик: враг меняется на месте, кристаллы встают вокруг нового
function swapFoe(m) {
  const old = S.figs.foe; if (old) { S.fight.remove(old.g); disposeTree(old.g); }
  const F = makeFoe(m); if (old) { F.sc = old.sc; F.g.rotation.y = old.g.rotation.y; } S.figs.foe = F; buildCrystals(m);
}

/* ---------- эффекты ---------- */
const chest = (F, y) => F.pivot.localToWorld(V2.set(0, F.o.h * (y == null ? .55 : y), .05)).clone();
function flash(F, c, k) { F.flc.set(c); F.fl = Math.max(F.fl, k || 1); }
function shakeCam(a) { if (!S.reduce) S.shake = Math.max(S.shake, a); }
function fxMesh(geo, c, o) { const m = new Mesh(geo, new MeshBasicMaterial({ color: c, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false, side: 2, ...(o || {}) })); m.renderOrder = 6; S.scene.add(m); return m; }
function dropMesh(m) { S.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
function slash(at, c, flip) {
  const m = fxMesh(new RingGeometry(.42, .56, 30, 1, 0, Math.PI * .85), c); m.position.copy(at); m.lookAt(S.cam.position); m.rotation.z += flip ? 2.4 : -.6;
  tw(320, k => { m.scale.setScalar(.6 + eo(k) * .8); m.material.opacity = 1 - k; m.rotation.z += .05 * (flip ? -1 : 1); }, () => dropMesh(m));
}
function shock(at, c, R, dur) {
  const m = fxMesh(new RingGeometry(.85, 1, 64), c); m.rotation.x = -Math.PI / 2; m.position.set(at.x, .05, at.z);
  tw(dur || 700, k => { m.scale.setScalar(.15 + eo(k) * R); m.material.opacity = (1 - k) * .9; }, () => dropMesh(m));
}
function bubble(F, c) {
  const at = chest(F, .5), m = fxMesh(new IcosahedronGeometry(F.o.w * .78, 1), c, { wireframe: true }), s = fxMesh(new IcosahedronGeometry(F.o.w * .74, 2), c, { wireframe: false });
  s.material.opacity = .18; m.position.copy(at); s.position.copy(at);
  tw(800, k => { const e = k < .3 ? eback(k / .3) : 1; m.scale.setScalar(.3 + .7 * e); s.scale.copy(m.scale); m.rotation.y += .03; const a = k < .6 ? 1 : 1 - (k - .6) / .4; m.material.opacity = .85 * a; s.material.opacity = .2 * a; }, () => { dropMesh(m); dropMesh(s); });
}
function orb(from, to, c, dur, done) {
  const m = fxMesh(new IcosahedronGeometry(.09, 1), c), h = new Sprite(new SpriteMaterial({ map: soft(), color: c, transparent: true, blending: AdditiveBlending, depthWrite: false })); h.scale.set(.6, .6, 1); m.add(h);
  tw(dur || 360, k => { const e = eio(k); m.position.set(lerp(from.x, to.x, e), lerp(from.y, to.y, e) + Math.sin(k * Math.PI) * .6, lerp(from.z, to.z, e)); if (Math.random() < .7) S.spark.emit(m.position, c, 2, { sp: .3, g: 0, life: .35, size: .08 }); },
    () => { h.material.dispose(); dropMesh(m); if (done) done(); });
}
// выпад: фигурка бросается к цели и возвращается
function dash(F, to, amt, dur, hit) {
  const d = V.copy(to).sub(F.home); d.y = 0; const dir = d.clone().multiplyScalar(amt || .55); let fired = false;
  act(F, 'atk', (dur || 420) + 260); if (F.model) F.aim = Math.atan2(d.x, d.z);
  tw(dur || 420, k => { const e = k < .38 ? eo(k / .38) : 1 - eio((k - .38) / .62); F.off.set(dir.x * e, Math.sin(Math.min(1, k / .38) * Math.PI) * .12, dir.z * e); F.lean = e; if (!fired && k >= .38) { fired = true; if (hit) hit(); } }, () => { F.off.set(0, 0, 0); F.lean = 0; setTimeout(() => { F.aim = null; }, 200); });
}
function hop(F, pose) { act(F, pose || 'cast', 720); const a = F.model ? .07 : .28; tw(380, k => { F.off.y = Math.sin(k * Math.PI) * a; }, () => { F.off.y = 0; }); }
function crystalHit(c, col) { c.pulse = 1; S.spark.emit(c.m.position, col || c.C, 14, { sp: 2.2, life: .5, size: .07 }); }
function crystalClose(c) {
  if (c.done) return; c.done = true; S.spark.emit(c.m.position, c.C, 40, { sp: 3.2, life: .8, size: .09 }); S.spark.emit(c.m.position, '#ffffff', 12, { sp: 1.6, life: .4, size: .12 });
  tw(650, k => { c.fallK = eo(k); });
}
function figOf(who, m) { if (who === 'me') who = m && m.cur; if (/^z\d/.test(who || '')) return S.figs.foe; return S.figs[who]; }
function crysOf(who) { const j = /^z(\d+)/.exec(who || ''); return j ? S.crys[+j[1]] : null; }

function evOne(e, m) {
  const F = figOf(e.who, m), C = crysOf(e.who), red = '#ff5a3c';
  switch (e.t) {
    case 'dmg': {
      if (e.k === 'storm') { const p = posOf(e.who, m); if (p) { bolt(p.clone().add(V.set(.4, 5, .3)), p, '#dfe8ff', 360); blink('#b8ccff', 12, 350, p); S.hemi.intensity = 3; tw(350, k => { S.hemi.intensity = lerp(3, S.hemiBase || 1.25, k); }); } }
      if (C) { crystalHit(C, '#ffd0a0'); FX.sparks(C.m.position, '#ffc890', .6); if (S.figs.foe) { flash(S.figs.foe, red, .9); S.figs.foe.shk = .07; if (!S.figs.foe.act) act(S.figs.foe, 'hit', 340); } shakeCam(.04 + Math.min(.1, (e.v || 0) * .008)); break; }
      if (!F) break; if (e.v > 0) { flash(F, red, 1); F.shk = .09; act(F, 'hit', 440); S.spark.emit(chest(F), '#ff7a4a', 22, { sp: 2.6, life: .5, size: .08 }); FX.sparks(chest(F), '#ff8a4a', .7); S.dust.emit(chest(F, .3), '#3a1410', 6, { sp: .8, g: -1.5, life: .7, size: .22, a: .6 }); shakeCam(.06 + Math.min(.16, e.v * .012)); }
      if (e.b > 0) S.spark.emit(chest(F), '#7ff0d4', 10, { sp: 1.6, life: .4, size: .07 });
      break;
    }
    case 'blk': if (F) { bubble(F, '#5fe6d4'); flash(F, '#3ad0c0', .6); if (!F.act) act(F, 'def', 600); } break;
    case 'heal':
      if (C) { C.pulse = 1; S.spark.emit(C.m.position, '#8dff9a', 12, { sp: .6, up: 1.2, g: 0, life: .9, size: .07 }); break; }
      if (F) { flash(F, '#7dff9a', .7); for (let i = 0; i < 3; i++) setTimeout(() => { S.spark.emit(chest(F, .2), '#8dff9a', 8, { sp: .5, up: 1.6, g: 0, r: .6, life: 1, size: .08 }); }, i * 120); FX.heal(chest(F, .3), '#8dff9a'); }
      break;
    case 'st': {
      if (!F && !C) break; const k = String(e.k || ''), c = /яд/i.test(k) ? '#9be35a' : /кров/i.test(k) ? '#ff4a4a' : /оглуш|пропуск/i.test(k) ? '#ffe066' : /слаб|уязв/i.test(k) ? '#b48cff' : /усилен|брон/i.test(k) ? '#7ff0d4' : '#c8d8ff';
      const at = C ? C.m.position : chest(F, .8); S.spark.emit(at, c, 12, { sp: 1, up: .6, g: -.5, life: .7, size: .08 }); if (C) C.pulse = .6; break;
    }
    case 'tick': if (C) { C.pulse = 1.4; shock(C.m.position, C.C, 1.4, 520); S.spark.emit(C.m.position, C.C, 16, { sp: 1.6, life: .6, size: .08 }); } break;
    case 'close': if (F && F.add) { addGone(F, e.k === 'flee'); break; } if (C) { crystalClose(C); if (S.figs.foe) { flash(S.figs.foe, '#ffffff', .8); S.figs.foe.shk = .1; } shakeCam(.08); } break;
    case 'lunge': {
      const foe = /^a\d/.test(e.who || '') ? S.figs[e.who] : S.figs.foe; if (!foe || foe.gone) break; const tgt = (m.ev || []).find(x => x.d >= (e.d || 0) && /^p\d/.test(x.who || '') && (x.t === 'dmg' || x.t === 'st'));
      const T = (tgt && S.figs[tgt.who]) || Object.values(S.figs).find(x => x.id !== 'foe' && !x.fall); if (!T) break;
      if (C) C.pulse = 1; dash(foe, T.home, .58, 400, () => slash(chest(T), C ? C.C : red, Math.random() < .5));
      break;
    }
    case 'ult': {
      const foe = S.figs.foe; if (foe) { flash(foe, '#ff3020', 1.2); foe.shk = .12; act(foe, 'roar', 1000); shock(foe.home, '#ff6b4a', 7, 900); setTimeout(() => shock(foe.home, '#f2c14e', 5, 800), 160); }
      if (C) { C.pulse = 2; S.spark.emit(C.m.position, C.C, 40, { sp: 3, life: .8, size: .1 }); }
      shakeCam(.22); for (const id in S.figs) if (id !== 'foe') setTimeout(() => { const H = S.figs[id]; if (H && !H.fall) { flash(H, '#ff5a3c', .8); H.shk = .1; } }, 380);
      break;
    }
    case 'phase': {
      const foe = S.figs.foe; if (!foe) break; flash(foe, '#ff2010', 1.4); shakeCam(.2); act(foe, 'roar', 1100); shock(foe.home, '#ff2a10', 6, 1000);
      S.dust.emit(chest(foe, .2), '#2a0a06', 30, { sp: 2, g: -.4, life: 1.4, size: .4, a: .7 }); tw(700, k => { foe.sc = 1 + .12 * eo(k); }); S.ph2 = 1;
      break;
    }
    case 'win': {
      const foe = S.figs.foe; if (!foe || foe.gone) break; S.won = 1;
      for (const id in S.figs) if (id !== 'foe') { const H = S.figs[id]; if (H.model && !H.fall) setTimeout(() => act(H, 'cheer', 1500), 700 + Math.random() * 300); }
      for (const c of S.crys) if (!c.done) crystalClose(c);
      for (const id in S.figs) if (S.figs[id].add && !S.figs[id].gone) addGone(S.figs[id], true);
      if (m.peace) { if (foe.model) foe.aim = Math.PI + foe.yaw0; tw(1600, k => { foe.off.set(0, 0, -4 * eio(k)); foe.lean = -eio(k) * .2; foe.walk = foe.model ? 1 : 0; }, () => { foe.gone = 1; }); }
      else {
        flash(foe, '#fff3d0', 1.5); shakeCam(.14);
        tw(1100, k => { foe.die = eo(k); if (Math.random() < .6) S.dust.emit(chest(foe, .2 + Math.random() * .6), Math.random() < .5 ? '#1c1714' : '#3a2a20', 3, { sp: .6, up: .8, g: .3, life: 1.6, size: .3, a: .75, grow: 1 }); if (Math.random() < .4) S.spark.emit(chest(foe, .5), '#f2c14e', 2, { sp: .8, up: .8, g: 0, life: 1, size: .07 }); }, () => { foe.gone = 1; }, 120);
      }
      tw(1400, k => { const e = eio(k); S.cf.set(-1.4 * e, -.05 * e, .5 * e); S.ci.set(-.6 * e, -.35 * e, -1.4 * e); }, null, 300);
      break;
    }
    case 'lose': {
      for (const id in S.figs) if (id !== 'foe') { const H = S.figs[id], d = Math.random() * 300; if (H.fall < 1) tw(700, k => { H.fall = Math.max(H.fall, eo(k)); }, null, d); }
      tw(1400, k => { const e = eio(k); S.ci.set(.4 * e, .5 * e, -1 * e); }, null, 200);
      break;
    }
  }
}
function busyFor(ms) { S.busy = Math.max(S.busy, now() + ms); }

// розыгрыш карты: герой бьёт, прикрывается или бросает приём
function cardAnim(m) {
  const A = S.figs[m.cur]; if (!A || A.fall) return; const foe = S.figs.foe, C = crysOf(m.tgt), AD = /^a\d/.test(m.tgt || '') ? S.figs[m.tgt] : null;
  if (m.spell && SPELL[m.spell]) { try { SPELL[m.spell](A, m); } catch (e) { } return; }
  const at = C ? C.m.position.clone() : AD ? chest(AD) : foe ? chest(foe) : null;
  if (m.ctype === 'atk' && at && /^(z|foe|a)/.test(m.tgt)) { dash(A, AD ? AD.home : foe.home, A.model && A.model.ranged ? .22 : .52, 420, () => slash(at, '#ffe0b0', Math.random() < .5)); return; }
  if (m.ctype === 'def') { hop(A, 'def'); if (C && foe) setTimeout(() => orb(chest(A), at, '#5fe6d4', 300), 80); return; }
  const T = C ? at : AD ? at : /^p\d/.test(m.tgt) && S.figs[m.tgt] && m.tgt !== m.cur ? chest(S.figs[m.tgt]) : m.tgt === 'foe' && foe ? chest(foe) : null;
  hop(A); if (T) orb(chest(A, .8), T, m.ctype === 'skl' ? '#f2c14e' : '#c8b0ff', 340);
  else S.spark.emit(chest(A, .9), '#f2c14e', 12, { sp: .8, up: .8, g: 0, life: .7, size: .08 });
}
// подручный падает (или убегает, когда главный враг повержен)
function addGone(F, flee) {
  if (F.gone || F.dying) return; F.dying = 1;
  if (flee) { tw(900, k => { F.off.set(k * 1.6, 0, -k * 2.4); F.die = k * .3; }, () => { F.gone = 1; F.dying = 0; }); return; }
  flash(F, '#fff3d0', 1.2); S.spark.emit(chest(F), '#f2c14e', 16, { sp: 1.6, life: .7, size: .08 });
  tw(800, k => { F.die = eo(k); if (Math.random() < .5) S.dust.emit(chest(F, .3), '#1c1714', 2, { sp: .5, up: .6, g: .3, life: 1.2, size: .25, a: .7, grow: 1 }); }, () => { F.gone = 1; F.dying = 0; }, 80);
}

/* ---------- заклинания: у каждого свой вид на поле ---------- */
// где цель: кристалл зоны, фигурка подручного, врага или героя
function posOf(who, m) { const C = crysOf(who); if (C) return C.m.position.clone(); const F = figOf(who, m); return F ? chest(F) : null; }
// удары заклинания: кто и когда (как в событиях боя), чтобы эффект прилетал ровно к цифрам урона
function hitsOf(m, re) { const o = [], seen = new Set(); for (const e of m.ev || []) { if (!re.test(e.who || '') || !(e.t === 'dmg' || e.t === 'blk' || e.t === 'heal' || e.t === 'st')) continue; const key = e.who + ':' + e.d; if (seen.has(key)) continue; seen.add(key); const p = posOf(e.who, m); if (p) o.push({ who: e.who, at: (m.lead || 0) + (e.d || 0), p }); } return o; }
const ENEMY = /^(z|a)\d/, HERO = /^p\d/;
const uniq = a => { const s = new Set(); return a.filter(x => !s.has(x.who) && s.add(x.who)); };
const centroid = L => { const c = new Vector3(); if (!L.length) return c.copy(FOE).setY(.9); L.forEach(x => c.add(x.p)); return c.multiplyScalar(1 / L.length); };
// знак под ногами заклинателя: два кольца крутятся и гаснут
function sigil(F, c) {
  const a = fxMesh(new RingGeometry(.5, .58, 48), c), b = fxMesh(new RingGeometry(.3, .34, 6), c);
  for (const m of [a, b]) { m.rotation.x = -Math.PI / 2; m.position.set(F.home.x + F.off.x, .04, F.home.z + F.off.z); }
  tw(1000, k => { const e = k < .25 ? eback(k / .25) : 1; a.scale.setScalar(e); b.scale.setScalar(e * 1.2); a.rotation.z += .04; b.rotation.z -= .07; const o = k < .7 ? 1 : 1 - (k - .7) / .3; a.material.opacity = o; b.material.opacity = o; }, () => { dropMesh(a); dropMesh(b); });
  S.spark.emit(chest(F, .1), c, 16, { sp: .7, up: 1.4, g: 0, r: .7, life: .8, size: .07 }); hop(F);
}
// короткая вспышка света на поле (молния, взрыв, огонь)
function blink(c, I, dur, at) {
  const L = new PointLight(c, 0, 8, 1.4); L.position.copy(at); S.scene.add(L);
  tw(dur || 400, k => { L.intensity = I * (1 - k) * (k < .1 ? k / .1 : 1); }, () => { S.scene.remove(L); L.dispose && L.dispose(); });
}
// молния: ломаная из светящихся палочек, мерцает
function bolt(a, b, c, dur) {
  const pts = [a.clone()], n = 6 + Math.round(a.distanceTo(b) * 2);
  for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); p.x += (Math.random() - .5) * .32; p.y += (Math.random() - .5) * .32; p.z += (Math.random() - .5) * .32; pts.push(p); }
  pts.push(b.clone()); const g = new Group();
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], len = p.distanceTo(q);
    for (const [r, o] of [[.03, 1], [.1, .28]]) {
      const m = new Mesh(new CylinderGeometry(r, r, len, 5, 1, true), new MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false }));
      m.userData.o = o; m.position.copy(p).lerp(q, .5); m.quaternion.setFromUnitVectors(UP, V.copy(q).sub(p).normalize()); g.add(m);
    }
  }
  g.renderOrder = 7; S.scene.add(g);
  tw(dur || 360, k => { const f = k < .7 ? (Math.random() < .7 ? 1 : .25) : 1 - (k - .7) / .3; for (const m of g.children) m.material.opacity = m.userData.o * f; }, () => { S.scene.remove(g); disposeTree(g); });
}
// ледяные шипы вырастают из земли под целью и рассыпаются
function icicles(p) {
  const g = new Group(), mat = new MeshStandardMaterial({ color: '#cfeeff', emissive: '#5fb8ff', emissiveIntensity: .9, roughness: .15, metalness: .1, transparent: true, opacity: .92 });
  for (let i = 0; i < 6; i++) {
    const h = .35 + Math.random() * .45, m = new Mesh(new ConeGeometry(.07 + Math.random() * .05, h, 5), mat), a = i / 6 * 6.283 + Math.random() * .5, r = .18 + Math.random() * .2;
    m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); m.rotation.set((Math.random() - .5) * .7, 0, (Math.random() - .5) * .7); g.add(m);
  }
  g.position.set(p.x, 0, p.z); g.scale.set(1, .001, 1); S.scene.add(g);
  tw(260, k => g.scale.set(1, Math.max(.001, eback(k)), 1), () => setTimeout(() => {
    S.spark.emit(V.set(p.x, .4, p.z), '#e8f8ff', 26, { sp: 2.2, up: 1, life: .7, size: .07 }); S.star.emit(V.set(p.x, .5, p.z), '#cfeeff', 10, { sp: 1.6, up: 1, life: .6, size: .16 }); S.scene.remove(g); disposeTree(g);
  }, 420));
}
const SPELL = {
  // снежная буря: метель над врагами, ледяные шипы и осколки под каждой целью
  frost(A, m) {
    sigil(A, '#bfe8ff'); const L = uniq(hitsOf(m, ENEMY)), c = centroid(L), T = L[0] ? L[0].at : 420;
    FX.snow(V.set(c.x, 2.4, c.z).clone(), 1.3); FX.magic(chest(A, .8), '#bfe8ff');
    for (let i = 0; i < 3; i++) setTimeout(() => orb(chest(A, .8), c.clone().setY(1.6 + i * .2), '#dff4ff', 380), i * 90);
    L.forEach(x => setTimeout(() => { icicles(x.p); FX.shards(x.p, '#bfe8ff'); FX.glint(x.p, '#cfeeff'); shock(x.p, '#bfe8ff', 1.3, 620); FX.smoke(V.set(x.p.x, .4, x.p.z).clone(), .8, '#dcefff', .35); }, Math.max(0, x.at - 120)));
    setTimeout(() => { blink('#9fd8ff', 9, 700, c.clone().setY(2)); shakeCam(.07); }, T - 100);
  },
  // огненная волна: стена огня с дымом катится от заклинателя через всех врагов
  fire(A, m) {
    sigil(A, '#ff8a3a'); FX.fire(chest(A, .3), .6); const L = uniq(hitsOf(m, ENEMY)), c = centroid(L), from = A.home.clone(), to = c.clone().setY(0);
    const dir = to.clone().sub(from).setY(0).normalize(), side = new Vector3(-dir.z, 0, dir.x), a0 = from.clone().addScaledVector(dir, .5), a1 = to.clone().addScaledVector(dir, 1.3);
    const fl = new PointLight('#ff7a2a', 0, 6, 1.2); fl.position.copy(a0).setY(.6); S.scene.add(fl); const T = (L[0] ? L[0].at : 420) + 80;
    fireWall(a0, a1, side, T + 300);
    tw(T + 300, k => { const P = V.copy(a0).lerp(a1, eio(k)); fl.position.set(P.x, .6, P.z); fl.intensity = 10 * Math.sin(k * Math.PI); }, () => { S.scene.remove(fl); fl.dispose && fl.dispose(); });
    L.forEach(x => setTimeout(() => { FX.fire(x.p, .9); FX.sparks(x.p, '#ffb04a', .8); setTimeout(() => FX.smoke(x.p, .8), 200); }, x.at));
    setTimeout(() => shakeCam(.06), T - 200);
  },
  // молния: удар с неба в первую цель и цепью дальше
  storm(A, m) {
    sigil(A, '#a8c4ff'); FX.magic(chest(A, .8), '#a8c4ff'); const L = uniq(hitsOf(m, ENEMY)); if (!L.length) return;
    const prev = L[0].p.clone().add(V.set(.6, 3.4, .4));
    setTimeout(() => { S.hemi.intensity = 3.2; tw(300, k => { S.hemi.intensity = lerp(3.2, S.hemiBase || 1.25, k); }); }, Math.max(0, L[0].at - 60));
    L.forEach((x, i) => { const from = i ? L[i - 1].p : prev; setTimeout(() => { bolt(from, x.p, '#d8e6ff', 380); bolt(from, x.p, '#8fb0ff', 300); blink('#b8ccff', 12, 350, x.p); FX.sparks(x.p, '#a8c4ff', 1.2); FX.glint(x.p, '#dfe8ff', 1.3); shakeCam(.07); }, Math.max(0, x.at - 60)); });
  },
  // взрыв (динамит, метеорит): снаряд по дуге, огненный шар, искры и столб дыма
  blast(A, m) {
    hop(A); const L = uniq(hitsOf(m, ENEMY)), c = L.length > 1 ? centroid(L) : (L[0] ? L[0].p : centroid(L)), T = L[0] ? L[0].at : 420;
    orb(chest(A, .8), c, '#ffb04a', Math.max(220, T - 40), () => {
      FX.fire(c, 2.2); FX.sparks(c, '#ffb04a', 2); FX.glint(c, '#fff3c0', 2); setTimeout(() => FX.smoke(c, 2.2, '#1c1410', .8), 120);
      shock(c, '#ffb04a', 3.2, 650); setTimeout(() => shock(c, '#ff5a2a', 2.2, 550), 90); blink('#ffa040', 16, 600, c.clone().setY(1.2)); shakeCam(.24);
    });
  },
  // круговой взмах: рывок к врагам и белые дуги по каждому
  sweep(A, m) {
    const L = uniq(hitsOf(m, ENEMY)), c = centroid(L); dash(A, c.clone().setY(0), .45, 520);
    L.forEach((x, i) => setTimeout(() => { slash(x.p, '#ffffff', i % 2); FX.sparks(x.p, '#fff3d0', .7); }, Math.max(0, x.at - 40)));
  },
  // духи-волки: призрачные огни прыгают по дуге к каждой цели
  spirit(A, m) {
    sigil(A, '#7ff7ff'); FX.magic(chest(A, .5), '#7ff7ff'); const L = hitsOf(m, ENEMY);
    L.filter((x, i, a) => a.findIndex(y => y.at === x.at) === i).forEach((x, i) => setTimeout(() => orb(chest(A, .5), x.p, '#9ff7ff', 300, () => { slash(x.p, '#7ff7ff', i % 2); FX.sparks(x.p, '#7ff7ff'); FX.magic(x.p, '#9ff7ff', .6); }), Math.max(0, x.at - 300)));
  },
  // призраки тумана: лиловые огни и дымка у каждого врага
  wraith(A, m) {
    sigil(A, '#b88bff'); FX.magic(chest(A, .9), '#c49bff'); const L = uniq(hitsOf(m, ENEMY));
    L.forEach((x, i) => setTimeout(() => orb(chest(A, .9), x.p, '#c49bff', 340, () => { FX.smoke(x.p, 1, '#5a2a8a', .55); FX.magic(x.p, '#d8b8ff'); }), Math.max(0, x.at - 340 + i * 20)));
  },
  // туманный покров: светлый туман и искры поднимаются вокруг каждого героя
  mist(A, m) {
    sigil(A, '#9effc0'); const L = uniq(hitsOf(m, HERO));
    L.forEach(x => { const F = S.figs[x.who]; if (!F) return; setTimeout(() => { bubble(F, '#9effc0'); FX.heal(chest(F, .3), '#9effc0'); FX.smoke(V.set(F.home.x, .35, F.home.z).clone(), 1, '#d8f2e0', .35); }, Math.max(0, x.at - 100)); });
  },
  // клич стаи: кольцо огненных искр расходится кругом, у каждого героя вспыхивает ярость
  roar(A, m) {
    hop(A, 'cast'); shock(A.home, '#ff9a50', 4, 800); FX.ring(V.set(A.home.x, .3, A.home.z).clone(), '#ffb070'); shakeCam(.08);
    uniq(hitsOf(m, HERO)).forEach(x => { const F = S.figs[x.who]; if (F) setTimeout(() => { flash(F, '#ff9a50', 1); FX.fire(chest(F, .1), .4); FX.heal(chest(F, .3), '#ffb070'); }, Math.max(0, x.at)); });
  }
};
function intro() {
  const foe = S.figs.foe; let i = 0;
  for (const id in S.figs) {
    const F = S.figs[id]; if (id === 'foe') continue; const d = 250 + i++ * 140;
    if (F.model) { F.off.set(-2.2, 0, 1.1); F.walk = 1; tw(900, k => { const e = eo(k); F.off.set(-2.2 * (1 - e), 0, 1.1 * (1 - e)); F.walk = 1 - k; }, () => { F.off.set(0, 0, 0); F.walk = 0; }, d - 200); continue; }
    F.lift = 3;
    tw(650, k => { F.lift = 3 * (1 - eback(k)); }, () => { F.lift = 0; S.dust.emit(F.home, S.L ? S.L.g[1] : '#555', 10, { sp: 1.2, flat: 1, g: -1, life: .7, size: .25, a: .5 }); }, d);
  }
  let ai = 0; for (const id in S.figs) { const A = S.figs[id]; if (!A.add || A.gone) continue; A.lift = -A.o.h - .3; tw(700, k => { A.lift = (-A.o.h - .3) * (1 - eback(k)); }, () => { A.lift = 0; S.dust.emit(A.home, '#2a2622', 8, { sp: 1.1, flat: 1, g: -.5, life: .8, size: .28, a: .6 }); }, 900 + ai++ * 160); }
  if (foe) { foe.lift = -foe.o.h - .4; tw(1000, k => { foe.lift = (-foe.o.h - .4) * (1 - eo(k)); if (Math.random() < .5) S.dust.emit(foe.home, '#2a2622', 3, { sp: 1.4, flat: 1, g: -.5, life: 1, size: .35, a: .6 }); }, () => { foe.lift = 0; shock(foe.home, '#ff6b4a', 3, 600); }, 500); }
  S.ci.set(1.2, 2.4, 3.5); tw(1500, k => { const e = 1 - eio(k); S.ci.set(1.2 * e, 2.4 * e, 3.5 * e); });
  for (const c of S.crys) { c.m.scale.setScalar(.001); }
  S.crys.forEach((c, j) => tw(400, k => c.m.scale.setScalar(Math.max(.001, eback(k))), null, 1100 + j * 110));
  busyFor(1700);
}

/* ---------- кадр ---------- */
function update(t, dt) {
  const s = t / 1000;
  for (const id in S.figs) {
    const F = S.figs[id], foe = id === 'foe' || !!F.add;
    F.g.visible = !F.gone;
    if (F.model) {
      // модель сама ложится и встаёт (anim), сцена только двигает, поворачивает и опускает убитого врага в туман
      const sink = foe && F.die > .55 ? Math.pow((F.die - .55) / .45, 2) * .7 : 0;
      F.g.position.set(F.home.x + F.off.x, F.off.y + F.lift - sink, F.home.z + F.off.z);
      F.g.rotation.y = lerpAng(F.g.rotation.y, F.aim != null ? F.aim : F.yaw0, Math.min(1, dt * 9));
      F.pivot.position.set(F.shk ? Math.sin(s * 70) * F.shk : 0, 0, 0);
      F.pivot.rotation.x = (F.lean || 0) * .12;
      F.model.anim(F, s, dt);
    } else {
      const bob = S.reduce || F.fall || F.die ? 0 : Math.sin(s * (foe ? 1.4 : 1.8) + F.ph) * .025;
      F.g.position.set(F.home.x + F.off.x, F.off.y + F.lift - (foe ? F.die * F.die * (F.o.h + .3) : 0), F.home.z + F.off.z);
      F.pivot.position.set(F.shk ? Math.sin(s * 70) * F.shk : 0, .1 + bob, 0);
      F.pivot.rotation.x = -1.45 * eo(Math.min(1, F.fall)) - (foe ? F.die * 1.1 : 0) + (F.lean || 0) * (foe ? .18 : -.12);
    }
    F.g.scale.setScalar(F.sc || 1);
    F.shk = Math.max(0, F.shk - dt * .35);
    F.fl = Math.max(0, F.fl - dt * 3);
    if (F.mats) for (const mt of F.mats) mt.emissive.copy(mt.userData.e0).add(TC.copy(F.flc).multiplyScalar(F.fl * .9));
    else F.front.material.emissive.copy(F.flc).multiplyScalar(F.fl * .9);
    // кольцо: чей ход, кого можно выбрать целью
    const el = S.els[id] && S.els[id].el, tg = el && el.classList.contains('tgt'), aim = el && el.classList.contains('aim'), cur = S.model && id === S.model.cur && !S.model.over;
    const want = aim ? .95 : tg ? .55 + .3 * Math.sin(s * 6) : cur ? .5 + .12 * Math.sin(s * 2.4) : foe ? .18 : 0;
    F.ring.material.opacity = lerp(F.ring.material.opacity, F.fall ? 0 : want, Math.min(1, dt * 8));
    F.ring.material.color.set(aim ? '#ffffff' : tg ? '#7ff0d4' : F.o.col);
  }
  const foe = S.figs.foe;
  S.crys.forEach((c, j) => {
    c.pulse = Math.max(0, c.pulse - dt * 2.2);
    const fl = foe ? V.set(foe.home.x + (j % 2 ? 1 : -1) * .5 * (1 + j * .3), .1, foe.home.z + .55 + (j > 1 ? .3 : 0)) : c.home;
    const k = c.fallK, by = S.reduce || k ? 0 : Math.sin(s * 2 + c.ph) * .06;
    c.m.position.set(lerp(c.home.x + (foe ? foe.off.x * .6 : 0), fl.x, k), lerp(c.home.y + by - (foe && foe.lift < 0 ? -foe.lift * .6 : 0), fl.y, k), lerp(c.home.z + (foe ? foe.off.z * .6 : 0), fl.z, k));
    c.m.rotation.y = s * (k ? 0 : 1.1) + c.ph; c.m.rotation.z = k * 1.35;
    if (c.m.scale.x > .99 || k) c.m.scale.setScalar(1 + c.pulse * .35);
    c.m.material.emissiveIntensity = k ? lerp(1.3, .05, k) : 1.1 + c.pulse * 1.6 + Math.sin(s * 3 + c.ph) * .2;
    c.halo.material.opacity = (1 - k) * (.5 + c.pulse * .4); if (k) c.m.material.color.lerp(GRAY, Math.min(1, dt * 2));
    c.m.visible = !(foe && foe.gone && k >= 1 && S.won);
  });
  // свет: фонарь над тем, чей ход, дрожит как пламя; у врага — холодный или кровавый отсвет
  const curF = S.model && S.figs[S.model.cur];
  if (curF) { S.lamp.position.x = lerp(S.lamp.position.x, curF.home.x - .3, dt * 3); S.lamp.position.z = lerp(S.lamp.position.z, curF.home.z + .6, dt * 3); }
  S.lamp.intensity = (S.won ? 11 : 9) * (S.reduce ? 1 : .88 + .08 * Math.sin(s * 13) + .05 * Math.sin(s * 31 + 1));
  S.flamp.color.set(S.ph2 ? '#ff2a10' : S.model && S.model.foe.boss ? '#ffb040' : '#ff5a3c'); S.flamp.intensity = foe && !foe.gone ? (S.ph2 ? 10 : 6) * (1 + .15 * Math.sin(s * 2)) : 0;
  weatherTick(s, dt);
  if (S.wisps) for (const w of S.wisps) { w.position.x += w.userData.v * dt; if (w.position.x > 9) w.position.x = -9; if (w.position.x < -9) w.position.x = 9; }
  if (S.motes && !S.reduce) S.motes.rotation.y = s * .02;
  for (const P of S.ps) P.update(dt);
  if (S.vfx) try { S.vfx.update(dt); } catch (e) { }
  // камера: медленно дышит, на ударах дрожит
  const sw = S.reduce ? 0 : 1, P = S.camPos, Tg = S.camTgt;
  S.cam.position.set(P.x + Math.sin(s * .17) * .22 * sw + S.ci.x, P.y + Math.sin(s * .11) * .08 * sw + S.ci.y, P.z + S.ci.z);
  if (S.shake > 0) { S.cam.position.x += (Math.random() - .5) * S.shake; S.cam.position.y += (Math.random() - .5) * S.shake; S.shake = Math.max(0, S.shake - dt * .9); }
  S.cam.lookAt(Tg.x + S.cf.x, Tg.y + S.cf.y, Tg.z + S.cf.z);
}
// таблички с именем и здоровьем висят над фигурками
function place() {
  // подписи держатся ниже плашек приёма и стойки врага
  const uw = S.bf && S.bf.querySelector('.ulw'), W = S.W, H = S.H, top = 42 + (uw ? uw.offsetHeight + 6 : 0), bot = H - (S.zH || 96) - 6, rs = [];
  for (const id in S.els) {
    const E = S.els[id], F = S.figs[id]; if (!F || !E.el.isConnected) continue;
    F.pivot.localToWorld(V.set(0, F.o.h + .06, 0)); V.project(S.cam);
    let x = (V.x + 1) / 2 * W - E.w / 2, y = (1 - V.y) / 2 * H - E.h; if (F.gone && id === 'foe') y = top + 4;
    x = Math.max(4, Math.min(W - E.w - 4, x)); y = Math.max(top, Math.min(bot - E.h, y)); rs.push({ E, x, y, id });
  }
  // таблички не налезают друг на друга: нижняя уступает
  for (let it = 0; it < 3; it++) for (let i = 0; i < rs.length; i++) for (let j = 0; j < rs.length; j++) {
    if (i === j) continue; const a = rs[i], b = rs[j];
    const dx = Math.min(a.x + a.E.w, b.x + b.E.w) - Math.max(a.x, b.x), dy = Math.min(a.y + a.E.h, b.y + b.E.h) - Math.max(a.y, b.y);
    if (dx <= 0 || dy <= 0 || a.y < b.y) continue;
    // небольшой нахлёст разводим в стороны, большой — нижняя табличка опускается или поднимается над соседкой
    if (dx < 40) { const sh = dx / 2 + 2, l = a.x < b.x ? a : b, r = l === a ? b : a; l.x = Math.max(4, l.x - sh); r.x = Math.min(W - r.E.w - 4, r.x + sh); }
    else { const dn = b.y + b.E.h + 2; a.y = dn + a.E.h <= bot ? dn : Math.max(top, b.y - a.E.h - 2); }
  }
  for (const r of rs) r.E.el.style.transform = 'translate3d(' + Math.round(r.x) + 'px,' + Math.round(r.y) + 'px,0)';
}
function draw() { if (S.comp && !S.noBloom && !S.reduce) S.comp.render(); else S.r.render(S.scene, S.cam); }
function loop() {
  S.raf = 0; if (!S.cv || !S.cv.isConnected || S.lost) return;
  S.raf = requestAnimationFrame(loop);
  const t = now(), dt = Math.min(.05, (t - (S.last || t)) / 1000); S.last = t;
  stepTw(t); update(t, dt); draw(); place();
  // слабый телефон: если кадры долго идут медленнее 30 в секунду, рисуем в меньшем разрешении
  S.avg = S.avg == null ? dt : S.avg * .97 + dt * .03; S.slowT = S.avg > .034 ? (S.slowT || 0) + dt : 0;
  if (S.slowT > 2.5 && S.r.getPixelRatio() <= 1 && S.comp && !S.noBloom) { S.slowT = 0; S.avg = null; S.noBloom = true; }
  if (S.slowT > 2.5 && S.r.getPixelRatio() > 1) { S.slowT = 0; S.avg = null; S.r.setPixelRatio(Math.max(1, S.r.getPixelRatio() - .5)); S.W = S.H = 0; size(); }
}

/* ---------- связь с игрой ---------- */
function sync(m) {
  if (!m) return; const idle = now() > S.busy;
  for (const h of m.heroes) { const F = S.figs[h.id]; if (!F) continue; if (idle) { if (h.dn && F.fall < 1 && !S.tw.some(w => w.F === F)) { const w = tw(600, k => { F.fall = Math.max(F.fall, eo(k)); }); w.F = F; } if (!h.dn && F.fall) F.fall = 0; } }
  if (idle) m.zones.forEach((z, j) => { const c = S.crys[j]; if (c && z.done && !c.done) crystalClose(c); });
  if (idle) (m.adds || []).forEach(a => { const A = S.figs[a.id]; if (A && a.done && !A.gone && !A.dying) addGone(A); });
  const foe = S.figs.foe; if (idle && foe && m.over === 'win' && !foe.gone && !S.won) { S.won = 1; foe.gone = 1; }
  if (m.foe.ph2 && !S.ph2) { S.ph2 = 1; if (foe) foe.sc = 1.12; }
}
const F3D = {
  failed: false, onfail: null,
  attach(bf, m) {
    if (!S.on) init(); if (S.lost) return false;
    S.reduce = !!m.reduce; S.model = m;
    // облегчённый режим (телевизор): без свечения, сцена в обычном разрешении, частиц вдвое меньше
    if (!!m.lite !== !!S.lite) { S.lite = !!m.lite; S.noBloom = S.lite; if (S.lite && S.r.getPixelRatio() > 1) { S.r.setPixelRatio(1); S.W = S.H = 0; } }
    if (S.bf !== bf) { if (S.bf) S.ro.unobserve(S.bf); S.bf = bf; S.ro.observe(bf); }
    if (S.cv.parentNode !== bf) bf.insertBefore(S.cv, bf.firstChild);
    size();
    if (S.land !== m.land) buildEnv(m.land);
    weather(m.field || '');
    const mode = m.mode === 'model' ? 'model' : 'fig', fresh = m.fkey !== S.fkey || m.seq < S.seq || mode !== S.mode;
    if (fresh) { S.mode = mode; S.fill.intensity = mode === 'model' ? 1.1 : 0; S.fkey = m.fkey; S.played = null; S.ph2 = m.foe.ph2 ? 1 : 0; buildFight(m); if (S.ph2) S.figs.foe.sc = 1.12; }
    else if (S.mode === 'model' && !!m.foe.ph2 !== S.fph2) swapFoe(m);
    else if (S.zsig !== m.zones.map(z => z.t).join(',')) buildCrystals(m);
    S.seq = m.seq;
    S.els = {}; for (const id in S.figs) { const el = bf.querySelector('#u-' + id); if (el) S.els[id] = { el, w: el.offsetWidth || 90, h: el.offsetHeight || 40 }; }
    const z = bf.querySelector('.zones'), zH = z ? z.offsetHeight + 8 : 96;
    if (fresh || zH !== S.zH || S.fW !== S.W || S.fH !== S.H || S.crys.length !== S.fC) { S.zH = zH; S.fW = S.W; S.fH = S.H; S.fC = S.crys.length; frame(); }
    sync(m);
    if (!S.raf) { S.last = now(); S.raf = requestAnimationFrame(loop); }
    update(now(), 0); draw(); place();
    return true;
  },
  play(fx) {
    if (!S.on || S.lost || !fx || fx.key === S.played) return; const first = S.played == null; S.played = fx.key; const m = S.model;
    if (first && fx.intro) intro();
    if (fx.card) cardAnim(fx);
    let end = 0; for (const e of fx.ev || []) { const d = (fx.lead || 0) + (e.d || 0); end = Math.max(end, d); setTimeout(() => { if (S.fkey === m.fkey) evOne(e, fx); }, d); }
    busyFor(end + 900); setTimeout(() => { if (S.model) sync(S.model); }, end + 950);
  },
  dbg() { return S; },
  detach() { if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; if (S.cv && S.cv.parentNode) S.cv.parentNode.removeChild(S.cv); if (S.bf && S.ro) S.ro.unobserve(S.bf); S.bf = null; }
};
window.F3D = F3D;
