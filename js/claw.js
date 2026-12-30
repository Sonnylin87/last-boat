// 爪刀第二版：細長彎弧的刀身（凹磨、刀背假刃、止滑齒）和自己的材質。s＝往刀尖、y＝上下，和 blades.js 同一套座標
import * as THREE from 'three';
const NN = 240, LEN = .13, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// 中心線一路往下彎，寬度往刀尖收；S 刀背、E 刀刃
export const CURVE = (() => { const S = [], E = [], W = []; let x = -.004, y = .0017; for (let i = 0; i <= NN; i++) { const u = i / NN, a = .1 - 1.85 * u ** 1.2, w = .0258 * (1 + .05 * Math.sin(Math.PI * Math.min(1, u / .5))) * Math.max(0, 1 - u ** 2.1) ** .82, j = sm(.035, .05, u) * sm(.19, .175, u) * (Math.sin(u * LEN / .0031 * 6.28319) > 0 ? .0008 : 0), nx = -Math.sin(a), ny = Math.cos(a); S.push([x + nx * (w / 2 - j), y + ny * (w / 2 - j)]); E.push([x - nx * w / 2, y - ny * w / 2]); W.push(w); x += Math.cos(a) * LEN / NN; y += Math.sin(a) * LEN / NN; } return { S, E, W }; })();
export const outline = (k) => CURVE[k].filter((_, i) => i % 20 === 0);
export function clawBlade(strip, Z0) { // 回傳 [flat 平面, grind 磨面, edge 刃口, back 刀背]
  const T = .0025, out = { flat: [], grind: [], edge: [], back: [] }, th = (u) => T * (1 - .45 * u ** 2), g = (u) => .02 + .58 * sm(.05, .13, u);
  const half = (u, v) => { const G = 1 - g(u); let t = th(u); if (v > G) t *= .055 + .945 * Math.pow(1 - (v - G) / (1 - G), 1.45); const q = .2 * sm(.32, .45, u); if (q > .001 && v < q) t *= .3 + .7 * v / q; return t; };
  const P = (i, v, q) => { const a = CURVE.S[i], e = CURVE.E[i], u = i / NN, z = v >= 1 ? 0 : half(u, v) * q; return [z, a[1] + (e[1] - a[1]) * v, Z0 - (a[0] + (e[0] - a[0]) * v)]; };
  for (const q of [1, -1]) { const A = [], B = [], C = []; for (let i = 0; i <= NN; i++) { const u = i / NN, G = 1 - g(u), k = .2 * sm(.32, .45, u), row = (l) => { const r = l.map((v) => P(i, v, q)); return q > 0 ? r.reverse() : r; }; A.push(row([0, Math.max(.001, k), Math.max(.002, k + .004), G * .6 + k * .4, G])); B.push(row([0, .12, .25, .4, .55, .7, .85, 1].map((t) => G + (.955 - G) * t))); C.push(row([.955, 1])); }
    out.flat.push(strip(A, (u, v) => [u, q > 0 ? v : 1 - v])); out.grind.push(strip(B, (u, v) => [u, q > 0 ? v : 1 - v])); out.edge.push(strip(C, (u, v) => [u, v])); }
  out.back.push(strip(CURVE.S.map((_, i) => [P(i, 0, 1), P(i, 0, -1)]), (u, v) => [u, v])); return out;
}
// ---------- 材質 ----------
let M; export function clawMats() {
  if (M) return M; let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647, cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = f; x.fillRect(0, 0, w, h); return x; }, tx = (x, srgb, rep) => { const t = new THREE.CanvasTexture(x.canvas); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
  const W = 2048, H = 256, both = (l, f) => l.forEach((x, i) => f(x, i));
  // 磨面：橫過刀身的細磨痕
  const gc = cv(W, H, '#a9adae'), gr = cv(W, H, '#8e8e8e'), gb = cv(W, H, '#808080');
  for (let i = 0; i < 5200; i++) { const x = R() * W, w = .5 + R() * 1.3, a = R(), y0 = R() * H * .5 - 40, y1 = y0 + 80 + R() * H, k = R() * 26 - 13; both([gc, gr, gb], (c, j) => { const v = a > .5 ? 255 : 0; c.strokeStyle = `rgba(${v},${v},${v},${[.07, .13, .22][j]})`; c.lineWidth = w; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + k, y1); c.stroke(); }); }
  for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * H, l = 20 + R() * 130, k = R() * 16 - 8; both([gc, gr], (c, j) => { c.strokeStyle = j ? 'rgba(255,255,255,.3)' : 'rgba(70,72,74,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + k); c.stroke(); }); }
  { const l = gc.createLinearGradient(0, H, 0, H - 46); l.addColorStop(0, 'rgba(20,22,24,.5)'); l.addColorStop(1, 'rgba(20,22,24,0)'); gc.fillStyle = l; gc.fillRect(0, 0, W, H); }
  // 平面：石洗黑塗層，邊角磨白
  const fc = cv(W, H, '#34373a'), fr = cv(W, H, '#8c8c8c'), fb = cv(W, H, '#808080');
  for (let i = 0; i < 9000; i++) { const x = R() * W, y = R() * H, l = 2 + R() * 9, a = R() * 6.28, v = R() > .45 ? 255 : 0; both([fc, fr, fb], (c, j) => { c.strokeStyle = `rgba(${v},${v},${v},${[.055, .12, .16][j]})`; c.lineWidth = .6 + R(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
  for (const [y, n] of [[0, 900], [H, 1300]]) for (let i = 0; i < n; i++) { const x = R() * W, d = (R() ** 3) * 16, w = 2 + R() * 16; fc.fillStyle = `rgba(176,180,182,${.12 + R() * .4})`; fc.fillRect(x, y ? y - d - 1 : d, w, .8 + R() * 1.4); }
  // 握把：G10 斜紋防滑槽＋細顆粒
  const hc = cv(512, 512, '#c4c4c4'), hb = cv(512, 512, '#a0a0a0'); for (let i = 0; i < 26000; i++) { const x = R() * 512, y = R() * 512, v = R() > .5 ? 255 : 0; both([hc, hb], (c, j) => { c.fillStyle = `rgba(${v},${v},${v},${j ? .16 : .09})`; c.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); }); }
  for (let o = -512; o < 1024; o += 64) both([hc, hb], (c, j) => { for (const [d, w, q] of [[0, 17, j ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.28)'], [0, 9, j ? 'rgba(0,0,0,.75)' : 'rgba(0,0,0,.4)'], [-11, 2, 'rgba(255,255,255,.28)']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(o + d, -4); c.lineTo(o + d + 520, 516); c.stroke(); } });
  const std = (o) => new THREE.MeshStandardMaterial(o); return M = {
    grind: std({ color: 0xc6ccd1, map: tx(gc, 1), roughnessMap: tx(gr), bumpMap: tx(gb), bumpScale: .5, roughness: 1, metalness: .82, envMapIntensity: 1 }),
    flat: std({ map: tx(fc, 1), roughnessMap: tx(fr), bumpMap: tx(fb), bumpScale: .35, roughness: 1, metalness: .7 }),
    edge: std({ color: 0xb8bec3, roughness: .42, metalness: .92, envMapIntensity: .85 }), body: std({ color: 0x3a3d40, roughness: .46, metalness: .8 }), liner: std({ color: 0x8e9396, roughness: .4, metalness: .9 }), screw: std({ color: 0x74797c, roughness: .36, metalness: .9 }), hole: std({ color: 0x08090a, roughness: .9, metalness: 0 }),
    grip: (c) => std({ color: c, map: tx(hc, 1, 1), bumpMap: tx(hb, 0, 1), bumpScale: 2.4, roughness: .78, metalness: 0 }),
  };
}
