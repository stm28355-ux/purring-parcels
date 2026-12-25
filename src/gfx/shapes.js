// 立体の形（距離の式）。上が +y、前が +z、床が y=0。1 = 1マス。
// 猫は骨12本（0 腰 1 胸 2 頭 3〜6 足 7〜9 しっぽ 10・11 耳）、配達の子は骨7本（0 腰 1 胸 2 頭 3・4 腕 5・6 足）。
import { sphere, ellip, capsule, box, cyl, torus, hex, len, smin, clamp, mix, cmix } from './sdf.js';
const P = (d, bone = 0, k = 0.05, c = '#ffffff', o = {}) => ({ d, c, k, bone, ...o });

// 体つきの違い（輪郭だけで見分けられるように）。fat 太さ・head 頭・leg 足の長さ・ear 耳・tail しっぽ・fur ふさふさ・size 大きさ
export const BODY = {
  masa: { ear: 'up', tail: 'up' },
  mochi: { fat: 1.32, head: 1.04, leg: 0.72, ear: 'small', tail: 'bob', size: 1.02 },
  mane: { ear: 'up', tail: 'curl', head: 1.05 },
  ama: { fat: 0.92, ear: 'side', tail: 'zig', head: 0.98 },
  bibi: { fat: 0.82, head: 0.98, ear: 'big', tail: 'low', size: 0.9 },
  guru: { fat: 1.18, ear: 'up', tail: 'up', leg: 0.9, cheek: 1.2 },
  oomata: { fat: 0.92, leg: 1.5, ear: 'up', tail: 'up', size: 1.05 },
  migi: { ear: 'one', tail: 'curl' },
  yama: { fur: 1, ear: 'tuft', tail: 'fluffy', size: 1.02 },
  daruma: { fat: 1.42, leg: 0.5, head: 1.12, ear: 'small', tail: 'bob' },
  koe: { fat: 0.86, leg: 1.25, ear: 'big', tail: 'whip' },
  kana: { size: 0.8, head: 1.16, ear: 'big', tail: 'short' },
  mawa: { ear: 'fold', tail: 'curl', fat: 1.08, head: 1.06 },
  ato: { fat: 0.95, ear: 'up', tail: 'whip', leg: 1.1 },
  hako: { fat: 1.25, ear: 'fold', tail: 'fluffy', leg: 0.8, cheek: 1.15 },
  chika: { ear: 'tuft', tail: 'low', fat: 0.95 },
  ikio: { fat: 1.05, leg: 1.1, ear: 'back', tail: 'up', size: 1.06 },
  tate: { ear: 'up', tail: 'zig', fat: 1.0, head: 1.06 },
  kazo: { fur: 0.7, ear: 'small', tail: 'fluffy', fat: 1.12 },
  kira: { fat: 0.88, ear: 'side', tail: 'whip', head: 1.02 },
  kima: { ear: 'one', tail: 'zig', fat: 1.1, fur: 0.4 },
  kei: { fat: 0.8, leg: 1.45, ear: 'big', tail: 'up', size: 1.0 },
  taishi: { fur: 1.2, fat: 1.12, ear: 'tuft', tail: 'fluffy', size: 1.1 },
  futa: { ear: 'up', tail: 'two', fat: 1.0, head: 1.05 },
};

