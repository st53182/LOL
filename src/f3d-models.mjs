// Туманный Компас — объёмные герои и враги для 3D-боя.
// Фигуры собраны из простых тел three.js, без загружаемых моделей: у каждой есть суставы,
// и anim() каждый кадр ставит позу — дыхание, замах и удар, выстрел, защита, приём, удар по ней, падение.
// Герой выглядит по призванию и облику (пол, кожа, волосы, очки, борода), враг — по своему виду.
import {
  Group, Mesh, MeshStandardMaterial, SphereGeometry, CapsuleGeometry, BoxGeometry, CylinderGeometry,
  ConeGeometry, TorusGeometry, PlaneGeometry, DodecahedronGeometry, OctahedronGeometry
} from 'three';

const PI = Math.PI;
const lerp = (a, b, k) => a + (b - a) * k;
const cl = k => k < 0 ? 0 : k > 1 ? 1 : k;
const eo = k => 1 - Math.pow(1 - k, 3);
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
// плавно вошли, подержали, плавно вышли
const env = (k, a, b) => k < a ? eo(k / a) : k > 1 - b ? 1 - eio((k - (1 - b)) / b) : 1;
const mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
function rnd(seed) { let a = seed * 9301 + 49297; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }

/* ---------- общие тела: одна геометрия на все фигуры ---------- */
const GC = {};
const geo = (k, f) => GC[k] || (GC[k] = f());
const cap = (r, l, n = 8) => geo(`c${r}|${l}|${n}`, () => new CapsuleGeometry(r, l, 3, n));
const sph = (r, n = 12) => geo(`s${r}|${n}`, () => new SphereGeometry(r, n, Math.max(6, (n * .7) | 0)));
const top = (r, t = .5, n = 12) => geo(`h${r}|${t}|${n}`, () => new SphereGeometry(r, n, 7, 0, PI * 2, 0, PI * t));
const back = (r, n = 12) => geo(`b${r}|${n}`, () => new SphereGeometry(r, n, 8, PI, PI));
const box = (x, y, z) => geo(`x${x}|${y}|${z}`, () => new BoxGeometry(x, y, z));
const cyl = (a, b, h, n = 10, open = false) => geo(`y${a}|${b}|${h}|${n}|${open}`, () => new CylinderGeometry(a, b, h, n, 1, open));
const cone = (r, h, n = 8) => geo(`k${r}|${h}|${n}`, () => new ConeGeometry(r, h, n));
const tor = (r, t, n = 14) => geo(`t${r}|${t}|${n}`, () => new TorusGeometry(r, t, 6, n));
const pln = (w, h) => geo(`p${w}|${h}`, () => new PlaneGeometry(w, h));
const dod = r => geo('d' + r, () => new DodecahedronGeometry(r, 0));
const oct = r => geo('o' + r, () => new OctahedronGeometry(r, 0));

/* ---------- материалы фигуры: свои у каждой, чтобы вспышка удара красила только её ---------- */
function Kit(ghost) {
  const mats = [], cache = {};
  const mat = (c, o) => {
    const key = c + '|' + (o ? JSON.stringify(o) : ''); if (cache[key]) return cache[key];
    const m = new MeshStandardMaterial(Object.assign({ color: c, roughness: .82, metalness: .03 },
      ghost ? { transparent: true, opacity: .5, depthWrite: false, emissive: c, emissiveIntensity: .55 } : null, o || null));
    m.userData.e0 = m.emissive.clone(); mats.push(m); return (cache[key] = m);
  };
  return { mats, mat, ghost, glow: (c, i = 1.8) => mat(c, { emissive: c, emissiveIntensity: i, roughness: .35, transparent: false, opacity: 1, depthWrite: true }) };
}
function add(par, g, m, p, o) {
  const n = new Mesh(g, m); if (p) n.position.set(p[0], p[1], p[2]);
  if (o) { if (o.r) n.rotation.set(o.r[0], o.r[1], o.r[2]); if (o.s) n.scale.set(o.s[0], o.s[1], o.s[2]); }
  n.castShadow = !(o && o.sh === false) && !m.transparent; par.add(n); return n;
}
function J(par, p) { const g = new Group(); if (p) g.position.set(p[0], p[1], p[2]); par.add(g); return g; }

/* ---------- человек (и мертвец, и безликий, и призрак) ---------- */
// рост около 1.16 при sc = 1; смотрит вдоль +z, правая рука на −x
const SKIN = { 1: '#efd1ba', 2: '#ddae8a', 3: '#bd885f', 4: '#8b5a3a', 5: '#5b3a27' };
const HAIR = { black: '#1d1815', brown: '#4b301f', red: '#8f3b1c', blond: '#c8a35f', grey: '#a29f99' };
const METAL = '#a9b0b4', WOOD = '#5a3e28', LEATHER = '#4a2f1e';

function human(K, o) {
  const base = new Group(), j = {}, b = o.bulk || 1, f = o.sex === 'f', M = K.mat, sh = (f ? .15 : .17) * b, arm = o.arm || 1;
  const skin = M(o.skin || SKIN[2]), shirt = M(o.top || '#6b6a45'), pants = M(o.pants || '#4a3f2e'), boots = M(o.boots || '#2b2119');
  const sleeve = o.bare ? skin : M(o.sleeve || o.top || '#6b6a45');
  j.hips = J(base, [0, .5, 0]);
  add(j.hips, box(.22 * b * (f ? 1.06 : 1), .13, .15), pants, [0, -.01, 0]);
  if (o.tail) add(j.hips, cone(.14 * b, .5, 10), M(o.top), [0, -.24, 0], { r: [PI, 0, 0] }); // призрак без ног: туманный хвост
  else for (const s of [1, -1]) {
    const H = J(j.hips, [.068 * s * b, -.045, 0]), Kn = J(H, [0, -.215, 0]);
    add(H, cap(.054 * b, .13), pants, [0, -.105, 0]);
    add(Kn, cap(.047 * b, .15), pants, [0, -.1, 0]);
    add(Kn, box(.085 * b, .065, .16), boots, [0, -.208, .028]);
    j[s > 0 ? 'lH' : 'rH'] = H; j[s > 0 ? 'lK' : 'rK'] = Kn;
  }
  if (o.coat) add(j.hips, cyl(.13 * b, .2 * b, .42, 12, true), M(o.coat, { side: 2 }), [0, -.17, -.005]);
  j.torso = J(j.hips, [0, .03, 0]);
  add(j.torso, cap(.12 * b, .14, 10), M(o.coat || o.top || '#6b6a45'), [0, .2, 0], { s: [f ? 1 : 1.12, 1, .74] });
  if (o.belly) add(j.torso, sph(.125 * b, 10), shirt, [0, .1, .035], { s: [1.1, .95, .9] });
  if (o.vest) add(j.torso, cap(.126 * b, .1, 10), M(o.vest), [0, .2, 0], { s: [f ? 1.02 : 1.14, .96, .78] });
  if (o.cloak) add(j.torso, cyl(.15 * b, .32 * b, .86, 14, true), M(o.cloak, { side: 2 }), [0, -.06, -.01]);
  if (o.bandolier) add(j.torso, box(.035, .34, .02), M(LEATHER), [0, .2, .088 * b], { r: [0, 0, .62] });
  if (o.satchel) { add(j.torso, box(.03, .34, .02), M(LEATHER), [0, .2, .088 * b], { r: [0, 0, -.62] }); add(j.hips, box(.13, .11, .05), M('#6a4a2c'), [-.15 * b, .0, .06]); }
  if (o.pack) { add(j.torso, box(.22 * b, .26, .13), M(o.pack), [0, .2, -.13 * b]); add(j.torso, cyl(.045, .045, .26, 8), M('#5e5444'), [0, .36, -.13 * b], { r: [0, 0, PI / 2] }); }
  if (o.radio) { add(j.torso, box(.2 * b, .24, .11), M('#3d4434'), [0, .2, -.13 * b]); add(j.torso, box(.08, .04, .02), K.glow('#9dffb0', 1.2), [0, .26, -.075 * b], { sh: false }); add(j.torso, cyl(.005, .005, .62, 4), M('#222'), [.07, .58, -.15 * b], { sh: false }); }
  add(j.torso, cyl(.042, .048, .08, 8), skin, [0, .37, 0]);
  if (o.scarf) { const sc = M(o.scarf); add(j.torso, tor(.058, .024, 12), sc, [0, .36, 0], { r: [PI / 2, 0, 0], sh: false }); add(j.torso, box(.045, .13, .015), sc, [-.035, .28, .09], { r: [.15, 0, .2], sh: false }); }
  j.head = J(j.torso, [0, .4, 0]);
  head(K, j.head, o, skin);
  for (const s of [1, -1]) {
    const S = J(j.torso, [sh * s, .33, 0]), E = J(S, [0, -.2 * arm, 0]), Hd = J(E, [0, -.19 * arm, 0]);
    add(S, sph(.05 * b, 8), o.bare ? skin : sleeve, [0, 0, 0]);
    add(S, cap(.042 * b, .12 * arm), sleeve, [0, -.1 * arm, 0]);
    add(E, cap(.038 * b, .11 * arm), o.bare || o.rolled ? skin : sleeve, [0, -.09 * arm, 0]);
    add(Hd, sph(o.gloves ? .058 * b : .04, 8), o.gloves ? M(o.gloves) : skin, [0, 0, 0]);
    j[s > 0 ? 'lS' : 'rS'] = S; j[s > 0 ? 'lE' : 'rE'] = E; j[s > 0 ? 'lHd' : 'rHd'] = Hd;
  }
  if (o.weapon) weapon(K, j, o.weapon, o);
  if (o.left) weapon(K, j, o.left, o, true);
  return { kind: 'human', base, j, o, hy0: .5 };
}

