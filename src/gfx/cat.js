// 動く猫と配達の子。骨を動かして、立つ・歩く・飛ぶ・すわる・箱の中 を作る。
import { T, got } from './assets.js';
import { catMat, inkMat, faceMat, rimToon, tex } from './toon.js';
import { paintCat, LOOK, faceSheet, LINE } from './looks.js';

const paints = new Map();
const paint = (id, info) => { if (!paints.has(id)) { const c = paintCat(id, info); const o = { generateMipmaps: true }; paints.set(id, { body: tex(c.body, o), head: tex(c.head, o), face: tex(c.face, { premultiplyAlpha: true }) }); } return paints.get(id); };
const INK = inkMat(0.0115), WHISK = new T.MeshBasicMaterial({ color: LINE });
const whiskGeo = (() => { const g = new T.CylinderGeometry(0.0012, 0.0042, 1, 4); g.translate(0, 0.5, 0); return g; })();
const TAGS = ['#e2574c', '#3a8fd0', '#f2b632', '#4aa777', '#a06bc9', '#e8833a'];
export const tagColor = (place) => TAGS[place % 6];
const collarGeo = new T.TorusGeometry(0.118, 0.021, 8, 22), bellGeo = new T.SphereGeometry(0.034, 12, 9);

function skinned(geo, mat, ink = INK) {
  const defs = geo.userData.bones, bones = defs.map(() => new T.Bone());
  defs.forEach(([x, y, z, p], i) => { const q = p < 0 ? [0, 0, 0] : defs[p]; bones[i].position.set(x - q[0], y - q[1], z - q[2]); bones[i].userData.p0 = bones[i].position.clone(); if (p >= 0) bones[p].add(bones[i]); });
  const g = new T.Group(), a = new T.SkinnedMesh(geo, mat), b = new T.SkinnedMesh(geo, ink);
  a.add(bones[0]); a.updateMatrixWorld(true); const sk = new T.Skeleton(bones); a.bind(sk); b.bind(sk, a.bindMatrix);
  a.castShadow = true; a.receiveShadow = true; a.frustumCulled = b.frustumCulled = false; g.add(a, b);
  return { g, bones, mesh: a, ink: b };
}
const ease = (t) => t * t * (3 - 2 * t), S = Math.sin, PI = Math.PI;

