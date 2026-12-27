// 走路和跑步：腿用算的（兩段骨頭的反向運動），踩地時腳定在地上，步伐跟著實際速度和方向；往後退、往旁邊走也會踩對
import * as THREE from 'three';
import { spin, aim } from './actor.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), mixN = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const NM = ['pelvis', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];
// 動作檔沒有變動時不會重寫骨頭，所以每格先還原（k＝0）、播完再記住（k＝1）
export function legs(r, k) { r.lg ||= NM.map((n) => [r.b[n], r.b[n].quaternion.clone(), r.b[n].position.clone()]); for (const [b, q, p] of r.lg) if (k) { q.copy(b.quaternion); p.copy(b.position); } else { b.quaternion.copy(q); b.position.copy(p); } }
const qy = Q(), qp = Q(), d = V(), X = V();
// 一隻腳在步伐 t（0..1）的位置：z 往前、y 離地、a 腳跟抬起的角度
export function step(t, v, o) {
  const { duty, L, run } = o, A = L * mixN(.5, .42, run) + .04, B = L - A; if (t < duty) { const u = t / duty; return { z: A - L * u, y: 0, a: u < .14 ? mixN(-.28 * (1 - run * .8), 0, u / .14) : sm(.5, 1, u) * mixN(.55, .75, run), on: 1 }; }
  const u = (t - duty) / (1 - duty), e = sm(0, 1, u), h = mixN(.07, .2 + Math.min(.12, Math.max(0, v - 3.5) * .06), run); return { z: -B + L * e, y: Math.sin(Math.PI * Math.pow(u, .8)) * h, a: u < .35 ? mixN(mixN(.55, .75, run), mixN(.7, 1.25, run), sm(0, .35, u)) : mixN(mixN(.7, 1.25, run), -.28 * (1 - run * .8), sm(.35, .95, u)), on: 0 };
}
export const cyc = (v) => { const run = sm(2.1, 3.1, v), f = mixN(.55 + .3 * v, 1.02 + .1 * v, run), duty = mixN(.62 - .03 * v, .37 - .022 * v, run); return { run, f, duty, L: v * duty / f }; };
export function gait(r, dt, v, dir) {
  r.gw = damp(r.gw || 0, v > .22 ? 1 : 0, 11, dt); if (r.gw < .01) { r.gw = 0; r.ph = 0; r.gh = 0; return; }
  const k = r.gw, o = cyc(Math.max(v, .3)), b = r.b, yaw = r.o.rotation.y; r.ph = ((r.ph || 0) + o.f * dt) % 1; dir = wrap(dir); r.gb = Math.abs(dir) > (r.gb ? 1.6 : 1.95) ? 1 : 0; const back = r.gb; r.gh = damp(r.gh || 0, Math.max(-.85, Math.min(.85, back ? wrap(dir - Math.PI) : dir)), 10, dt);
  const h = r.gh * k, base = r.o.position.y, S = ['l', 'r'].map((s) => { const f = b['foot_' + s], B = b['ball_' + s].getWorldPosition(V()), F = f.getWorldPosition(V()); return { s, f, B, e: F.clone().sub(B), q: f.getWorldQuaternion(Q()) }; });
  r.ll ||= ['l', 'r'].map((s) => [b['thigh_' + s].getWorldPosition(V()).distanceTo(b['calf_' + s].getWorldPosition(V())), b['calf_' + s].getWorldPosition(V()).distanceTo(b['foot_' + s].getWorldPosition(V()))]);
  const mid = r.ph * Math.PI * 4 - o.duty * Math.PI * 2, drop = mixN(.025, .06, o.run) + mixN(-Math.cos(mid) * .014, Math.cos(mid) * .028, o.run) + (r.cr || 0) * .36, tw = Math.sin(r.ph * Math.PI * 2 + .6) * mixN(.07, .13, o.run) * (back ? -1 : 1) * k;
  b.pelvis.position.add(d.set(0, -drop * k, 0).applyQuaternion(b.pelvis.parent.getWorldQuaternion(qp).invert()).divideScalar(b.pelvis.parent.getWorldScale(X).x)); b.pelvis.updateMatrixWorld(true);
  spin(b.pelvis, qy.setFromAxisAngle(UP, h + tw)); X.set(Math.cos(yaw), 0, -Math.sin(yaw)); const c = Math.cos(dir), lean = (mixN(.03, .13, o.run) * c + (r.cr || 0) * .35) * k; spin(b.spine_01, qy.setFromAxisAngle(UP, -(h + tw) * .5)); spin(b.spine_01, qy.setFromAxisAngle(X, lean)); spin(b.spine_02, qy.setFromAxisAngle(UP, -(h + tw) * .5 - tw * .5)); spin(b.neck_01, qy.setFromAxisAngle(X, -lean * .7));
  const my = yaw + dir, mx = Math.sin(my), mz = Math.cos(my), rx = Math.cos(yaw + h), rz = -Math.sin(yaw + h), ax = V(rx, 0, rz), fw = V(Math.sin(yaw + h), 0, Math.cos(yaw + h));
  S.forEach((q, i) => { const g = step((r.ph + i * .5) % 1, v, o), sd = i ? -1 : 1, a = back ? g.on ? Math.max(0, .5 * (g.z / o.L + .3)) : .35 * Math.sin(Math.PI * g.y) + .2 : g.a, T = V(r.o.position.x + mx * g.z + rx * .085 * sd, q.B.y, r.o.position.z + mz * g.z + rz * .085 * sd); T.y += g.y + (a < 0 ? -a * .13 : 0);
    qy.setFromAxisAngle(UP, h); const W = qp.setFromAxisAngle(ax, a * k).multiply(qy).clone(); T.lerp(q.B, 1 - k).add(q.e.clone().applyQuaternion(W));
    const th = b['thigh_' + q.s], ca = b['calf_' + q.s], [A, B] = r.ll[i], H = th.getWorldPosition(V()), n = T.clone().sub(H); let D = n.length(); const m = (A + B) * .997; if (D > m) { T.copy(H).addScaledVector(n, m / D); D = m; } n.normalize(); const x = (A * A - B * B + D * D) / (2 * D), y = Math.sqrt(Math.max(0, A * A - x * x)), p = fw.clone().addScaledVector(ax, sd * .12).addScaledVector(n, -fw.dot(n)).normalize(), K = H.clone().addScaledVector(n, x).addScaledVector(p, y);
    aim(th, ca.getWorldPosition(V()), K); aim(ca, q.f.getWorldPosition(V()), T); q.f.quaternion.copy(q.f.parent.getWorldQuaternion(qy).invert().multiply(W).multiply(q.q)); q.f.updateMatrixWorld(true); });
}
