// 聲音波形：開場先用物理模型算好，遊戲中只播放（爆震波、分段衰減的火藥氣體、反射回音、金屬共振、鞋底顆粒）
const TAU = Math.PI * 2, rnd = Math.random, nz = () => rnd() * 2 - 1;
const lp = () => { let y = 0; return (x, k) => y += (x - y) * k; }, kf = (f, r) => 1 - Math.exp(-TAU * Math.min(f, r * .45) / r);
// T 爆震波毫秒、b 低頻力道、n 火藥氣體音量、f 亮度起點、d 主體衰減秒、crack 音爆、tail 尾音秒、tv 尾音量、ref 建築反射 [秒, 量]
export const BLAST = {
  pistol: { T: 2.6, b: .8, n: .8, f: 4200, d: .045, crack: .12, tail: .7, tv: .1, ref: [[.045, .12]], drive: 1.5 },
  smg: { T: 2.2, b: .6, n: .75, f: 4600, d: .034, crack: .1, tail: .5, tv: .075, ref: [[.04, .1]], drive: 1.4 },
  rifle: { T: 4, b: 1, n: 1, f: 5200, d: .06, crack: .28, tail: 1.3, tv: .14, ref: [[.06, .16], [.17, .1]], drive: 2 },
  shotgun: { T: 7.5, b: 1.5, n: 1.1, f: 2700, d: .11, crack: 0, tail: 1.6, tv: .18, ref: [[.07, .2], [.21, .12]], drive: 2.3 },
  mp: { T: 2, b: .55, n: .8, f: 5200, d: .028, crack: .1, tail: .45, tv: .07, ref: [[.035, .1]], drive: 1.5 },
  bullpup: { T: 3.4, b: .9, n: .95, f: 6000, d: .05, crack: .3, tail: 1.1, tv: .13, ref: [[.055, .15], [.15, .09]], drive: 1.9 },
  battle: { T: 5, b: 1.3, n: 1, f: 4300, d: .08, crack: .3, tail: 1.6, tv: .17, ref: [[.075, .19], [.2, .13]], drive: 2.2 },
  lmg: { T: 4.4, b: 1.2, n: .95, f: 4000, d: .066, crack: .24, tail: 1.5, tv: .16, ref: [[.07, .17], [.19, .11]], drive: 2.1 },
  auto12: { T: 6.5, b: 1.35, n: 1.05, f: 3100, d: .09, crack: 0, tail: 1.3, tv: .16, ref: [[.06, .18], [.18, .11]], drive: 2.2 },
  dmr: { T: 5, b: 1.15, n: 1.05, f: 5600, d: .075, crack: .36, tail: 1.9, tv: .16, ref: [[.09, .18], [.24, .13]], drive: 2.2 },
  sniper: { T: 8.5, b: 1.6, n: 1.15, f: 4600, d: .13, crack: .4, tail: 2.8, tv: .2, ref: [[.13, .24], [.31, .17], [.62, .09]], drive: 2.6 },
};
export function blast(c, g) {
  const r = c.sampleRate, L = Math.ceil(r * (g.tail + .25)), B = c.createBuffer(1, L, r), o = B.getChannelData(0), T = g.T / 1000 * (.94 + rnd() * .12), a = lp(), a2 = lp(), b = lp(), t1 = lp(), t2 = lp(), e = lp(), v = .93 + rnd() * .14; let fl = 1, ph = 0, pk = 0;
  for (let i = 0; i < L; i++) {
    const t = i / r, w = nz(); let s = 0;
    if (t < T * 6) s += g.b * (1 - t / T) * Math.exp(-t / T * 1.1) * Math.min(1, t / .0011); // 爆震波：一下推、一下吸
    ph += TAU * (46 + 120 * Math.exp(-t / .028)) * v / r; s += g.b * .55 * Math.sin(ph) * Math.exp(-t / (g.d * 1.5)) * Math.min(1, t / .004); // 胸口感覺到的低頻
    const env = (.72 * Math.exp(-t / (g.d * .33)) + .28 * Math.exp(-t / g.d)) * Math.min(1, t / .0016), k = kf(g.f * v * (.1 + .9 * Math.exp(-t / (g.d * .8))) + 180, r); s += g.n * 1.9 * a2(a(w, k), k) * env;
    if (g.crack && t < .03) s += g.crack * b(w, kf(6500, r)) * Math.exp(-t / .0045) * Math.min(1, t / .0008);
    s = Math.tanh(s * g.drive) / Math.tanh(g.drive);
    if (i % 900 === 0) fl = .8 + rnd() * .4; const td = t - .02, tk = kf(1500 * Math.exp(-t / (g.tail * .3)) + 170, r); if (td > 0) s += g.tv * 3.2 * t2(t1(w, tk), tk) * e(fl, .002) * Math.min(1, td / .03) * Math.exp(-td / (g.tail * .24)); // 滾動的尾音
    o[i] = s;
  }
  for (const [d, q] of g.ref) { const n = Math.round(d * r * (.95 + rnd() * .1)), f = lp(), f2 = lp(), k = kf(1300, r); for (let i = L - 1; i >= n; i--) void 0; const src = o.slice(0, L - n); for (let i = 0; i < src.length; i++) o[i + n] += f2(f(src[i], k), k) * q * 2; }
  for (let i = 0; i < L; i++) { if (i > L - 2000) o[i] *= (L - i) / 2000; pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < L; i++) o[i] *= .95 / pk; return B;
}
export function metal(c, soft = 0) { // 機件：幾個不和諧的共振加上碰撞瞬間
  const r = c.sampleRate, L = Math.ceil(r * .14), B = c.createBuffer(1, L, r), o = B.getChannelData(0), M = [1, 1.47, 2.09, 2.56, 3.71, 4.9].map((m, i) => [1050 * m * (.96 + rnd() * .08), .5 / (1 + i * .55), .02 / (1 + i * .35) * (1 + rnd() * .5), rnd() * 6]), f = lp(); let pk = 0;
  for (let i = 0; i < L; i++) { const t = i / r; let s = f(nz(), kf(soft ? 2400 : 4200, r)) * 1.3 * Math.exp(-t / .0035); for (const [q, v, d, p] of M) s += Math.sin(TAU * q * t + p) * v * Math.exp(-t / d) * .5; if (t > .011) s += f(nz(), .3) * .35 * Math.exp(-(t - .011) / .004); o[i] = s * Math.min(1, t / .0006); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < L; i++) o[i] *= .9 / pk; return B;
}
export function shell(c, big) { // 彈殼落地彈三下
  const r = c.sampleRate, L = Math.ceil(r * .7), B = c.createBuffer(1, L, r), o = B.getChannelData(0), q0 = (big ? 1500 : 3300) * (.9 + rnd() * .2); let t0 = 0, v = 1; for (let k = 0; k < 5; k++) { const n = Math.round(t0 * r), M = [1, 1.62, 2.31].map((m) => [q0 * m * (.98 + rnd() * .04), (big ? .012 : .03) / m]); for (let i = 0; i < r * .16 && n + i < L; i++) { const t = i / r; let s = nz() * .3 * Math.exp(-t / .002); for (const [f, d] of M) s += Math.sin(TAU * f * t) * Math.exp(-t / d) * .4; o[n + i] += s * v * Math.min(1, t / .0008); } t0 += .17 * v * (.8 + rnd() * .4) + .02; v *= .55; } return B;
}
export function foot(c, m) { // 腳跟、前掌兩段，底下是碎石摩擦的小顆粒
  const r = c.sampleRate, L = Math.ceil(r * .24), B = c.createBuffer(1, L, r), o = B.getChannelData(0), gap = .06 + rnd() * .03, f = lp(), f2 = lp(), g = lp(); let gr = 0, pk = 0; const ph = m ? 118 : 72, md = m ? [212, 367, 590].map((q) => q * (.95 + rnd() * .1)) : [];
  for (let i = 0; i < L; i++) { const t = i / r, u = t - gap, e1 = Math.min(1, t / .006) * Math.exp(-t / .022), e2 = u > 0 ? Math.min(1, u / .01) * Math.exp(-u / .035) : 0; if (rnd() < (e1 * .5 + e2) * .05) gr = .5 + rnd(); gr *= .985; const w = nz(), k = kf(m ? 900 : 620, r); let s = f2(f(w, k), k) * (e1 * 5 + e2 * 3) + g(w * gr, kf(2300, r)) * (e1 + e2) * (m ? .35 : .6) + Math.sin(TAU * ph * t * (1 - t)) * e1 * .8; for (const q of md) s += Math.sin(TAU * q * t) * Math.exp(-t / .05) * .16 * Math.min(1, t / .004); o[i] = s * Math.min(1, (L - i) / 900); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < L; i++) o[i] *= .9 / pk; return B;
}
export function hitwall(c) { // 子彈打牆：碎裂加上掉落的碎屑
  const r = c.sampleRate, L = Math.ceil(r * .45), B = c.createBuffer(1, L, r), o = B.getChannelData(0), f = lp(), g = lp(); let gr = 0, pk = 0; for (let i = 0; i < L; i++) { const t = i / r; if (rnd() < .012 * Math.exp(-t / .12)) gr = rnd() * .7; gr *= .97; const w = nz(); const s = f(w, kf(3600 * Math.exp(-t / .03) + 500, r)) * 1.6 * Math.exp(-t / .016) * Math.min(1, t / .001) + g(w * gr, kf(4200, r)) * .7 + Math.sin(TAU * 190 * t) * Math.exp(-t / .012) * .5; o[i] = s; pk = Math.max(pk, Math.abs(s)); } for (let i = 0; i < L; i++) o[i] *= .9 / pk * Math.min(1, (L - i) / 2000); return B;
}
export function room(c, inside) { // 殘響：室外稀疏又悶、室內密而短
  const r = c.sampleRate, D = inside ? 1.1 : 2.4, L = Math.ceil(r * D), B = c.createBuffer(2, L, r); for (let ch = 0; ch < 2; ch++) { const o = B.getChannelData(ch), f = lp(), f2 = lp(); for (let i = 0; i < L; i++) { const t = i / r, k = kf(inside ? 5200 * Math.exp(-t * 3) + 500 : 1700 * Math.exp(-t * 1.6) + 200, r); o[i] = f2(f(nz(), k), k) * Math.exp(-t / (D * (inside ? .16 : .2))) * (inside ? Math.min(1, t / .004) : Math.min(1, t / .09) * .8); } for (let n = 0; n < (inside ? 14 : 7); n++) { const j = Math.floor((inside ? .004 + rnd() * .05 : .05 + rnd() * .42) * r), a = (inside ? .5 : .3) * (rnd() < .5 ? -1 : 1), w = inside ? 30 : 160; for (let i = 0; i < w; i++) o[j + i] += a * Math.sin(Math.PI * i / w) / Math.sqrt(w) * 3; } } return B;
}
export function air(c) { // 環境底噪：棕噪音，左右不同
  const r = c.sampleRate, L = r * 9, B = c.createBuffer(2, L, r); for (let ch = 0; ch < 2; ch++) { const o = B.getChannelData(ch); let y = 0; for (let i = 0; i < L; i++) { y = y * .995 + nz() * .06; o[i] = y; } for (let i = 0; i < r; i++) { const u = i / r; o[i] = o[i] * u + o[L - r + i] * (1 - u); } } return B;
}