function head(K, H, o, skin) {
  const M = K.mat, f = o.sex === 'f', face = o.face || 'n', hair = M(o.hc || HAIR.brown);
  add(H, sph(.1, 14), skin, [0, .1, 0], { s: [.92, 1.05, .98] });
  if (face !== 'none') {
    const eye = o.eyes ? K.glow(o.eyes, 2.4) : M('#1a1410', { roughness: .3 });
    if (face === 'skull' || face === 'drown') for (const s of [1, -1]) add(H, sph(.024, 8), M('#14110e'), [.036 * s, .112, .078], { sh: false });
    for (const s of [1, -1]) add(H, sph(o.eyes ? .016 : .012, 6), eye, [.036 * s, .114, .088], { sh: false });
    if (face === 'n') add(H, box(.02, .034, .03), skin, [0, .09, .098], { sh: false });
    if (face === 'skull') add(H, box(.06, .012, .02), M('#2a221c'), [0, .045, .09], { sh: false });
    if (o.scar) add(H, box(.006, .05, .01), M('#8a4a3a'), [-.05, .1, .086], { r: [0, -.5, .3], sh: false });
  }
  if (face === 'drown') for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; add(H, cyl(.008, .004, .16 + (i % 3) * .05, 4), M('#34452a'), [Math.sin(a) * .085, .08, Math.cos(a) * .06 - .02], { r: [.1, 0, Math.sin(a) * .2], sh: false }); }
  const hat = o.hat, hc = M(o.hatc || '#4a3a2a');
  // волосы: макушка (если без шляпы), затылок, длинные, косы, кудри
  if (o.hair && o.hair !== 'bald' && face !== 'none') {
    if (!hat || hat === 'flatcap' || hat === 'bowler') add(H, top(.107, .44, 14), hair, [0, .103, -.006], { s: [1, 1, 1.02] });
    add(H, sph(.098, 12), hair, [0, .1, -.024], { s: [.97, 1, .9] });
    if (o.hair === 'long') add(H, box(.19, .22, .06), hair, [0, .02, -.068]);
    if (o.hair === 'braid') for (const s of [1, -1]) add(H, cyl(.022, .016, .24, 6), hair, [.07 * s, -.03, -.05], { r: [.15, 0, 0] });
    if (o.hair === 'curly' && !hat) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; add(H, sph(.036, 8), hair, [Math.cos(a) * .08, .17 + Math.sin(a * 2) * .01, Math.sin(a) * .07 - .01]); }
  }
  if (o.beard) { add(H, box(.12, .075, .05), hair, [0, .035, .07], { s: [1, 1, 1] }); add(H, box(.08, .018, .02), hair, [0, .07, .097], { sh: false }); }
  if (o.mask) add(H, box(.175, .075, .06), M(o.mask), [0, .062, .07], { sh: false });
  if (o.glasses) { const g = M('#1c1a18', { metalness: .6, roughness: .3 }); for (const s of [1, -1]) add(H, tor(.024, .0045, 12), g, [.036 * s, .114, .1], { sh: false }); add(H, box(.022, .006, .006), g, [0, .116, .102], { sh: false }); }
  if (o.headset) add(H, tor(.105, .01, 14), M('#222'), [0, .11, 0], { r: [0, PI / 2, 0], sh: false });
  if (hat === 'brim') { add(H, cyl(.2, .2, .014, 18), hc, [0, .175, 0]); add(H, cyl(.095, .11, .095, 12), hc, [0, .22, 0]); add(H, cyl(.112, .112, .02, 12), M(o.scarf || '#2a2018'), [0, .185, 0], { sh: false }); }
  if (hat === 'aviator' || hat === 'leather') {
    add(H, top(.113, .4, 14), hc, [0, .1, -.004]); add(H, back(.112, 14), hc, [0, .1, -.006], { s: [1, .85, 1] }); for (const s of [1, -1]) add(H, box(.026, .08, .055), hc, [.1 * s, .07, -.01]);
    const gl = M('#9fb8c0', { metalness: .8, roughness: .15 }); const gy = hat === 'leather' ? .114 : .175, gz = hat === 'leather' ? .1 : .08;
    for (const s of [1, -1]) add(H, tor(.026, .009, 12), M('#3a2a1c'), [.037 * s, gy, gz], { r: [hat === 'leather' ? 0 : -.5, 0, 0], sh: false });
    for (const s of [1, -1]) add(H, cyl(.022, .022, .006, 10), hat === 'leather' && o.eyes ? K.glow(o.eyes, 1.4) : gl, [.037 * s, gy, gz], { r: [PI / 2 + (hat === 'leather' ? 0 : -.5), 0, 0], sh: false });
  }
  if (hat === 'flatcap') { add(H, sph(.112, 12), hc, [0, .17, -.005], { s: [1.04, .42, 1.08] }); add(H, box(.12, .012, .07), hc, [0, .158, .1], { r: [.12, 0, 0] }); }
  if (hat === 'knit') { add(H, top(.113, .4, 14), hc, [0, .1, 0]); add(H, sph(.032, 8), M('#d8d0c0'), [0, .215, 0]); add(H, cyl(.112, .112, .03, 14), hc, [0, .145, 0]); }
  if (hat === 'peaked') { add(H, cyl(.112, .102, .06, 14), hc, [0, .195, 0]); add(H, box(.13, .01, .08), M('#1c1a18'), [0, .168, .1], { r: [.2, 0, 0] }); add(H, cyl(.104, .104, .02, 14), M('#1c1a18'), [0, .17, 0], { sh: false }); }
  if (hat === 'helmet') { add(H, top(.128, .5, 14), hc, [0, .12, 0], { s: [1, .9, 1.06] }); add(H, cyl(.15, .15, .012, 16), hc, [0, .12, 0]); }
  if (hat === 'bowler') { add(H, top(.104, .5, 14), hc, [0, .155, 0], { s: [1, 1.15, 1] }); add(H, cyl(.15, .15, .012, 16), hc, [0, .157, 0]); }
  if (hat === 'hood') { const hd = M(o.cloak || o.coat || '#4a4436', { side: 2 }); add(H, back(.128, 14), hd, [0, .1, .012], { s: [1.02, 1.12, 1.15] }); add(H, top(.13, .5, 14), hd, [0, .11, .0], { s: [1, 1.1, 1.08] }); add(H, cone(.06, .12, 8), hd, [0, .24, -.06], { r: [-.6, 0, 0] }); }
}

