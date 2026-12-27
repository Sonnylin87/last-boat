// 改槍台的 3D 畫面：用遊戲同一個繪圖器畫到分頁裡的畫布，只有動到才重畫
import * as THREE from 'three';
import { gun, MT, SPEC, onSkin } from './gun.js';
import { modKey } from './grid.js';
let R = null, s, c, piv, cur = null, key = '', raf = 0, st = null;
export const bench = { dirty: 0, w: 0, h: 0 };
export function initBench(r, env) {
  R = r; s = new THREE.Scene(); s.environment = env; s.environmentIntensity = .9; c = new THREE.PerspectiveCamera(24, 2, .05, 10); piv = new THREE.Group(); s.add(piv);
  const k = new THREE.DirectionalLight(0xffe9d2, 4.2), f = new THREE.DirectionalLight(0x9fc4ff, 2.2), b = new THREE.DirectionalLight(0xffa860, 2.6); k.position.set(1.6, 2.4, .8); f.position.set(1.8, -.4, -1.6); b.position.set(-2, 1.4, .6); s.add(k, f, b); onSkin(() => { if (st) st.need = 1; });
}
function put(it, skin) {
  const k = it.id + modKey(it) + '|' + (skin || ''); if (k === key) return; key = k; piv.clear(); cur = gun(it.id, 0, it.mods, skin); const b = new THREE.Box3().setFromObject(cur.o), m = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); cur.o.position.sub(m); cur.len = Math.max(z.z, z.y * 1.9, .32); piv.add(cur.o);
}
// spots(名稱→[x,y] 百分比) 每次重畫後呼叫，讓按鈕跟著零件走
export function openBench(cv, it, skin, spots) {
  cancelAnimationFrame(raf); const o = st || { yaw: -.32, pit: .1, ty: -.32, tp: .1, z: 1 }; st = o; put(it, skin); o.need = 1; let d = null; const v = new THREE.Vector3(), w = cv.width = Math.min(1400, Math.round(cv.clientWidth * Math.min(devicePixelRatio, 1.5))), h = cv.height = Math.round(w * cv.clientHeight / Math.max(1, cv.clientWidth)), g = cv.getContext('2d');
  cv.onpointerdown = (e) => { d = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (!d) return; o.ty += (e.clientX - d[0]) * .008; o.tp = Math.max(-1.1, Math.min(1.2, o.tp + (e.clientY - d[1]) * .006)); d = [e.clientX, e.clientY]; }; cv.onpointerup = cv.onpointercancel = () => { d = null; }; cv.onwheel = (e) => { e.preventDefault(); o.z = Math.max(.55, Math.min(1.35, o.z * (e.deltaY > 0 ? 1.08 : .93))); o.need = 1; };
  const draw = () => {
    if (!cv.isConnected) return; raf = requestAnimationFrame(draw); const m = Math.abs(o.ty - o.yaw) + Math.abs(o.tp - o.pit); if (m < .0015 && !o.need) return; o.need = 0; o.yaw += (o.ty - o.yaw) * .22; o.pit += (o.tp - o.pit) * .22; piv.rotation.set(0, o.yaw, 0); piv.rotation.order = 'ZYX'; piv.rotation.z = o.pit;
    c.aspect = w / h; c.position.set(cur.len * 1.72 * o.z * Math.max(1, 2 / c.aspect), 0, 0); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); if (bench.w !== w || bench.h !== h || !bench.dirty) { R.setPixelRatio(1); R.setSize(w, h, false); bench.w = w; bench.h = h; } bench.dirty = 1; const bg = s.background; s.background = null; const a = R.getClearAlpha(); R.setClearAlpha(0); R.setRenderTarget(null); R.render(s, c); R.setClearAlpha(a); s.background = bg; g.clearRect(0, 0, w, h); g.drawImage(R.domElement, 0, 0, w, h);
    const t = MT[it.id], q = {}; for (const k of t ? ['muz', 'opt', 'grip', 'side', 'mag'] : []) { const p = k === 'mag' ? SPEC[it.id].mp : t[k]; if (!p) continue; v.fromArray(p); if (k === 'mag') v.y -= .07; if (k === 'muz') v.z -= .02; if (k === 'opt') v.y += .03; cur.o.localToWorld(v).project(c); q[k] = [(v.x + 1) * 50, (1 - v.y) * 50 + ({ opt: -9, muz: -9, grip: 13, mag: 7 }[k] || 0)]; } spots(q);
  }; draw();
}
