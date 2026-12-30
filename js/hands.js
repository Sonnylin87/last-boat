// 第一人稱的真人手（tools/hands.py 做的）：接到人物原本的骨架上；拿刀時手指一節一節彎到碰到刀柄為止
import * as THREE from 'three';
const V = () => new THREE.Vector3(), FN = ['index', 'middle', 'ring', 'pinky'];
export function wearHands(rig, src) { // 把手的網格掛到 rig 的骨頭上，原本的手臂全部藏起來
  rig.o.updateMatrixWorld(true); const l = []; src.scene.updateMatrixWorld(true); src.scene.traverse((m) => { if (m.isSkinnedMesh) l.push(m); }); if (!l.length) return false;
  rig.o.traverse((m) => { if (m.isMesh) m.visible = false; });
  for (const m of l) {
    const sk = new THREE.Skeleton(m.skeleton.bones.map((b) => rig.b[b.name] || rig.b.hand_r), m.skeleton.boneInverses.map((q) => q.clone())), mt = m.material.clone(), o = new THREE.SkinnedMesh(m.geometry, mt);
    for (const t of [mt.map, mt.normalMap, mt.roughnessMap]) if (t) t.anisotropy = 8; mt.normalScale?.set(1, 1); mt.envMapIntensity = .7; if (/skin/.test(m.material.name)) mt.color.setRGB(.86, .87, .84); o.name = m.material.name; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; rig.o.add(o); o.bind(sk, new THREE.Matrix4()); (rig.hs ||= []).push(o);
  }
  return true;
}
// 反手刀：三角洲的拿法，刀身從小指那邊出去。整把繞刀柄中心轉半圈，外面留一層給 main.js 轉刀面
export function reverseKnife(o) { const k = [...o.children], h = new THREE.Group(), f = new THREE.Group(); for (const c of k) f.add(c); f.rotation.y = Math.PI; f.position.z = .06; h.add(f); o.add(h); o.userData.rev = 1; }
// 每根手指從伸直開始彎，節段離刀柄中心線剩 R 就停；算一次記起來
const L0 = V(), A = V(), B = V(), C = V(), q = new THREE.Quaternion();
export function wrapGrip(rig, g, spin, O) {
  const key = O.id; if (rig.wq?.key === key) { for (const [b, r] of rig.wq.l) { b.quaternion.copy(r); } rig.b.hand_r.updateMatrixWorld(true); return; }
  const h = rig.b.hand_r, qh = h.getWorldQuaternion(new THREE.Quaternion()), f = rig.fr.clone().applyQuaternion(qh), sd = rig.sr.clone().applyQuaternion(qh), palm = V().crossVectors(f, sd), ax = V().crossVectors(f, palm).normalize(), inv = new THREE.Matrix4(), l = [];
  const dist = (p) => { L0.copy(p).applyMatrix4(inv); const z = L0.z; return Math.hypot(L0.x / O.rx, (L0.y - (O.y || 0)) / O.ry) + (z < -.04 || z > .11 ? 9 : 0); }; g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
  for (const n of FN) { const b = [1, 2, 3].map((i) => rig.b[`${n}_0${i}_r`]), tip = b[2].children.find((c) => c.isBone), len = b[1].getWorldPosition(A).distanceTo(b[2].getWorldPosition(B)) * .85;
    for (let i = 0; i < 3; i++) { const lim = [O.m1 ?? 1.35, 1.75, 1.15][i], end = () => { b[i].getWorldPosition(A); if (i < 2) b[i + 1].getWorldPosition(B); else if (tip) tip.getWorldPosition(B); else { b[1].getWorldPosition(C); B.copy(A).sub(C).setLength(len).add(A); } }; let a = 0; const st = .035;
      while (a < lim) { end(); let hit = 0; for (const t of [.35, .6, .85, 1]) if (dist(C.lerpVectors(A, B, t)) < O.k) hit = 1; if (hit) break; spin(b[i], q.setFromAxisAngle(ax, st)); a += st; } }
    for (const x of b) l.push([x, x.quaternion.clone()]); }
  if (!O.live) rig.wq = { key, l };
}
