// 槍模型：用 tools/guns.py 在 Blender 做好（assets/guns/*.glb）。槍口朝 -z，原點在握把頂端
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// mp 彈匣位置、fore 左手、muz 槍口、eye 瞄準線、kick 後座感
const SPEC = {
  p9: { mp: [0, -.104, 0], fore: [-.004, -.035, .012], muz: [0, .043, -.156], eye: [0, .0645, .03], pistol: 1, kick: 1.4 },
  bee: { mp: [0, .015, -.105], fore: [0, .01, -.165], muz: [0, .05, -.335], eye: [0, .1095, -.05], kick: .8 },
  k4: { mp: [0, .02, -.082], fore: [0, .012, -.25], muz: [0, .052, -.61], eye: [0, .1165, -.03], kick: 1 },
  sea: { mp: [0, .025, -.27], fore: [0, .015, -.27], muz: [0, .054, -.56], eye: [0, .0882, .0], pump: 1, kick: 2.2 },
  needle: { mp: [0, .02, -.085], fore: [0, .012, -.24], muz: [0, .05, -.84], eye: [0, .118, .13], scope: 1, kick: 1.8 },
  horn: { mp: [0, .018, -.095], fore: [0, .008, -.29], muz: [0, .05, -1.08], eye: [0, .124, .16], scope: 1, bolt: 1, kick: 2.6 },
};
SPEC.knife = { mp: [0, 0, 0], fore: [-.2, -.05, .02], muz: [0, .02, -.27], eye: [0, .06, .03], pistol: 1, knife: 1, kick: 1, hold: { w: [.031, .091, .055], f: [0, -.9, -.43], p: [.8, -1, .6], c: 1.18, b: .8, t: [['thumb_01', .004, .034, -.012], ['thumb_02', -.021, 0, -.006]] } };
const M = {}, clear = new THREE.MeshPhysicalMaterial({ color: 0x9fd8e8, roughness: .04, metalness: 0, transparent: true, opacity: .1, depthWrite: false }), dark = new THREE.MeshStandardMaterial({ color: 0x0b1a26, roughness: .05, metalness: .85 });
export const loadGuns = () => Promise.all(Object.keys(SPEC).filter((k) => k !== 'knife').map(async (id) => {
  const g = await new GLTFLoader().loadAsync(`assets/guns/${id}.glb`), o = M[id] = {};
  g.scene.traverse((m) => { if (!m.isMesh) return; o[m.name] = m; m.castShadow = true; for (const t of [m.material.map, m.material.normalMap, m.material.roughnessMap]) if (t) t.anisotropy = 8; if (m.name === 'lens') { m.material = SPEC[id].scope ? dark : clear; m.castShadow = false; } });
}));
// lo＝敵人手上和地上用的簡化版
let kn = null; function knife() { // 短刀：刀身用外形擠出再倒角
  if (kn) return kn.clone(); kn = new THREE.Group(); const add = (g, c, r, m, e = 0) => { const k = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e, emissiveIntensity: e ? 1.6 : 0 })); k.castShadow = true; kn.add(k); return k; };
  const s = new THREE.Shape(); s.moveTo(0, -.012); s.lineTo(.03, -.019); s.lineTo(.15, -.019); s.quadraticCurveTo(.2, -.014, .222, .017); s.lineTo(.13, .017); s.lineTo(.118, .012); s.lineTo(.03, .012); s.lineTo(0, .012);
  const b = new THREE.ExtrudeGeometry(s, { depth: .0012, bevelEnabled: true, bevelThickness: .0026, bevelSize: .005, bevelSegments: 2 }); b.translate(0, 0, -.0006); b.rotateY(Math.PI / 2); add(b, 0xb9c4ca, .24, .95).position.set(0, .012, -.045); const f = add(new THREE.BoxGeometry(.0074, .004, .1), 0x23282c, .5, .6); f.position.set(0, .016, -.115);
  add(new THREE.BoxGeometry(.016, .05, .012), 0x2a2f33, .4, .8).position.set(0, .01, -.045); const h = new THREE.CapsuleGeometry(.0145, .088, 6, 16); h.rotateX(Math.PI / 2); h.scale(.82, 1.12, 1); add(h, 0x1b1e21, .85, .05).position.set(0, .008, .018); for (let i = 0; i < 5; i++) { const r = new THREE.TorusGeometry(.0146, .0018, 6, 18); r.scale(.86, 1.16, 1); add(r, 0x343a3f, .9, 0).position.set(0, .008, -.02 + i * .018); } add(new THREE.BoxGeometry(.02, .034, .012), 0xff7a33, .45, .1).position.set(0, .008, .074); return kn.clone();
}
export function gun(id, lo) {
  if (id === 'knife') return { o: knife(), mag: new THREE.Group(), bolt: null, s: SPEC.knife, id };
  const s = SPEC[id], g = new THREE.Group(); let mag = null, bolt = null; if (lo) g.add(M[id].lod.clone()); else for (const k in M[id]) if (k !== 'lod') { const m = M[id][k].clone(); if (k === 'mag') { mag = m; m.position.fromArray(s.mp); } if (k === 'bolt') bolt = m; g.add(m); }
  return { o: g, mag, bolt, s, id };
}