// предмет в руке: правая — оружие, левая — книга или фонарь
function weapon(K, j, w, o, left) {
  const M = K.mat, Hd = left ? j.lHd : j.rHd, metal = M(METAL, { metalness: .75, roughness: .32 }), wood = M(WOOD), dark = M('#1e1c1a', { metalness: .4, roughness: .5 });
  switch (w) {
    case 'machete': add(Hd, cyl(.014, .014, .09, 6), dark, [0, 0, .03], { r: [PI / 2, 0, 0] }); add(Hd, box(.012, .045, .32), metal, [0, -.008, .22]); break;
    case 'knife': add(Hd, cyl(.012, .012, .07, 6), wood, [0, 0, .02], { r: [PI / 2, 0, 0] }); add(Hd, box(.01, .03, .13), metal, [0, 0, .12]); break;
    case 'club': add(Hd, cyl(.022, .014, .42, 6), wood, [0, 0, .16], { r: [PI / 2, 0, 0] }); break;
    case 'pistol': add(Hd, box(.026, .055, .05), dark, [0, -.01, .02]); add(Hd, box(.024, .03, .12), dark, [0, .02, .07]); j.fx = add(Hd, sph(.045, 8), K.glow('#ffd27a', 3), [0, .02, .16], { sh: false }); break;
    case 'flare': add(Hd, box(.03, .06, .05), M('#7a2a1a'), [0, -.01, .02]); add(Hd, cyl(.022, .022, .12, 8), M('#c2501f'), [0, .02, .08], { r: [PI / 2, 0, 0] }); j.fx = add(Hd, sph(.06, 8), K.glow('#ff5030', 3.5), [0, .02, .17], { sh: false }); break;
    case 'rifle': add(Hd, box(.034, .05, .56), wood, [0, 0, .14]); add(Hd, cyl(.011, .011, .3, 6), dark, [0, .025, .42], { r: [PI / 2, 0, 0] }); j.fx = add(Hd, sph(.05, 8), K.glow('#ffd27a', 3), [0, .025, .6], { sh: false }); break;
    case 'camera': add(Hd, box(.13, .085, .07), dark, [.04, .03, .07]); add(Hd, cyl(.032, .032, .06, 12), M('#2c2c2c', { metalness: .6 }), [.04, .03, .13], { r: [PI / 2, 0, 0] }); add(Hd, box(.04, .05, .03), M('#c8c8c8', { metalness: .7 }), [-.01, .1, .07]); j.fx = add(Hd, sph(.07, 10), K.glow('#ffffff', 4), [-.01, .12, .1], { sh: false }); break;
    case 'hammer': add(Hd, cyl(.012, .012, .24, 6), wood, [0, 0, .09], { r: [PI / 2, 0, 0] }); add(Hd, box(.09, .032, .034), metal, [0, 0, .21]); break;
    case 'pick': add(Hd, cyl(.014, .014, .46, 6), wood, [0, 0, .17], { r: [PI / 2, 0, 0] }); add(Hd, box(.32, .03, .035), metal, [0, 0, .38], { r: [0, 0, 0] }); break;
    case 'mic': add(Hd, cyl(.016, .016, .12, 8), dark, [0, .04, .03], { r: [.4, 0, 0] }); add(Hd, sph(.034, 10), M('#8d8a82', { metalness: .7 }), [0, .1, .06]); break;
    case 'cards': for (let i = 0; i < 4; i++) add(Hd, box(.045, .065, .003), M(i % 2 ? '#f2ede0' : '#e8dcc4'), [0, .03, .03], { r: [0, 0, -.5 + i * .3], sh: false }); break;
    case 'cane': add(Hd, cyl(.01, .01, .52, 6), M('#2a1a10'), [0, -.24, .03]); break;
    case 'book': add(Hd, box(.1, .13, .03), M('#6a2a20'), [0, -.03, .04], { r: [.3, 0, 0] }); break;
    case 'lantern': {
      add(Hd, tor(.03, .005, 10), dark, [0, -.03, 0], { sh: false }); add(Hd, cyl(.045, .05, .02, 10), dark, [0, -.07, 0]);
      j.lamp = add(Hd, cyl(.036, .036, .08, 10), K.glow('#ffb45a', 2.4), [0, -.12, 0], { sh: false }); add(Hd, cyl(.05, .05, .02, 10), dark, [0, -.17, 0]); break;
    }
  }
}

/* ---------- каменный великан: страж руин, Колосс, хозяин моста ---------- */
function golem(K, o) {
  const base = new Group(), j = {}, R = rnd(o.seed || 3), jit = () => (R() - .5) * .14;
  const st = K.mat(o.stone, { flatShading: true, roughness: .95 }), st2 = K.mat(o.stone2 || o.stone, { flatShading: true, roughness: .95 });
  const seam = K.glow(o.seam, 2.1), moss = o.moss ? K.mat(o.moss, { flatShading: true, roughness: 1 }) : null;
  const blk = (par, w, h, d, p, m) => add(par, box(w, h, d), m || (R() < .5 ? st : st2), p, { r: [jit() * .5, jit(), jit() * .5] });
  const lump = (par, p, s) => moss && add(par, dod(s), moss, p, { s: [1, .5, 1], r: [R(), R(), R()] });
  const a = o.arm || 1;
  j.hips = J(base, [0, .66, 0]); blk(j.hips, .44, .22, .3, [0, 0, 0]);
  for (const s of [1, -1]) {
    const H = J(j.hips, [.14 * s, -.06, 0]), Kn = J(H, [0, -.3, 0]);
    blk(H, .18, .28, .2, [0, -.14, 0]); add(H, box(.14, .04, .16), seam, [0, -.29, 0], { sh: false });
    blk(Kn, .2, .26, .22, [0, -.13, 0]); blk(Kn, .27, .1, .32, [0, -.29, .04]);
    j[s > 0 ? 'lH' : 'rH'] = H; j[s > 0 ? 'lK' : 'rK'] = Kn;
  }
  j.torso = J(j.hips, [0, .1, 0]);
  blk(j.torso, .46, .22, .32, [0, .1, 0]); add(j.torso, box(.42, .045, .3), seam, [0, .22, 0], { sh: false });
  blk(j.torso, .68, .4, .42, [0, .44, 0]); j.core = add(j.torso, oct(.085), K.glow(o.seam, 2.8), [0, .45, .22], { sh: false });
  lump(j.torso, [.2, .66, -.06], .13); lump(j.torso, [-.15, .6, -.16], .11);
  j.head = J(j.torso, [0, .68, 0]);
  add(j.head, box(.16, .045, .16), seam, [0, 0, 0], { sh: false });
  blk(j.head, .25, .22, .25, [0, .13, .02], st); blk(j.head, .3, .06, .1, [0, .21, .11], st2);
  if (o.eyes2) for (const s of [1, -1]) add(j.head, sph(.026, 8), K.glow(o.seam, 3), [.06 * s, .13, .15], { sh: false });
  else add(j.head, box(.17, .028, .02), K.glow(o.seam, 3), [0, .13, .148], { sh: false });
  lump(j.head, [.05, .25, -.03], .1);
  if (o.crown) { j.crown = []; for (let i = 0; i < 7; i++) { const c = add(j.head, dod(.06 + R() * .03), R() < .4 ? K.glow(o.seam, 1.6) : st2, [0, .4, 0]); c.userData.a = i / 7 * PI * 2; j.crown.push(c); } }
  for (const s of [1, -1]) {
    const S = J(j.torso, [.44 * s, .5, 0]), E = J(S, [0, -.4 * a, 0]), Hd = J(E, [0, -.33 * a, 0]);
    blk(S, .27, .25, .28, [0, .02, 0]); blk(S, .18, .32 * a, .19, [0, -.2 * a, 0]); add(S, box(.14, .04, .15), seam, [0, -.38 * a, 0], { sh: false });
    blk(E, .2, .3 * a, .21, [0, -.15 * a, 0]); blk(Hd, .27, .23, .27, [0, -.05, 0]);
    lump(S, [0, .14, 0], .12);
    j[s > 0 ? 'lS' : 'rS'] = S; j[s > 0 ? 'lE' : 'rE'] = E; j[s > 0 ? 'lHd' : 'rHd'] = Hd;
  }
  return { kind: 'human', base, j, o: { ...o, heavy: 1 }, hy0: .66 };
}

