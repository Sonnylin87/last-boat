// 寫實人物：動作混合、雙手持槍（反向運動）、防彈背心與頭盔、倒地
import * as THREE from 'three';
import { gait, legs, stance, sway } from './gait.js'; import { Ragdoll } from './ragdoll.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { shade, studio } from './map.js'; import { wrapGrip } from './hands.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), a = V(), b = V(), c = V(), d = V(), e = V(), q1 = Q(), q2 = Q(), q3 = Q(), m1 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
const rbs = new Map(), rb = (...a) => { const k = a.join(); if (!rbs.has(k)) rbs.set(k, new RoundedBoxGeometry(a[0], a[1], a[2], 3, a[3])); return rbs.get(k); }; // 裝備方塊共用
const mats = new Map(); const cm = (m, plain) => { const key = m.uuid + (plain ? 'p' : ''); if (!mats.has(key)) { const n = m.clone(); if (n.transparent) { n.transparent = false; n.depthWrite = true; n.alphaTest = .35; n.side = THREE.DoubleSide; } if (m.name === 'g_glow') { const g = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.8, 1.8, 1.8) }); mats.set(key, g); return g; } n.vertexColors = true; { const kd = /skin|hair|brow|lash|poly|short\d|bob|pony|long\d/.test(m.name) ? 'char' : /hard|metal|glass|shoes/.test(m.name) ? 'hard' : 'gear'; plain ? studio(n, kd) : shade(n, 0, kd); } mats.set(key, n); } return mats.get(key); };
export function spin(bn, q) { bn.parent.getWorldQuaternion(q1); q2.copy(q1).invert().multiply(q).multiply(q1); bn.quaternion.premultiply(q2).normalize(); bn.updateMatrixWorld(true); } // 以世界座標旋轉一根骨頭
export const aim = (bn, from, to) => { bn.getWorldPosition(c); a.copy(from).sub(c).normalize(); b.copy(to).sub(c).normalize(); spin(bn, q3.setFromUnitVectors(a, b)); };
const PRONE = { head: .13, spine_03: .17, pelvis: .13, thigh_l: .11, thigh_r: .11, calf_l: .08, calf_r: .08, foot_l: .07, foot_r: .07 }; // 趴著時各骨頭離地至少多高（公尺）
const SUPINE = [['upperarm', 'lowerarm', .075], ['lowerarm', 'hand', .055], ['calf', 'foot', .1]], TIPS = ['thumb_03', 'index_03', 'middle_03', 'ring_03', 'pinky_03', 'index_01', 'pinky_01']; // 仰躺時：轉哪根骨頭、讓哪個關節離地至少多高
const TORSO = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']; // 往後倒時，跑步、瞄準、蹲著的彎腰要放直，不然會像半坐著
export class Rig {
  constructor(src, plain) {
    this.o = clone(src.scene); this.o.traverse((m) => { if (m.isMesh) { m.material = cm(m.material, plain); m.frustumCulled = false; m.castShadow = !plain; m.receiveShadow = !plain; } }); let sk = null; this.o.traverse((m) => { if (!m.isSkinnedMesh) return; if (sk && sk.bones.length === m.skeleton.bones.length && sk.bones.every((q, i) => q === m.skeleton.bones[i] && sk.boneInverses[i].equals(m.skeleton.boneInverses[i]))) m.bind(sk, m.bindMatrix); else sk ||= m.skeleton; }); // 全身共用一組骨架
    this.b = {}; this.o.traverse((n) => { if (n.isBone) this.b[n.name] = n; });
    this.mx = new THREE.AnimationMixer(this.o); this.a = {}; this.w = {}; for (const k of src.animations) { const x = this.mx.clipAction(k); x.play(); x.setEffectiveWeight(0); this.a[k.name] = x; } this.a.idle.setEffectiveWeight(1); this.mx.update(.01); this.o.updateMatrixWorld(true); this.cur = 'idle';
    for (const s of ['l', 'r']) { // 量出手掌的手指方向與食指→小指方向，之後才能轉成握槍姿勢
      const h = this.b['hand_' + s], p = (n) => this.b[n + '_01_' + s].getWorldPosition(V()), o = h.getWorldPosition(V()), f = p('middle').sub(o).normalize(), sd = p('pinky').sub(p('index')).normalize(); sd.addScaledVector(f, -sd.dot(f)).normalize(); const qi = h.getWorldQuaternion(Q()).invert(); this['f' + s] = f.applyQuaternion(qi); this['s' + s] = sd.applyQuaternion(qi);
    }
    this.la = ['l', 'r'].map((s) => [this.b['upperarm_' + s].getWorldPosition(V()).distanceTo(this.b['lowerarm_' + s].getWorldPosition(V())), this.b['lowerarm_' + s].getWorldPosition(V()).distanceTo(this.b['hand_' + s].getWorldPosition(V()))]);
  }
  dispose() { this.mx.stopAllAction(); this.mx.uncacheRoot(this.o); const s = new Set(); this.o.traverse((m) => { if (m.isSkinnedMesh) s.add(m.skeleton); }); for (const k of s) k.dispose(); }
  gear(lv, helm) {
    const put = (bone, parts) => { const g = new THREE.Group(); for (const [w, h, dd, x, y, z, m, r = .02, rx = 0] of parts) { const k = new THREE.Mesh(rb(w, h, dd, r), m); k.position.set(x, y, z); k.rotation.x = rx; k.castShadow = true; g.add(k); } this.o.add(g); g.updateMatrixWorld(true); this.b[bone].attach(g); return g; };
    const cl = Rig.gm ||= [0x2c3230, 0x4d4a38, 0x1c2024].map((x) => shade(new THREE.MeshStandardMaterial({ color: x, roughness: .88 }))), m = cl[lv > 1 ? 1 : 0], k = cl[2], y = this.b.spine_03.getWorldPosition(V()).y, z = this.b.spine_03.getWorldPosition(V()).z;
    if (lv) put('spine_03', [[.34, .34, .07, 0, y, z + .155, m, .03], [.34, .4, .07, 0, y + .01, z - .115, m, .03], [.07, .16, .26, -.175, y - .09, z + .02, m], [.07, .16, .26, .175, y - .09, z + .02, m], [.06, .05, .25, -.115, y + .2, z + .015, k, .02], [.06, .05, .25, .115, y + .2, z + .015, k, .02], [.085, .13, .045, -.105, y - .09, z + .205, k, .012], [.085, .13, .045, 0, y - .09, z + .21, k, .012], [.085, .13, .045, .105, y - .09, z + .205, k, .012], [.12, .07, .03, -.07, y + .08, z + .195, k, .01]]);
    if (helm) { const h = this.b.head.getWorldPosition(V()), g = new THREE.Group(), s = new THREE.Mesh(Rig.dome ||= new THREE.SphereGeometry(.128, 24, 14, 0, 6.2832, 0, 1.75), m); s.scale.set(.96, 1.02, 1.14); s.position.set(0, h.y + .1, h.z + .035); s.castShadow = true; const n = new THREE.Mesh(rb(.06, .05, .03, .008), k); n.position.set(0, h.y + .16, h.z + .175); g.add(s, n); for (const u of [-1, 1]) { const r = new THREE.Mesh(rb(.02, .035, .13, .006), k); r.position.set(u * .124, h.y + .1, h.z + .04); g.add(r); } this.o.add(g); g.updateMatrixWorld(true); this.b.head.attach(g); }
  }
  hold(g) { this.gun = g; this.o.parent?.add(g.o); }
  // 手臂：wrist 目標、手指方向 f、食指→小指方向 s、手肘偏向 pole；slide＝第一人稱，手搆不到時把看不見的肩膀往前送，手一定到位
  arm(s, wrist, f, sd, pole) {
    const u = this.b['upperarm_' + s], l = this.b['lowerarm_' + s], h = this.b['hand_' + s], [A, B] = this.la[s === 'l' ? 0 : 1], S = u.getWorldPosition(d).clone(), dir = wrist.clone().sub(S); let L = dir.length(); const mx = (A + B) * (this.slide ? .97 : .995), T = wrist.clone(); if (L > mx) { if (this.slide) { S.addScaledVector(dir, 1 - mx / L); u.position.copy(u.parent.worldToLocal(S.clone())); u.updateMatrixWorld(true); } else T.copy(S).addScaledVector(dir, mx / L); L = mx; } dir.normalize(); const mn = (A + B) * .97; if (this.slide && s === 'l' && this.hk < .95 && !this.kl && L < mn) { S.addScaledVector(dir, L - mn); u.position.copy(u.parent.worldToLocal(S.clone())); u.updateMatrixWorld(true); L = mn; } const x = (A * A - B * B + L * L) / (2 * L), y = Math.sqrt(Math.max(0, A * A - x * x)), p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), E = S.addScaledVector(dir, x).addScaledVector(p, y);
    aim(u, l.getWorldPosition(e).clone(), E); aim(l, h.getWorldPosition(e).clone(), T);
    const F = this['f' + s], Sd = this['s' + s], bas = (f1, s1) => q1.clone().setFromRotationMatrix(m1.makeBasis(f1, s1, V().crossVectors(f1, s1))), want = bas(f.clone().normalize(), sd.clone().addScaledVector(f, -sd.dot(f)).normalize()), have = bas(F, Sd).invert(), w = want.multiply(have); h.parent.getWorldQuaternion(q2).invert(); h.quaternion.copy(q2.multiply(w)); if (this.hr) this.twist(l, h, this.hr[s]); h.updateMatrixWorld(true);
  }
  // 第一人稱：手腕的扭轉改由整段前臂一起轉，袖口才不會被擰破（hr＝手腕原本的角度）
  twist(l, h, r) { const d1 = h.quaternion.clone().multiply(r.clone().invert()), a = h.position.clone().normalize(), t = new THREE.Quaternion(0, 0, 0, d1.w); const k = d1.x * a.x + d1.y * a.y + d1.z * a.z; t.set(a.x * k, a.y * k, a.z * k, d1.w); if (t.lengthSq() < 1e-6) return; t.normalize(); if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w); this.tw = 2 * Math.acos(Math.min(1, t.w)); l.quaternion.multiply(t); h.quaternion.premultiply(t.invert()); l.updateMatrixWorld(true); }
  curl(s, k, idx = k) { const h = this.b['hand_' + s], qh = h.getWorldQuaternion(Q()), f = this['f' + s].clone().applyQuaternion(qh), sd = this['s' + s].clone().applyQuaternion(qh), palm = V().crossVectors(f, sd).multiplyScalar(s === 'r' ? 1 : -1), ax = V().crossVectors(f, palm); for (const n of ['index', 'middle', 'ring', 'pinky']) for (const j of ['01', '02', '03']) spin(this.b[`${n}_${j}_${s}`], q3.setFromAxisAngle(ax, n === 'index' && idx.length ? idx[j - 1] : (n === 'index' ? idx : k) * (j === '01' ? .75 : 1))); spin(this.b['thumb_02_' + s], q3.setFromAxisAngle(f, s === 'r' ? .3 : -.3)); }
  // 放鬆的手：拇指、食指、中指、無名指、小指各往旁邊張開多少，o[5] 拇指伸直、o[6] 拇指離開手掌
  fan(s, o) { const h = this.b['hand_' + s], qh = h.getWorldQuaternion(Q()), f = this['f' + s].clone().applyQuaternion(qh), sd = this['s' + s].clone().applyQuaternion(qh), n = V().crossVectors(f, sd).normalize(); ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach((k, i) => spin(this.b[`${k}_01_${s}`], q3.setFromAxisAngle(n, o[i]))); if (o[5]) for (const j of ['02', '03']) spin(this.b[`thumb_${j}_${s}`], q3.setFromAxisAngle(n, o[5])); if (o[6]) spin(this.b['thumb_01_' + s], q3.setFromAxisAngle(f, o[6])); }
  // 左手：從托著護木（k＝0）到整隻手握成拳（k＝1，握把、彈匣、手榴彈）；c 是握住的中心點、q 是物體的方向、r 是物體的粗細
  left(lo, k, P, R, fingers, r = .016) {
    // k＝0：手掌從左邊夾住護木，手背朝外、手指從下面繞到右邊、拇指壓在上緣往前
    const G = Rig.LG, f = V().set(...G.f).normalize(), p = V().set(...G.p), n = p.addScaledVector(f, -p.dot(f)).normalize(), s0 = V().crossVectors(f, n), hk = this.hk || 1, gd = G.d * hk, gl = G.l * hk, c0 = [lo[0] - n.x * gd - f.x * gl, lo[1] + G.y - n.y * gd - f.y * gl, lo[2] - n.z * gd - f.z * gl]; // hk＝手掌比阿嵐小多少，手小的人手腕要靠槍近一點
    const mix = (a, b) => a.lerp(b, k), w = mix(P(...c0), P(lo[0] - .012 - r, lo[1] - .004, lo[2] + .088)); this.arm('l', w, mix(R(f.x, f.y, f.z), R(.12, .02, -1)), mix(R(s0.x, s0.y, s0.z), R(0, -1, -.1)), mix(R(...(this.ge || G.e)), R(-.8, -1, .5))); if (fingers) { this.curl('l', G.c + (1.3 - r * 12 - G.c) * k); if (k <= .5) { aim(this.b.thumb_01_l, this.b.thumb_02_l.getWorldPosition(V()), P(...G.t[0].map((v, i) => v + lo[i]))); aim(this.b.thumb_02_l, this.b.thumb_03_l.getWorldPosition(V()), P(...G.t[1].map((v, i) => v + lo[i]))); } if (k > .5) { aim(this.b.thumb_01_l, this.b.thumb_02_l.getWorldPosition(V()), P(lo[0] + .004, lo[1] + .036, lo[2] + .03)); aim(this.b.thumb_02_l, this.b.thumb_03_l.getWorldPosition(V()), P(lo[0] + .01 + r, lo[1] + .03, lo[2] - .01)); } }
  }
  // 雙手握住 this.gun（槍已經放好位置）
  grip(lo = null, fingers, fist = 0, r) {
    const g = this.gun, G = g.o, s = g.s, qg = G.getWorldQuaternion(Q()), P = (x, y, z) => G.localToWorld(V().set(x, y, z)), R = (x, y, z) => V().set(x, y, z).applyQuaternion(qg);
    if (s.knife) { // 拳握：刀柄橫過掌心，食指靠護手、小指靠刀尾，拇指壓在旁邊
      const h = s.hold; const kl = this.kl; this.arm('r', P(...h.w), R(...h.f), R(0, 0, 1), kl ? kl.pr : R(...h.p)); const wr = this.hs && kl && G.userData.rev; if (wr) wrapGrip(this, G, spin, Rig.WG); else this.curl('r', kl?.cr ?? h.c, kl?.ci ?? h.c); for (const [n, x, y, z] of wr ? Rig.WG.t : h.t) aim(this.b[n + '_r'], this.b[n === 'thumb_01' ? 'thumb_02_r' : 'thumb_03_r'].getWorldPosition(V()), P(x, y, z)); spin(this.b.thumb_03_r, q3.setFromAxisAngle(R(0, 0, 1), h.b));
      if (lo) this.left(lo, fist, P, R, fingers, r); else if (kl) { this.arm('l', kl.w, kl.f, kl.s, kl.pl); if (fingers) { this.curl('l', kl.c, kl.lc ?? kl.c * .7); if (kl.fan) this.fan('l', kl.fan); } } return;
    }
    const rh = this.rh || [0, 0, 0]; this.arm('r', P(.03 + rh[0], -.045 + rh[1], .085 + rh[2]), R(-.12, .12, -1), R(0, -1, -.12), R(.8, -1, .3)); if (fingers) this.curl('r', 1.05, .5);
    const fp = lo || s.fore; if (s.pistol && !lo) { this.arm('l', P(-.05, -.07, .06), R(.45, .12, -1), R(.1, -1, -.1), R(-.8, -1, .3)); if (fingers) this.curl('l', 1.0); } else { this.left(fp, lo ? fist : +!!s.vg, P, R, fingers, r); }
  }
  play(n) { this.cur = this.a[n] ? n : n === 'sprint' ? 'jog' : 'idle'; }
  // dir＝移動方向和面對方向差幾度（弧度）；腳步由 gait.js 用算的，不用動作檔
  update(dt, v = 0, dir = 0) {
    if (this.dead) return this.fall(dt); if (this.rd) { this.rd.restore(); this.rd = null; } for (const n in this.a) { const t = n === this.cur ? 1 : 0, w = this.w[n] = damp(this.w[n] ?? t, t, 9, dt); this.a[n].setEffectiveWeight(w < .01 ? 0 : w); if (n === 'walk') this.a[n].timeScale = Math.min(2, Math.max(.6, v / 1.35)); if (n === 'jog') this.a[n].timeScale = Math.min(1.5, Math.max(.7, v / 2.9)); if (n === 'sprint') this.a[n].timeScale = this.full && v > .5 ? v / 7.4 : 1; }
    // 動畫沒動到的骨頭不會自己歸位，全部先還原再疊上彎腰、歪頭、握拳，免得越彎越多（漏掉手指時，隊友拿刀十幾秒模型就會炸開、滿畫面亂閃）
    this.bs ||= Object.values(this.b).map((o) => [o, o.quaternion.clone()]); for (const [o, q] of this.bs) o.quaternion.copy(q); legs(this, 0); this.mx.update(dt); legs(this, 1); for (const [o, q] of this.bs) q.copy(o.quaternion); this.ap ||= ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r'].map((n) => [n, this.b[n].quaternion.clone()]); for (const [n, q] of this.ap) q.copy(this.b[n].quaternion); this.o.updateMatrixWorld(true); if (!this.full) { if (this.st !== undefined) stance(this, dt); gait(this, dt, v, dir); if (this.st !== undefined) sway(this, dt, v, dir); } // full＝整套用動作檔（撤離動畫的衝刺），腿不要再用算的
  }
  bend(n, ax, r) { spin(this.b[n], q3.setFromAxisAngle(ax, r)); }
  // 側身探頭：頭往右（負的往左）移 x 公尺，和本人鏡頭的位置一致；骨盆帶一點、其餘靠脊椎，腳留在原地。回傳上半身歪了幾度（弧度）
  leanTo(x, yaw) {
    const F = V().set(Math.sin(yaw), 0, Math.cos(yaw)), R = V().set(-Math.cos(yaw), 0, Math.sin(yaw)), b = this.b, h0 = this.pos('head', V()), pv = this.pos('pelvis', V()), a = x * .36, hp = pv.y - Math.min(this.pos('foot_l', V()).y, this.pos('foot_r', V()).y);
    b.pelvis.position.copy(b.pelvis.parent.worldToLocal(pv.addScaledVector(R, Math.sin(a) * hp))); b.pelvis.updateMatrixWorld(true); this.bend('pelvis', F, a); for (const s of 'lr') this.bend('foot_' + s, F, -a);
    let t = 0; for (let i = 0; i < 4; i++) { const h = this.pos('head', V()), k = Math.max(-.9 - t, Math.min(.9 - t, (x - h.clone().sub(h0).dot(R)) / Math.max(.3, h.y - this.pos('spine_01', V()).y))); t += k; this.bend('spine_01', F, k * .5); this.bend('spine_02', F, k * .3); this.bend('spine_03', F, k * .2); this.bend('neck_01', F, -k * .5); }
    this.o.updateMatrixWorld(true); return a + t;
  }
  die(dir, hit) { this.rd = new Ragdoll(this, hit); this.dead = .001; this.dir = dir; this.y0 = this.o.rotation.y; this.rest = {}; for (const n of [...TORSO, 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'foot_l', 'foot_r']) this.rest[n] = this.b[n].quaternion.clone(); const r = () => Math.random(); this.pose = { spine_01: -.1 + r() * .1, spine_03: r() * .05, neck_01: -.3 + r() * .32, thigh_l: -.2 - r() * .7, thigh_r: -r() * .5, calf_l: .3 + r() * 1, calf_r: .2 + r() * .7 };
    if (dir > 0) this.pose = { spine_01: .02 + r() * .05, spine_03: .02 + r() * .05, neck_01: .05 + r() * .12, thigh_l: r() * .06, thigh_r: r() * .06, calf_l: -.3 + r() * .5, calf_r: -.3 + r() * .2, foot_l: 1.15, foot_r: 1.15 }; // 往前趴：腿往後伸，不能往前彎，不然會插進地裡
    this.tp = dir < 0 && this.bs ? this.bs.filter(([o]) => TORSO.includes(o.name)) : []; } // 往後倒：上半身要放直回去的角度
  fall(dt) {
    if (this.dead >= 1) return; if (this.rd) { this.dead = this.rd.tick(dt) ? 1 : Math.min(.98, this.dead + dt * .2); return; } this.dead = Math.min(1, this.dead + dt * 1.55); const t = this.dead, k = t < .75 ? (t / .75) ** 2.2 : 1 - Math.sin((t - .75) / .25 * Math.PI) * .035, r = this.dir > 0 ? 1.5 : -1.52; for (const n in this.rest) this.b[n].quaternion.copy(this.rest[n]); for (const [n, q] of this.ap || []) this.b[n].quaternion.slerp(q, Math.min(1, t * 1.6)); for (const [o, q] of this.tp) o.quaternion.slerp(q, Math.min(1, t * 1.6)); this.o.rotation.set(0, this.y0, 0); this.o.updateMatrixWorld(true);
    const x = V().set(Math.cos(this.y0), 0, -Math.sin(this.y0)), z = V().set(Math.sin(this.y0), 0, Math.cos(this.y0)); for (const n in this.pose) this.bend(n, x, this.pose[n] * k); for (const [s, u] of [['l', 1], ['r', -1]]) this.bend('upperarm_' + s, z, u * .5 * k); this.o.rotateX(r * k); this.o.position.y = this.fy + .1 * k; this.o.updateMatrixWorld(true);
    if (this.dir > 0) { let up = -9; for (const n in PRONE) up = Math.max(up, this.fy + PRONE[n] - this.pos(n, x).y); this.o.position.y += up * k; this.o.updateMatrixWorld(true); } // 依身體厚度墊到剛好貼地
    else for (const s of 'lr') { for (const [n, m, h] of SUPINE) this.lift(n + '_' + s, m + '_' + s, h * k); for (let i = 0; i < 3; i++) { let m = null, y = 1e9; for (const n of TIPS) { const q = this.pos(n + '_' + s, x).y; if (q < y) y = q, m = n; } this.lift('hand_' + s, m + '_' + s, .025 * k); } } // 仰躺：手臂、手掌、小腿攤在地面上
  }
  // 關節 m 低於離地 h 時，把骨頭 n 往上轉到剛好碰地（水平方向不變）
  lift(n, m, h) { const S = this.pos(n, V()), T = this.pos(m, V()), y = this.fy + h; if (T.y >= y) return; const D = T.clone().sub(S), L = D.length(), dy = Math.min(L * .95, y - S.y), f = Math.hypot(D.x, D.z), g = Math.sqrt(Math.max(0, L * L - dy * dy)) / Math.max(f, 1e-4); aim(this.b[n], T, V().set(S.x + D.x * g, S.y + dy, S.z + D.z * g)); }
  // 被背著：面朝下橫掛在背的人肩上；放下時直接躺平
  drape(p, yaw) {
    const o = this.o; if (!this.dr) { if (!this.rest) this.die(-1); if (this.rd) { this.rd.restore(); this.rd = null; } this.dr = 1; for (const n in this.rest) this.b[n].quaternion.copy(this.rest[n]); for (const [n, q] of this.ap || []) this.b[n].quaternion.copy(q); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); const x = V().set(1, 0, 0); for (const [n, a] of [['spine_01', .4], ['spine_03', .35], ['neck_01', .3], ['thigh_l', -.75], ['thigh_r', -.6], ['calf_l', .35], ['calf_r', .5], ['upperarm_l', -1.1], ['upperarm_r', -1.3]]) this.bend(n, x, a); }
    o.rotation.set(0, yaw + Math.PI / 2, 0); o.rotateX(1.5); const u = V().set(0, 1, 0).applyQuaternion(o.quaternion); o.position.set(p.x - Math.sin(yaw) * .12, p.y + 1.5, p.z - Math.cos(yaw) * .12).addScaledVector(u, -1.02); o.updateMatrixWorld(true);
  }
  lay(p, yaw) { if (this.rd) { this.rd.restore(); this.rd = null; } this.dr = 0; this.dead = .99; this.y0 = yaw; this.fy = p.y; this.o.position.copy(p); this.fall(.1); }
  pos(n, v) { return this.b[n].getWorldPosition(v); }
}
// 左手夾護木：f 手指方向、p 掌心方向、d 掌心到中心的距離、l 手腕到中心、y 護木中心比握點高多少、c 手指彎多少、e 手肘偏向、t 拇指兩節指向
Rig.LG = { f: [.25, .1, -.96], p: [.75, .66, 0], d: .034, l: .085, y: 0, c: .9, e: [-.7, -1, .2], t: [[-.035, .03, -.02], [-.03, .045, -.06]] };
// 真人手握刀：刀柄截面（公分的半徑比例）、手指停下的距離 k、拇指指向
Rig.WG = { id: 'rev', rx: .009, ry: .0125, k: 1.85, t: [['thumb_01', -.012, .03, -.004], ['thumb_02', -.02, .004, .01]] };
export { UP };
