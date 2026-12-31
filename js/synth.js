// 聲音波形：開場先用物理模型算好，遊戲中只播放（爆震波、分段衰減的火藥氣體、反射回音、金屬共振、鞋底顆粒）
const TAU = Math.PI * 2, rnd = Math.random, nz = () => rnd() * 2 - 1;
const lp = () => { let y = 0; return (x, k) => y += (x - y) * k; }, kf = (f, r) => 1 - Math.exp(-TAU * Math.min(f, r * .45) / r);
// T 爆震波毫秒、b 低頻力道、n 火藥氣體音量、f 亮度起點、d 主體衰減秒、crack 音爆、tail 尾音秒、tv 尾音量、ref 建築反射 [秒, 量]
// lv 把整體音量調回跟舊版一樣（低頻多了會變大聲）
// 2026-12-31 使用者說不夠真實：中頻和槍機聲原本是純音（像電子聲），改成雜訊敲出來的共振；低頻往下掉得更深更久、尾音多幾層回音。4 kHz 以上和總音量沒有比舊版多
// mid 槍身和胸口的中頻 [頻率, 量, 衰減]、clk 槍機撞擊的金屬聲 [頻率, 量]：2026-12-27 使用者要 CS:GO 的感覺，主體短而扎實、尾音收乾淨
export const BLAST = {
  pistol: { lv: 0.64, T: 2.6, b: .95, n: .85, f: 3300, d: .034, crack: .14, tail: .55, tv: .06, ref: [[.045, .1]], drive: 1.8, mid: [430, .5, .016], clk: [1750, .16] },
  smg: { lv: 0.63, T: 2.2, b: .7, n: .8, f: 3500, d: .026, crack: .1, tail: .4, tv: .045, ref: [[.04, .08]], drive: 1.6, mid: [520, .42, .013], clk: [1700, .13] },
  rifle: { lv: 0.6, T: 4, b: 1.2, n: 1, f: 4700, d: .046, crack: .26, tail: 1, tv: .09, ref: [[.06, .15], [.17, .08]], drive: 2.3, mid: [285, .7, .026], clk: [1380, .2] },
  shotgun: { lv: .8, T: 7.5, b: 1.7, n: 1.1, f: 1800, d: .09, crack: 0, tail: 1.3, tv: .13, ref: [[.07, .18], [.21, .1]], drive: 2.6, mid: [170, .7, .045], clk: [900, .08] },
  mp: { lv: 0.64, T: 2, b: .6, n: .85, f: 3700, d: .022, crack: .1, tail: .36, tv: .04, ref: [[.035, .08]], drive: 1.6, mid: [610, .4, .011], clk: [1900, .13] },
  bullpup: { lv: 0.6, T: 3.4, b: 1, n: .98, f: 5200, d: .038, crack: .28, tail: .85, tv: .08, ref: [[.055, .13], [.15, .07]], drive: 2.1, mid: [380, .6, .02], clk: [1850, .17] },
  battle: { lv: 0.68, T: 5, b: 1.45, n: 1, f: 3300, d: .062, crack: .28, tail: 1.3, tv: .12, ref: [[.075, .17], [.2, .11]], drive: 2.5, mid: [230, .75, .034], clk: [1180, .19] },
  lmg: { lv: 0.63, T: 4.4, b: 1.3, n: .95, f: 3200, d: .052, crack: .22, tail: 1.2, tv: .11, ref: [[.07, .15], [.19, .09]], drive: 2.3, mid: [250, .7, .03], clk: [1020, .24] },
  auto12: { lv: 0.76, T: 6.5, b: 1.5, n: 1.05, f: 2100, d: .072, crack: 0, tail: 1.1, tv: .12, ref: [[.06, .16], [.18, .09]], drive: 2.4, mid: [190, .7, .038], clk: [980, .15] },
  dmr: { lv: 0.6, T: 5, b: 1.35, n: 1.05, f: 4500, d: .058, crack: .32, tail: 1.6, tv: .13, ref: [[.09, .18], [.24, .12]], drive: 2.5, mid: [255, .7, .034], clk: [1280, .16] },
  boom: { T: 15, b: 2.2, n: 1.25, f: 1300, d: .2, crack: .1, tail: 3, tv: .28, ref: [[.11, .26], [.34, .18], [.7, .1]], drive: 2.7, mid: [92, .8, .11] },
  far: { lv: 0.9, T: 10, b: 1.1, n: .55, f: 640, d: .12, crack: 0, tail: 2.4, tv: .36, ref: [[.16, .3], [.38, .22], [.8, .12]], drive: 1.3, mid: [150, .5, .05] },
  sniper: { T: 8.5, b: 1.9, n: 1.15, f: 3000, d: .11, crack: .38, tail: 3.2, tv: .22, ref: [[.13, .26], [.31, .2], [.62, .12]], drive: 2.9, mid: [140, .85, .06], clk: [1100, .08] },
};
// 共振：雜訊敲進去，f 附近響一下
const res = (r, f, Q) => { const k = Math.exp(-Math.PI * f / Q / r), c = 2 * k * Math.cos(TAU * f / r), g = (1 - k) * 2; let a = 0, b = 0; return (x) => { const y = x * g * Math.sqrt(Q) * 2 + c * a - k * k * b; b = a; a = y; return y; }; };
export function blast(c, g) {
  const r = c.sampleRate, L = Math.ceil(r * (g.tail + .25)), B = c.createBuffer(1, L, r), o = B.getChannelData(0), T = g.T / 1000 * (.94 + rnd() * .12), a = lp(), a2 = lp(), b = lp(), t1 = lp(), t2 = lp(), e = lp(), v = .93 + rnd() * .14; const lo = lp(), kl = kf(420, r), th = lp(), th2 = lp(), R1 = g.mid && res(r, g.mid[0] * v, 3.2), R2 = g.mid && res(r, g.mid[0] * 1.63 * v, 4), sd = g.sub || .05 + g.T * .011; let fl = 1, ph = 0, pk = 0; const CK = g.clk ? [1, 1.52, 2.27, 3.13].map((m, i) => [g.clk[0] * m * (.98 + rnd() * .04), g.clk[1] / (1 + i * .5), .02 / (1 + i * .4)]) : [];
  for (let i = 0; i < L; i++) {
    const t = i / r, w = nz(); let s = 0;
    if (t < T * 6) s += g.b * .62 * (1 - t / T) * Math.exp(-t / T * 1.1) * Math.min(1, t / .0011); // 爆震波：一下推、一下吸
    ph += TAU * (38 + 105 * Math.exp(-t / .024)) * v / r; s += g.b * .4 * Math.sin(ph) * Math.exp(-t / sd) * Math.min(1, t / .003); s += g.b * 1.1 * th2(th(w, kf(190, r)), kf(190, r)) * Math.exp(-t / (sd * .9)) * Math.min(1, t / .004); // 胸口感覺到的低頻
    const env = (.72 * Math.exp(-t / (g.d * .33)) + .28 * Math.exp(-t / g.d)) * Math.min(1, t / .0016), k = kf(g.f * v * (.1 + .9 * Math.exp(-t / (g.d * .8))) + 180, r); const wb = a2(a(w, k), k); s += g.n * (1.9 * wb + 4.6 * (wb - lo(wb, kl))) * env;
    if (g.crack && t < .03) s += g.crack * 1.9 * b(w, kf(4600, r)) * Math.exp(-t / .0045) * Math.min(1, t / .0008);
    if (g.mid) { const q = w * Math.exp(-t / (g.mid[2] * .8)) * Math.min(1, t / .0008); s += g.mid[1] * .7 * (R1(q) + .9 * R2(q)) + g.mid[1] * .22 * Math.sin(TAU * g.mid[0] * v * t) * Math.exp(-t / (g.mid[2] * .5)); }
    s = Math.tanh(s * g.drive) / Math.tanh(g.drive); if (t > .008 && t < .15) for (const [q, a, k] of CK) s += Math.sin(TAU * q * (t - .008)) * a * (.35 + .5 * w) * Math.exp(-(t - .008) / k); // 槍機往後撞
    if (i % 900 === 0) fl = .8 + rnd() * .4; const td = t - .02, tk = kf(1500 * Math.exp(-t / (g.tail * .3)) + 170, r); if (td > 0) s += g.tv * 4.6 * t2(t1(w, tk), tk) * e(fl, .002) * Math.min(1, td / .03) * Math.exp(-td / (g.tail * .24)); // 滾動的尾音
    o[i] = s;
  }
  for (const [d, q] of g.ref) { const n = Math.round(d * r * (.95 + rnd() * .1)), f = lp(), f2 = lp(), k = kf(1300, r); for (let i = L - 1; i >= n; i--) void 0; const src = o.slice(0, L - n); for (let i = 0; i < src.length; i++) o[i + n] += f2(f(src[i], k), k) * q * 2; }
  for (let i = 0; i < L; i++) { if (i > L - 2000) o[i] *= (L - i) / 2000; pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < L; i++) o[i] *= .95 * (g.lv || 1) / pk; return B;
}
export function metal(c, soft = 0) { // 機件：幾個不和諧的共振加上碰撞瞬間
  const r = c.sampleRate, L = Math.ceil(r * .14), B = c.createBuffer(1, L, r), o = B.getChannelData(0), M = [1, 1.47, 2.09, 2.56, 3.71, 4.9].map((m, i) => [1050 * m * (.96 + rnd() * .08), .5 / (1 + i * .55), .02 / (1 + i * .35) * (1 + rnd() * .5), rnd() * 6]), f = lp(); let pk = 0;
  for (let i = 0; i < L; i++) { const t = i / r; let s = f(nz(), kf(soft ? 2400 : 4200, r)) * 1.3 * Math.exp(-t / .0035); for (const [q, v, d, p] of M) s += Math.sin(TAU * q * t + p) * v * Math.exp(-t / d) * .5; if (t > .011) s += f(nz(), .3) * .35 * Math.exp(-(t - .011) / .004); o[i] = s * Math.min(1, t / .0006); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < L; i++) o[i] *= .9 / pk; return B;
}
export function shell(c, big) { // 彈殼落地彈三下
  const r = c.sampleRate, L = Math.ceil(r * .7), B = c.createBuffer(1, L, r), o = B.getChannelData(0), q0 = (big ? 1500 : 3300) * (.9 + rnd() * .2); let t0 = 0, v = 1; for (let k = 0; k < 5; k++) { const n = Math.round(t0 * r), M = [1, 1.62, 2.31].map((m) => [q0 * m * (.98 + rnd() * .04), (big ? .012 : .03) / m]); for (let i = 0; i < r * .16 && n + i < L; i++) { const t = i / r; let s = nz() * .3 * Math.exp(-t / .002); for (const [f, d] of M) s += Math.sin(TAU * f * t) * Math.exp(-t / d) * .4; o[n + i] += s * v * Math.min(1, t / .0008); } t0 += .17 * v * (.8 + rnd() * .4) + .02; v *= .55; } return B;
}
// 每種地面：ph 腳跟低頻、k 悶度、gr 顆粒量、gf 顆粒亮度、gd 顆粒密度、md 共振、ln 拖長
export const SURF = {
  hard: { ph: 78, k: 760, gr: .72, gf: 2300, gd: .05 }, metal: { ph: 118, k: 1050, gr: .34, gf: 2300, gd: .05, md: [212, 367, 590, 910], mv: .21, mt: .07 },
  wood: { ph: 96, k: 760, gr: .16, gf: 1700, gd: .03, md: [138, 233, 345], mv: .22, mt: .035 }, grass: { ph: 58, k: 420, gr: 1.5, gf: 3300, gd: .09, ln: 1.7 },
  snow: { ph: 50, k: 380, gr: 2.4, gf: 1250, gd: .16, ln: 2 }, wet: { ph: 66, k: 640, gr: .9, gf: 4300, gd: .07, sp: 1 }, tile: { ph: 92, k: 1150, gr: .28, gf: 3000, gd: .03, md: [520], mv: .05, mt: .02 },
};
export function foot(c, n = 'hard') { // 腳跟、前掌兩段，底下是地面摩擦的小顆粒
  const S = SURF[n], r = c.sampleRate, L = Math.ceil(r * (S.ln ? .34 : .26)), B = c.createBuffer(1, L, r), o = B.getChannelData(0), gap = .06 + rnd() * .035, f = lp(), f2 = lp(), g = lp(), h = lp(), ln = S.ln || 1; let gr = 0, pk = 0; const md = (S.md || []).map((q) => q * (.94 + rnd() * .12));
  for (let i = 0; i < L; i++) { const t = i / r, u = t - gap, e1 = Math.min(1, t / .006) * Math.exp(-t / (.022 * ln)), e2 = u > 0 ? Math.min(1, u / .01) * Math.exp(-u / (.035 * ln)) : 0; if (rnd() < (e1 * .5 + e2) * S.gd) gr = .5 + rnd(); gr *= .985; const w = nz(), k = kf(S.k, r); let s = f2(f(w, k), k) * (e1 * 5 + e2 * 3) + g(w * gr, kf(S.gf, r)) * (e1 + e2) * S.gr + Math.sin(TAU * S.ph * t * (1 - t)) * e1 * .8; for (const q of md) s += Math.sin(TAU * q * t) * Math.exp(-t / S.mt) * S.mv * Math.min(1, t / .004); if (S.sp && u > 0) s += (w - h(w, kf(3000, r))) * .1 * Math.exp(-u / .05) * Math.min(1, u / .008); o[i] = s * Math.min(1, (L - i) / 900); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < L; i++) o[i] *= .9 / pk; return B;
}
export function cloth(c) { // 布料、背帶摩擦
  const r = c.sampleRate, L = Math.ceil(r * .3), B = c.createBuffer(1, L, r), o = B.getChannelData(0), f = lp(), g = lp(), p = .05 + rnd() * .05, q = .15 + rnd() * .06; for (let i = 0; i < L; i++) { const t = i / r, e = Math.exp(-(((t - p) / .035) ** 2)) + .7 * Math.exp(-(((t - q) / .045) ** 2)), w = f(nz(), kf(2600, r)); o[i] = (w - g(w, kf(500, r))) * e * 1.6; } return B;
}
export function breath(c) { // 喘氣：吸、吐
  const r = c.sampleRate, L = Math.ceil(r * 1.1), B = c.createBuffer(1, L, r), o = B.getChannelData(0), f = lp(), g = lp(); for (let i = 0; i < L; i++) { const t = i / r, a = Math.exp(-(((t - .2) / .11) ** 2)) * .6, b = Math.exp(-(((t - .68) / .16) ** 2)), w = f(nz(), kf(a > b ? 2300 : 1400, r)); o[i] = (w - g(w, kf(420, r))) * (a + b); } return B;
}
// 共用：好幾個會衰減的共振，M＝[頻率, 量, 衰減秒, 起點秒]
const fin = (o, pk, lv = .9, fade = 1500) => { const L = o.length; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(o[i])); for (let i = 0; i < L; i++) o[i] *= lv / (pk || 1) * Math.min(1, (L - i) / fade); };
const modes = (o, r, M, at = .0006) => { for (const [f, v, d, t0 = 0] of M) { const n0 = Math.round(t0 * r), ph = rnd() * 6; for (let i = n0; i < Math.min(o.length, n0 + d * 7 * r); i++) { const t = (i - n0) / r; o[i] += Math.sin(TAU * f * t + ph) * v * Math.exp(-t / d) * Math.min(1, t / at); } } };
const burst = (o, r, t0, v, f, d, at = .0008, hp = 0) => { const a = lp(), b = lp(), h = lp(), n0 = Math.round(t0 * r), k = kf(f, r), kh = kf(hp || 10, r); for (let i = n0; i < Math.min(o.length, n0 + d * 7 * r); i++) { const t = (i - n0) / r; let w = b(a(nz(), k), k); if (hp) w -= h(w, kh); o[i] += w * v * 2.4 * Math.exp(-t / d) * Math.min(1, t / at); } };
const grit = (o, r, t0, len, n, v, f) => { for (let k = 0; k < n; k++) burst(o, r, t0 + rnd() ** 1.7 * len, v * (.3 + rnd() * .7), f * (.6 + rnd() * .8), .0025 + rnd() * .004); };
const buf = (c, sec) => { const B = c.createBuffer(1, Math.ceil(c.sampleRate * sec), c.sampleRate); return [B, B.getChannelData(0), c.sampleRate]; }, vary = (q) => q * (.94 + rnd() * .12);
// 子彈打到東西：水泥（脆裂＋碎屑）、鐵（噹）、木頭（叩）、泥土雪地（悶）
export function impact(c, k) {
  const [B, o, r] = buf(c, k === 'metal' ? .6 : .5);
  if (k === 'metal') { const f = vary(620); burst(o, r, 0, 1, 3600, .006); modes(o, r, [[f, .5, .09], [f * 1.71, .42, .075], [f * 2.63, .34, .055], [f * 3.9, .2, .035], [f * 5.3, .1, .022]]); modes(o, r, [[vary(150), .6, .02]], .002); }
  else if (k === 'wood') { burst(o, r, 0, 1.1, 2100, .008); modes(o, r, [[vary(240), .9, .02], [vary(410), .55, .014], [vary(720), .3, .009]], .001); grit(o, r, .02, .14, 7, .3, 2600); }
  else if (k === 'dirt') { burst(o, r, 0, 1.3, 760, .022, .0015); modes(o, r, [[vary(95), .8, .028]], .002); grit(o, r, .03, .25, 14, .22, 1500); }
  else { burst(o, r, 0, 1.3, 3400, .009); burst(o, r, .004, .8, 1200, .028); modes(o, r, [[vary(210), .6, .014]], .001); grit(o, r, .03, .3, 16, .35, 3000); }
  fin(o, 0); return B;
}
export function ricochet(c) { // 跳彈：往下滑的咻聲
  const [B, o, r] = buf(c, .7), f0 = vary(2300), a = lp(), b = lp(); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / r, f = f0 * Math.exp(-t * 2.3) + 260, e = Math.min(1, t / .012) * Math.exp(-t / .16); ph += TAU * f * (1 + .012 * Math.sin(t * 190)) / r; const w = nz(), n = a(w, kf(f * 1.3, r)); o[i] = (Math.sin(ph) * .5 + Math.sin(ph * 2.01) * .12 + (n - b(n, kf(f * .6, r))) * 1.1) * e; } fin(o, 0, .9, 3000); return B;
}
export function flyby(c) { // 子彈從耳邊過去：先一聲短促的「啪」，再一道風聲
  const [B, o, r] = buf(c, .34); burst(o, r, 0, 1.5, 4200, .0032, .0004); modes(o, r, [[vary(880), .5, .005]], .0004); const a = lp(), b = lp(); for (let i = 0; i < o.length; i++) { const t = i / r, f = 2600 * Math.exp(-t * 9) + 380, w = a(nz(), kf(f, r)); o[i] += (w - b(w, kf(f * .35, r))) * .95 * Math.min(1, t / .02) * Math.exp(-t / .06); } fin(o, 0); return B;
}
export function dink(c) { // 爆頭：子彈打到頭盔的「叮」
  const [B, o, r] = buf(c, .5), f = vary(1780); burst(o, r, 0, .8, 3300, .004); modes(o, r, [[f, .75, .085], [f * 1.503, .4, .06], [f * 2.09, .22, .04], [f * .5, .4, .02], [170, .8, .018]], .0005); fin(o, 0); return B;
}
export function flesh(c) { const [B, o, r] = buf(c, .25); burst(o, r, 0, 1.3, 900, .016, .001); burst(o, r, .012, .5, 2100, .012); modes(o, r, [[vary(118), .9, .026]], .001); fin(o, 0); return B; } // 打到身體
export function glassy(c) { // 玻璃碎裂：一聲脆裂、整片散開、碎片陸續落地
  const [B, o, r] = buf(c, 1.7); burst(o, r, 0, 1.5, 2900, .012, .0006, 400); burst(o, r, .01, .8, 2500, .07, .004, 700); modes(o, r, [[vary(190), .35, .02]], .001);
  const ping = (t, v) => { const f = 1500 + rnd() * 2100, d = .012 + rnd() * .04; modes(o, r, [[f, v, d, t], [f * 1.58, v * .5, d * .7, t], [f * 2.31, v * .2, d * .5, t]]); }; for (let i = 0; i < 26; i++) ping(rnd() ** 1.5 * .28, .2 * (.4 + rnd())); const fall = .4 + rnd() * .1; for (let i = 0; i < 44; i++) { const u = rnd() ** 1.6; ping(fall + u * .85, .2 * (1 - u * .8) * (.35 + rnd())); } grit(o, r, fall, .6, 26, .16, 3600); fin(o, 0, .9, 4000); return B;
}
// 槍機件：out 退彈匣、in 插彈匣、bolt 拉槍機、back 只往後拉、load 塞一發散彈
export function mech(c, k) {
  const [B, o, r] = buf(c, .42), clack = (t, f, v) => { burst(o, r, t, v * .8, 1900, .006); modes(o, r, [[vary(f), v * .5, .014, t], [vary(f * 1.63), v * .36, .011, t], [vary(f * 2.45), v * .1, .008, t], [vary(f * .3), v * .5, .013, t]]); }, slide = (t, d, v, f) => { const a = lp(), b = lp(), n0 = Math.round(t * r), n = d * r; let g = 0; for (let i = 0; i < n && n0 + i < o.length; i++) { if (rnd() < .02) g = .4 + rnd() * .6; g *= .996; const u = i / n, w = a(nz(), kf(f, r)); o[n0 + i] += (w - b(w, kf(f * .4, r))) * v * (.4 + g) * Math.sin(Math.PI * u) ** .7; } };
  if (k === 'out') { clack(0, 1150, .7); slide(.025, .13, .55, 1500); clack(.15, 700, .35); } else if (k === 'in') { slide(0, .09, .5, 1300); clack(.09, 820, 1); clack(.115, 1500, .5); } else if (k === 'bolt') { slide(0, .07, .5, 1600); clack(.07, 1250, .75); slide(.13, .05, .45, 1800); clack(.18, 940, 1); clack(.2, 1900, .3); } else if (k === 'back') { clack(0, 1500, .5); slide(.02, .1, .55, 1500); clack(.12, 900, .8); } else { slide(0, .06, .6, 1500); clack(.06, 640, .9); }
  fin(o, 0); return B;
}
export function room(c, inside) { // 殘響：室外稀疏又悶、室內密而短
  const r = c.sampleRate, D = inside ? 1.1 : 2.4, L = Math.ceil(r * D), B = c.createBuffer(2, L, r); for (let ch = 0; ch < 2; ch++) { const o = B.getChannelData(ch), f = lp(), f2 = lp(); for (let i = 0; i < L; i++) { const t = i / r, k = kf(inside ? 5200 * Math.exp(-t * 3) + 500 : 1700 * Math.exp(-t * 1.6) + 200, r); o[i] = f2(f(nz(), k), k) * Math.exp(-t / (D * (inside ? .16 : .2))) * (inside ? Math.min(1, t / .004) : Math.min(1, t / .09) * .8); } for (let n = 0; n < (inside ? 14 : 7); n++) { const j = Math.floor((inside ? .004 + rnd() * .05 : .05 + rnd() * .42) * r), a = (inside ? .5 : .3) * (rnd() < .5 ? -1 : 1), w = inside ? 30 : 160; for (let i = 0; i < w; i++) o[j + i] += a * Math.sin(Math.PI * i / w) / Math.sqrt(w) * 3; } } return B;
}
export function air(c) { // 環境底噪：棕噪音，左右不同
  const r = c.sampleRate, L = r * 9, B = c.createBuffer(2, L, r); for (let ch = 0; ch < 2; ch++) { const o = B.getChannelData(ch); let y = 0; for (let i = 0; i < L; i++) { y = y * .995 + nz() * .06; o[i] = y; } for (let i = 0; i < r; i++) { const u = i / r; o[i] = o[i] * u + o[L - r + i] * (1 - u); } } return B;
}
