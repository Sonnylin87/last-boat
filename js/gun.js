// 槍模型：用 tools/guns.py 在 Blender 做好（assets/guns/*.glb）。槍口朝 -z，原點在握把頂端
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { split } from './boxes.js';
import { SKINS } from './data.js'; import { buildKnife, readLook } from './blades.js'; import { knifeMat } from './knives.js';
// mp 彈匣位置、fore 左手、muz 槍口、eye 瞄準線、kick 後座感
export const SPEC = {
  p9: { mp: [0, -.104, 0], fore: [-.004, -.035, .012], muz: [0, .043, -.156], eye: [0, .0645, .03], pistol: 1, kick: 1.4 },
  bee: { mp: [0, .015, -.105], fore: [0, .01, -.165], muz: [0, .05, -.335], eye: [0, .1095, -.05], kick: .8 },
  k4: { mp: [0, .02, -.082], fore: [0, .012, -.25], muz: [0, .052, -.61], eye: [0, .1165, -.03], kick: 1 },
  sea: { mp: [0, .025, -.27], fore: [0, .015, -.27], muz: [0, .054, -.56], eye: [0, .0882, .0], pump: 1, kick: 2.2 },
  needle: { mp: [0, .02, -.085], fore: [0, .012, -.24], muz: [0, .05, -.84], eye: [0, .118, .13], scope: 1, kick: 1.8 },
  crab: { mp: [0, -.085, .025], fore: [-.004, -.035, .012], muz: [0, .043, -.193], eye: [0, .0835, .03], pistol: 1, kick: .75 },
  eel: { mp: [0, -.006, .166], fore: [0, .004, -.2], muz: [0, .046, -.502], eye: [0, .1052, -.03], kick: .85 },
  bull: { mp: [0, .014, -.088], fore: [0, .0, -.225], muz: [0, .046, -.594], eye: [0, .1036, -.022], kick: 1.35 },
  whale: { mp: [0, .012, -.1], fore: [0, .005, -.255], muz: [0, .05, -.717], eye: [0, .1232, -.02], kick: 1 },
  clam: { mp: [0, .018, -.09], fore: [0, .01, -.24], muz: [0, .05, -.568], eye: [0, .1093, -.03], kick: 1.8 },
  horn: { mp: [0, .018, -.095], fore: [0, .008, -.29], muz: [0, .05, -1.08], eye: [0, .124, .16], scope: 1, bolt: 1, kick: 2.6 },
};
SPEC.knife = { mp: [0, 0, 0], fore: [-.2, -.05, .02], muz: [0, .02, -.27], eye: [0, .06, .03], pistol: 1, knife: 1, kick: 1, hold: { w: [.02, .09, .056], f: [0, -.95, -.3], p: [.8, -1, .6], c: 1.4, b: .8, t: [['thumb_01', -.012, .03, -.004], ['thumb_02', -.02, .004, .01]] } };
const M = {}, clear = new THREE.MeshPhysicalMaterial({ color: 0x9fd8e8, roughness: .04, metalness: 0, transparent: true, opacity: .1, depthWrite: false }), dark = new THREE.MeshStandardMaterial({ color: 0x0b1a26, roughness: .05, metalness: .85 });
export const loadGuns = () => Promise.all([...Object.keys(SPEC).filter((k) => k !== 'knife'), 'mods'].map(async (id) => {
  const g = await new GLTFLoader().loadAsync(`assets/guns/${id}.glb`), o = M[id] = {};
  g.scene.traverse((m) => { if (!m.isMesh) return; o[m.name] = m; m.castShadow = true; for (const t of [m.material.map, m.material.normalMap, m.material.roughnessMap]) if (t) t.anisotropy = 8; if (['lens', 'holol', 'x4l'].includes(m.name)) { m.material = SPEC[id]?.scope || m.name === 'x4l' ? dark : clear; m.castShadow = false; } });
  // 原本的紅點鏡、前握把拆成獨立的一塊，裝配件時才能換掉
  if (id === 'k4' || id === 'bee') split(o.body.geometry, (b) => b.min.y > .078 && b.min.z > -.095 && b.max.z < .005 ? 1 : id === 'k4' && b.max.y < .0225 && b.min.z > -.3 && b.max.z < -.24 ? 2 : 0).forEach((g, i) => { if (!i) { o.body.geometry = g; return; } const q = o[i > 1 ? 'fg' : 'opt'] = o.body.clone(); q.geometry = g; });
}));
// 配件裝在哪：muz 槍口、opt 導軌頂、grip 護木下緣、side 側面（最後一個數字是放大倍率或「裝在下面」）
export const MT = {
  crab: { muz: [0, .043, -.186], side: [0, .0115, -.09], under: 1 }, eel: { muz: [0, .046, -.49], opt: [0, .0791, -.035], grip: [0, .0142, -.2], side: [-.0215, .05, -.2] }, bull: { muz: [0, .046, -.582], opt: [0, .0775, -.022], side: [-.0225, .032, -.24] }, whale: { muz: [0, .05, -.705], opt: [0, .0971, -.025], side: [-.0228, .042, -.28] }, clam: { muz: [0, .05, -.555], opt: [0, .0833, -.03], grip: [0, .0232, -.26], side: [-.0248, .05, -.31] },
  p9: { muz: [0, .043, -.15], side: [0, .0095, -.11], under: 1 }, bee: { muz: [0, .05, -.327], opt: [0, .0838, -.045], grip: [0, .0218, -.2], side: [-.0195, .048, -.205] }, k4: { muz: [0, .052, -.602], opt: [0, .0823, -.03], grip: [0, .0257, -.268], side: [-.0215, .05, -.325] },
  sea: { muz: [0, .054, -.55], opt: [0, .0798, -.045], side: [-.0168, .04, -.45] }, needle: { muz: [0, .05, -.83], side: [-.0203, .045, -.35] }, horn: { muz: [0, .05, -1.067], big: 1.2, side: [-.0245, .043, -.43] },
};
const LEN = { sup: .1225, brake: .05, choke: .045 }, mod = (n) => { const g = new THREE.Group(); g.add(M.mods[n].clone()); if (M.mods[n + 'l']) g.add(M.mods[n + 'l'].clone()); return g; };
// 槍皮：從三個方向把花紋貼上去，金屬零件保留原色
const skT = {}, skM = new Map(); let skCb = null; export const onSkin = (f) => { skCb = f; };
function skinTex(k) { if (skT[k]) return skT[k]; const t = skT[k] = new THREE.TextureLoader().load(`assets/skins/${k}.webp`, () => skCb?.()); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function skinMat(m, k) {
  const id = m.uuid + k; let q = skM.get(id); if (q) return q; q = m.clone(); skM.set(id, q); const t = { value: skinTex(k) }, r = SKINS[k].r;
  q.onBeforeCompile = (s) => { s.uniforms.tSk = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSk, vSn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSk = position; vSn = normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tSk; varying vec3 vSk, vSn;').replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    { vec3 w = pow(abs(normalize(vSn)), vec3(5.)); w /= w.x + w.y + w.z; vec3 q = vSk * 4.6 + .37; vec3 p = texture2D(tSk, q.zy).rgb * w.x + texture2D(tSk, q.zx).rgb * w.y + texture2D(tSk, q.xy).rgb * w.z; float l = dot(diffuseColor.rgb, vec3(.333)), k = 1. - smoothstep(.72, .88, metalnessFactor) * .9; diffuseColor.rgb = mix(diffuseColor.rgb, p * clamp(.62 + l * 5., .7, 1.3), k); metalnessFactor = mix(metalnessFactor, ${r > 3 ? '.35' : '.08'}, k); roughnessFactor = mix(roughnessFactor, ${r > 3 ? '.3' : '.48'}, k); }`); }; q.customProgramCacheKey = () => 'skin' + (r > 3 ? 1 : 0); return q;
}
// lo＝敵人手上和地上用的簡化版；mods＝{ muz:'sup', … }
export const looseMag = (id) => M[id]?.mag?.clone() || null; // 別人換彈時拿在手上的彈匣（遠看的簡化槍沒有分開的彈匣）
export function gun(id, lo, mods, skin) { const o = gun_(id, lo, mods); if (id === 'knife') { const [t, k] = readLook(skin); if (t) o.o = buildKnife(t, k); else if (k) o.o.traverse((m) => { if (m.isMesh) m.material = knifeMat(m.material, k); }); } if (skin && Object.hasOwn(SKINS, skin) && id !== 'knife') { const own = new Set(Object.values(M[id]).map((m) => m.material)); o.o.traverse((m) => { if (m.isMesh && m.material.map && own.has(m.material)) m.material = skinMat(m.material, skin); }); } return o; }
function gun_(id, lo, mods) {
  if (id === 'knife') return { o: mod('knife'), mag: new THREE.Group(), bolt: null, s: SPEC.knife, id };
  const t = MT[id], m = mods || {}, s = { ...SPEC[id] }, g = new THREE.Group(); let mag = null, bolt = null;
  if (lo) g.add(M[id].lod.clone()); else for (const k in M[id]) { if (k === 'lod' || m.opt && (k === 'opt' || k === 'lens') || m.grip && k === 'fg') continue; const q = M[id][k].clone(); if (k === 'mag') { mag = m.mag === 'drum' ? mod('drum') : q; mag.position.fromArray(s.mp); if (m.mag === 'exmag') q.scale.y = 1.42; if (m.mag === 'fmag') { const r = mod('pull'); q.geometry.boundingBox || q.geometry.computeBoundingBox(); const b = q.geometry.boundingBox, P = q.geometry.attributes.position; let z = 0, n = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) < b.min.y + .012) { z += P.getZ(i); n++; } r.position.set(0, b.min.y - .001, z / n); q.add(r); } g.add(mag); continue; } if (k === 'bolt') bolt = q; g.add(q); }
  if (m.muz) { const q = mod(m.muz); q.position.fromArray(t.muz); if (t.big) q.scale.set(t.big, t.big, 1); g.add(q); s.muz = [t.muz[0], t.muz[1], t.muz[2] - LEN[m.muz]]; }
  if (m.side) { const q = mod(m.side); q.position.fromArray(t.side); if (t.under) q.rotation.z = Math.PI / 2; g.add(q); }
  if (!lo && m.opt) { const q = mod(m.opt); q.position.fromArray(t.opt); g.add(q); s.eye = [0, t.opt[1] + (m.opt === 'x4' ? .036 : .033), t.opt[2] + (m.opt === 'x4' ? .04 : .01)]; }
  if (!lo && m.grip) { const q = mod(m.grip); q.position.fromArray(t.grip); g.add(q); s.vg = m.grip === 'vgrip'; s.fore = s.vg ? [0, t.grip[1] - .046, t.grip[2]] : [0, t.grip[1] - .012, t.grip[2] + .018]; } else if (!lo && id === 'k4') { s.vg = 1; s.fore = [0, -.022, -.27]; }
  if (mag && !s.pump) { const b = new THREE.Box3().setFromObject(mag), p = mag.position; s.mh = [0, b.min.y - p.y + (s.pistol ? .02 : .05), (b.min.z + b.max.z) / 2 - p.z]; if (!s.pistol && s.mh[1] > -.05) s.mh[1] = -.05; s.mr = m.mag === 'drum' ? .05 : s.pistol ? .012 : .014; }
  return { o: g, mag, bolt, s, id };
}
