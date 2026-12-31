// 撤離演法共用工具（acts.js 和 acts_*.js 用）：人走路、敬禮、多台車、道具、沿著路線開
import * as THREE from 'three';
import * as M from './map.js';
import { Foe } from './ai.js'; import { FOE } from './data.js';
import { Rig } from './actor.js';
import { make, parts } from './ridecars.js';
export { THREE, M, make, parts };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), now = () => performance.now() / 1000, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const water = () => M.cur.env.water?.y ?? -99, WET = [.85, .92, .95], FOG = [.8, .82, .84];
export const gy = (x, z, y) => Math.max(M.cur.env.land && (Math.abs(x) > M.B.x || Math.abs(z) > M.B.z) ? -.15 : M.floorAt(x, z, y ?? M.T(x, z) + 1.2, .2, 1), water() + .05);
// 路線：點 [x, z]，at(走了幾公尺) → { p, a 車頭方向 }
export const path = (ps) => { const c = new THREE.CatmullRomCurve3(ps.map((q) => V(q[0], q[2] || 0, q[1])), false, 'centripetal'); c.arcLengthDivisions = 160; const L = c.getLength(); return { L, at: (s) => { const u = clamp(s / L, 0, 1), d = c.getTangentAt(clamp(u, .001, .999)); return { p: c.getPointAt(u), a: Math.atan2(-d.z, d.x) }; } }; };
export const tools = {
  noSeat() { for (const r of this.R) if (r.rig) { r.rig.o.removeFromParent(); r.rig.dispose(); r.rig = null; } this.R = []; this.men = []; },
  man0(name, x, z, o = {}) { const y = o.y ?? gy(x, z), f = new Foe(this.C.G, o.type || 'rival', { zone: 0, stay: 1 }, this.C.chars[name] || this.C.chars[FOE[o.type].sk[this.foes.length % FOE[o.type].sk.length]], [x, y, z], { net: 1, id: -20 - this.foes.length, gid: o.gid || 'k4' }); f.yaw = f.gd = o.yaw || 0; f.np = 0; for (let k = 0; k < 10; k++) f.show(.06, 0, 10, V(), 20); f.bare = o.bare; f.rig.o.visible = f.gun.o.visible = false; this.foes.push(f); (this.men ||= []).push(f); return f; },
  // 自己這隊的人（最多 4 個），pos(i) 回傳 [x, z]
  team(pos, o = {}) { return this.names.slice(0, 4).map((n, i) => this.man0(n, ...pos(i), o)); },
  pm(f, p, yaw, dt, vis = true) { const d = Math.hypot(p.x - f.p.x, p.z - f.p.z); f.p.copy(p); f.yaw += wrap(yaw - f.yaw) * Math.min(1, dt * 9); f.np = 0; f.show(dt, 0, 10, V(), 20); f.rig.o.visible = vis; f.gun.o.visible = vis && !f.bare; if (vis && d > .001 && dt && (f.sd = (f.sd || 0) + d) > .75) { f.sd = 0; this.C.sfx.step(f.p, 1.2); } },
  // 站在會動的載具上：扣掉載具自己的移動，腳才不會原地踏步
  ride(f, l, yaw, dt, vis = true) { const o = this.v.o, w = o.localToWorld(l.clone()); if (f.lp && this.dv) f.lp.add(this.dv); this.pm(f, w, yaw, dt, vis); },
  // 坐著的人，掛在任何物件上：[x, y, z, 面向]（面向 0＝看 +x）
  sitter(par, name, [x, y, z, a], arm = -.45) { const src = this.C.chars[name] || Object.values(this.C.chars)[0], r = new Rig(src), ax = V(1, 0, 0); r.o.position.set(0, 0, 0); r.o.rotation.set(0, 0, 0); r.update(.5); r.o.updateMatrixWorld(true); for (const s of ['l', 'r']) { r.bend('thigh_' + s, ax, -1.35); r.bend('calf_' + s, ax, 1.5); r.bend('foot_' + s, ax, -.15); r.bend('upperarm_' + s, ax, arm); r.bend('lowerarm_' + s, ax, -.5); } r.bend('spine_01', ax, .12); r.o.updateMatrixWorld(true); const f = Math.min(r.pos('foot_l', V()).y, r.pos('foot_r', V()).y); r.o.position.y = -f + .08; const g = new THREE.Group(); g.add(r.o); g.position.set(x, y, z); g.rotation.y = a + PI / 2; par.add(g); g.rig = r; (this.sits ||= []).push(g); return g; },
  // 自己算好光的牆和地：Q＝[[角落, 邊1, 邊2, 切幾格, 切幾格, 顏色]…]，L＝[{ p, c:[r,g,b], i }]
  baked(Q, L, k = .12, amb = .015) { const P = [], K = [], ix = [], c = new THREE.Color(), p = V(), d = V(), n = V(); for (const [o, u, v, nu, nv, col, w] of Q) { n.crossVectors(u, v).normalize(); const ex = w ? w.clone().sub(o).sub(u).sub(v) : null; /* w＝第四個角，不是平行四邊形時才要給 */ const b0 = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.copy(o).addScaledVector(u, i / nu).addScaledVector(v, j / nv); if (ex) p.addScaledVector(ex, i / nu * j / nv); P.push(p.x, p.y, p.z); c.set(col); const h = Math.sin(p.x * 12.9 + p.y * 78.2 + p.z * 37.7) * 43758.5, g = .86 + (h - Math.floor(h)) * .2; let e = [amb, amb, amb]; for (const l of L) { d.copy(l.p).sub(p); const r = d.length(), q = l.i * (Math.max(0, Math.abs(n.dot(d) / r)) * .85 + .15) / (1 + r * r * k); e = e.map((x, m) => x + l.c[m] * q); } K.push(c.r * e[0] * g, c.g * e[1] * g, c.b * e[2] * g); if (i < nu && j < nv) { const a = b0 + i * (nv + 1) + j; ix.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(ix); return this.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); },
  glowBox(w, h, d, col, x, y, z, par) { const m = this.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: 0 }))); m.material.color.setRGB(...col); m.position.set(x, y, z); if (par) par.add(m); return m; },
  // 兩點之間用走的
  stroll(f, a, b, k, yaw, dt, vis = true) { this.pm(f, a.clone().lerp(b, k), k > 0 && k < 1 ? Math.atan2(b.x - a.x, b.z - a.z) : yaw, dt, vis); },
  salute(f, k) { if (k <= 0) return; const g = f.rig, F = V(Math.sin(f.yaw), 0, Math.cos(f.yaw)), Rt = F.clone().cross(V(0, 1, 0)), h = g.pos('head', V()), sh = g.pos('upperarm_r', V()), rest = sh.clone().addScaledVector(V(0, 1, 0), -.5).addScaledVector(Rt, .1), wr = h.clone().addScaledVector(Rt, .17).addScaledVector(F, .1); wr.y += .07; g.arm('r', rest.lerp(wr, sm(k)), F.clone().multiplyScalar(-.1).addScaledVector(Rt, -1).add(V(0, .35, 0)), Rt.clone(), Rt.clone().addScaledVector(V(0, 1, 0), -.1)); g.curl?.('r', .05); g.o.updateMatrixWorld(true); },
  keep(o) { this.C.scene.add(o); (this.props ||= []).push(o); return o; },
  build(f, wh) { const k = parts(); f(k); return this.keep(k.done(wh)); },
  car(k) { const c = make(k); this.keep(c.o); c.k = k; return c; },
  // 把任何一台車放到 (x, z)，自己找地面高度、轉輪子；main 車會連引擎聲一起
  put(c, x, z, a, dt, o = {}) {
    const cs = Math.cos(a), sn = -Math.sin(a), L = c.len * .34, H = (X, Z, q) => o.y ?? (o.h ? o.h(X, Z) : gy(X, Z, q)), f = H(x + cs * L, z + sn * L, c.yf), b = H(x - cs * L, z - sn * L, c.yb); c.yf = f + 1.2; c.yb = b + 1.2; const y0 = (f + b) / 2, old = c.lp || V(x, y0, z), oa = c.la ?? a; c.sy_ = c.sy_ === undefined || !dt ? y0 : mix(c.sy_, y0, 1 - Math.exp(-14 * dt)); const p = V(x, c.sy_, z), d = (x - old.x) * cs + (z - old.z) * sn, pi = Math.atan2(f - b, L * 2) + (o.pi || 0);
    if (c === this.v) this.pose(p, a, pi, o.ro || 0, dt); else { c.o.position.copy(p); c.o.rotation.set(o.ro || 0, a, pi, 'YZX'); c.o.updateMatrixWorld(true); }
    c.dist = (c.dist || 0) + d; const da = wrap(a - oa), st = Math.abs(d) > .004 ? clamp(Math.atan2(da * c.len * .6, Math.abs(d)) * Math.sign(d), -.55, .55) : c.steer || 0; c.steer = (c.steer || 0) + (st - (c.steer || 0)) * Math.min(1, dt * 7); for (const w of c.o.userData.wheels || []) { w.rotation.z -= d / w.userData.r; if (w.position.x > .9 && c.k !== 'cart') w.rotation.y = c.steer; } c.lp = p.clone(); c.la = a; return p;
  },
  float(x, z, a, dt, o = {}) { const T = now(), dy = { ferry: .25, fish: .3 }[this.v.k] ?? .12; const p = V(x, water() - dy + Math.sin(T * 1.7) * (o.w ?? .05) + (o.y || 0), z); this.pose(p, a, Math.sin(T * 1.3) * .012 + (o.pi || 0), Math.sin(T * 1.1) * .025 + (o.ro || 0), dt); return p; },
  wake(n = 2, s = .32, a = .4) { const v = this.v; for (let i = 0; i < n; i++) { const b = v.o.localToWorld(V(-v.len / 2 + .3, 0, rnd(-.4, .4) * v.w)); b.y = water() + .1; this.C.puff(b, 1, WET, { v: .9, l: .9, s, a, g: 1, gr: 1.6 }); } },
  // 鏡頭慢慢跟：換鏡頭後第一格直接到位
  trk(l, rate = 10, dt = 1 / 60) { if (this.trS !== this.shot || !this.look?.lerp) { this.trS = this.shot; this.look = l.clone(); } return this.look.lerp(l, 1 - Math.exp(-rate * dt)); },
  forward() { for (const o of this.pin) o.rotation.y += PI; }, // 坐著的人改看前面
  // 暫時改天色：k 0→1 從原本的樣子變成 o（sun 太陽強度倍率、sc 太陽顏色、sky 三層天空色、fog 霧色、dens 霧濃度、am 環境光、env 反光）；remove 時一定還原
  tint(k, o) {
    const S = this.C.scene, E = M.ENV.uAm.value; if (!this.sv) { const sky = S.children.find((m) => m.material?.uniforms?.c2 && m.material.uniforms.sg), sun = S.children.find((m) => m.isDirectionalLight && m.castShadow), u = sky.material.uniforms; this.sv = { sky, sun, u, si: sun.intensity, sc: sun.color.clone(), c: [u.c0, u.c1, u.c2].map((q) => q.value.clone()), sg: u.sg.value, ov: u.ov.value, f: S.fog.color.clone(), d: S.fog.density, am: E.clone(), ei: S.environmentIntensity, bg: sky.position.clone() }; }
    const s = this.sv, c = new THREE.Color(), L = (t, a, b) => b && t.copy(a).lerp(c.setRGB(...b), k); s.sun.intensity = s.si * mix(1, o.sun ?? 1, k); L(s.sun.color, s.sc, o.sc); if (o.sky) [s.u.c0, s.u.c1, s.u.c2].forEach((q, i) => L(q.value, s.c[i], o.sky[i])); s.u.sg.value = mix(s.sg, o.sg ?? s.sg, k); s.u.ov.value = mix(s.ov, o.ov ?? s.ov, k); L(S.fog.color, s.f, o.fog); S.fog.density = mix(s.d, o.dens ?? s.d, k); L(E, s.am, o.am); S.environmentIntensity = s.ei * mix(1, o.env ?? 1, k); s.hl ||= (() => { const l = []; S.traverse((m) => { if (m.name === 'hills') l.push([m.material.color, m.material.color.clone()]); }); return l; })(); const hd = o.hill ?? ((o.sun ?? 1) < .1 ? [.035, .04, .07] : null); for (const [q, q0] of s.hl) L(q, q0, hd);
  },
  // 暫時藏起場景裡的雪花
  noSnow() { if (this.hs) return; this.hs = []; this.C.scene.traverse((m) => { if (m.isPoints && m.material.uniforms?.uH && m.visible) { m.visible = false; this.hs.push(m); } }); },
  rain(k) { this.rn = 1; M.setRain(k); },
  untint() { for (const m of this.hs || []) m.visible = true; this.hs = null; if (this.rn) { this.rn = 0; M.setRain(this.C.G.wx?.rain); } const s = this.sv; if (!s) return; const S = this.C.scene; s.sun.intensity = s.si; s.sun.color.copy(s.sc); [s.u.c0, s.u.c1, s.u.c2].forEach((q, i) => q.value.copy(s.c[i])); s.u.sg.value = s.sg; s.u.ov.value = s.ov; S.fog.color.copy(s.f); S.fog.density = s.d; M.ENV.uAm.value.copy(s.am); S.environmentIntensity = s.ei; for (const [q, q0] of s.hl || []) q.copy(q0); this.sv = null; },
  // 發光的圓點（車燈、煙火倒影用）
  glow(col, s, flat) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.6)'); r.addColorStop(.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); const o = { map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }, m = flat ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(o)) : new THREE.Sprite(new THREE.SpriteMaterial(o)); if (flat) m.rotation.x = -PI / 2; m.material.color.setRGB(...col); m.scale.setScalar(s); return this.add(m); },
  // 抓住東西：手腕到 w，手肘往下外側
  hold(f, s, w, fw, up = V(0, 1, 0)) { const sd = s === 'l' ? 1 : -1, r = fw.clone().cross(V(0, 1, 0)).multiplyScalar(-sd); f.rig.arm(s, w, up, r, r.clone().addScaledVector(V(0, 1, 0), -.8)); f.rig.curl(s, 1); },
  once(k) { const O = this.ons ||= {}; if (O[k]) return false; return O[k] = true; },
  mist(x, y, z, r, n = 1, s = 3, a = .08, c = FOG) { for (let i = 0; i < n; i++) this.C.puff(V(x + rnd(-r, r), y + rnd(0, 1.2), z + rnd(-r, r)), 1, c, { v: .25, l: 2.6, s, a, gr: 1, g: -.02 }); },
  thud(p, v = .5) { this.C.sfx.noise(.12, v, 210, 'lowpass', .8, p, 10, 0, 90); this.C.sfx.play('i_metal', v * .4, p, 9, .5); },
  honk(p, f = 415, n = 2) { for (let i = 0; i < n; i++) { this.C.sfx.tone(f, .16 + i * .14, .12, 'square', p, .01, 0, i * .24); this.C.sfx.tone(f * 1.26, .16 + i * .14, .08, 'square', p, .01, 0, i * .24); } },
  dropProps() { for (const o of this.props || []) { o.removeFromParent(); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); } this.props = []; for (const g of this.sits || []) { g.removeFromParent(); g.rig.dispose(); } this.sits = []; },
};
