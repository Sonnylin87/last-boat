// 中槍倒地（2027-01-01）：照 CS 的感覺用物理算。關節是一個個小點，骨頭長度固定，膝蓋手肘有角度限制，
// 腿先撐一下再軟掉，身體被子彈的方向推，手腳各自落地。每次倒的樣子都不一樣
import * as THREE from 'three';
import { floorAt, push } from './map.js';
import { aim, spin } from './actor.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), rnd = (a, b) => a + Math.random() * (b - a), sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// 0 骨盆 1 胸 2 脖子 3 頭；左：4 肩 5 肘 6 手 7 髖 8 膝 9 踝；右：10 11 12 13 14 15
const NM = ['pelvis', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_r', 'calf_r', 'foot_r'];
const RD = [.125, .15, .11, .1, .1, .05, .035, .11, .07, .085, .1, .05, .035, .11, .07, .085], MS = [3, 3, 1.4, 1.1, 1, .6, .4, 1.6, 1, .7, 1, .6, .4, 1.6, 1, .7];
const a = V(), b = V(), c = V(), d = V(), F = V(), m = new THREE.Matrix4(), H = 1 / 120;
const basis = (x, u) => { const X = x.clone().normalize(), Y = u.clone().addScaledVector(X, -u.dot(X)).normalize(); return Q().setFromRotationMatrix(m.makeBasis(X, Y, V().crossVectors(X, Y))); };
export class Ragdoll {
  // v 身體原本的速度；d 子彈飛的方向；head 爆頭；f 力道
  constructor(r, o = {}) {
    this.r = r; r.o.updateMatrixWorld(true); this.sn = Object.values(r.b).map((n) => [n, n.quaternion.clone(), n.position.clone()]); this.t = this.acc = this.quiet = 0; const yaw = r.o.rotation.y, rest = new Map(r.bs || []);
    this.fg = this.sn.filter(([n]) => /^(hand|thumb|index|middle|ring|pinky)/.test(n.name) && rest.has(n)).map(([n, q]) => [n, q, rest.get(n).clone()]);
    const P = this.P = NM.map((n) => r.b[n].getWorldPosition(V())); { const u = P[3].clone().sub(P[2]).normalize(); P[3].addScaledVector(u, .1); } this.q0 = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'].map((n) => r.b[n].getWorldQuaternion(Q())); this.B0 = this.bases(); this.h0 = P[3].clone().sub(P[2]).normalize(); this.fs = Math.sign(this.fw(F).dot(V(Math.sin(yaw), 0, Math.cos(yaw)))) || 1;
    const D = (i, j) => P[i].distanceTo(P[j]), C = this.C = [], ex = (i, j) => { const l = D(i, j); C.push([i, j, l, l]); }, rg = (i, j, lo, hi) => { const l = D(i, j); C.push([i, j, l * lo, l * hi]); }, mn = (i, j, l) => C.push([i, j, Math.min(l, D(i, j)), 9]);
    for (const [i, j] of [[0, 7], [0, 13], [7, 13], [1, 2], [1, 4], [1, 10], [2, 4], [2, 10], [4, 10], [2, 3], [4, 5], [5, 6], [10, 11], [11, 12], [7, 8], [8, 9], [13, 14], [14, 15]]) ex(i, j);
    rg(0, 1, .93, 1.02); rg(0, 2, .84, 1.02); rg(7, 1, .88, 1.05); rg(13, 1, .88, 1.05); rg(7, 4, .8, 1.07); rg(13, 10, .8, 1.07); rg(7, 10, .82, 1.06); rg(13, 4, .82, 1.06); rg(1, 3, .84, 1.06); rg(4, 3, .74, 1.25); rg(10, 3, .74, 1.25);
    for (const s of [4, 10]) { const L = D(s, s + 1) + D(s + 1, s + 2); C.push([s, s + 2, Math.min(D(s, s + 2), L * .42), 9]); mn(s + 1, 1, .2); mn(s + 1, 0, .2); mn(s + 2, 1, .2); mn(s + 2, 0, .18); mn(s + 2, 3, .15); } mn(6, 12, .09); mn(8, 14, .14); mn(9, 15, .15); C.push([8, 14, 0, .62]); this.mus = C.length;
    const hd = o.head ? .45 : 1; this.legs = [7, 13].map((h) => { const L = D(h, h + 1) + D(h + 1, h + 2); return { h, l0: D(h, h + 2), l1: L * .44, T: rnd(.16, .5) * hd, s: rnd(0, .08) * hd }; }); this.tor = D(0, 2);
    const v = (o.v || V()).clone().multiplyScalar(.7), dr = o.d ? o.d.clone().setY(0).normalize() : V(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), f = o.f ?? 1, tw = rnd(-.55, .55), sdv = V(dr.z, 0, -dr.x), vel = P.map(() => v.clone()), put = (i, k, y = 0) => { vel[i].addScaledVector(dr, k * f); vel[i].y += y * f; };
    if (o.head) { put(3, 2.6, .5); put(2, 1.5); put(1, .9); put(4, .8); put(10, .8); } else { put(1, 1.5); put(2, 1.25); put(3, .5); put(4, 1.35 + tw); put(10, 1.35 - tw); } put(0, .45); put(7, .4); put(13, .4); vel[1].addScaledVector(sdv, rnd(-.35, .35)); for (const i of [5, 6, 11, 12]) { put(i, .5, rnd(0, .7)); vel[i].addScaledVector(sdv, rnd(-.6, .6)); } for (const i of [9, 15]) vel[i].multiplyScalar(.35);
    this.O = P.map((p, i) => p.clone().addScaledVector(vel[i], -H)); this.fl = P.map((p) => floorAt(p.x, p.z, p.y, .03, .3)); this.k = 0;
  }
  fw(o) { const P = this.P; return o.subVectors(P[7], P[13]).cross(a.subVectors(P[1], P[0])).normalize().multiplyScalar(this.fs || 1); } // 骨盆朝哪裡
  bases() { const P = this.P; return [basis(c.subVectors(P[7], P[13]), d.subVectors(P[1], P[0])), basis(c.subVectors(P[4], P[10]), d.subVectors(P[2], P[1]).add(b.subVectors(P[1], P[0]).multiplyScalar(.4)))]; }
  sub() {
    const P = this.P, O = this.O, t = this.t += H, dmp = Math.max(.8, .9965 - Math.max(0, (this.gt || 0) - .45) * .16); /* gt：身體著地多久；還在半空中不煞 */ for (let i = 0; i < 16; i++) { a.subVectors(P[i], O[i]).multiplyScalar(dmp); const l = a.length(); if (l > .075) a.multiplyScalar(.075 / l); O[i].copy(P[i]); P[i].add(a); P[i].y -= 9.81 * H * H; }
    if (this.k++ % 4 === 0) { const py = P[0].y, hang = t > .4 && py - this.fl[0] > .3; for (let i = 0; i < 16; i++) this.fl[i] = floorAt(P[i].x, P[i].z, hang && P[i].y > py + .2 ? py - .22 : P[i].y, .03, .22); } // hang：屁股已經掉出邊緣，勾在上面的手腳跟著滑下來
    for (let n = 0; n < 9; n++) {
      for (const [i, j, lo, hi] of this.C) this.lim(i, j, lo, hi);
      for (const g of this.legs) this.lim(g.h, g.h + 2, g.l0 * .995 + (g.l1 - g.l0 * .995) * sm((t - g.s) / g.T), 9); if (t < .4) this.lim(0, 2, this.tor * (1 - .12 * sm(t / .4)), 9); // 腿、腰還有一點力氣，很快就沒了
      this.fw(F); for (const h of [7, 13]) { const A = P[h], K = P[h + 1], E = P[h + 2]; a.addVectors(A, E).multiplyScalar(.5); let q = b.subVectors(K, a).dot(F); if (q < .012) { q = (.012 - q) * .5; K.addScaledVector(F, q); A.addScaledVector(F, -q * .35); E.addScaledVector(F, -q * .65); } q = b.subVectors(K, A).dot(F); if (q < -.14) { q = (-.14 - q) * .5; K.addScaledVector(F, q); A.addScaledVector(F, -q * .5); } } // 膝蓋只能往前彎、大腿不能往後折
      for (let i = 0; i < 16; i++) { const y = this.fl[i] + RD[i]; if (P[i].y < y) { P[i].y = y; if (n === 8) { const fr = (i === 9 || i === 15) && t < .35 ? .8 : i < 4 ? .3 : .22; O[i].x += (P[i].x - O[i].x) * fr; O[i].z += (P[i].z - O[i].z) * fr; if (O[i].y > y) O[i].y = y; } } }
    }
    for (const i of [0, 1, 3, 5, 6, 8, 9, 11, 12, 14, 15]) push(P[i], RD[i], .05, .02); // 牆、箱子
    { let g = 0; for (let i = 0; i < 16; i++) if (P[i].y < this.fl[i] + RD[i] + .004) g++; this.gt = g > 2 ? (this.gt || 0) + H : Math.max(0, (this.gt || 0) - H * 3); if (t > .25 && g > 2) { const k = Math.min(.12, g * .012); for (let i = 0; i < 16; i++) { O[i].x += (P[i].x - O[i].x) * k; O[i].z += (P[i].z - O[i].z) * k; } } } // 身體著地後整個人一起被地面拖住
  }
  lim(i, j, lo, hi) { const A = this.P[i], B = this.P[j]; a.subVectors(B, A); const l = a.length() || 1e-5, w = l < lo ? lo : l > hi ? hi : l; if (w === l) return; const k = (l - w) / l, s = MS[j] / (MS[i] + MS[j]); A.addScaledVector(a, k * s); B.addScaledVector(a, -k * (1 - s)); }
  tick(dt) { // 回傳 true＝已經躺好不動了
    this.acc = Math.min(.06, this.acc + dt); while (this.acc >= H) { this.acc -= H; this.sub(); } let s = 0; for (let i = 0; i < 16; i++) s = Math.max(s, this.P[i].distanceTo(this.O[i])); this.quiet = s < .0009 ? this.quiet + dt : 0; this.pose(); return this.quiet > .2 || this.gt > 2.4 || this.t > 7;
  }
  pose() {
    const r = this.r, B = r.b, P = this.P; for (const [n, q, p] of this.sn) { n.quaternion.copy(q); n.position.copy(p); } const k = sm(this.t * 3.2); for (const [n, q, z] of this.fg) n.quaternion.copy(q).slerp(z, k); r.o.updateMatrixWorld(true);
    const [bp, bc] = this.bases(), Rp = bp.multiply(this.B0[0].clone().invert()), Rc = bc.multiply(this.B0[1].clone().invert()), set = (n, W) => { const q = B[n]; q.quaternion.copy(q.parent.getWorldQuaternion(Q()).invert().multiply(W)).normalize(); q.updateMatrixWorld(true); };
    B.pelvis.position.copy(B.pelvis.parent.worldToLocal(P[0].clone())); set('pelvis', Rp.clone().multiply(this.q0[0])); set('spine_01', Rp.clone().slerp(Rc, .34).multiply(this.q0[1])); set('spine_02', Rp.clone().slerp(Rc, .67).multiply(this.q0[2])); set('spine_03', Rc.clone().multiply(this.q0[3]));
    const sh = Q().setFromUnitVectors(this.h0.clone().applyQuaternion(Rc), P[3].clone().sub(P[2]).normalize()), hf = Q().slerp(sh, .5); set('neck_01', hf.multiply(Rc).multiply(this.q0[4])); set('head', sh.multiply(Rc).multiply(this.q0[5]));
    const to = (n, ch, i, j) => { const S = B[n].getWorldPosition(V()); aim(B[n], B[ch].getWorldPosition(V()), S.add(c.subVectors(P[j], P[i]))); }; for (const [s, i] of [['l', 4], ['r', 10]]) { to('upperarm_' + s, 'lowerarm_' + s, i, i + 1); to('lowerarm_' + s, 'hand_' + s, i + 1, i + 2); to('thigh_' + s, 'calf_' + s, i + 3, i + 4); to('calf_' + s, 'foot_' + s, i + 4, i + 5); }
    const fy = r.fy; for (const [s, i] of [['l', 6], ['r', 12]]) { r.fy = this.fl[i + 3]; if (B['ball_' + s]) r.lift('foot_' + s, 'ball_' + s, .035); r.fy = this.fl[i]; for (let n = 0; n < 2; n++) { let q = null, y = 1e9; for (const t of ['thumb_03', 'index_03', 'middle_03', 'pinky_03', 'index_01', 'pinky_01']) { const o = B[t + '_' + s]; if (o && o.getWorldPosition(a).y < y) y = a.y, q = t; } if (q) r.lift('hand_' + s, q + '_' + s, .022); } } r.fy = fy; r.o.updateMatrixWorld(true);
  }
  restore() { for (const [n, q, p] of this.sn) { n.quaternion.copy(q); n.position.copy(p); } }
}
