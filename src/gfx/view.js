// 舞台：段ボール箱の中の町。心臓部の state と ev を受け取り、描いて動かす。決まりは持たない。
import { T, load, got } from './assets.js';
import { toon, tex, rimToon, inkMat, faceMat } from './toon.js';
import { Cat, Kid, faceSheet, LOOK } from './cat.js';
import { Carton, seat, paw } from './carton.js';
import { SET, PX, ground, backdrop, cutout, CUT, kraft, stencil, THEME } from './paper.js';
import { CATS, IDS } from '../core/cats.js';

const ROT = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]; // 向き 0上 1右 2下 3左
const M = { x: 1.1, b: 1.15, f: 0.85 };
const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const turnTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
let R, scene, cam, stage, actors, sun, nushi, W = 1, H = 1, s = null, known = () => false;
const V = { t: 0, busy: false, speed: 1, shake: 0, punch: 0, mx: 0, my: 0, cats: new Map(), boxes: new Map(), kid: null, ghost: null, fx: [], idle: 0, low: false, onSound: () => {} };
export { V };
const PROP_INK = inkMat(0.014);

export async function init(canvas, { low = false } = {}) {
  V.low = low; R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(Math.min(low ? 1 : 2, devicePixelRatio || 1));
  scene = new T.Scene(); scene.background = new T.Color('#b4e2c9'); cam = new T.PerspectiveCamera(24, 1, 1, 120);
  V.hemi = new T.HemisphereLight('#fff8ee', '#b3a0cc', 1.75); scene.add(V.hemi); sun = new T.DirectionalLight('#fff1d6', 2.5); sun.position.set(-5, 11, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; scene.add(sun, sun.target);
  stage = new T.Group(); actors = new T.Group(); scene.add(stage, actors);
  await Promise.all([load('kid', 'kid'), load('nushi', 'head'), load('nushi', 'paw')]);
  V.kid = new Kid(); actors.add(V.kid.g); makeNushi(); V.ghost = new Carton(true); V.ghost.g.visible = false; actors.add(V.ghost.g); makeMarks(); makePaws(); makeRoom();
}
export const need = (list, place) => Promise.all([...list.map((k) => load('cat', k)), ...SET[place].props.map((k) => load('prop', k)), ...(place === 2 ? [load('prop', 'pipe')] : [])]);

// ---- 部屋と大猫 ----
function makeRoom() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); const col = ['#b4e2c9', '#c0e9d3', '#a9d9bf'];
  for (let i = 0; i < 8; i++) { let x = -((i * 397) % 512); for (let k = 0; x < 1024; k++) { g.fillStyle = col[(i * 2 + k) % 3]; g.fillRect(x, i * 128, 512, 128); g.strokeStyle = 'rgba(40,100,80,.13)'; g.lineWidth = 3; for (let q = 1; q < 5; q++) { const y = i * 128 + q * 25; g.beginPath(); g.moveTo(x + 8, y); g.bezierCurveTo(x + 170, y + 9 * Math.sin(i + q), x + 340, y - 9 * Math.cos(q * 2 + k), x + 504, y); g.stroke(); } g.fillStyle = 'rgba(40,95,80,.38)'; g.fillRect(x, i * 128, 5, 128); x += 512; } g.fillStyle = 'rgba(40,95,80,.38)'; g.fillRect(0, i * 128, 1024, 6); }
  const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 8); const f = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshToonMaterial({ map: t })); f.rotation.x = -Math.PI / 2; f.position.y = -0.12; f.receiveShadow = true; scene.add(f);
}
function makeNushi() {
  const geo = got('nushi', 'head'); const L = { ...LOOK.mawa, base: '#9fb0cc', eye: '#ffb52e', shape: 'big', light: '#ffffff' };
  const col = (g, head) => { const p = g.attributes.position, c = g.attributes.color, k = new T.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ao = c.getX(i); let h = '#a7b7d3'; if (head) { const m = Math.abs(x); if ((y > 0.42 && z > -0.6 && (m < 0.09 || Math.abs(m - 0.3) < 0.075) && y > 0.45 + m * 0.5) || (m > 0.88 && Math.abs(((y + 0.42) % 0.34) - 0.17) < 0.06 && y > -0.75 && y < 0.35)) h = '#7487ad'; if ((x / 0.5) ** 2 + ((y + 0.42) / 0.36) ** 2 < 1 && z > 0) h = '#ffffff'; if ((x / 0.115) ** 2 + ((y + 0.125) / 0.07) ** 2 < 1 && z > 0.9) h = '#e8838a'; if (y > 0.62 && z > 0.02 && Math.abs(m - 0.8) < 0.15 && y < 1.12) h = '#ffb9b9'; } else { if (y > -0.12 || z > 0.3) h = '#ffffff'; else if (Math.abs(((y + 1.2) % 0.3) - 0.15) < 0.05) h = '#7487ad'; } k.set(h); c.setXYZ(i, k.r * ao, k.g * ao, k.b * ao); } };
  if (!geo.userData.dyed) { col(geo, true); col(got('nushi', 'paw'), false); geo.userData.dyed = 1; }
  const sheet = tex(faceSheet({ ...L, nose: 'rgba(0,0,0,0)' }), { premultiplyAlpha: true }); const m = faceMat(sheet, [-0.12, 1.12, 0.25, 0]); const ink = inkMat(0.022);
  nushi = { g: new T.Group(), head: new T.Group(), paws: [], m, t: 0, up: 0, upTo: 1, ex: 0, look: 0, lookTo: 0, blink: 3, hold: 0 }; const a = new T.Mesh(geo, m), b = new T.Mesh(geo, ink); a.castShadow = true; nushi.head.add(a, b);
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const w = new T.Mesh(new T.CylinderGeometry(0.006, 0.018, 1.5, 5).translate(0, 0.75, 0), new T.MeshBasicMaterial({ color: '#ffffff' })); w.position.set(q * 0.55, -0.3 - i * 0.1, 0.85); w.rotation.set(0.2, 0, -q * (1.36 + i * 0.16)); nushi.head.add(w); }
  for (const q of [-1, 1]) { const p = new T.Group(); const pg = got('nushi', 'paw'); const o = new T.Mesh(pg, rimToon()); o.castShadow = true; p.add(o, new T.Mesh(pg, ink)); p.userData.s = q; nushi.paws.push(p); nushi.g.add(p); } nushi.g.add(nushi.head); scene.add(nushi.g);
}
export function setNushi({ ex, hold = 0, up }) { if (ex !== undefined) { nushi.ex = ex; nushi.hold = hold; } if (up !== undefined) nushi.upTo = up; }