export function catSpec(id) {
  const o = { fat: 1, head: 1, leg: 1, ear: 'up', tail: 'up', fur: 0, cheek: 1, ...BODY[id] };
  const f = o.fat, L = o.leg, y0 = 0.115 * L; // 腹の高さが足の長さで変わる
  const by = y0 + 0.15 * Math.sqrt(f), hr = 0.215 * o.head, hy = by + 0.225 * Math.sqrt(f) + 0.03, hz = 0.23;
  const p = [];
  p.push(P(ellip(0, by, -0.05, 0.155 * f, 0.15 * f, 0.25), 0, 0.09));
  p.push(P(ellip(0, by - 0.005, -0.19, 0.15 * f, 0.145 * f, 0.14), 0, 0.09));
  p.push(P(ellip(0, by + 0.025, 0.1, 0.135 * f, 0.15 * f, 0.13), 1, 0.09));
  p.push(P(capsule([0, by + 0.05, 0.11], [0, hy - 0.07, hz - 0.05], 0.1 * Math.sqrt(f), 0.105), 1, 0.08));
  if (o.fur) { // 胸の毛・首まわり
    const n = 9; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const r = 0.125 + 0.03 * o.fur; p.push(P(capsule([Math.cos(a) * r * 0.7, by + 0.13 + Math.sin(a) * r * 0.5, 0.15], [Math.cos(a) * r * 1.15, by + 0.075 + Math.sin(a) * r * 0.85, 0.17], 0.05, 0.02), 1, 0.05)); }
    for (let i = 0; i < 6; i++) { const z = -0.24 + i * 0.07; for (const s of [-1, 1]) p.push(P(capsule([s * 0.11 * f, by - 0.02, z], [s * 0.15 * f, by - 0.13 * o.fur, z - 0.03], 0.055, 0.02), 0, 0.05)); }
  }
  // 頭
  p.push(P(ellip(0, hy, hz, hr * 1.14, hr * 0.95, hr * 0.95), 2, 0.04));
  for (const s of [-1, 1]) p.push(P(ellip(s * hr * 0.6, hy - hr * 0.33, hz + hr * 0.36, hr * 0.5 * o.cheek, hr * 0.43 * o.cheek, hr * 0.48), 2, 0.07));
  p.push(P(ellip(0, hy - hr * 0.3, hz + hr * 0.78, hr * 0.34, hr * 0.25, hr * 0.24), 2, 0.05));
  p.push(P(ellip(0, hy - hr * 0.14, hz + hr * 0.985, hr * 0.105, hr * 0.075, hr * 0.06), 2, 0.012)); // 鼻
  if (o.fur) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.push(P(capsule([s * hr * 0.85, hy - hr * (0.05 + i * 0.28), hz + 0.02], [s * hr * (1.42 - i * 0.12), hy - hr * (0.2 + i * 0.36), hz - 0.03], 0.055, 0.012), 2, 0.05));
  // 耳
  for (const s of [-1, 1]) {
    const b = s < 0 ? 10 : 11, k = 0.045, ex = s * hr * 0.66, ey = hy + hr * 0.6, ez = hz - 0.01;
    const E = { up: [0.17, 0.72, 0.075], small: [0.12, 0.46, 0.07], big: [0.32, 1.08, 0.095], side: [0.62, 0.42, 0.075], fold: [0.22, 0.2, 0.08], tuft: [0.2, 0.86, 0.078], back: [0.3, 0.5, 0.075], one: [0.17, 0.72, 0.075] }[o.ear];
    let [ox, oy, r] = E; if (o.ear === 'one' && s < 0) [ox, oy, r] = [0.3, 0.22, 0.08];
    const tip = [ex + s * hr * ox, ey + hr * oy, ez + (o.ear === 'fold' || (o.ear === 'one' && s < 0) ? 0.1 : o.ear === 'back' ? -0.11 : 0)];
    const cone = capsule([ex, ey, ez], tip, r * o.head, 0.016);
    // 耳は平たい三角：前後をつぶす
    p.push(P((x, y, z) => cone(x, y, ez + (z - ez) * 1.55) * 0.8, b, k));
    p.push(P((x, y, z) => len((x - (ex * 0.55 + tip[0] * 0.45)) / 1, (y - (ey * 0.55 + tip[1] * 0.45)) / 1.5, (z - (ez + 0.062)) / 0.8) - r * 0.42, b, 0.03, '#ffffff', { cut: true }));
    if (o.ear === 'tuft') p.push(P(capsule(tip, [tip[0] + s * 0.015, tip[1] + 0.07, tip[2]], 0.018, 0.004), b, 0.02));
  }
  // 足
  const fx = 0.088 * Math.sqrt(f), pz = [0.115, -0.2];
  [[-1, 0, 3], [1, 0, 4], [-1, 1, 5], [1, 1, 6]].forEach(([s, back, b]) => {
    const z = pz[back], top = by - 0.03;
    p.push(P(capsule([s * fx * (back ? 1.1 : 1), top, z], [s * fx * 1.08, 0.05, z + (back ? -0.01 : 0.01)], back ? 0.07 : 0.056, 0.045), b, 0.045));
    p.push(P(ellip(s * fx * 1.08, 0.042, z + 0.028, 0.054, 0.042, 0.068), b, 0.03));
  });
  // しっぽ
  const t0 = [0, by + 0.05, -0.29]; const T = { up: [[0, 0.1, -0.12], [0, 0.31, -0.13], [0, 0.47, -0.05]], bob: [[0, 0.04, -0.05], [0, 0.06, -0.075], [0, 0.075, -0.085]], curl: [[0, 0.12, -0.13], [0.03, 0.31, -0.05], [0.05, 0.25, 0.09]], zig: [[0, 0.13, -0.1], [0, 0.23, -0.02], [0, 0.4, -0.11]], low: [[0, -0.06, -0.13], [0, -0.1, -0.3], [0, 0.0, -0.42]], fluffy: [[0, 0.1, -0.12], [0, 0.29, -0.17], [0, 0.45, -0.08]], whip: [[0, 0.03, -0.17], [0, 0.18, -0.31], [0, 0.4, -0.29]], short: [[0, 0.06, -0.08], [0, 0.14, -0.11], [0, 0.21, -0.1]], two: [[0, 0.1, -0.12], [0, 0.31, -0.13], [0, 0.47, -0.05]] }[o.tail];
  const R = o.tail === 'fluffy' ? [0.05, 0.085, 0.1, 0.045] : o.tail === 'bob' ? [0.06, 0.06, 0.055, 0.05] : o.tail === 'whip' ? [0.04, 0.034, 0.03, 0.026] : [0.045, 0.043, 0.042, 0.04];
  const pts = [t0, ...T.map((q) => [t0[0] + q[0], t0[1] + q[1], t0[2] + q[2]])];
  const sides = o.tail === 'two' ? [-1, 1] : [0];
  for (const s of sides) for (let i = 0; i < 3; i++) { const sp = (q, j) => [q[0] + s * [0, 0.03, 0.12, 0.2][j], q[1], q[2]]; p.push(P(capsule(sp(pts[i], i), sp(pts[i + 1], i + 1), R[i], R[i + 1]), 7 + i, 0.03)); }
  const top = hy + hr * 1.75 + 0.1;
  const bones = [[0, by, -0.17, -1], [0, by, 0.06, 0], [0, hy - hr * 0.62, hz - 0.05, 1], [-fx, by - 0.03, pz[0], 1], [fx, by - 0.03, pz[0], 1], [-fx, by - 0.03, pz[1], 0], [fx, by - 0.03, pz[1], 0], [...t0, 0], [...pts[1], 7], [...pts[2], 8], [-hr * 0.66, hy + hr * 0.6, hz, 2], [hr * 0.66, hy + hr * 0.6, hz, 2]];
  const w = Math.max(0.34, hr * 1.9);
  return { parts: p, b: [[-w, -0.02, -0.78], [w, top, 0.52]], n: 62, bones, info: { by, hr, hy, hz, fat: f, top: hy + hr, size: o.size ?? 1 } };
}