export class Cat {
  constructor(id, { known = false, place = 0 } = {}) {
    this.id = id; const geo = got('cat', id); const info = this.info = geo.userData.info; const m = this.mat = catMat(info); const p = paint(id, info);
    Object.assign(m.userData.u.tBody, { value: p.body }); m.userData.u.tHead.value = p.head; m.userData.u.tFace.value = p.face;
    const k = skinned(geo, m); this.b = k.bones; this.mesh = k.mesh; this.g = new T.Group(); this.in = new T.Group(); this.in.add(k.g); this.g.add(this.in); this.in.scale.setScalar(info.size);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = new T.Mesh(whiskGeo, WHISK); w.scale.set(1, info.hr * 0.95, 1); w.position.set(s * info.hr * 0.42, info.hr * 0.62 - info.hr * (0.33 + i * 0.02) - 0.0, 0.05 + info.hr * 0.72); w.rotation.set(0.25, 0, -s * (PI / 2 - 0.22 + i * 0.22)); this.b[2].add(w); }
    this.collar = new T.Group(); const ring = new T.Mesh(collarGeo, rimToon({ color: tagColor(place), vertexColors: false })); ring.rotation.x = PI / 2 - 0.45; const bell = new T.Mesh(bellGeo, rimToon({ color: '#ffd23f', vertexColors: false })); bell.position.set(0, -0.045, 0.128); const bi = new T.Mesh(bellGeo, INK); bell.add(bi); this.collar.add(ring, bell); this.collar.position.set(0, -0.012, 0.018); this.b[2].add(this.collar); this.collar.visible = known;
    this.t = Math.abs(S(id.charCodeAt(0) * 9.1 + id.charCodeAt(1))) * 9; this.pose = 'stand'; this.w = { sit: 0, walk: 0, air: 0, box: 0, loaf: 0 }; this.phase = 0; this.ex = 0; this.hold = 0; this.look = 0; this.lookTo = 0; this.blink = 1 + this.t % 3;
  }
  setEx(e, sec = 0) { this.ex = e; this.hold = sec; }
  dispose() { this.mat.dispose(); }
  update(dt) {
    this.t += dt; const t = this.t, w = this.w, b = this.b, I = this.info;
    for (const k of ['sit', 'walk', 'air', 'box', 'loaf']) w[k] += ((this.pose === k ? 1 : 0) - w[k]) * Math.min(1, dt * (k === 'air' ? 22 : 13));
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) this.ex = this.rest ?? 0; }
    this.blink -= dt; const e = this.ex || (this.rest ?? 0); this.mat.userData.u.uEx.value = this.blink < 0.11 && (e === 0 || e === 4) ? 1 : e; if (this.blink < 0) this.blink = 1.6 + (Math.abs(S(t * 77)) * 3.6);
    const reset = (i) => { b[i].rotation.set(0, 0, 0); b[i].position.copy(b[i].userData.p0); };
    for (let i = 0; i < b.length; i++) reset(i);
    const br = S(t * 2.4) * 0.012; b[0].scale.set(1 + br, 1 + br, 1); this.look += (this.lookTo - this.look) * Math.min(1, dt * 7);
    b[2].rotation.y = this.look * 0.75 + S(t * 0.7) * 0.06; b[2].rotation.z = S(t * 0.53 + 1) * 0.05; b[2].rotation.x = S(t * 1.2) * 0.02 - 0.24 * Math.max(0, Math.cos(this.face ?? 0));
    // 歩く
    const ph = this.phase, wk = w.walk; if (wk > 0.01) { const A = 0.62 * wk; b[3].rotation.x = S(ph) * A; b[6].rotation.x = S(ph + 0.5) * A; b[4].rotation.x = S(ph + PI) * A; b[5].rotation.x = S(ph + PI + 0.5) * A; b[0].position.y += Math.abs(S(ph)) * 0.022 * wk; b[0].rotation.z = S(ph) * 0.045 * wk; b[2].rotation.x -= 0.06 * wk; }
    // すわる：腰を落とし、胸を起こす
    const s = ease(Math.min(1, w.sit)); if (s > 0.01) { b[0].rotation.x -= 0.72 * s; b[0].position.y -= (I.by - 0.13) * 0.62 * s; b[0].position.z += 0.03 * s; for (const i of [5, 6]) { b[i].rotation.x = 0.72 * s - 0.9 * s; b[i].position.z += 0.05 * s; } for (const i of [3, 4]) { b[i].rotation.x = 0.7 * s; b[i].position.y -= 0.01 * s; } b[2].rotation.x += 0.66 * s; b[7].rotation.x -= 0.5 * s; b[1].rotation.x += 0.05 * s; }
    // 丸まる（箱の中・香箱）
    const lf = Math.max(w.loaf, w.box); if (lf > 0.01) { b[0].position.y -= (I.by - 0.12) * 0.72 * lf; for (const i of [3, 4]) { b[i].rotation.x = -1.2 * lf; b[i].position.y += 0.02 * lf; } for (const i of [5, 6]) { b[i].rotation.x = -1.0 * lf; b[i].position.y += 0.03 * lf; } }
    // 飛ぶ
    if (w.air > 0.01) { const a = w.air; b[3].rotation.x = b[4].rotation.x = -1.05 * a; b[5].rotation.x = b[6].rotation.x = 1.05 * a; b[0].rotation.x -= 0.16 * a; b[2].rotation.x += 0.1 * a; b[0].scale.z = 1 + 0.1 * a; }
    // しっぽ・耳
    const sw = 1 + w.sit * 0.6; b[7].rotation.y = S(t * 1.6) * 0.2 * sw; b[8].rotation.y = S(t * 1.6 - 0.7) * 0.28; b[9].rotation.y = S(t * 1.6 - 1.4) * 0.34; b[8].rotation.x = S(t * 1.1) * 0.1 - 0.35 * w.air; b[7].rotation.x += -0.5 * w.air;
    const tw = Math.max(0, S(t * 1.9 + this.phase * 0) - 0.965) * 9; b[10].rotation.z = tw * 0.9 + (e === 3 ? -0.2 : 0) + (e === 6 ? 0.45 : 0); b[11].rotation.z = -(Math.max(0, S(t * 1.7 + 2) - 0.97) * 9) + (e === 3 ? 0.2 : 0) - (e === 6 ? 0.45 : 0);
  }
}