// ---- 舞台を作る ----
const wallMat = new Map();
function wallGeo(w, h, d) { return new T.BoxGeometry(w, h, d); }
export function setStage(st, fnKnown) {
  known = fnKnown ?? known; s = st; for (const o of [...stage.children]) { stage.remove(o); o.traverse((q) => { if (q.userData.own) { q.geometry?.dispose(); [q.material].flat().forEach((m) => { m.map?.dispose(); m.dispose(); }); } }); }
  const cw = st.W + M.x * 2, ch = st.H + M.b + M.f, cz = (M.f - M.b) / 2; V.dim = { cw, ch, cz }; const own = (o) => { o.userData.own = true; stage.add(o); return o; };
  const g = own(new T.Mesh(new T.PlaneGeometry(cw, ch), new T.MeshToonMaterial({ map: tex(ground(st, M)) }))); g.rotation.x = -Math.PI / 2; g.position.set(0, 0, cz); g.receiveShadow = true;
  const TH = 0.13, HB = 2.25, HS = 1.5, kr = (w, h, o) => new T.MeshToonMaterial({ map: tex(kraft(w * 90, h * 90, o)) });
  const edge = (w) => { const t = tex(kraft(256, 22, { flute: true, base: '#e8c48c' })); t.wrapS = T.RepeatWrapping; t.repeat.set(w / 1.6, 1); return new T.MeshToonMaterial({ map: t }); };
  const put = (w, h, d, x, y, z, mats) => { const o = own(new T.Mesh(wallGeo(w, h, d), mats)); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = true; return o; };
  const bz = cz - ch / 2, fz = cz + ch / 2, sky = new T.MeshToonMaterial({ map: tex(backdrop(st.place)) }), kd = kr(cw, HB, { seed: 4 }), e = edge(cw);
  put(cw + TH * 2, HB, TH, 0, HB / 2 - 0.1, bz - TH / 2, [e, e, e, e, sky, kd]);
  for (const q of [-1, 1]) { const m = kr(ch, HS, { seed: 6 + q, base: '#cf9c5c', print: (c, w, h) => { stencil(c, q < 0 ? 'こわれもの' : '天地無用', w * 0.5, h * 0.52, 62, '#8a4a30', { alpha: 0.75 }); } }); const ed = edge(ch); put(TH, HS, ch, q * (cw / 2 + TH / 2), HS / 2 - 0.1, cz, q < 0 ? [m, ed, ed, ed, ed, ed] : [ed, m, ed, ed, ed, ed]);
    const fl = own(new T.Mesh(wallGeo(2.6, TH, ch), [ed, ed, kr(2.6, ch, { seed: 9, base: '#e2b678' }), ed, ed, ed])); fl.geometry.translate(1.3, 0, 0); fl.position.set(q * (cw / 2 + TH), HS - 0.1, cz); fl.rotation.set(0, q < 0 ? Math.PI : 0, 0); fl.rotation.z = q < 0 ? 0 : 0; const tilt = new T.Group(); tilt.position.copy(fl.position); fl.position.set(0, 0, 0); tilt.rotation.z = q * -0.42; stage.remove(fl); tilt.add(fl); stage.add(tilt); fl.receiveShadow = true; }
  put(cw + TH * 2, 0.36, TH, 0, 0.08, fz + TH / 2, [e, e, e, e, kr(cw, 0.36, { seed: 12, base: '#c9954f' }), kd]);
  // 切り抜きの家
  V.sway = []; SET[st.place].back.forEach(([n, u, dz, k], i) => { const c = cutout(n, i + st.place), [pw, ph] = CUT[n]; const w = (pw / 150) * k * (cw / 12.2), h = (ph / 150) * k * (cw / 12.2); const t = tex(c); const x = u * (cw / 2 - w * 0.42), z = bz + 0.24 + dz * 2.2; for (const [off, col] of [[-0.07, '#b98650'], [-0.035, '#cf9f66'], [0, null]]) { const o = own(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshToonMaterial({ map: t, alphaTest: 0.5, side: T.DoubleSide }))); if (col) o.material.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = vec3(${new T.Color(col).toArray().map((v) => v.toFixed(3)).join(',')});`); }; if (col) o.material.customProgramCacheKey = () => col; o.position.set(x + off * 0.5, h / 2 - 0.02, z + off); o.castShadow = !col; o.receiveShadow = true; } });
  // 糸でつった雲。糸は段ボールの奥のふちにテープで留める（天井からつると、のぞく大猫の目に糸がかぶる）
  for (let i = 0; i < 4; i++) {
    const hang = new T.Group(); hang.position.set((i - 1.5) * cw * 0.27 + (i === 2 ? 1.2 : 0.4), HB - 0.1, bz); // 3つ目は、大猫の目の下をよける
    stage.add(hang); V.sway.push(hang);
    const to = new T.Vector3(0, 2.02 + (i % 2) * 0.3 - (HB - 0.1), 0.5 + (i % 2) * 0.35), put2 = (o) => { o.userData.own = true; hang.add(o); return o; };
    const o = put2(new T.Mesh(new T.PlaneGeometry(1.5 - i * 0.12, 0.8 - i * 0.06), new T.MeshBasicMaterial({ map: tex(cutout('cloud')), alphaTest: 0.5, color: st.place === 5 ? '#ffd9c4' : '#ffffff' }))); o.position.copy(to);
    const line = put2(new T.Mesh(new T.CylinderGeometry(0.012, 0.012, to.length(), 5), new T.MeshBasicMaterial({ color: '#b98a5c' }))); line.position.copy(to).multiplyScalar(0.5); line.position.z -= 0.012; line.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().normalize());
    const tape = put2(new T.Mesh(new T.BoxGeometry(0.2, 0.05, TH + 0.05), new T.MeshToonMaterial({ color: '#fff3d6' }))); tape.position.set(0, 0.005, -TH / 2);
  }
  // 置き物
  const P = SET[st.place].props; for (let y = 0; y < st.H; y++) for (let x = 0; x < st.W; x++) { const c = st.cells[y][x]; const n = c === '#' ? P[(x * 7 + y * 13 + st.seed) % P.length] : c === 'A' ? 'pipe' : null; if (!n) continue; const o = new T.Group(); const a = new T.Mesh(got('prop', n), rimToon()); a.castShadow = a.receiveShadow = true; o.add(a, new T.Mesh(got('prop', n), PROP_INK)); const [X, Z] = at(x, y); o.position.set(X, 0, Z); o.scale.setScalar(n === 'pipe' ? 1.06 : 1.12); o.rotation.y = n === 'pipe' ? (x < st.W / 2 ? 0.7 : -0.7) : n === 'wall' ? 0 : ((x * 5 + y * 3) % 5 - 2) * 0.12; stage.add(o); }
  // ベルト
  V.belt = null; const by = st.cells.findIndex((l) => /[{}]/.test(l)); if (by >= 0) { const l = st.cells[by], x0 = l.search(/[{}]/), n = l.match(/[{}]/g).length, d = l.includes('}') ? 1 : -1; const c = document.createElement('canvas'); c.width = 96; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#5a6472'; q.fillRect(0, 0, 96, 96); q.fillStyle = '#6c7787'; q.fillRect(0, 6, 96, 84); q.fillStyle = '#4b5462'; q.fillRect(0, 6, 5, 84); q.strokeStyle = '#ffd35c'; q.lineWidth = 11; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.moveTo(48 - d * 13, 26); q.lineTo(48 + d * 13, 48); q.lineTo(48 - d * 13, 70); q.stroke(); const t = tex(c); t.wrapS = T.RepeatWrapping; t.repeat.set(n, 1); const o = own(new T.Mesh(new T.BoxGeometry(n, 0.07, 0.92), new T.MeshToonMaterial({ map: t }))); const [X, Z] = at(x0 + (n - 1) / 2, by); o.position.set(X, 0.015, Z); o.receiveShadow = true; V.belt = { t, d }; }
  // 登場する物
  for (const c of V.cats.values()) { actors.remove(c.g); c.dispose(); } V.cats.clear(); for (const b of V.boxes.values()) actors.remove(b.g); V.boxes.clear(); for (const f of V.fx) f.o && actors.remove(f.o); V.fx = [];
  for (const c of st.cats) putCat(c);
  const [kx, kz] = at(...st.p); V.kid.g.position.set(kx, 0, kz); V.kid.face = 0; V.kid.pose = 'stand'; clearGhost(); drawPaws(st); spread(); resize();
}
function putCat(c) { const k = new Cat(c.k, { known: known(c.k), place: CATS[c.k].place }); const [x, z] = at(c.x, c.y); k.g.position.set(x, 0, z); k.home = [x, z]; k.g.rotation.y = ROT[c.d]; k.face = ROT[c.d]; k.idle = 0; if (!known(c.k)) { k.q = new T.Sprite(qMat()); k.q.scale.setScalar(0.42); k.q.position.y = (k.info.hy + k.info.hr) * k.info.size + 0.42; k.g.add(k.q); } actors.add(k.g); V.cats.set(c.id, k); return k; }
// 見抜いた猫に、赤い首輪を付けなおす
export function renew(c) { const k = V.cats.get(c.id); if (!k) return; actors.remove(k.g); k.dispose(); const n = putCat(c); n.setEx(4, 1.4); stars(n.g.position, 14); }
// 出荷した猫が、町へ帰ってくる（上から、ひょいと降りる）
function comeIn(list, delay) { list.forEach((e, i) => { const c = s.cats.find((q) => q.id === e.id); if (!c) return; let k = null; job(0.34, (t, first) => { if (first) { k = putCat(c); k.pose = 'air'; V.onSound('hop', i); } k.g.position.y = (1 - t) * (1 - t) * 2.6; k.g.scale.setScalar(Math.min(1, 0.4 + t)); }, () => { if (!k) return; k.pose = 'stand'; k.g.position.y = 0; puff(k.g.position, 4); }, delay + i * 0.07); }); return list.length ? 0.36 + list.length * 0.07 : 0; }
export const at = (x, y) => [x - (s.W - 1) / 2, y - (s.H - 1) / 2];
// まだ見抜いていない猫の頭の上の「？」
let qm = null; const qMat = () => (qm ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#4a3038'; g.beginPath(); g.arc(48, 44, 38, 0, 7); g.moveTo(36, 78); g.lineTo(48, 95); g.lineTo(60, 78); g.fill(); g.fillStyle = '#ffce3a'; g.beginPath(); g.arc(48, 44, 32, 0, 7); g.fill(); g.fillStyle = '#4a3038'; g.font = '900 52px "HGPSoeiKakugothicUB","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 48, 47); return new T.SpriteMaterial({ map: tex(c), depthTest: false, transparent: true }); })());
// 同じマスに2匹いる時は、少しずらす
function spread() { const m = new Map(); for (const c of s.cats) { const k = `${c.x},${c.y}`; m.set(k, [...(m.get(k) ?? []), c.id]); } for (const [, l] of m) l.forEach((id, i) => { const c = V.cats.get(id); if (c) c.off = l.length > 1 ? [(i - (l.length - 1) / 2) * (l.length > 2 ? 0.36 : 0.5), i % 2 ? 0.12 : -0.1] : [0, 0]; }); const p = `${s.p}`; const l = m.get(p); if (l) l.forEach((id) => { const c = V.cats.get(id); if (c) c.off = [0.3, -0.12]; }); }

// ---- 印（置く所・先の足あと・歩いたあと） ----
let marks, pawMesh, hover;
function makeMarks() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.setLineDash([19, 12]); g.beginPath(); g.roundRect(9, 9, 110, 110, 16); g.stroke(); hover = new T.Mesh(new T.PlaneGeometry(0.98, 0.98), new T.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false })); hover.rotation.x = -Math.PI / 2; hover.position.y = 0.012; hover.visible = false; actors.add(hover);
  V.ring = new T.Mesh(new T.RingGeometry(0.4, 0.49, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#e2483c', transparent: true, opacity: 0.9, depthWrite: false })); V.ring.visible = false; actors.add(V.ring);
  marks = new T.Group(); actors.add(marks);
}
const pawTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; paw(g, 32, 34, 21); return tex(c); };
function makePaws() { pawMesh = new T.Group(); actors.add(pawMesh); V.pawTex = pawTex(); V.pawGeo = new T.PlaneGeometry(0.21, 0.21).rotateX(-Math.PI / 2); const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 23, 11, 15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 47, 8, 8, 0, 0, 7); g.fill(); V.shoeTex = tex(c); }
// 猫の足あと（この3歩）
export function drawPaws(st, sel = null) {
  for (const o of [...pawMesh.children]) { pawMesh.remove(o); o.material.dispose(); }
  for (const c of st.cats) { const tr = c.trail.slice(sel === c.id ? -7 : -3); const L = LOOK[c.k]; const color = ['mochi', 'mane', 'ato', 'kazo', 'kira', 'futa'].includes(c.k) ? '#e59a9a' : L.dark === '#352f44' || L.dark === '#2f2b3b' ? '#5a4f70' : L.dark; tr.forEach((q, i) => { if (!q.to[0] && !q.to[1]) return; const px = q.x - q.to[0], py = q.y - q.to[1]; const n = Math.min(4, Math.max(2, Math.round(Math.hypot(...q.to) * 2))); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const [X, Z] = at(px + q.to[0] * t, py + q.to[1] * t); const a = Math.atan2(q.to[0], -q.to[1]); const m = new T.Mesh(V.pawGeo, new T.MeshBasicMaterial({ map: V.pawTex, transparent: true, depthWrite: false, color, opacity: (0.24 + 0.5 * ((i + 1) / tr.length)) * (sel === null || sel === c.id ? 1 : 0.35) })); const sd = (k % 2 ? 1 : -1) * 0.085; m.position.set(X + Math.cos(a) * sd, 0.02 + i * 0.0006, Z + Math.sin(a) * sd); m.rotation.y = -a; pawMesh.add(m); } }); }
}
// 先の足あと：[{x,y,k,from}] 見抜いた猫が次に行く所
export function setForesee(list) {
  for (const o of [...marks.children]) { marks.remove(o); o.material.dispose(); }
  for (const f of list ?? []) { const [X, Z] = at(f.x, f.y); const m = new T.Mesh(V.pawGeo, new T.MeshBasicMaterial({ map: V.pawTex, transparent: true, depthWrite: false, color: '#ff5a3c', opacity: 0.95 })); m.scale.setScalar(2.2); m.position.set(X, 0.03, Z); marks.add(m); const [x0, z0] = at(...f.from); for (let i = 1; i < 6; i++) { const t = i / 6; const d = new T.Mesh(V.pawGeo, new T.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.8, depthWrite: false })); d.scale.setScalar(0.24); d.position.set(lerp(x0, X, t), 0.028 + (f.jump ? Math.sin(t * Math.PI) * 0.7 : 0), lerp(z0, Z, t)); marks.add(d); } }
}
export const setSel = (id) => { V.sel = id; };
export function setHover(cell, ok = true) { hover.visible = !!cell; if (cell) { const [X, Z] = at(...cell); hover.position.set(X, 0.035, Z); hover.material.color.set(ok ? '#ffffff' : '#e2574c'); hover.material.opacity = ok ? 0.95 : 0.7; } }
export function setGhost(cell) { setHover(cell); V.ghost.g.visible = !!cell; if (cell) { const [X, Z] = at(...cell); V.ghost.g.position.set(X, 0, Z); V.ghost.hit(0.6); } V.ghostCell = cell; }
const clearGhost = () => setGhost(null);

// ---- 目（カメラ） ----
export function resize() {
  W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.aspect = W / H; if (!s) return; fit();
}
const v3 = new T.Vector3();
function fit() {
  const tall = W / H < 1; const el = tall ? 0.95 : 0.74; const { cw, cz } = V.dim; const pts = []; const hw = s.W / 2 + (tall ? 0.15 : 0.45), hh = s.H / 2; for (const x of [-hw, hw]) for (const z of [-hh - 0.1, hh + (tall ? 0.2 : 0.35)]) pts.push([x, 0, z]); pts.push([0, tall ? 2.2 : 3.05, -hh - M.b]);
  const top = tall ? 0.62 : 0.9, bot = tall ? -0.42 : -0.93, wide = tall ? 0.985 : 0.655; const hz = [[-s.W / 2, s.H / 2], [s.W / 2, s.H / 2]];
  const look = (dist, off) => { cam.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist + off); cam.lookAt(0, 0, off); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };
  const box = () => { let a = -9, b = 9, w = 0; for (const p of pts) { v3.set(...p).project(cam); a = Math.max(a, v3.y); b = Math.min(b, v3.y); w = Math.max(w, Math.abs(v3.x)); } return { a, b, w }; };
  // off：上下のまん中が合う所、d：全部入る一番近い所（二分探し）
  const center = (dist) => { let lo = -8, hi = 8; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; look(dist, m); const q = box(); if ((q.a + q.b) / 2 > (top + bot) / 2) hi = m; else lo = m; } return (lo + hi) / 2; };
  let lo = 6, hi = 90, off = 0; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; off = center(m); look(m, off); const q = box(); let bw = 0; for (const [x, z] of hz) { v3.set(x, 0, z).project(cam); bw = Math.max(bw, Math.abs(v3.x)); } if (q.w < 0.985 && bw < wide && q.a - q.b < top - bot) hi = m; else lo = m; } const d = hi; off = center(d);
  V.cam = { d, off, el }; look(d, off); V.look = look;
}
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
export function pick(px, py, box = false) { if (!s) return null; ray.setFromCamera(new T.Vector2((px / W) * 2 - 1, 1 - (py / H) * 2), cam); // 猫に当たればその猫
  let bestCat = null; for (const c of s.cats) { const k = V.cats.get(c.id); if (!k) continue; v3.copy(k.g.position); v3.y += 0.42; const d = ray.ray.distanceToPoint(v3); if (d < 0.36 && (!bestCat || d < bestCat.d)) bestCat = { d, id: c.id, at: [c.x, c.y] }; }
  const p = ray.ray.intersectPlane(plane, new T.Vector3()); if (!p) return null; const x = Math.round(p.x + (s.W - 1) / 2), y = Math.round(p.z + (s.H - 1) / 2); const inside = x >= 0 && y >= 0 && x < s.W && y < s.H;
  // 箱を置ける時は、空いたマスが先。奥のマスは手前の猫の頭に隠れるので、猫は体のまん中を押した時だけ
  if (box && bestCat && inside && (bestCat.at[0] !== x || bestCat.at[1] !== y) && !s.cats.some((c) => c.x === x && c.y === y) && s.cells[y][x] !== '#') { const o = p.z + (s.H - 1) / 2 - y; if (bestCat.d > 0.13 || o < 0.3) bestCat = null; }
  return { cell: inside ? [x, y] : null, cat: bestCat?.id ?? null }; }
export function screen(x, y, h = 0) { const [X, Z] = at(x, y); v3.set(X, h, Z).project(cam); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H]; }
export function screenOf(obj, h = 0) { v3.copy(obj.position); v3.y += h; v3.project(cam); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H]; }

// ---- 1歩を動かす ----
const jobs = []; // { t, d, f(k), end }
const job = (d, f, end, delay = 0) => { jobs.push({ t: -delay, d, f, end }); };
const STEP = 0.24;
export function playTurn(before, after) {
  const ev = after.ev; s = after; V.busy = true; setForesee(null); setHover(null); V.idle = 0; const [kx0, kz0] = [ev.from[0] - (s.W - 1) / 2, ev.from[1] - (s.H - 1) / 2], [kx, kz] = at(...ev.to); let total = STEP + 0.04;
  const kid = V.kid; if (ev.dir >= 0) { kid.pose = 'walk'; kid.faceTo = ROT[ev.dir]; job(STEP, (k) => { kid.g.position.set(lerp(kx0, kx, k), 0, lerp(kz0, kz, k)); kid.phase += 0.42; }, () => { kid.pose = 'stand'; }); V.onSound('step'); } else { kid.pose = 'wait'; job(0.34, () => {}, () => { kid.pose = 'stand'; }); V.onSound('wait'); }
  let fresh = null; if (ev.fresh) { fresh = addBox({ id: before.nextBox, x: ev.fresh[0], y: ev.fresh[1], cats: [], t: 4 }); fresh.g.position.y = 0; fresh.hit(1.3); clearGhost(); V.onSound('box'); }
  const count = new Map(); for (const b of before.boxes) count.set(b.id, b.cats.length);
  ev.moves.forEach((m, i) => {
    const c = V.cats.get(m.id); if (!c) return; c.idle = 0; c.faceTo = ROT[m.d]; if (!m.path.length) { if (c.pose !== 'sit') c.pose = 'stand'; return; }
    const ent = ev.entered.find((e) => e.id === m.id); const pts = [[c.g.position.x, c.g.position.z], ...m.path.map((q) => at(...q))]; const seg = m.jump ? 0.36 : Math.max(0.1, (m.path.length > 2 ? 0.44 : 0.3) / m.path.length); let t0 = 0.05 + (i % 4) * 0.018;
    m.path.forEach((q, j) => {
      const a = pts[j], b = pts[j + 1], last = j === m.path.length - 1, into = last && ent; const far = Math.hypot(b[0] - a[0], b[1] - a[1]); const warp = m.warped && !m.jump && j > 0 && far > 1.6 || (m.warped && m.jump && j > 0); const d = into ? Math.max(0.27, seg) : warp ? 0.3 : m.jump && j === 0 ? 0.36 : seg; const off = last && !into ? c.offTo ?? [0, 0] : [0, 0];
      job(d, (k, first) => {
        if (first) { c.pose = m.jump || into ? 'air' : 'walk'; if (m.jump || into) V.onSound('hop', i); if (j > 0 && far > 0.1 && !warp) c.faceTo = Math.atan2(b[0] - a[0], b[1] - a[1]); if (into) c.setEx(4, 1.2); }
        if (warp) { const q2 = k < 0.5; c.in.scale.setScalar(c.info.size * (q2 ? 1 - k * 1.9 : (k - 0.5) * 2)); if (!q2) c.g.position.set(b[0], 0, b[1]); return; }
        const e = m.jump ? ease(k) : k; const y = into ? Math.sin(k * Math.PI) * 0.62 + k * 0.12 : m.jump ? Math.sin(k * Math.PI) * (0.5 + far * 0.13) : Math.abs(Math.sin(k * Math.PI)) * 0.05; const [sx, sz, sy] = into ? seatAt(ent, count) : [0, 0, 0]; c.g.position.set(lerp(a[0], b[0], e) + (into ? sx * k : off[0] * k), y + (into ? sy * k : 0), lerp(a[1], b[1], e) + (into ? sz * k : off[1] * k)); c.phase += 0.5;
      }, () => { c.in.scale.setScalar(c.info.size); c.pose = 'stand'; if (into) enter(c, m, ent); }, t0); t0 += d; });
    total = Math.max(total, t0 + 0.02);
  });
  const boxOf = (id) => V.boxes.get(id);
  function seatAt(ent) { const b = boxOf(ent.box); const q = seat(ent.n - 1, ent.n); return [q.x, q.z, q.y]; }
  function enter(c, m, ent) { const b = boxOf(ent.box); if (!b) return; if (c.q) { c.g.remove(c.q); c.q = null; } b.cats.push(c); V.cats.delete(m.id); actors.remove(c.g); b.g.add(c.g); c.pose = 'box'; c.rest = 2; c.setEx(4, 0.7); c.faceTo = 0; seatAll(b); b.sizeTo = 1 + Math.min(0.34, (b.cats.length - 1) * 0.055); b.hit(1); V.onSound('in', b.cats.length, m.k); puff(b.g.position, 7); const n = b.cats.length; if (n > 1) stars(b.g.position, n * 5); V.onEnter?.(m, ent, b); V.shake = Math.min(0.16, 0.02 + n * 0.016); V.punch = Math.min(0.1, (n - 1) * 0.022); }
  // 入らなかった箱は、たたまれて飛んでいく
  if (ev.miss && fresh) { job(0.42, (k, first) => { if (first) { fresh.openTo = 0; V.onSound('miss'); V.onMiss?.(ev.fresh); } fresh.g.scale.set(1 + k * 0.1, Math.max(0.06, 1 - k), 1 + k * 0.1); fresh.g.position.y = k * k * 1.2; fresh.g.position.x += 0.05 * k; fresh.g.rotation.z = k * 0.9; }, () => { actors.remove(fresh.g); V.boxes.delete(before.nextBox); }, total + 0.06); total += 0.3; }
  for (const sl of ev.slides) { const b = boxOf(sl.id); if (!b) continue; const a = at(...sl.from), c = at(...sl.to); job(0.24, (k) => { b.g.position.x = lerp(a[0], c[0], ease(k)); }, null, total); }
  if (ev.slides.length) total += 0.2;
  for (const b of after.boxes) { const q = boxOf(b.id); if (q) job(0.02, () => {}, () => q.timer(b.t), total); }
  let shipT = 0; for (const b of ev.shipped) { const q = boxOf(b.id); if (!q) continue; ship(q, b, total + 0.12 + shipT); shipT += 0.75; }
  total += shipT ? shipT + 0.35 : 0; total += comeIn(ev.back, total - 0.25); V.nextOff = null; return new Promise((res) => { job(0.01, () => {}, () => { for (const c of s.cats) { const k = V.cats.get(c.id); if (k) k.home = at(c.x, c.y); } spread(); drawPaws(s); V.busy = false; res(); }, total); });
}
// 自分で箱を閉める（歩数は進まない）
export function playClose(after) { const ev = after.ev; s = after; V.busy = true; V.idle = 0; setForesee(null); setHover(null); for (const b of ev.shipped) { const q = V.boxes.get(b.id); if (q) ship(q, b, 0.02); } let total = 0.85; total += comeIn(ev.back, total - 0.2); return new Promise((res) => { job(0.01, () => {}, () => { spread(); drawPaws(s); V.busy = false; res(); }, total); }); }
function seatAll(b) { b.cats.forEach((c, i) => { const q = seat(i, b.cats.length); c.seatTo = q; c.faceTo = q.r; }); }
export function addBox(b) { const o = new Carton(); const [X, Z] = at(b.x, b.y); o.g.position.set(X, 0, Z); actors.add(o.g); V.boxes.set(b.id, o); o.timer(b.t); for (const k of b.cats) { const c = new Cat(k, { known: known(k), place: CATS[k].place }); c.pose = 'box'; c.rest = 2; c.w.box = 1; o.g.add(c.g); o.cats.push(c); } seatAll(o); for (const c of o.cats) { c.g.position.set(c.seatTo.x, c.seatTo.y, c.seatTo.z); c.g.rotation.y = c.seatTo.r; c.face = c.seatTo.r; } o.size = o.sizeTo = 1 + Math.min(0.34, Math.max(0, o.cats.length - 1) * 0.055); return o; }
function ship(q, b, delay) {
  const y0 = q.g.position.y; job(0.3, (k, first) => { if (first) { V.onSound('ship', b.cats.length); q.timer(0); V.onShip?.(b, q); } q.cats.forEach((c) => { if (c.seatTo.y < 0.3) c.seatTo = { ...c.seatTo, y: 0.1 - k * 0.22 }; }); if (b.cats.length <= 3) q.openTo = 0; }, () => { q.tape.visible = b.cats.length <= 3; q.hit(1.4); V.onSound('tape'); V.shake = 0.05 + b.cats.length * 0.02; stars(q.g.position, 6 + b.cats.length * 3); }, delay);
  job(0.5, (k) => { q.g.position.y = y0 + k * k * 9; q.g.rotation.y = k * k * 2.4; q.g.position.z -= 0.06 * k; }, () => { actors.remove(q.g); V.boxes.delete(b.id); q.cats.forEach((c) => c.dispose()); }, delay + 0.62);
}
// ---- 粒 ----
const puffGeo = new T.SphereGeometry(0.09, 10, 8), starGeo = new T.OctahedronGeometry(0.075);
function puff(p, n) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, o = new T.Mesh(puffGeo, new T.MeshBasicMaterial({ color: '#fffaf0', transparent: true })); o.position.set(p.x + Math.cos(a) * 0.4, 0.1, p.z + Math.sin(a) * 0.4); actors.add(o); V.fx.push({ o, t: 0, d: 0.45, v: [Math.cos(a) * 1.1, 0.7, Math.sin(a) * 1.1], g: -0.6 }); } }
// とどいた：町じゅうから星が上がる
export function cheer() { for (let i = 0; i < 6; i++) job(0.01, () => {}, () => stars({ x: (i - 2.5) * s.W * 0.17, z: (i % 2 ? 0.25 : -0.2) * s.H }, 14), i * 0.13); V.shake = 0.12; V.punch = 0.06; }
function stars(p, n) { const cs = ['#ffd23f', '#ff7a5c', '#7cc6f0', '#ffffff']; for (let i = 0; i < Math.min(40, n); i++) { const a = i * 2.4, o = new T.Mesh(starGeo, new T.MeshBasicMaterial({ color: cs[i % 4], transparent: true })); o.position.set(p.x, 0.6, p.z); actors.add(o); const q = 1.4 + (i % 5) * 0.4; V.fx.push({ o, t: 0, d: 0.9, v: [Math.cos(a) * q, 3 + (i % 3), Math.sin(a) * q], g: -9, spin: 1 }); } }

// ---- 毎コマ ----
export function update(ms) {
  if (!s) return; const real = Math.min(0.05, ms / 1000), dt = real; V.t += real; const jd = Math.min(0.2, ms / 1000) * V.speed;
  for (let i = 0; i < jobs.length; i++) { const j = jobs[i]; j.t += jd; if (j.t < 0) continue; const k = clamp(j.t / j.d); j.f(k, !j.on); j.on = true; if (k >= 1) { jobs.splice(i--, 1); j.end?.(); } }
  const kid = V.kid; kid.face = turnTo(kid.face ?? 0, kid.faceTo ?? 0, Math.min(1, dt * 16 * V.speed)); kid.g.rotation.y = kid.face; kid.update(dt); V.idle += dt;
  for (const c of V.cats.values()) { c.face = turnTo(c.face, c.faceTo ?? c.face, Math.min(1, dt * 14 * V.speed)); c.g.rotation.y = c.face; c.idle += dt; if (!V.busy) { if (c.pose === 'walk' || c.pose === 'air') c.pose = 'stand'; if (c.idle > 1.6 + (c.t % 1)) c.pose = 'sit'; if (c.home) { c.g.position.x += (c.home[0] + (c.off?.[0] ?? 0) - c.g.position.x) * Math.min(1, dt * 9); c.g.position.z += (c.home[1] + (c.off?.[1] ?? 0) - c.g.position.z) * Math.min(1, dt * 9); c.g.position.y *= 0.7; } } const dx = kid.g.position.x - c.g.position.x, dz = kid.g.position.z - c.g.position.z; let a = Math.atan2(dx, dz) - c.face; while (a > Math.PI) a -= 6.283; while (a < -Math.PI) a += 6.283; c.lookTo = c.idle > 0.4 ? clamp(a, -0.9, 0.9) : 0; c.update(dt * (V.busy ? V.speed : 1)); }
  for (const b of V.boxes.values()) { b.update(dt); for (const c of b.cats) { const q = c.seatTo; if (q) { const p = c.g.position; p.x += (q.x - p.x) * Math.min(1, dt * 12); p.z += (q.z - p.z) * Math.min(1, dt * 12); p.y += (q.y * b.size - p.y) * Math.min(1, dt * 14); } c.face = turnTo(c.face, c.faceTo ?? 0, Math.min(1, dt * 9)); c.g.rotation.y = c.face; c.update(dt); } }
  if (V.ghost.g.visible) { V.ghost.update(dt); V.ghost.ghostMat.opacity = 0.62 + Math.sin(V.t * 5) * 0.14; }
  if (hover.visible) hover.scale.setScalar(1 + Math.sin(V.t * 6) * 0.02); marks.children.forEach((m, i) => { m.position.y = Math.max(m.position.y, 0.03); });
  for (let i = 0; i < V.fx.length; i++) { const f = V.fx[i]; f.t += dt; const k = f.t / f.d; f.v[1] += f.g * dt; f.o.position.x += f.v[0] * dt; f.o.position.y += f.v[1] * dt; f.o.position.z += f.v[2] * dt; f.o.material.opacity = 1 - k * k; f.o.scale.setScalar(f.spin ? 1.1 - k * 0.5 : 1 + k * 1.4); if (f.spin) f.o.rotation.y += dt * 9; if (k >= 1) { actors.remove(f.o); f.o.material.dispose(); V.fx.splice(i--, 1); } }
  V.sway.forEach((o, i) => { o.rotation.z = Math.sin(V.t * 0.8 + i) * 0.05; o.position.x += Math.sin(V.t * 0.4 + i * 2) * 0.0009; }); if (V.belt) V.belt.t.offset.x -= V.belt.d * dt * 0.35;
  const sc = V.sel !== null && V.sel !== undefined ? V.cats.get(V.sel) : null; V.ring.visible = !!sc; if (sc) { V.ring.position.set(sc.g.position.x, 0.022, sc.g.position.z); V.ring.scale.setScalar(1 + Math.sin(V.t * 5) * 0.05); }
  // 大猫
  const n = nushi; n.t += dt; n.up += (n.upTo - n.up) * Math.min(1, dt * 3.5); const bz = V.dim.cz - V.dim.ch / 2; const kx = kid.g.position.x; n.lookTo = clamp((kx - n.g.position.x) * 0.09, -0.4, 0.4); n.look += (n.lookTo - n.look) * Math.min(1, dt * 3); n.g.position.set(V.nx ?? 1.5, 1.95, bz - 1.1); n.head.position.set(0, lerp(-3.2, 0.78, ease(clamp(n.up))) + Math.sin(n.t * 0.9) * 0.05, 0); n.head.rotation.set(0.2 + Math.sin(n.t * 0.6) * 0.03, n.look, Math.sin(n.t * 0.45) * 0.05); n.head.scale.setScalar(1.16); n.paws.forEach((p) => { const q = p.userData.s; p.position.set(q * 1.85, lerp(-3, 0.16, ease(clamp(n.up * 1.15))), 0.86); p.rotation.x = 0.25; p.scale.setScalar(0.8); if (n.tap && q > 0) p.rotation.x = 0.25 - Math.abs(Math.sin(n.t * 8)) * 0.3; }); if (n.hold > 0) { n.hold -= dt; if (n.hold <= 0) n.ex = 0; } n.blink -= dt; n.m.userData.u.uEx.value = n.blink < 0.14 && n.ex === 0 ? 1 : n.ex; if (n.blink < 0) n.blink = 2.4 + Math.abs(Math.sin(n.t * 13)) * 4;
  // 目のゆれ
  V.shake *= Math.exp(-dt * 9); V.punch *= Math.exp(-dt * 5); if (V.look) { V.look(V.cam.d * (1 - V.punch), V.cam.off); cam.position.x += V.mx * 0.35 + Math.sin(V.t * 71) * V.shake; cam.position.y += Math.cos(V.t * 63) * V.shake; cam.lookAt(V.mx * 0.08, 0, V.cam.off); cam.updateMatrixWorld(); }
}
export function draw() { if (s) R.render(scene, cam); }
export const busy = () => V.busy;
export function flush() { for (let i = 0; i < 400 && jobs.length; i++) update(50); }
// 猫の顔写真（帖・一覧）
let pr = null; const shots = new Map();
export async function portrait(id, { size = 200, ex = 0, pose = 'sit', known: kn = true, dark = false } = {}) {
  const key = `${id}|${size}|${ex}|${pose}|${kn}|${dark}`; if (shots.has(key)) return shots.get(key); await load('cat', id);
  pr ??= (() => { const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); const sc = new T.Scene(); sc.add(new T.HemisphereLight('#fff8ee', '#b3a0cc', 1.8)); const d = new T.DirectionalLight('#fff1d6', 2.3); d.position.set(-3, 5, 6); sc.add(d); const cm = new T.PerspectiveCamera(20, 1, 0.1, 20); return { r, sc, cm }; })();
  pr.r.setSize(size, size, false); const c = new Cat(id, { known: kn, place: CATS[id].place }); c.pose = pose; c.rest = ex; c.ex = ex; c.blink = 9; for (let i = 0; i < 40; i++) c.update(0.03); c.blink = 9; c.ex = ex; c.mat.userData.u.uEx.value = ex; c.g.rotation.y = 0.42; if (dark) c.mat.userData.u.uTint.value.set(0.16, 0.12, 0.2); pr.sc.add(c.g); const top = (c.info.hy + c.info.hr) * c.info.size; if (pose === 'face') { pr.cm.position.set(0, top - 0.1, 2.2); pr.cm.lookAt(0, top - 0.17, 0); } else { pr.cm.position.set(0, 0.75, 3.35); pr.cm.lookAt(0, top * 0.5 + 0.03, 0); } pr.r.render(pr.sc, pr.cm); const u = pr.r.domElement.toDataURL(); pr.sc.remove(c.g); c.dispose(); shots.set(key, u); return u;
}
// 出荷した箱の写真（猫が詰まった形）
const lab = () => { if (!pr) throw new Error('先に portrait を呼ぶ'); return pr; };
export async function boxShot(cats, { w = 420, h = 420, sad = false } = {}) {
  await portrait('masa'); await Promise.all(cats.map((k) => load('cat', k))); const { r, sc, cm } = lab(); const b = new Carton(); b.dots.forEach((d) => { d.visible = false; }); b.size = b.sizeTo = 1 + Math.min(0.34, Math.max(0, cats.length - 1) * 0.055);
  cats.forEach((k, i) => { const c = new Cat(k, { known: known(k), place: CATS[k].place }); c.pose = 'box'; c.rest = sad ? 0 : 2; c.ex = sad ? 0 : 2; c.w.box = 1; const q = seat(i, cats.length); c.g.position.set(q.x, q.y * b.size, q.z); c.g.rotation.y = q.r; c.face = q.r; for (let j = 0; j < 20; j++) c.update(0.03); c.blink = 9; b.g.add(c.g); b.cats.push(c); }); for (let i = 0; i < 20; i++) b.update(0.03); b.g.rotation.y = -0.32; sc.add(b.g);
  const top = 0.75 + Math.ceil(Math.max(0, cats.length - 3) / 2) * 0.32; cm.aspect = w / h; const d = Math.max(3.9, 2.4 + top * 1.75); cm.position.set(0, top * 0.45 + d * 0.34, d); cm.lookAt(0, top * 0.5, 0); cm.updateProjectionMatrix(); r.setSize(w, h, false); r.render(sc, cm); const u = r.domElement.toDataURL(); sc.remove(b.g); b.cats.forEach((c) => c.dispose()); cm.aspect = 1; cm.updateProjectionMatrix(); return u;
}
// 大猫の写真。box：大きな箱に入った形（終わりの絵）
export async function nushiShot(ex = 0, { w = 420, h = 320, box = null, tall = false } = {}) {
  await portrait('masa'); if (box) await Promise.all(box.map((k) => load('cat', k))); const { r, sc, cm } = lab(); const g = new T.Group(); const old = nushi.m.userData.u.uEx.value; nushi.m.userData.u.uEx.value = ex; const hd = nushi.head.clone(); hd.position.set(0, 0, 0); hd.rotation.set(0.05, 0.1, 0.02); hd.scale.setScalar(1); g.add(hd); const cs = [];
  if (box) { const b = new Carton(); b.dots.forEach((d) => { d.visible = false; }); for (let i = 0; i < 20; i++) b.update(0.03); b.g.scale.set(4.3, 3.6, 4.3); b.g.position.set(0, -2.2, -0.35); g.add(b.g); for (const q of [-1, 1]) { const p = nushi.paws[q < 0 ? 0 : 1].clone(); p.scale.setScalar(0.72); p.position.set(q * 1.02, -0.72, 1.45); p.rotation.set(0.35, 0, 0); g.add(p); }
    box.forEach((k, i) => { const c = new Cat(k, { known: true, place: CATS[k].place }); c.pose = i % 3 === 1 ? 'loaf' : 'sit'; c.rest = c.ex = 2; for (let j = 0; j < 30; j++) c.update(0.03); c.blink = 9; const side = i % 2 ? 1 : -1, n = Math.floor(i / 2); c.g.position.set(side * (2.35 + (n % 4) * 0.72 + Math.floor(n / 4) * 0.3), -2.25, 1.5 - Math.floor(n / 4) * 1.0); c.g.rotation.y = -side * 0.3; if (tall) { const row = Math.floor(i / 6); c.g.position.set((i % 6 - 2.5) * 0.86 + (row % 2) * 0.3 - 0.15, -2.25 - row * 0.1, 2.6 + row * 0.95); c.g.rotation.y = 0; } g.add(c.g); cs.push(c); }); }
  sc.add(g); cm.aspect = w / h; if (box) { cm.position.set(0, tall ? 5.2 : 1.6, tall ? 20.5 : 17.5); cm.lookAt(0, tall ? -1.15 : -0.55, tall ? 1.2 : 0); } else { cm.position.set(0, 0.3, 9.2); cm.lookAt(0, 0.12, 0); } cm.far = 40; cm.updateProjectionMatrix(); r.setSize(w, h, false); r.render(sc, cm); const u = r.domElement.toDataURL(); sc.remove(g); cs.forEach((c) => c.dispose()); nushi.m.userData.u.uEx.value = old; cm.aspect = 1; cm.updateProjectionMatrix(); return u;
}
export { IDS };
export const stats = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, geo: R.info.memory.geometries, tex: R.info.memory.textures });
// 重いパソコン・スマホでは、絵の細かさを1段ずつ下げる（下げられたら true）
export function lighter() { const p = R.getPixelRatio(); if (p > 1) { R.setPixelRatio(1); resize(); return true; } if (p > 0.72) { R.setPixelRatio(0.7); resize(); return true; } return false; }