// 大猫の頭と前足（同じ作りで、頭だけ・足だけ）
export function nushiSpec(part) {
  const p = [];
  if (part === 'head') {
    p.push(P(ellip(0, 0, 0, 1.2, 0.95, 0.95), 0, 0.2));
    for (const s of [-1, 1]) { p.push(P(ellip(s * 0.62, -0.32, 0.38, 0.58, 0.48, 0.5), 0, 0.3)); const e0 = [s * 0.68, 0.55, 0], e1 = [s * 0.98, 1.32, -0.02]; const cone = capsule(e0, e1, 0.42, 0.07); p.push(P((x, y, z) => cone(x, y, z * 1.7) * 0.8, 0, 0.16)); p.push(P((x, y, z) => len(x - s * 0.8, (y - 0.86) / 1.5, (z - 0.26) / 0.8) - 0.17, 0, 0.12, '#ffffff', { cut: true })); }
    p.push(P(ellip(0, -0.3, 0.82, 0.38, 0.28, 0.24), 0, 0.2)); p.push(P(ellip(0, -0.13, 1.03, 0.11, 0.075, 0.06), 0, 0.04));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.push(P(capsule([s * 0.95, -0.05 - i * 0.22, 0.05], [s * (1.5 - i * 0.1), -0.28 - i * 0.28, -0.08], 0.2, 0.03), 0, 0.16));
    return { parts: p, b: [[-1.7, -1.35, -1.1], [1.7, 1.5, 1.2]], n: 78 };
  }
  p.push(P(capsule([0, -0.9, -0.5], [0, 0.0, 0.05], 0.36, 0.34), 0, 0.2)); p.push(P(ellip(0, 0.02, 0.2, 0.42, 0.33, 0.42), 0, 0.15));
  for (const s of [-1, 0, 1]) p.push(P(ellip(s * 0.24, -0.02, 0.5 - Math.abs(s) * 0.06, 0.15, 0.2, 0.17), 0, 0.07));
  return { parts: p, b: [[-0.6, -1.3, -1], [0.6, 0.5, 0.85]], n: 40 };
}