/* ---------- туманный волк ---------- */
function wolf(K, o) {
  const base = new Group(), j = { legs: [] }, fur = K.mat(o.fur, { transparent: true, opacity: .88, emissive: '#5f8ea8', emissiveIntensity: .22, roughness: .95, depthWrite: true });
  const dark = K.mat(o.dark), eye = K.glow(o.eye || '#ffd36a', 3);
  j.body = J(base, [0, .4, 0]);
  add(j.body, cap(.11, .32, 10), fur, [0, 0, -.02], { r: [PI / 2, 0, 0] });
  add(j.body, sph(.14, 10), fur, [0, .03, .16], { s: [1, 1.08, 1] });
  j.neck = J(j.body, [0, .08, .25]); add(j.neck, cap(.07, .08, 8), fur, [0, .03, .03], { r: [1, 0, 0] });
  j.head = J(j.neck, [0, .08, .09]);
  add(j.head, sph(.088, 10), fur, [0, 0, 0], { s: [1, .9, 1.1] });
  add(j.head, cone(.046, .15, 8), fur, [0, -.018, .13], { r: [PI / 2, 0, 0] });
  add(j.head, sph(.016, 6), dark, [0, -.01, .205], { sh: false });
  j.jaw = J(j.head, [0, -.045, .05]); add(j.jaw, box(.05, .018, .13), dark, [0, 0, .06]);
  for (const s of [1, -1]) { add(j.head, cone(.032, .08, 5), fur, [.048 * s, .085, -.015], { r: [0, 0, -.25 * s] }); add(j.head, sph(.016, 6), eye, [.042 * s, .025, .075], { sh: false }); }
  for (const [x, z] of [[.075, .17], [-.075, .17], [.07, -.15], [-.07, -.15]]) {
    const L = J(j.body, [x, -.04, z]), Kn = J(L, [0, -.18, 0]);
    add(L, cap(.046, .12, 6), fur, [0, -.09, 0]); add(Kn, cap(.034, .11, 6), fur, [0, -.08, 0]); add(Kn, sph(.034, 6), dark, [0, -.16, .02]);
    j.legs.push(L);
  }
  j.tail = J(j.body, [0, .05, -.24]); add(j.tail, cone(.05, .3, 6), fur, [0, 0, -.14], { r: [-PI / 2, 0, 0] });
  return { kind: 'wolf', base, j, o, by0: .4 };
}

/* ---------- песчаный ползун ---------- */
function crawler(K, o) {
  const base = new Group(), j = { seg: [], legs: [] }, sh = K.mat(o.shell, { flatShading: true, roughness: .68, metalness: .12 }), sh2 = K.mat(o.shell2, { flatShading: true, roughness: .8 });
  const dark = K.mat('#241a12'), eye = K.glow(o.eye || '#ff9a3a', 2.4), N = 7;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), w = 1 - Math.abs(t - .25) * .55, sg = J(base, [0, .16, .48 - i * .17]);
    add(sg, top(.3, .5, 12), i % 2 ? sh2 : sh, [0, 0, 0], { s: [1.25 * w, .9 * w, .55] });
    add(sg, box(.6 * w, .035, .1), dark, [0, -.005, 0], { sh: false });
    for (const sd of [1, -1]) { const L = J(sg, [.3 * w * sd, .02, 0]); add(L, cyl(.02, .012, .3, 5), dark, [.1 * sd, -.08, 0], { r: [0, 0, sd * 1.05] }); L.userData.sd = sd; j.legs.push(L); }
    j.seg.push(sg);
  }
  j.head = J(j.seg[0], [0, .03, .13]); add(j.head, sph(.17, 10), sh2, [0, 0, .05], { s: [1.15, .72, 1] });
  for (const [x, y, z] of [[.06, .07, .19], [-.06, .07, .19], [.11, .04, .16], [-.11, .04, .16]]) add(j.head, sph(.022, 6), eye, [x, y, z], { sh: false });
  for (const s of [1, -1]) { const m = J(j.head, [.075 * s, -.03, .19]); add(m, cone(.032, .22, 6), sh, [0, 0, .1], { r: [PI / 2, 0, 0] }); j[s > 0 ? 'mL' : 'mR'] = m; add(j.head, cyl(.006, .003, .5, 4), dark, [.06 * s, .2, .05], { r: [-.9, 0, .3 * s], sh: false }); }
  base.scale.setScalar(o.sc || 1.3);
  return { kind: 'crawler', base, j, o };
}

/* ---------- рой стеклянных ос ---------- */
function swarm(K, o) {
  const base = new Group(), j = { w: [] }, R = rnd(11);
  const body = K.mat('#d9b35a', { transparent: true, opacity: .78, roughness: .15, metalness: .6, emissive: '#6a4410', emissiveIntensity: .5 });
  const stripe = K.mat('#2a1e12'), wing = K.mat('#d6ecff', { transparent: true, opacity: .38, roughness: .05, metalness: .9, side: 2, emissive: '#7ab4d4', emissiveIntensity: .45, depthWrite: false }), eye = K.glow('#ff5a3a', 1.8);
  for (let i = 0; i < (o.n || 11); i++) {
    const g = J(base), bd = J(g); const s = (.85 + R() * .4) * 2.3; bd.scale.setScalar(s);
    add(bd, sph(.034, 8), body, [0, 0, 0], { s: [1, 1, 1.15] }); add(bd, sph(.04, 8), body, [0, -.006, -.075], { s: [.9, .9, 1.75] });
    add(bd, box(.07, .014, .02), stripe, [0, 0, -.06], { sh: false }); add(bd, box(.062, .014, .02), stripe, [0, -.004, -.1], { sh: false });
    add(bd, sph(.026, 6), stripe, [0, .004, .046]); for (const e of [1, -1]) add(bd, sph(.01, 5), eye, [.014 * e, .012, .064], { sh: false });
    add(bd, cone(.009, .045, 5), stripe, [0, -.012, -.155], { r: [-PI / 2, 0, 0], sh: false });
    const wl = J(bd, [.018, .03, -.01]), wr = J(bd, [-.018, .03, -.01]);
    add(wl, pln(.13, .05), wing, [.065, 0, 0], { r: [-PI / 2, 0, 0], sh: false }); add(wr, pln(.13, .05), wing, [-.065, 0, 0], { r: [-PI / 2, 0, 0], sh: false });
    j.w.push({ g, bd, wl, wr, a0: R() * PI * 2, r: .25 + R() * .45, y: .4 + R() * .85, sp: (.7 + R() * .9) * (R() < .5 ? -1 : 1), bob: R() * 6 });
  }
  return { kind: 'swarm', base, j, o };
}

