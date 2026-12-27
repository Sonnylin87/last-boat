// 打得破的玻璃：每片窗是 detail.js 登記的一個薄方塊（24 個頂點），打破時把這些頂點改成留在窗框上的碎角，另外灑出會掉到地上的碎片
import * as THREE from 'three';
import { panes, paneGeo } from './detail.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), N = 280, O = new THREE.Object3D(), AX = V(), n1 = V(), n2 = V();
let C, im, sh = [], si = 0, live = 0, snd = 0;
export function setupGlass(c) {
  C = c; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.4, 0, .55, -.25, 0, -.1, .6, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xdcecee, roughness: .12, metalness: .05, emissive: 0x8fa6aa, emissiveIntensity: .25, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide }), N); im.frustumCulled = false; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) { im.setMatrixAt(i, O.matrix); sh.push({ l: 0, p: V(), v: V(), r: V(), w: V() }); } C.scene.add(im);
}
// 片子裡的座標 → 世界座標
const world = (q, x, y, z, o) => { const c = Math.cos(q.r), s = Math.sin(q.r); return o.set(q.x + x * c + z * s, q.y + y, q.z - x * s + z * c); };
const half = (q) => [Math.max(q.w / 2, .02), Math.max(q.h / 2, .02), Math.max(q.d / 2, .02)];
// 線段 a→b 碰到這片的哪裡（0..1），沒碰到回傳 -1。四周多算 4 公分，打在細窗條上也會破
function cross(q, a, b) {
  const c = Math.cos(q.r), s = Math.sin(q.r), ax = a.x - q.x, az = a.z - q.z, bx = b.x - q.x, bz = b.z - q.z, A = [ax * c - az * s, a.y - q.y, ax * s + az * c], B = [bx * c - bz * s, b.y - q.y, bx * s + bz * c], H = half(q).map((h, i) => i === q.t ? h : h + .04); let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) { const d = B[i] - A[i]; if (Math.abs(d) < 1e-9) { if (Math.abs(A[i]) > H[i]) return -1; continue; } let u = (-H[i] - A[i]) / d, v = (H[i] - A[i]) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return -1; }
  return t0;
}
// 留在窗框四角的碎玻璃：三個角，每個正反兩面
function jagged(q) {
  const at = paneGeo[q.k]; if (!at) return; const P = at.p, Nn = at.n, s = q.i * 3; q.o = [P.array.slice(s, s + 72), Nn.array.slice(s, s + 72)]; const H = half(q), t = q.t, a = (t + 1) % 3, b = (t + 2) % 3, skip = Math.random() * 4 | 0; let k = q.i;
  for (let c = 0; c < 4; c++) { if (c === skip) continue; const sa = c & 1 ? 1 : -1, sb = c & 2 ? 1 : -1, ea = Math.min(H[a] * rnd(.3, .9), .32), eb = Math.min(H[b] * rnd(.2, .8), .4), pt = (u, v) => { const l = [0, 0, 0]; l[a] = sa * (H[a] - u * ea); l[b] = sb * (H[b] - v * eb); return world(q, ...l, V()); }, L = [pt(0, 0), pt(1, 0), pt(0, 1), pt(rnd(.5, .75), rnd(.4, .7))];
    for (const o of [[0, 1, 2, 3], [0, 2, 1, 3]]) { const f = o.map((i) => L[i]); n1.subVectors(f[2], f[0]).cross(n2.subVectors(f[1], f[0])).normalize(); for (const v of f) { P.setXYZ(k, v.x, v.y, v.z); Nn.setXYZ(k++, n1.x, n1.y, n1.z); } } }
  for (const e of [P, Nn]) { e.addUpdateRange(s, 72); e.needsUpdate = true; }
}
function smash(i, d, at) {
  const q = panes[i]; if (!q || q.off) return 0; q.off = 1; jagged(q); const c = V(q.x, q.y, q.z), far = c.distanceTo(C.P.p); if (snd < 4) { snd++; C.sfx.glass(c, q.w * q.h * q.d / Math.min(q.w, q.h, q.d)); }
  if (far > 60) return 1; const H = half(q), n = Math.round(Math.min(26, 8 + 40 * H[0] * H[1] * H[2] / Math.min(...H)) * (far > 30 ? .4 : 1)); at ||= c;
  for (let k = 0; k < n; k++) { const e = sh[si++ % N], l = H.map((h) => rnd(-h, h) * .95); l[q.t] = 0; world(q, ...l, e.p); const near = Math.max(0, 1 - e.p.distanceTo(at) / .9); e.v.set(rnd(-.5, .5), rnd(-.4, .5), rnd(-.5, .5)).addScaledVector(d, rnd(.2, .9) + near * rnd(1, 4.5)); e.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); e.w.set(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7)); e.l = rnd(9, 13); e.s = rnd(.05, .17); e.f = C.M.floorAt(e.p.x + d.x * .4, e.p.z + d.z * .4, e.p.y) + .012; e.down = 0; }
  C.puff(at, 7, [1.5, 1.7, 1.75], { n: d, v: 2, l: .45, s: .022, a: .8, g: 8, gr: 0 }); C.puff(at, 3, [.75, .8, .82], { n: d, v: .6, l: .5, s: .09, a: .25, gr: 2 }); live = 1; return 1;
}
const send = (l, d) => { if (l.length) C.send(l, d); };
export const glass = {
  // 子彈、刀、手雷、身體穿過去：沿路的玻璃都破
  seg(a, b) { const l = [], d = AX.subVectors(b, a).normalize().clone(), x0 = Math.min(a.x, b.x) - 1.5, x1 = Math.max(a.x, b.x) + 1.5, z0 = Math.min(a.z, b.z) - 1.5, z1 = Math.max(a.z, b.z) + 1.5; for (let i = 0; i < panes.length; i++) { const q = panes[i]; if (q.off || q.x < x0 || q.x > x1 || q.z < z0 || q.z > z1) continue; const t = cross(q, a, b); if (t >= 0 && smash(i, d, a.clone().lerp(b, t))) l.push(i); } send(l, d); return l.length; },
  blast(p, r) { const l = []; for (let i = 0; i < panes.length; i++) { const q = panes[i]; if (q.off) continue; const c = V(q.x, q.y, q.z), k = c.distanceTo(p); if (k > r || k > 3.5 && !C.M.clear(p, c)) continue; const d = c.clone().sub(p).normalize(); if (smash(i, d.multiplyScalar(1.6), c)) l.push(i); } send(l, V(0, .3, 0)); return l.length; },
  net(l, x, y, z) { if (!Array.isArray(l) || ![x, y, z].every(Number.isFinite)) return; const d = V(x, y, z).clampLength(0, 1.6); for (const i of l.slice(0, 80)) if (Number.isInteger(i)) smash(i, d); },
  reset() { for (const q of panes) if (q.off) { q.off = 0; const at = paneGeo[q.k]; if (!q.o || !at) continue; const s = q.i * 3; at.p.array.set(q.o[0], s); at.n.array.set(q.o[1], s); for (const e of [at.p, at.n]) { e.addUpdateRange(s, 72); e.needsUpdate = true; } q.o = null; } for (const e of sh) e.l = 0; live = 1; },
  tick(dt) {
    snd = 0; if (!live) return; let n = 0; for (let i = 0; i < N; i++) { const e = sh[i]; if (e.l > 0) { n++; e.l -= dt; if (!e.down) { e.v.y -= 9.8 * dt; e.p.addScaledVector(e.v, dt); e.r.addScaledVector(e.w, dt); if (e.p.y <= e.f) { e.p.y = e.f; if (e.v.y < -2.2 && Math.random() < .5) { e.v.y *= -.22; e.v.x *= .5; e.v.z *= .5; e.p.y += .005; } else { e.down = 1; e.r.x = -Math.PI / 2 + rnd(-.07, .07); e.r.y = 0; } } } O.position.copy(e.p); O.rotation.set(e.r.x, e.r.y, e.r.z); O.scale.setScalar(e.s * Math.min(1, Math.max(0, e.l))); } else O.scale.setScalar(0); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }
    im.instanceMatrix.needsUpdate = true; live = n;
  }, panes,
};