// 配達の子（色は頂点に塗る）
export function kidSpec() {
  const C = { skin: '#ffd9ba', hair: '#5b3a2e', cap: '#e8553d', brim: '#f6c453', coat: '#fff3d9', over: '#2f9c95', boot: '#f6b52e', pad: '#d99b5f' };
  const q = [];
  const A = (d, b, c, k = 0.03, o = {}) => q.push(P(d, b, k, c, { soft: 0.006, ...o }));
  A(ellip(0, 0.33, 0, 0.125, 0.14, 0.105), 0, C.over, 0.05); A(ellip(0, 0.42, 0, 0.115, 0.1, 0.095), 1, C.coat, 0.03);
  A(box(0, 0.4, 0.075, 0.06, 0.055, 0.03, 0.02), 1, C.over, 0.01);
  A(torus(0, 0.495, 0.0, 0.07, 0.028), 1, C.cap, 0.015); A(ellip(0.06, 0.45, 0.095, 0.03, 0.05, 0.02), 1, C.cap, 0.015);
  for (const s of [-1, 1]) {
    A(capsule([s * 0.115, 0.45, 0], [s * 0.185, 0.31, 0.03], 0.05, 0.046), s < 0 ? 3 : 4, C.coat, 0.02); A(sphere(s * 0.192, 0.278, 0.036, 0.044), s < 0 ? 3 : 4, C.skin, 0.01);
    A(capsule([s * 0.066, 0.26, 0], [s * 0.07, 0.14, 0], 0.06, 0.056), s < 0 ? 5 : 6, C.over, 0.03); A(capsule([s * 0.07, 0.13, 0], [s * 0.07, 0.06, 0.004], 0.062, 0.062), s < 0 ? 5 : 6, C.boot, 0.01); A(ellip(s * 0.07, 0.045, 0.035, 0.062, 0.045, 0.09), s < 0 ? 5 : 6, C.boot, 0.02);
  }
  A(ellip(0, 0.7, 0, 0.215, 0.195, 0.195), 2, C.skin, 0.02);
  A((x, y, z) => Math.max(len(x / 1.06, (y - 0.715) / 0.98, (z + 0.02) / 1.02) - 0.222, (z - 0.075) * 0.9 - Math.max(0, (y - 0.78)) * 1.4 - Math.max(0, Math.abs(x) - 0.15) * 0.8), 2, C.hair, 0.015);
  for (const s of [-1, 1]) A(capsule([s * 0.2, 0.7, 0.03], [s * 0.2, 0.575, 0.03], 0.05, 0.03), 2, C.hair, 0.03);
  A(ellip(0, 0.52 + 0.02, -0.12, 0.1, 0.06, 0.06), 2, C.hair, 0.04);
  A((x, y, z) => Math.max(len(x / 1.08, (y - 0.78) / 0.86, (z + 0.015) / 1.08) - 0.215, 0.8 + z * 0.22 - y), 2, C.cap, 0.012); A(ellip(0, 0.852, 0.19, 0.14, 0.02, 0.075), 2, C.brim, 0.012); A(sphere(0, 0.965, -0.01, 0.026), 2, C.brim, 0.01);
  A(box(0, 0.925, 0.13, 0.045, 0.032, 0.03, 0.008), 2, C.pad, 0.004);
  A(box(0, 0.4, -0.15, 0.115, 0.13, 0.055, 0.02), 1, C.pad, 0.008); A(box(0, 0.4, -0.15, 0.024, 0.133, 0.058, 0.01), 1, '#fff0d0', 0.003); // 背中の荷物
  const bones = [[0, 0.3, 0, -1], [0, 0.36, 0, 0], [0, 0.52, 0, 1], [-0.115, 0.45, 0, 1], [0.115, 0.45, 0, 1], [-0.066, 0.26, 0, 0], [0.066, 0.26, 0, 0]];
  return { parts: q, b: [[-0.27, -0.01, -0.25], [0.27, 1.0, 0.33]], n: 84, bones, info: { hy: 0.7, hr: 0.2, hz: 0, top: 0.98 } };
}