/* ---------- приёмник на ящике (голос из приёмника) и клетка (пленница профессора) ---------- */
function radioSet(K) {
  const base = new Group(), j = {}, M = K.mat;
  add(base, box(.36, .32, .28), M('#4a3a2a'), [0, .16, 0]);
  add(base, box(.4, .28, .22), M(WOOD, { roughness: .6 }), [0, .46, 0]);
  add(base, box(.24, .16, .01), M('#1a1612'), [-.03, .46, .111], { sh: false });
  j.dial = add(base, cyl(.045, .045, .012, 16), K.glow('#9dffb0', 1.6), [.13, .48, .112], { r: [PI / 2, 0, 0], sh: false });
  add(base, cyl(.006, .006, .5, 4), M('#222'), [.14, .82, -.05], { r: [0, 0, -.25], sh: false });
  return { kind: 'prop', base, j, fn: (F, R, s, A, k) => { const p = A === 'atk' || A === 'roar' ? 2.5 : 0; R.j.dial.material.emissiveIntensity = 1.4 + Math.sin(s * 7) * .4 + p; } };
}
function cage(K, inner) {
  const base = new Group(), j = {}, M = K.mat, iron = M('#2a2a2a', { metalness: .6, roughness: .45 });
  add(base, box(.62, .05, .56), M(WOOD), [0, .025, 0]); add(base, box(.62, .04, .56), iron, [0, 1.02, 0]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; add(base, cyl(.009, .009, .98, 4), iron, [Math.cos(a) * .3, .52, Math.sin(a) * .26], { sh: i % 2 === 0 }); }
  if (inner) { inner.base.scale.setScalar(.78); inner.base.position.set(0, .04, 0); base.add(inner.base); }
  return { kind: 'prop', base, j, fn: null };
}

/* ---------- анимация человека и великана ---------- */
function animHuman(F, R, s, A, k) {
  const j = R.j, o = R.o, ph = R.ph, br = Math.sin(s * 1.9 + ph), hv = o.heavy;
  let rS = [-.1, 0, -.09], lS = [.04, 0, .09], rE = -.28, lE = -.16, tx = .03 + br * .018, ty = 0, hx = -.03 + br * .01, hy = Math.sin(s * .6 + ph) * .16, dy = 0, lH = 0, rH = 0, lK = 0, rK = 0;
  if (o.two) { rS = [-.95, 0, .3]; lS = [-.85, 0, -.35]; rE = -.85; lE = -1.0; }
  if (o.fists) { rS = [-.6, 0, .14]; lS = [-.6, 0, -.14]; rE = -2.0; lE = -2.0; hx = .08; }
  if (o.lamp) { lS = [-.35, 0, .14]; lE = -1.3; }
  if (o.hunch) { tx += .3; hx -= .26; rS[0] -= .7; lS[0] -= .65; rE = -.25; lE = -.25; }
  if (hv) { tx += .05; rS[2] -= .1; lS[2] += .1; }
  if (o.tail) dy = .1 + Math.sin(s * 1.3 + ph) * .04;
  if (A === 'atk') {
    if (o.ranged) {
      const a = env(k, .22, .25), rc = k > .36 && k < .58 ? Math.sin((k - .36) / .22 * PI) : 0;
      rS = mix(rS, [-1.5, 0, .14], a); rE = lerp(rE, -.08, a); if (o.two) { lS = mix(lS, [-1.42, 0, -.42], a); lE = lerp(lE, -.6, a); }
      tx -= rc * .14; rS[0] += rc * .35; if (j.fx) { j.fx.visible = rc > .25; j.fx.scale.setScalar(.5 + rc); }
    } else {
      const u = k < .32 ? eo(k / .32) : k < .46 ? 1 - 1.5 * eo((k - .32) / .14) : -.5 * (1 - eio((k - .46) / .54));
      if (u >= 0) { rS[0] = lerp(rS[0], -2.75, u); rS[2] = lerp(rS[2], -.22, u); rE = lerp(rE, -1.15, u); ty -= .38 * u; tx -= .08 * u; }
      else { const v = -u * 2; rS[0] = lerp(rS[0], -.85, v); rS[2] = lerp(rS[2], .1, v); rE = lerp(rE, -.08, v); ty += .42 * v; tx += .26 * v; hx += .1 * v; }
      if (hv || o.both) { lS = [rS[0], 0, -rS[2]]; lE = rE; ty = 0; }
    }
  } else if (A === 'def') {
    const a = env(k, .16, .3);
    rS = mix(rS, [-1.35, 0, .72], a); lS = mix(lS, [-1.35, 0, -.72], a); rE = lerp(rE, -1.25, a); lE = lerp(lE, -1.25, a);
    tx += .14 * a; dy -= .045 * a; lH -= .35 * a; rH -= .35 * a; lK += .7 * a; rK += .7 * a;
  } else if (A === 'cast') {
    const a = env(k, .25, .3);
    rS = mix(rS, [-2.3, 0, -.32], a); if (!o.lamp) lS = mix(lS, [-2.3, 0, .32], a); else lS = mix(lS, [-2.6, 0, .1], a);
    rE = lerp(rE, -.15, a); lE = lerp(lE, -.15, a); hx -= .3 * a; tx -= .12 * a; dy += .03 * a;
  } else if (A === 'hit') {
    const a = k < .12 ? eo(k / .12) : 1 - eio((k - .12) / .88);
    tx -= .42 * a; hx -= .32 * a; rS[0] += .7 * a; lS[0] += .7 * a; rS[2] -= .3 * a; lS[2] += .3 * a;
  } else if (A === 'roar') {
    const a = env(k, .2, .3);
    rS = mix(rS, [-.6, 0, -1.45], a); lS = mix(lS, [-.6, 0, 1.45], a); rE = lerp(rE, -.3, a); lE = lerp(lE, -.3, a); tx -= .3 * a; hx -= .45 * a;
  } else if (A === 'cheer') {
    const a = env(k, .18, .3), bn = Math.abs(Math.sin(k * PI * 3));
    rS = mix(rS, [-2.95, 0, -.22], a); rE = lerp(rE, -.25, a); dy += .045 * bn * a; hx -= .2 * a;
  }
  if (A !== 'atk' && j.fx) j.fx.visible = false;
  const walk = Math.min(1, Math.max(F.walk || 0, Math.abs(F.lean || 0) * 2.2));
  if (walk > .01 && !o.tail) {
    const w = Math.sin(s * 13 + ph) * .55 * walk; lH -= w; rH += w; lK += Math.max(0, w) * .9; rK += Math.max(0, -w) * .9;
    if (!o.two && A !== 'atk') { rS[0] += w * .55; lS[0] -= w * .55; }
  }
  const lim = Math.max(F.fall || 0, F.die || 0);
  if (lim) { rS[2] -= .9 * lim; lS[2] += .9 * lim; rS[0] = lerp(rS[0], -.3, lim); lS[0] = lerp(lS[0], -.3, lim); lK = lerp(lK, .5, lim); rK = lerp(rK, .25, lim); hx = lerp(hx, -.4, lim); }
  j.rS.rotation.set(rS[0], rS[1], rS[2]); j.lS.rotation.set(lS[0], lS[1], lS[2]); j.rE.rotation.x = rE; j.lE.rotation.x = lE;
  j.torso.rotation.set(tx, ty, 0); j.head.rotation.set(hx, hy, 0); j.hips.position.y = R.hy0 + dy;
  if (j.lH) { j.lH.rotation.x = lH; j.rH.rotation.x = rH; j.lK.rotation.x = lK; j.rK.rotation.x = rK; }
  if (j.lamp) j.lamp.material.emissiveIntensity = 2.2 + Math.sin(s * 11 + ph) * .25 + Math.sin(s * 23) * .15;
  if (j.core) j.core.rotation.y = s * 1.2;
  if (j.crown) j.crown.forEach((c, i) => { const a = c.userData.a + s * .5; c.position.set(Math.cos(a) * .24, .38 + Math.sin(s * 1.7 + i) * .03, Math.sin(a) * .24); c.rotation.y = s + i; });
  R.base.rotation.x = -1.42 * eo(lim);
}