// 配達の子の顔（表情8つ）
function kidFace() {
  const F = 192, c = document.createElement('canvas'); c.width = F * 4; c.height = F * 2; const g = c.getContext('2d');
  for (let e = 0; e < 8; e++) {
    g.save(); g.translate((e % 4) * F, Math.floor(e / 4) * F); const y = F * 0.5; g.strokeStyle = LINE; g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = F / 2 + s * F * 0.2; g.lineWidth = 6;
      if (e === 1) { g.beginPath(); g.arc(x, y - 8, 15, 0.2 * PI, 0.8 * PI); g.stroke(); } else if (e === 2 || e === 7) { g.beginPath(); g.arc(x, y + 9, 15, 1.2 * PI, 1.8 * PI); g.stroke(); } else { const r = e === 3 ? 0.8 : 1; g.fillStyle = '#4b2c25'; g.beginPath(); g.ellipse(x, y, 13.5 * r, 20 * r, 0, 0, 7); g.fill(); g.fillStyle = '#a8684a'; g.beginPath(); g.ellipse(x, y + 8 * r, 9 * r, 9 * r, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 4, y - 9 * r, 5.5, 6.5, 0, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 14.5 * r, 21 * r, 0, 1.15 * PI, 1.85 * PI); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); const by = y - (e === 3 ? 38 : 32); g.moveTo(x - 13, by + (e === 6 ? -s * -5 : 3)); g.quadraticCurveTo(x, by - 4, x + 13, by + (e === 6 ? s * -5 : 3)); g.stroke();
      g.fillStyle = 'rgba(255,120,105,.45)'; g.beginPath(); g.ellipse(F / 2 + s * F * 0.31, F * 0.63, 14, 8, 0, 0, 7); g.fill();
    }
    g.lineWidth = 5; g.beginPath(); if (e === 3) { g.fillStyle = '#b8434f'; g.ellipse(F / 2, F * 0.7, 8, 10, 0, 0, 7); g.fill(); } else if (e === 4 || e === 2) { g.fillStyle = '#b8434f'; g.moveTo(F / 2 - 16, F * 0.66); g.quadraticCurveTo(F / 2, F * 0.66 + 4, F / 2 + 16, F * 0.66); g.quadraticCurveTo(F / 2 + 8, F * 0.77, F / 2, F * 0.77); g.quadraticCurveTo(F / 2 - 8, F * 0.77, F / 2 - 16, F * 0.66); g.fill(); } else if (e === 6 || e === 5) { g.moveTo(F / 2 - 10, F * 0.71); g.quadraticCurveTo(F / 2, F * 0.67, F / 2 + 10, F * 0.71); } else { g.arc(F / 2, F * 0.655, 12, 0.15 * PI, 0.85 * PI); } g.stroke(); g.restore();
  }
  return c;
}
let kidSheet = null;
export class Kid {
  constructor() {
    const geo = got('kid', 'kid'); kidSheet ??= tex(kidFace(), { premultiplyAlpha: true }); const m = this.mat = faceMat(kidSheet, [0.66, 0.19, 0.06, 0]); const k = skinned(geo, m); this.b = k.bones; this.g = new T.Group(); this.g.add(k.g); this.g.scale.setScalar(1.12); this.t = 0; this.phase = 0; this.walk = 0; this.pose = 'stand'; this.arm = 0; this.ex = 0; this.hold = 0; this.blink = 2; this.lookX = 0; this.wait = 0;
  }
  setEx(e, sec) { this.ex = e; this.hold = sec; }
  update(dt) {
    this.t += dt; const t = this.t, b = this.b; for (const q of b) { q.rotation.set(0, 0, 0); q.position.copy(q.userData.p0); }
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) this.ex = 0; } this.blink -= dt; this.mat.userData.u.uEx.value = this.blink < 0.1 && this.ex === 0 ? 1 : this.ex; if (this.blink < 0) this.blink = 1.8 + Math.abs(S(t * 31)) * 3;
    this.walk += ((this.pose === 'walk' ? 1 : 0) - this.walk) * Math.min(1, dt * 16); this.arm += ((this.pose === 'cheer' ? 1 : 0) - this.arm) * Math.min(1, dt * 12); this.wait += ((this.pose === 'wait' ? 1 : 0) - this.wait) * Math.min(1, dt * 14);
    const A = 0.8 * this.walk, p = S(this.phase); b[5].rotation.x = p * A; b[6].rotation.x = -p * A; b[3].rotation.x = -p * A * 0.9; b[4].rotation.x = p * A * 0.9; b[0].position.y += Math.abs(p) * 0.03 * this.walk + S(t * 2.2) * 0.004 - this.wait * 0.09; b[0].rotation.z = p * 0.05 * this.walk;
    b[5].rotation.x -= this.wait * 0.9; b[6].rotation.x -= this.wait * 0.9; b[5].position.y += this.wait * 0.03; b[6].position.y += this.wait * 0.03; b[2].rotation.x = this.wait * 0.1 - 0.3 * Math.max(0, Math.cos(this.face ?? 0)) + S(t * 1.3) * 0.02; b[2].rotation.y = this.lookX * 0.6 + S(t * 0.6) * 0.07;
    b[3].rotation.z = -0.12 - this.arm * 2.5; b[4].rotation.z = 0.12 + this.arm * 2.5; if (this.arm > 0.05) b[0].position.y += Math.abs(S(t * 9)) * 0.05 * this.arm;
  }
}
export { LOOK, faceSheet };
