// 第一人稱拿刀：架式和動作照 CS:GO 的感覺自己擺的。每個姿勢＝刀柄位置 p、刀尖方向 b、手指方向 f（都是鏡頭座標，x 右 y 上 -z 前），中間用球面內插
import * as THREE from 'three';
const V = (a) => new THREE.Vector3(...a), m = new THREE.Matrix4(), ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// r＝刀身在手裡轉的角度（刀面朝鏡頭），e＝手肘大概的位置
export const KP = {
  idle: { p: [.17, -.16, -.44], b: [-.7, .5, -.5], f: [-.35, .1, -1], r: 1.4 },
  run: { p: [.19, -.18, -.41], b: [-.45, .85, -.3], f: [-.3, .1, -1], r: 1 },
  draw: { p: [.2, -.42, -.3], b: [-.3, -.2, -1], f: [-.6, -.3, -.6], r: .6 },
  // 左鍵第一刀：右上往左橫掃；第二刀：反手從左掃回來；右鍵：手臂從右邊往前捅
  a: [[0, 'idle'], [.16, { p: [.25, -.11, -.4], b: [.3, .85, -.35], f: [-.15, .1, -1], r: .9 }], [.4, { p: [.09, -.125, -.5], b: [-.65, .72, -.25], f: [-.4, .1, -1], r: 1.2 }], [.6, { p: [-.07, -.17, -.46], b: [-.95, .15, -.3], f: [-.3, 0, -1], r: 1 }], [1, 'idle']],
  b: [[0, 'idle'], [.18, { p: [-.04, -.14, -.44], b: [-.95, .35, -.1], f: [-.3, .1, -1], r: 1 }], [.4, { p: [.1, -.12, -.5], b: [-.45, .85, -.3], f: [-.3, .1, -1], r: 1.2 }], [.6, { p: [.25, -.13, -.43], b: [.45, .85, -.3], f: [0, .1, -1], r: .9 }], [1, 'idle']],
  s: [[0, 'idle'], [.24, { p: [.24, -.1, -.34], b: [-.3, .4, -1], f: [-1, -.1, -.3], r: .8, e: [.5, -.3, -.2] }], [.4, { p: [.1, -.1, -.58], b: [-.2, .35, -1], f: [-1, -.1, -.3], r: .8, e: [.5, -.34, -.3] }], [.58, { p: [.11, -.11, -.55], b: [-.25, .32, -1], f: [-1, -.1, -.3], r: .8, e: [.5, -.34, -.3] }], [1, 'idle']],
};
// 左手：手腕、手指方向、食指→小指方向；idle 放鬆張開、go 出刀時往後收；e 兩邊手肘、m 前臂順著手的程度
export const KL = { idle: { w: [-.15, -.2, -.42], f: [.35, .25, -1], s: [-1, -.1, -.35] }, go: { w: [-.2, -.21, -.34], f: [.3, .35, -1], s: [-1, -.2, -.3] }, c: .35, er: [.34, -.44, 0], el: [-.3, -.44, 0], m: .6 };
const qOf = (o) => { const z = V(o.b).normalize().negate(), y = V(o.f).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); };
const get = (o) => { o = typeof o === 'string' ? KP[o] : o; return { p: V(o.p), q: qOf(o), r: o.r, e: V(o.e || KL.er) }; }, mix = (a, b, t) => ({ p: a.p.clone().lerp(b.p, t), q: a.q.clone().slerp(b.q, t), r: a.r + (b.r - a.r) * t, e: a.e.clone().lerp(b.e, t) });
// u 揮刀進度 0..1（0＝沒在揮）、kind a/b/s、sp 跑步、sw 拿出來的進度（1→0）
export function knifePose(u, kind, sp, sw) {
  let o = get('idle'); if (sp > .01) o = mix(o, get('run'), sp); if (sw > .001) o = mix(o, get('draw'), ease(sw));
  if (u > 0) { const l = KP[kind]; let i = 1; while (i < l.length - 1 && u > l[i][0]) i++; const [t0, a] = l[i - 1], [t1, b] = l[i], t = (u - t0) / (t1 - t0); o = mix(a === 'idle' ? o : get(a), b === 'idle' ? o : get(b), i === 1 || i === l.length - 1 ? ease(t) : t); }
  const k = u > 0 ? Math.sin(Math.min(1, u * 1.15) * Math.PI) : 0, L = (n) => V(KL.idle[n]).lerp(V(KL.go[n]), k); o.l = { w: L('w'), f: L('f'), s: L('s'), c: KL.c, er: o.e, el: V(KL.el), m: KL.m }; o.l.w.y -= sw * .25 + sp * .02; return o;
}