function animWolf(F, R, s, A, k) {
  const j = R.j, ph = R.ph, br = Math.sin(s * 2.6 + ph);
  let px = 0, py = 0, hx = .12 + Math.sin(s * .8 + ph) * .06, hy = Math.sin(s * .55 + ph) * .3, jaw = .06 + Math.max(0, br) * .04, fL = 0, bL = 0;
  const tail = Math.sin(s * 2.2 + ph) * .35;
  if (A === 'atk') {
    const u = k < .3 ? eo(k / .3) : k < .48 ? 1 - 1.6 * eo((k - .3) / .18) : -.6 * (1 - eio((k - .48) / .52));
    if (u >= 0) { px = .2 * u; py = -.06 * u; hx = lerp(hx, .35, u); fL = -.35 * u; bL = .45 * u; }
    else { const v = -u / .6; px = -.25 * v; py = .06 * v; hx = lerp(hx, -.15, v); jaw = .6 * v; fL = -1 * v; bL = .6 * v; }
  } else if (A === 'hit') { const a = k < .12 ? eo(k / .12) : 1 - eio((k - .12) / .88); px = .28 * a; hx -= .4 * a; jaw = .3 * a; }
  else if (A === 'roar' || A === 'def') { const a = env(k, .2, .3); hx = lerp(hx, -.55, a); jaw = lerp(jaw, .65, a); py = .03 * a; }
  const walk = Math.min(1, Math.max(F.walk || 0, Math.abs(F.lean || 0) * 2.2)), g = Math.sin(s * 15 + ph) * .6 * walk;
  j.body.rotation.x = px; j.body.position.y = R.by0 + py + br * .006;
  j.neck.rotation.x = hx * .5; j.head.rotation.set(hx * .5, hy, 0); j.jaw.rotation.x = jaw; j.tail.rotation.set(tail * .3 - .25, tail, 0);
  j.legs[0].rotation.x = fL + g; j.legs[1].rotation.x = fL - g; j.legs[2].rotation.x = bL - g; j.legs[3].rotation.x = bL + g;
  const lim = Math.max(F.fall || 0, F.die || 0); R.base.rotation.z = 1.45 * eo(lim); R.base.position.y = R.bp[1] + .06 * eo(lim);
}

function animCrawler(F, R, s, A, k) {
  const j = R.j, ph = R.ph; let up = 0, mo = .15 + Math.sin(s * 3 + ph) * .1, rec = 0;
  if (A === 'atk') { const u = k < .35 ? eo(k / .35) : k < .5 ? 1 - eo((k - .35) / .15) * .4 : .6 * (1 - eio((k - .5) / .5)); up = u; mo = k > .35 && k < .5 ? .05 : .55 * u; }
  else if (A === 'roar') { up = env(k, .2, .3) * .8; mo = .6 * up; }
  else if (A === 'hit') rec = k < .12 ? eo(k / .12) : 1 - eio((k - .12) / .88);
  const walk = Math.min(1, Math.max(F.walk || 0, Math.abs(F.lean || 0) * 2.2)), lim = Math.max(F.fall || 0, F.die || 0);
  j.seg.forEach((sg, i) => { const f = Math.max(0, 1 - i / 3); sg.rotation.x = -(up * .55 - rec * .2) * f; sg.position.y = .16 + up * .3 * f * f + Math.sin(s * 3 - i * .8 + ph) * .012 * (1 - lim); sg.rotation.y = Math.sin(s * 1.5 - i * .5 + ph) * .06; });
  j.legs.forEach((L, i) => { L.rotation.x = Math.sin(s * (6 + walk * 10) + i * .9) * (.18 + walk * .3) * (1 - lim); L.rotation.z = L.userData.sd * lim * 1.2; });
  j.mL.rotation.y = -mo; j.mR.rotation.y = mo; R.base.position.y = R.bp[1] - .05 * lim; R.base.rotation.z = .3 * eo(lim);
}

function animSwarm(F, R, s, A, k) {
  const j = R.j, lim = Math.max(F.fall || 0, F.die || 0);
  let tight = 0, fwd = 0, scat = 0;
  if (A === 'atk') { const u = k < .3 ? eo(k / .3) : 1 - eio((k - .3) / .7); tight = u; fwd = u * .45; }
  else if (A === 'hit') scat = k < .1 ? eo(k / .1) : 1 - eio((k - .1) / .9);
  else if (A === 'roar' || A === 'def') tight = env(k, .2, .3) * .6;
  for (const w of j.w) {
    const a = s * w.sp + w.a0, r = w.r * (1 - .55 * tight) * (1 + .7 * scat), x = Math.cos(a) * r, z = Math.sin(a) * r * .75 + fwd;
    const y = lerp(w.y + Math.sin(s * 2.3 + w.bob) * .08 - tight * .15, .04, eo(lim));
    w.g.position.set(x, y, z); w.bd.rotation.y = Math.atan2(-Math.sin(a) * w.sp, Math.cos(a) * w.sp * .75); w.bd.rotation.z = lim * 1.3;
    const fl = lim > .9 ? 0 : Math.sin(s * 55 + w.bob) * .7; w.wl.rotation.z = fl; w.wr.rotation.z = -fl;
  }
}
const ANIM = { human: animHuman, wolf: animWolf, crawler: animCrawler, swarm: animSwarm };

/* ---------- сборка фигуры ---------- */
function finish(kits, rigs, w, h, extra) {
  const root = new Group(); const mats = [];
  for (const K of kits) mats.push(...K.mats);
  rigs.forEach((R, i) => { R.ph = R.ph == null ? i * 1.7 + .4 : R.ph; R.bp = R.bp || [0, 0, 0]; R.base.position.set(R.bp[0], R.bp[1], R.bp[2]); R.base.rotation.order = 'YXZ'; R.base.rotation.y = R.by || 0; root.add(R.base); });
  return Object.assign({
    root, rigs, mats, w, h,
    anim(F, s, dt) {
      let A = null, k = 0; if (F.act) { k = (performance.now() - F.act.t0) / F.act.d; if (k >= 1) F.act = null; else A = F.act.k; }
      for (const R of rigs) {
        let a = A, kk = k; if (a && R.lag) { kk = (k - R.lag) / (1 - R.lag); if (kk < 0) a = null; }
        if (R.kind === 'prop') { if (R.fn) R.fn(F, R, s, a, cl(kk)); continue; }
        ANIM[R.kind](F, R, s, a, cl(kk));
      }
    }
  }, extra || {});
}
// отряд врагов: вожак впереди, остальные чуть позади
const SPOTS = { 1: [[0, 0]], 2: [[-.26, .1], [.34, -.2]], 3: [[0, .16], [-.46, -.2], [.46, -.26]] };
function crowd(K, list, o) {
  const rigs = list.map((sp, i) => { const R = sp.kind ? sp : human(K, sp), p = (SPOTS[list.length] || SPOTS[3])[i] || [0, 0]; R.bp = [p[0], 0, p[1]]; R.by = -p[0] * .35; R.lag = i ? i * .07 : 0; R.base.scale.setScalar(sp.sc || (i ? 1 : 1.1)); return R; });
  const hh = Math.max(...list.map((sp, i) => 1.18 * (sp.sc || (i ? 1 : 1.1)))), ww = list.length === 1 ? .7 * (list[0].sc || 1.1) : list.length === 2 ? 1.25 : 1.55;
  return finish([K], rigs, (o && o.w) || ww, (o && o.h) || hh, o);
}

/* ---------- герои ---------- */
const ARCHS = {
  blade: { top: '#6a6a44', pants: '#4a3f2e', boots: '#2b2119', hat: 'brim', hatc: '#6e5435', weapon: 'machete', bandolier: 1, rolled: 1 },
  ranger: { top: '#5b3a26', pants: '#3e3a33', boots: '#231a14', hat: 'aviator', hatc: '#4a2f1e', weapon: 'pistol', ranged: 1 },
  seer: { top: '#857a62', pants: '#4b4538', boots: '#2b2119', glasses: 1, satchel: 1, weapon: 'hammer', left: 'book' },
  bard: { top: '#6e7880', vest: '#3d3a35', pants: '#3b3832', boots: '#1f1a16', hat: 'flatcap', hatc: '#4a4540', weapon: 'camera', two: 1, ranged: 1 },
  keeper: { top: '#2f3a46', coat: '#2f3a46', pants: '#2a2e33', boots: '#1d1a17', hat: 'knit', hatc: '#7b2f2a', left: 'lantern', weapon: 'club', lamp: 1 }
};
// облик по умолчанию, если игрок его не выбирал: как на рисунках призваний
const ALOOK = {
  blade: { sex: 'm', skin: '3', hair: 'short', hc: 'brown', ex: ['beard'] }, ranger: { sex: 'f', skin: '2', hair: 'braid', hc: 'red', ex: [] },
  seer: { sex: 'm', skin: '2', hair: 'curly', hc: 'black', ex: ['glasses'] }, bard: { sex: 'm', skin: '3', hair: 'short', hc: 'black', ex: [] },
  keeper: { sex: 'm', skin: '1', hair: 'short', hc: 'grey', ex: ['beard'] }
};
export function buildHero(h) {
  const K = Kit(), L = h.look || ALOOK[h.arch] || {}, ex = L.ex || [], f = L.sex === 'f', A = ARCHS[h.arch] || ARCHS.blade;
  const o = Object.assign({}, A, { sex: f ? 'f' : 'm', skin: SKIN[L.skin] || SKIN[2], hair: L.hair || (f ? 'long' : 'short'), hc: HAIR[L.hc] || HAIR.brown, scarf: h.col || '#f2c14e',
    glasses: A.glasses || ex.includes('glasses'), beard: !f && ex.includes('beard'), scar: ex.includes('scar') });
  const R = human(K, o);
  return finish([K], [R], .62, 1.2, { ranged: !!o.ranged });
}

/* ---------- враги: облик по имени врага (номера в FOES зависят от порядка скриптов) ---------- */
const DROWN = '#73856b', PALE = '#b8bba9', KHAKI = '#5d5940';
const marauder = (x) => Object.assign({ skin: SKIN[2 + (x.i || 0) % 3], top: KHAKI, pants: '#3f3a2c', boots: '#231c15', mask: '#2a2622', hair: 'short', hc: HAIR.black }, x);
const faceless = (x) => Object.assign({ face: 'none', skin: '#cfc2b2', cloak: '#5a5341', top: '#4a4436', pants: '#3a3428', hat: 'hood', hunch: 0 }, x);
const drowned = (x) => Object.assign({ face: 'drown', skin: DROWN, eyes: '#7dff8a', top: '#4b4a36', pants: '#3c3a2c', boots: '#2a2a22', hunch: 1, hair: 'bald' }, x);
const sentinel = (x) => Object.assign({ face: 'skull', skin: '#8f9c88', eyes: '#7dff9a', top: '#4a4f3c', coat: '#4a4f3c', pants: '#3a3e30', hat: 'helmet', hatc: '#3f4434', weapon: 'rifle', two: 1, ranged: 1 }, x);
const professor = { skin: SKIN[1], top: '#6d5f4a', coat: '#6d5f4a', pants: '#3e3830', glasses: 1, beard: 1, hair: 'short', hc: HAIR.grey, hat: 'bowler', hatc: '#2a2420', weapon: 'cane' };
const porter = (i) => ({ skin: SKIN[3 + i % 2], top: '#7a6e55', pants: '#4a4232', pack: '#5e4a30', hair: 'short', hc: HAIR.black, weapon: 'club', rolled: 1, sc: 1 });

const FOE_BUILD = {
  0: () => { const K = Kit(), mk = (sc, x, z, by) => { const R = wolf(K, { fur: '#8497a2', dark: '#22292d' }); R.base.scale.setScalar(sc); R.bp = [x, 0, z]; R.by = by; return R; };
    const rigs = [mk(1.25, 0, .15, 0), mk(1.05, -.55, -.25, .25), mk(1, .55, -.32, -.2)]; rigs[1].lag = .08; rigs[2].lag = .14; return finish([K], rigs, 1.55, .85); },
  1: () => { const K = Kit(), R = golem(K, { stone: '#827f6c', stone2: '#6c6a5a', seam: '#c8ff6a', moss: '#4c6a34', eyes2: 1, hunch: 1, arm: 1.2, seed: 5 }); R.base.scale.setScalar(1.05); return finish([K], [R], 1.15, 1.7); },
  2: () => { const K = Kit(), R = swarm(K, { n: 9 }); return finish([K], [R], 1.25, 1.45); },
  3: () => crowd(Kit(), [drowned({ sc: 1.18 })]),
  4: () => crowd(Kit(), [marauder({ hat: 'brim', hatc: '#4a3a28', weapon: 'machete', i: 0 }), marauder({ weapon: 'knife', i: 1 }), marauder({ weapon: 'club', i: 2, sex: 'f', hair: 'braid' })]),
  5: () => { const K = Kit(), R = crawler(K, { shell: '#a8875a', shell2: '#7d6240', sc: 1.35 }); return finish([K], [R], 1.25, .95); },
  6: () => { const K = Kit(), R = golem(K, { stone: '#9a958a', stone2: '#7f7a70', seam: '#5fe6ff', seed: 7 }); R.base.scale.setScalar(1.25); return finish([K], [R], 1.25, 2.05); },
  7: () => crowd(Kit(), [faceless({ sc: 1.15 }), faceless({ cloak: '#4f4a3a' }), faceless({ cloak: '#625a46' })]),
  8: () => { const K = Kit(), R = golem(K, { stone: '#a69a84', stone2: '#877c69', seam: '#ffc04a', crown: 1, seed: 9 }); R.base.scale.setScalar(1.62); return finish([K], [R], 1.6, 2.75); },
  9: () => crowd(Kit(), [Object.assign({ sc: 1.1 }, professor), porter(0), porter(1)]),
  10: () => crowd(Kit(), [{ skin: SKIN[2], top: '#4e5640', pants: '#3a3d30', radio: 1, headset: 1, hat: 'peaked', hatc: '#4e5640', weapon: 'pistol', ranged: 1, hair: 'short', hc: HAIR.red, sc: 1.12 }]),
  11: () => crowd(Kit(), [{ skin: SKIN[1], top: '#3b2f3a', vest: '#3b2f3a', sleeve: '#d9d2c0', pants: '#2a2428', hat: 'bowler', hatc: '#1e1a1c', weapon: 'cards', hair: 'short', hc: HAIR.black, sc: 1.05 },
    { skin: SKIN[4], top: '#2a2a2c', pants: '#222224', bulk: 1.35, weapon: null, fists: 1, hair: 'bald', sc: 1.18 }]),
  12: () => crowd(Kit(), [{ skin: SKIN[3], top: '#d6cfc0', bare: 1, pants: '#3a3a44', gloves: '#9c2a22', bulk: 1.4, fists: 1, hair: 'short', hc: HAIR.black, scar: 1, sc: 1.2 }]),
  13: () => crowd(Kit(), [{ face: 'skull', skin: PALE, eyes: '#9ff0ff', top: '#4a3324', pants: '#3a3026', hat: 'leather', hatc: '#3a2618', scarf: '#8f8a7a', hunch: 1, sc: 1.12 }]),
  14: () => { const K = Kit(), G = Kit(true), ghost = human(G, { face: 'none', top: '#9fd8c8', skin: '#bfeee0', eyes: '#d8fff0', tail: 1, coat: '#7fbfb0', hat: 'peaked', hatc: '#6fa898' });
    ghost.bp = [-.25, 0, -.12]; ghost.base.scale.setScalar(1.15); const r = radioSet(K); r.bp = [.38, 0, .18]; r.by = -.4; return finish([K, G], [ghost, r], 1.25, 1.4); },
  15: () => crowd(Kit(), [{ skin: SKIN[2], top: '#3f4636', pants: '#2f3328', hat: 'peaked', hatc: '#3f4636', weapon: 'rifle', two: 1, ranged: 1, hair: 'short', hc: HAIR.brown, beard: 1, bulk: 1.12, sc: 1.2 }]),
  16: () => crowd(Kit(), [{ face: 'none', skin: '#d4c8b8', top: '#3b3530', coat: '#3b3530', pants: '#2b2622', hat: 'bowler', hatc: '#1c1a18', weapon: 'mic', sc: 1.2 }]),
  17: () => { const K = Kit(), G = Kit(true), ing = human(G, { sex: 'f', face: 'n', top: '#a9c4d0', skin: '#d8eef6', eyes: '#e8fbff', hair: 'long', hc: '#cfe2ea', tail: 1, hunch: 1 });
    const prof = human(K, professor); prof.bp = [-.32, 0, .14]; prof.base.scale.setScalar(1.1); const c = cage(K, ing); c.bp = [.42, 0, -.2]; c.by = -.3;
    const p = human(K, porter(0)); p.bp = [-.7, 0, -.3]; p.lag = .1; return finish([K, G], [prof, c, p], 1.6, 1.3); },
  18: () => crowd(Kit(), [sentinel({ sc: 1.15 }), sentinel({}), sentinel({ hat: 'peaked' })]),
  19: () => crowd(Kit(), [drowned({ sc: 1.15, skin: '#6e8278', top: '#3e463e' })]),
  20: () => crowd(Kit(), [{ skin: SKIN[1], top: '#2d2b2e', pants: '#252327', hat: 'bowler', hatc: '#1a181a', weapon: 'pistol', ranged: 1, hair: 'short', hc: HAIR.brown, sc: 1.1 }, marauder({ mask: null, weapon: 'club', i: 1, top: '#4a4038' }), marauder({ mask: null, weapon: 'knife', i: 2, top: '#40392f' })]),
  21: () => crowd(Kit(), [{ skin: SKIN[3], top: '#7b5b3a', rolled: 1, pants: '#4a3e2c', hat: 'brim', hatc: '#5a4a34', beard: 1, hc: HAIR.grey, hair: 'short', weapon: 'pick', sc: 1.12 }, { sex: 'f', skin: SKIN[3], top: '#5f5a4a', pants: '#3e392e', hair: 'braid', hc: HAIR.black, weapon: 'knife', sc: .95 }]),
  22: () => crowd(Kit(), [marauder({ mask: '#1e1e22', hat: 'flatcap', hatc: '#2e2e33', top: '#3a3d42', coat: '#3a3d42', weapon: 'pistol', ranged: 1, i: 1 }), marauder({ top: '#45403a', weapon: 'knife', i: 0 }), marauder({ top: '#4a4438', weapon: 'club', i: 2 })])
};
// вторая фаза: облик меняется
const FOE_P2 = {
  15: () => crowd(Kit(), [{ skin: SKIN[2], top: '#3f4636', pants: '#2f3328', hat: 'peaked', hatc: '#3f4636', weapon: 'flare', ranged: 1, hair: 'short', hc: HAIR.brown, beard: 1, bulk: 1.12, sc: 1.2 }]),
  16: () => { const G = Kit(true), R = human(G, { face: 'none', top: '#8fb0c0', coat: '#7a98a8', skin: '#c8e0ea', eyes: '#e0f6ff', tail: 1, hat: 'bowler', hatc: '#5a7888', arm: 1.25 }); R.base.scale.setScalar(1.25); return finish([G], [R], .9, 1.5); },
  17: () => { const G = Kit(true), R = human(G, { sex: 'f', top: '#a9c4d0', skin: '#d8eef6', eyes: '#e8fbff', hair: 'long', hc: '#cfe2ea', tail: 1, arm: 1.6 }); R.base.scale.setScalar(1.4); return finish([G], [R], 1.1, 1.65); },
  18: () => crowd(Kit(), [sentinel({ sc: 1.3, coat: '#3d4232', hunch: 1 })]),
  19: () => crowd(Kit(), [drowned({ sc: 1.12, skin: '#6e8278', top: '#3e463e' }), faceless({ hat: 'peaked', hatc: '#2e3338', top: '#3a3f44', cloak: null, coat: '#3a3f44', pants: '#2e3338', face: 'none' })])
};
const FOE_N = ['Туманные волки', 'Хозяин подвесного моста', 'Рой стеклянных ос', 'Утопленник из трясины', 'Мародёры в овраге', 'Песчаный ползун', 'Страж руин', 'Безликие',
  'Страж Спящего Колосса', 'Профессор и носильщики', 'Беглый радист', 'Шулер и телохранитель', 'Бывший боксёр Бруно', 'Мертвец в лётном шлеме', 'Голос из приёмника',
  'Начальник охраны буровой', 'Хранитель эфира', 'Профессор Вальд и его пленница', 'Часовые зелёного неба', 'Утопленник с отмели', 'Заказчик и подручные', 'Отчаявшийся старатель', 'Контрабандисты'];
export function buildFoe(m) {
  const i = FOE_N.indexOf(m.name), f = (m.ph2 && FOE_P2[i]) || FOE_BUILD[i] || FOE_BUILD[4], B = f();
  const sc = m.el && !m.boss ? 1.1 : 1; if (sc !== 1) { B.root.scale.setScalar(sc); B.w *= sc; B.h *= sc; }
  return B;
}
