// 撤離動畫的專屬演法（2026-12-31，使用者：「不要每個都一樣」）：每個撤離點自己的橋段、鏡頭和收尾。ride.js 的 ROUTES 寫 act:'名字' 就會用
// 只管畫面，不碰獎勵和存檔。新的橋段：在 ACTS 加一個 { len, init(A), tick(A, t, dt) }，自己擺車、人和鏡頭；出錯會自動退回 escape.js 的通用版
import * as THREE from 'three';
import * as M from './map.js';
import { Foe } from './ai.js';
import { FOE } from './data.js';
import { Escape, SPOT } from './escape.js';
import { tools } from './actkit.js'; import { HARBOR, AIRPORT } from './acts_a.js'; import { VALLEY, OLDTOWN } from './acts_b.js'; import { RESORT, SNOW } from './acts_c.js'; import { SHIDA } from './acts_d.js'; import { ROPE } from './acts_rope.js'; import { DAM } from './acts_dam.js'; import { GIANT } from './acts_giant.js'; import { STORM } from './acts_storm.js'; import { SCORE, score, soft } from './acts_snd.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), now = () => performance.now() / 1000;
const water = () => M.cur.env.water?.y ?? -99, UP = V(0, 1, 0);
const WET = [.85, .92, .95];
// 激流的紋理：長條的水絲和泡沫，貼在水牆和水柱上往前流
export function foamTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#7d8a8c'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 1500; i++) { const X = rnd(0, 256), Y = rnd(0, 512), l = rnd(20, 130), w = rnd(.6, 4), g = Math.random() < .55 ? 255 : 40; x.fillStyle = `rgba(${g},${g + (g ? 0 : 8)},${g},${rnd(.05, .3)})`; for (const dy of [0, -512]) { x.beginPath(); x.ellipse(X, Y + dy, w, l / 2, rnd(-.12, .12), 0, 7); x.fill(); } } for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${rnd(.1, .55)})`; x.beginPath(); x.arc(rnd(0, 256), rnd(0, 512), rnd(.5, 3.2), 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const uvs = (g, nu, nv, ku, kv) => { const U = new Float32Array((nu + 1) * (nv + 1) * 2); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) U.set([j / nv * kv, i / nu * ku], (i * (nv + 1) + j) * 2); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); };

export class Act extends Escape {
  constructor(v, names, at, C, tun) { super(v, names, at, C, tun, M.cur.id && v.cfg.act); this.act = ACTS[v.cfg.act]; const S0 = C.sfx; if (SCORE[v.cfg.act]) this.C = C = { ...C, sfx: soft(this, S0) }; this.sndX = S0; this.names = names; this.len = this.act.len; this.t = 0; this.slo = 1; this.mesh = []; this.pin = []; this.shot = -1; try { this.act.init(this); this.hid = [...this.mesh, ...(this.props || [])].filter((o) => o.visible); for (const o of this.hid) o.visible = false; } catch (e) { this.remove(); throw e; } } // 道具等演動畫才出現
  // Escape 的建構子會呼叫：這裡不用算逃跑路線，只決定每個人掛在哪裡
  prep(at, n) {
    this.tj = -9; this.t0 = 0; this.K = []; this.go = null; const L = []; for (const s of SPOT[this.v.k] || []) for (const sd of s.p === 'sit' || s.one ? [1] : [1, -1]) L.push([s, sd]); L.sort((a, b) => 0); const o = this.v.o.position;
    for (let i = 0; i < Math.min(n, L.length); i++) { const [s, sd] = L[i]; this.R.push({ f: V(s.f[0], s.f[1], s.f[2] * sd), h: s.h ? V(s.h[0], s.h[1], s.h[2] * sd) : null, p: s.p, side: sd, tj: -9, on: 1, jp: 1, S: o.clone(), J: o.clone(), dir: V(1, 0, 0), yaw: 0, L: 0, sp_: 0 }); }
  }
  // 人的姿勢在車身擺正時算一次，之後黏在車上，車怎麼翻怎麼轉都跟著
  stick() { const o = this.v.o, p = o.position.clone(), q = o.rotation.clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.updateMatrixWorld(true); this.t = 0; this.R.forEach((r, i) => { r.from = V(); for (let k = 0; k < 6; k++) this.man(r, i, .05); o.attach(r.rig.o); r.rig.o.visible = true; this.pin.push(r.rig.o); }); o.position.copy(p); o.rotation.copy(q); o.updateMatrixWorld(true); }
  begin() { this.t = 0; for (const o of this.hid || []) o.visible = true; }
  // 直接擺載具：a 車頭方向、pi 抬頭、ro 側傾（往右為正）
  pose(p, a, pi, ro, dt) { const v = this.v, o = v.o, d = o.position.distanceTo(p); this.dv = p.clone().sub(o.position); if (this.dv.length() > 2) this.dv.set(0, 0, 0); o.position.copy(p); o.rotation.set(ro, a, pi, 'YZX'); o.updateMatrixWorld(true); v.a = a; v.v = dt ? d / dt : 0; for (const [r, ax, w] of v.spin || []) r.rotation[ax === 'x' ? 'x' : 'y'] += w * dt; v.snd?.tick(p, Math.min(v.v, 14), 'out', this.sndOK ? .35 : 1); }
  cam(p, look, fov, roll = 0) { const c = this.C.cam, T = now(), k = this.shk; c.up.set(0, 1, 0); c.position.copy(p); if (k > .01) c.position.add(V(Math.sin(T * 47) * .07 * k, Math.sin(T * 53 + 1) * .07 * k, Math.sin(T * 41 + 2) * .05 * k)); c.lookAt(look); if (roll) c.rotateZ(roll); if (Math.abs(c.fov - fov) > .05) { c.fov = fov; c.updateProjectionMatrix(); } }
  // 換鏡頭的那一格回傳 true
  cutTo(n) { if (this.shot === n) return false; this.shot = n; return true; }
  gang(L) { const kinds = { harbor: ['guard', 'scav'], airport: ['guard', 'rival'], valley: ['rival', 'guard'], resort: ['guard', 'rival'], snow: ['rival', 'guard'] }[M.cur.id] || ['rival', 'scav']; L.forEach(([x, z], i) => { const y = M.floorAt(x, z, M.T(x, z) + 1.2, .2, .5), type = kinds[i % 2], sk = FOE[type].sk, f = new Foe(this.C.G, type, { zone: 0, stay: 1 }, this.C.chars[sk[i % sk.length]], [x, y, z], { net: 1, id: -9 - i, gid: ['k4', 'bee', 'k4'][i % 3] }); f.nx = .1 + i * .2; f.nb = 0; this.foes.push(f); }); }
  // 敵人邊追邊開槍，子彈打在車身和旁邊
  hunt(dt, run = 4.4) {
    const v = this.v, C = this.C; this.foes.forEach((f, i) => { const t = v.o.position, dx = t.x - f.p.x, dz = t.z - f.p.z, d = Math.hypot(dx, dz); f.yaw = Math.atan2(dx, dz); if (d > 7) { const x = f.p.x + dx / d * run * dt, z = f.p.z + dz / d * run * dt, y = M.floorAt(x, z, f.p.y + .5, .2, .5); if (Math.abs(y - f.p.y) < .5) f.p.set(x, y, z); } f.np = 0; f.show(dt, 1, 10, t, d); if ((f.nx -= dt) > 0) return; if (f.nb <= 0) f.nb = 2 + (Math.random() * 3 | 0); f.nx = --f.nb > 0 ? .1 : rnd(.3, .6); f.kick = 1; const mz = f.gun.o.localToWorld(V(...f.gun.s.muz)), hit = Math.random() < .55, to = v.o.localToWorld(V(rnd(-.45, .45) * v.len, v.h * rnd(.25, .8), hit ? 0 : rnd(1.4, 2.6) * (Math.random() < .5 ? -1 : 1))); C.sfx.shot(f.gs.k, f.p); C.flash(mz); C.tracer(mz, hit ? to : to.clone().addScaledVector(to.clone().sub(mz).normalize(), 20)); if (hit) { C.puff(to, 5, [4, 2.6, .9], { v: 2.4, l: .28, s: .045, a: 1, g: 5, gr: 0 }); C.sfx.play('i_metal', .3, to, 9, rnd(.85, 1.2)); this.shk = Math.max(this.shk, .25); } });
  }
  add(o) { this.C.scene.add(o); this.mesh.push(o); return o; }
  step(dt) { this.t += dt; this.shk = Math.max(0, this.shk - dt * 1.5); this.act.tick(this, this.t, dt); score(this, this.sndX); return this.t >= this.len; }
  get slow() { return this.slo; }
  remove() { if (this.sndD) this.sndX.hush(); for (const o of this.pin || []) o.removeFromParent(); for (const m of this.mesh || []) { m.removeFromParent(); m.traverse((q) => { q.geometry?.dispose(); q.material?.map?.dispose(); q.material?.dispose?.(); }); } this.mesh = []; this.untint(); this.dropProps(); super.remove(); }
}
Object.assign(Act.prototype, tools);

const ACTS = {
  ...HARBOR, ...AIRPORT, ...VALLEY, ...OLDTOWN, ...RESORT, ...SNOW, ...SHIDA, ...ROPE, ...DAM, ...GIANT, ...STORM,
  // ---------- 度假村水上飛機：沒有敵人、沒有爆炸。貼著海面衝過鏡頭 → 掛在浮筒上飛 → 貼著燈塔翻身掠過 ----------
  seaplane: { len: 6.7,
    init(A) { A.stick(); A.z0 = -36; },
    tick(A, t, dt) {
      const { C, v } = A, W = water(), T = now(), spray = (n, s) => { for (const sd of [-1, 1]) C.puff(v.o.localToWorld(V(rnd(-2.6, .6), .15, sd * rnd(1.4, 1.9))), n, WET, { v: 2.6, l: .75, s, a: .75, g: 5, gr: 1.5 }); };
      if (t >= 2.05) t += .45; else { // 一：鏡頭貼著水面，飛機迎面衝來，從頭頂飛過
        const s = 15 * t + 8.6 * t * t, z = A.z0 - s, u = clamp((t - 1.25) / .8, 0, 1), y = W - .12 + Math.sin(T * 9) * .05 * (1 - u) + u * u * 5.2; A.pose(V(119.4 + Math.sin(t * 2) * .25, y, z), PI / 2, .05 + .15 * sm(u * 1.4), Math.sin(T * 5) * .025, dt); if (u < .4) spray(4, .75); const c = V(121.2, W + .5, -93.5), l = v.o.position.clone().add(V(0, 1.4, 0)); if (z < c.z + 5) l.lerp(c.clone().add(V(-1.2, 6, -9)), .25); if (A.cutTo(0)) A.look = l.clone(); A.look.lerp(l, 1 - Math.exp(-14 * dt)); A.cam(c, A.look, mix(17, 76, sm((t - .95) / .95))); const d = Math.abs(z - c.z); if (d < 9) { A.shk = Math.max(A.shk, 1.1 * (1 - d / 9)); if (!A.wh) { A.wh = 1; C.sfx.noise(1.3, .5, 900, 'bandpass', .5, c, 20, 0, 260); } C.puff(c.clone().add(V(rnd(-1.5, .5), .2, rnd(-2, 1))), 2, WET, { v: 2.6, l: .5, s: .16, a: .6, g: 5 }); } return;
      }
      if (t < 4.5) { // 二：貼著機身飛，人掛在浮筒支架上，腳下是海，島越來越遠
        const q = t - 2.5, a = PI / 2 - q * .16, p = V(120 + q * q * 2.2, W + 5 + q * 4.2, -104 - q * 27), ro = .1 + Math.sin(q * 1.6) * .3; A.pose(p, a, .13 + Math.sin(T * 1.9) * .015, ro, dt); const me = A.R[0], o = v.o; A.cutTo(1); const c = o.localToWorld(V(mix(3.4, 1.7, sm(q / 2)), mix(.9, 1.7, sm(q / 2)), (me?.side || 1) * mix(4.6, 3.7, sm(q / 2)))); c.y += Math.sin(T * 3.1) * .03; A.shk = Math.max(A.shk, .22); A.cam(c, o.localToWorld(V(.25, 1.35, (me?.side || 1) * 1.1)), 56, -ro * .35); if (Math.random() < .35) C.puff(o.localToWorld(V(4, rnd(-.5, 3), rnd(2, 5))), 1, [1, 1, 1], { v: .2, l: .5, s: .5, a: .12, gr: 2 }); return;
      }
      // 三：站在燈塔上看，飛機壓著機翼從旁邊掠過、往太陽的方向飛走
      const q = t - 4.5, b = -1.25 + q * 1.0, R = mix(13.5, 27, sm((q - 1.1) / 1.5)), cx = 88, cz = 40, up = clamp((q - 1.2) / 1.4, 0, 1), p = V(cx + Math.cos(b) * R, 24.6 + Math.sin(q * 1.3) * .8 + up * up * 9, cz + Math.sin(b) * R), n = b + .02, h = V(Math.cos(n) * R - Math.cos(b) * R, 0, Math.sin(n) * R - Math.sin(b) * R); const a = Math.atan2(-h.z, h.x), near = 1 - sm(Math.abs(q - 1.05) / 1.3); if (A.cutTo(2)) A.look = p.clone(); A.pose(p, a, .06 + up * .2, -.2 - near * .42, dt); A.look.lerp(p, 1 - Math.exp(-11 * dt)); A.cam(V(91.6, 25.1, 41.2), A.look, mix(58, 44, up)); if (q > .55 && !A.w2) { A.w2 = 1; C.sfx.noise(1.5, .55, 700, 'bandpass', .5, p, 24, 0, 220, .3); } A.shk = Math.max(A.shk, near * .4);
    } },

  // ---------- 霧嶺洩水道：沒有人追。安靜漂著 → 水從船底湧起、把船托上浪頭 → 乘著浪從水壩飛出去 → 落進河裡滑走 ----------
  flood: { len: 7.3,
    init(A) {
      const v = A.v, T = v.T; A.R.splice(2); A.stick(); for (const o of A.pin) o.rotation.y += PI; /* 坐著看前面，不是往後看 */
      // 大水：一面會往前撲的水牆，後面拖著一大片高起來的水
      const nz = 20, ns = 26, g = new THREE.BufferGeometry(), P = new Float32Array((nz + 1) * (ns + 1) * 3), Cc = new Float32Array(P.length), ix = []; for (let i = 0; i < ns; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j; ix.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setIndex(ix); uvs(g, ns, nz, 3.2, 2); A.tex = foamTex(); A.wave = A.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: A.tex, vertexColors: true, side: THREE.DoubleSide }))); A.wave.frustumCulled = false; A.wave.visible = false;
      A.roll = (t) => { const prof = [[-1.5, .02], [-1.15, .3], [-.85, .75], [-.72, 1.25], [-.8, 1.75], [-1.02, 2.15], [-1.0, 2.42], [-.6, 2.5], [0, 2.38], [1, 2.2]]; for (let i = 0; i <= ns; i++) { const k = i / ns * 13, f = Math.floor(Math.min(8.99, k)), u = Math.min(9, k) - f, x0 = k > 9 ? 1 + (k - 9) * 4.5 : mix(prof[f][0], prof[f + 1][0], u), y0 = k > 9 ? 2.2 - (k - 9) * .06 : mix(prof[f][1], prof[f + 1][1], u); for (let j = 0; j <= nz; j++) { const z = (j / nz - .5) * 5.2, o = (i * (nz + 1) + j) * 3, n = Math.sin(z * 3.1 + t * 9 + i * .7) * .8 + Math.sin(z * 7.3 - t * 13 + i * 1.9) * .3 + Math.sin(z * 1.3 + t * 5) * .6, w = Math.min(1, y0 / .6); P[o] = x0 + n * .2 * w; P[o + 1] = Math.min(y0 + n * .13 * w, 1 + Math.sqrt(Math.max(.1, 6.8 - z * z)) - .15); P[o + 2] = z; const foam = clamp((y0 > 1.9 && k < 9 ? .75 : k < 1.3 ? .8 : .12) + n * .28 + (k > 9 ? .1 : 0), 0, 1), dk = clamp(1.15 - Math.max(0, k - 9) * .3, .15, 1); Cc[o] = mix(.13, .95, foam) * dk; Cc[o + 1] = mix(.17, .98, foam) * dk; Cc[o + 2] = mix(.16, .96, foam) * dk; } } A.tex.offset.y = t * 1.7; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
      // 水壩牆上的洩水孔和噴出來的水柱
      const X = 13.2, Y = 7.4, Z = -95.3; A.out = V(X, Y, Z); const hole = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(2.35, .28, 10, 36), new THREE.MeshStandardMaterial({ color: 0x4b5356, roughness: .6, metalness: .4 })), blk = new THREE.Mesh(new THREE.CircleGeometry(2.35, 36), new THREE.MeshBasicMaterial({ color: 0x040707 })); blk.position.z = -.05; hole.add(ring, blk); hole.position.set(X, Y, Z + .35); hole.visible = false; A.hole = A.add(hole);
      A.fl = (q) => { const k = clamp(q / 1.25, 0, 1); return V(mix(X, 10.4, k), Y + .2 - 5.7 * q * q, Z + 13.4 * q); }; // 掉下去的弧線，1.25 秒後碰到水
      const nu = 34, nr = 18, jg = new THREE.BufferGeometry(), JP = new Float32Array((nu + 1) * (nr + 1) * 3), JC = new Float32Array(JP.length), ji = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j; ji.push(a, a + nr + 1, a + 1, a + 1, a + nr + 1, a + nr + 2); } jg.setAttribute('position', new THREE.BufferAttribute(JP, 3)); jg.setAttribute('color', new THREE.BufferAttribute(JC, 3)); jg.setIndex(ji); uvs(jg, nu, nr, 1.6, 3); A.jet = A.add(new THREE.Mesh(jg, new THREE.MeshBasicMaterial({ map: A.tex, vertexColors: true, side: THREE.DoubleSide }))); A.jet.frustumCulled = false; A.jet.visible = false;
      A.pour = (t, tip) => { for (let i = 0; i <= nu; i++) { const q = i / nu * Math.min(tip, 1.3), p = A.fl(q), r = 1.75 + q * .7; for (let j = 0; j <= nr; j++) { const a = j / nr * 2 * PI, o = (i * (nr + 1) + j) * 3, n = Math.sin(a * 3 + q * 7 - t * 17) * .5 + Math.sin(a * 7 - q * 15 + t * 23) * .35 + Math.sin(q * 26 - t * 40 + a) * .3, R = r * (1 + n * .13); P2.set(Math.cos(a) * R, Math.sin(a) * R * .8 - .7, 0); JP[o] = p.x + P2.x; JP[o + 1] = p.y + P2.y; JP[o + 2] = p.z + n * .3; const f = clamp(.62 + n * .45 + q * .2 + Math.sin(a) * .3 - .12, .05, 1); JC[o] = mix(.3, 1.25, f); JC[o + 1] = mix(.4, 1.32, f); JC[o + 2] = mix(.42, 1.34, f); } } A.tex.offset.y = -t * 2.6; jg.attributes.position.needsUpdate = jg.attributes.color.needsUpdate = true; }; const P2 = V();
      T.o.visible = v.o.visible = false;
    },
    tick(A, t, dt) {
      const { C, v } = A, T = v.T, W = water(), Tn = now(), TB = 3.45;
      if (t < TB) {
        T.o.visible = v.o.visible = true; const TW = 1.75, w = Math.max(0, t - TW), d = t * 1.5 + (w > 0 ? 3.2 * w * w + 2.2 * w : 0), x = T.x + .6 - d, rel = mix(10, -2.7, sm(w / .75)), up = sm((2.6 - rel) / 3.6), wv = x + rel; A.wave.visible = w > 0; A.wave.scale.y = .62; A.wave.position.set(wv, T.Y - .05, T.z); if (w > 0) A.roll(t);
        const tip = Math.sin(clamp((3.4 - rel) / 5, 0, 1) * PI); A.pose(V(x, T.Y - .3 + up * 1.22 + Math.sin(Tn * (w ? 6 : 1.7)) * (w ? .06 : .025), T.z + Math.sin(t * 1.3) * .14), PI + Math.sin(t * 1.1) * .05, -tip * .2 + up * .05, Math.sin(Tn * (w ? 4 : 1.2)) * (w ? .05 : .02), dt);
        C.light(V(x - 2.6, T.Y + 2.75, T.z - .5), 46, 0xffd9a8); if (Math.random() < .3) C.puff(V(x - rnd(1, 7), T.Y + rnd(.1, .5), T.z + rnd(-2, 2)), 1, [.5, .55, .56], { v: .1, l: 1.6, s: .6, a: .1, gr: 1.4, g: -.05 }); // 水面薄霧
        if (!A.s0) { A.s0 = 1; for (const [a, f] of [[.25, 1900], [.8, 2300], [1.35, 1750]]) C.sfx.tone(f, .16, .07, 'sine', V(x - 3, T.Y, T.z), .003, f * .6, a); } // 滴水聲
        if (t > TW - .75 && !A.s1) { A.s1 = 1; C.sfx.noise(3.2, 1.1, 150, 'lowpass', .8, V(x, T.Y, T.z), 30, 0, 900, 1.2); } A.shk = Math.max(A.shk, w > 0 ? .22 + up * .25 : t > TW - .6 ? .12 : 0);
        if (w > 0) { for (let i = 0; i < 4; i++) C.puff(V(wv - rnd(.7, 1.6), T.Y + rnd(.7, 1.5), T.z + rnd(-2.4, 2.4)), 1, [.62, .67, .66], { v: 1.6, l: .5, s: rnd(.1, .4), a: .42, g: 6, gr: 1.5, n: V(-1.4, .3, 0) }); for (const sd of [-1, 1]) C.puff(V(x + .5, T.Y + 1.35, T.z + sd * 1.25), 1, [.62, .67, .66], { v: 1.1, l: .45, s: .2, a: .5, g: 5 }); }
        if (t < TW + .3) { A.cutTo(0); const k = t / (TW + .3); A.cam(V(T.x - 6.9 - k * 1.6, T.Y + mix(1.95, 1.7, k), T.z - 1.35), V(x, T.Y + .75, T.z), mix(36, 42, k)); } // 一：安靜的隧道，小船慢慢漂過來
        else { A.cutTo(1); const k = (t - TW - .3) / (TB - TW - .3); A.cam(V(x - mix(7.6, 5.6, k), T.Y + mix(2.5, 2.85, k), T.z + mix(1.1, -.4, sm(k))), V(x, T.Y + mix(1.25, 1.6, k), T.z), mix(48, 58, k), Math.sin(t * 3) * .02); } return; // 二：船在浪頭上，整個被托著往前衝
      }
      const q = t - TB; if (A.cutTo(2)) { T.o.visible = false; A.wave.visible = false; A.hole.visible = A.jet.visible = true; A.look = A.out.clone(); A.last = 1; C.sfx.explode(A.out); C.sfx.noise(3, .7, 900, 'lowpass', .5, A.out, 40, 0, 500); for (let i = 0; i < 40; i++) C.puff(A.out.clone().add(V(rnd(-1.4, 1.4), rnd(-1.2, 1.2), rnd(.3, 2))), 1, WET, { v: 4, l: .9, s: .8, a: .75, g: 4, gr: 1.6, n: V(0, 0, 1.6) }); A.shk = .8; }
      // 三：從水壩噴出來、慢動作飛過半空、砸進河裡、衝過鏡頭
      const f = q - .22, land = 1.25; A.slo = f > .12 && f < land - .06 ? .5 : 1; A.pour(t, Math.max(.05, q * 1.15)); const tip = A.fl(Math.min(1.25, q * 1.15)); for (let i = 0; i < 3; i++) { const u = rnd(0, Math.min(1.25, q * 1.15)); C.puff(A.fl(u).add(V(rnd(-1.5, 1.5), rnd(-1.2, .8), 0)), 1, WET, { v: 1.8, l: .7, s: .5, a: .5, g: 5, gr: 1.5 }); } if (q > 1.05) C.puff(tip.clone().setY(W + .3).add(V(rnd(-2.4, 2.4), 0, rnd(-2, 2))), 2, WET, { v: 2.4, l: .9, s: .8, a: .5, g: 3, gr: 1.8 });
      let p, pi, ro, a = -PI / 2; if (f < 0) { p = A.out.clone().add(V(0, 0, -3)); pi = 0; ro = 0; v.o.visible = false; } else { v.o.visible = true; if (f < land) { p = A.fl(f).add(V(0, mix(-.9, .8, sm(f / .45)), 0)); pi = mix(.06, -.55, sm(f / land)); ro = Math.sin(f * 5.2) * .3; a += Math.sin(f * 3) * .16; } else { const s = f - land, d = s * 13 + s * s * 2; p = V(mix(10.4, 7.2, clamp(d / 18, 0, 1)), W - .1 - Math.exp(-s * 5) * Math.sin(Math.min(1, s * 7) * PI) * .55 + Math.abs(Math.sin(s * 5)) * .3 * Math.exp(-s * 1.6), A.out.z + 13.4 * land + d); pi = mix(-.55, .12, sm(s / .28)) + Math.sin(s * 9) * .06 * Math.exp(-s * 2); ro = Math.sin(s * 7) * .12 * Math.exp(-s * 2); a += .17; if (!A.spl) { A.spl = 1; A.shk = 1.3; C.sfx.noise(1.4, .8, 700, 'lowpass', .5, p, 30, 0, 240); for (let i = 0; i < 60; i++) { const b = rnd(0, 6.28); C.puff(p.clone().add(V(Math.cos(b) * rnd(.6, 2), .1, Math.sin(b) * rnd(.6, 2.6))), 1, WET, { v: 2.2, l: 1.1, s: .65, a: .75, g: 7, gr: 1.4, n: V(Math.cos(b) * .5, 2.1, Math.sin(b) * .5) }); } } for (const sd of [-1, 1]) C.puff(p.clone().add(V(sd * 1.1, .2, rnd(-2, 1.5))), 2, WET, { v: 2, l: .7, s: .36, a: .6, g: 4 }); } }
      A.pose(p, a, pi, ro, dt); const c = V(5.4, W + 1.15, -61.5), lk = f < 0 ? A.out.clone() : p.clone().add(V(0, .5, 0)); A.look.lerp(lk, 1 - Math.exp(-10 * dt)); A.cam(c, A.look, f < land ? mix(40, 34, sm(q / 1.4)) : mix(34, 66, sm((f - land) / 1.05)));
    } },

  // ---------- 老街計程車：沒有敵人、不逃跑。你站著不動，車衝進來甩尾繞你一圈半，停在旁邊，慢慢走上車離開 ----------
  drift: { len: 7.2,
    init(A) {
      const v = A.v; for (const r of A.R) { r.rig.o.removeFromParent(); r.rig.dispose(); r.rig = null; } A.R = []; v.o.visible = true; const c = A.c = V(34.3, 0, -64); c.y = M.floorAt(c.x, c.z, M.T(c.x, c.z) + 1, .2, .5); A.a = PI / 2; A.p = V(36.6, c.y, -38);
      A.names.slice(0, 4).forEach((n, i) => { const q = [[0, 0], [.55, -.95], [-.6, -.9], [0, -1.5]][i], f = new Foe(A.C.G, 'rival', { zone: 0, stay: 1 }, A.C.chars[n], [c.x + q[0], c.y, c.z + q[1]], { net: 1, id: -20 - i, gid: 'k4' }); f.yaw = f.gd = .12 - i * .1; f.S0 = f.p.clone(); f.np = 0; for (let k = 0; k < 12; k++) f.show(.06, 0, 10, V(), 20); f.rig.o.visible = f.gun.o.visible = false; A.foes.push(f); });
    },
    tick(A, t, dt) {
      const { C, v, c, p } = A, T1 = 1.25, T2 = 4.15, T3 = 5.42, u = clamp((t - T1) / (T2 - T1), 0, 1), old = p.clone(), a0 = A.a, sfx = C.sfx; let ro = 0, pi = 0, slip = 0; A.slo = t > 1.5 && t < 2.7 ? .7 : 1;
      if (t < T1) { const k = t / T1, z = mix(-38, c.z, k * .8 + k * k * .2), w = sm((z + 44) / -20); p.x = mix(36.6, c.x + 4.6, w); p.z = z; A.a = PI / 2 - Math.sin(w * PI) * .16; pi = -.01; }
      else if (t < T3) { // 甩尾一圈半，最後半圈收進來停在人旁邊
        const th = -3 * PI * (1 - (1 - u) ** 1.6), r = mix(4.6, 2.8, sm((u - .7) / .3)), dr = sm(u / .1) * (1 - sm((u - .66) / .28)); p.x = c.x + Math.cos(th) * r; p.z = c.z + Math.sin(th) * r; A.a = PI / 2 - th + dr * .8; ro = dr * .075; slip = dr; const e = t - T2; if (e > 0) ro = -.05 * Math.exp(-e * 4) * Math.cos(e * 13); }
      else { const q = t - T3, s = 2.4 * q * q + 1.9 * q * q * q; p.z = c.z + s; p.x = c.x - 2.8 + sm((s - 1) / 13) * 4.6; A.a = -PI / 2 + Math.sin(sm((s - 1) / 13) * PI) * .32; pi = .035 * Math.exp(-q * 1.5); slip = q < .5 ? .5 : 0; }
      const cs = Math.cos(A.a), sn = -Math.sin(A.a); A.pose(p, A.a, pi + Math.sin(now() * 21) * .003, ro, dt); v.roll_((p.x - old.x) * cs + (p.z - old.z) * sn + slip * 11 * dt, t < .05 ? 0 : A.a - a0, dt);
      if (slip > .1) for (const z of [-.8, .8]) C.puff(v.o.localToWorld(V(-1.35, .15, z)), 1, [.86, .84, .8], { v: .45, l: 2.6, s: .62, a: .4 * slip, g: -.12, gr: 2.4 });
      if (!A.b0) { A.b0 = 1; sfx.tone(415, .16, .12, 'square', p, .01); sfx.tone(415, .3, .12, 'square', p, .01, 0, .24); } // 叭叭
      if (slip > .15 && t < T3 && (A.sq = (A.sq || 0) - dt) <= 0) { A.sq = .1; const f = 1080 + Math.sin(t * 5.3) * 130 + slip * 170; sfx.noise(.62, 3.4 * slip, f, 'bandpass', 11, p, 20, 0, f * .93, .05); sfx.noise(.5, 1.5 * slip, f * 2.02, 'bandpass', 13, p, 20, 0, f * 1.9, .05); sfx.noise(.4, .35 * slip, 420, 'lowpass', .7, p, 20, 0, 260, .04); } // 輪胎尖叫：一直接著發，位置跟著車繞著人轉
      // 人：站著不動 → 車停好才轉身 → 用走的上車
      const D = T2 + .1, near = v.o.localToWorld(V(-.3, 0, -1.3)); A.foes.forEach((f, i) => { const k = clamp((t - D - i * .12) / 1.2, 0, 1), go = V(near.x + .1, c.y, near.z - i * .55); if (t < T3) f.p.lerpVectors(f.S0, go, k); f.yaw = mix(.12 - i * .1, -PI / 2 + .1, sm((t - D + .3) / .55)); f.np = 0; f.show(dt, 0, 10, V(), 20); if (k > 0 && k < 1 && (A.st = (A.st || 0) + dt) > .5) { A.st = 0; sfx.step(f.p, 1.2); } const s = t < T3; f.rig.o.visible = f.gun.o.visible = s; });
      if (t > T3 - .12 && !A.b2) { A.b2 = 1; sfx.noise(.12, .5, 210, 'lowpass', .8, p, 10, 0, 90); sfx.play('i_metal', .2, p, 9, .5); } // 關門
      if (t < 1.5) { A.cutTo(0); const k = sm(t / 1.5), l = V(mix(c.x, p.x, .55), c.y + mix(1.15, .95, k), mix(c.z, p.z, .55)); A.look ||= l.clone(); A.look.lerp(l, 1 - Math.exp(-9 * dt)); A.cam(V(c.x - 1.0, c.y + .62, c.z - 3.1), A.look, mix(36, 58, k)); const d = p.distanceTo(c); if (d < 9) A.shk = Math.max(A.shk, .45); } // 一：站在他背後，車從正面衝過來
      else if (t < 2.75) { A.cutTo(1); const k = (t - 1.5) / 1.25; A.cam(V(c.x + .01, c.y + mix(15, 12.5, k), c.z - 1.6), V(c.x, c.y, c.z), 58, .4 + k * .8); } // 二：正上方，煙繞成一圈，人在圓心
      else if (t < T3) { A.cutTo(2); const k = sm((t - 2.75) / 3); A.cam(V(c.x + mix(1.75, 3.1, k), c.y + mix(1.2, 1.05, k), c.z + mix(1.25, 1.7, k)), V(c.x - mix(0, 1.2, k), c.y + mix(1.42, 1.0, k), c.z), mix(50, 54, k)); } // 三：對著臉，車在背後甩過去、停進畫面，他轉身走上車
      else { if (A.cutTo(3)) { A.last = 1; for (let i = 0; i < 46; i++) { const b = i / 46 * 2 * PI, r = 4.6 + rnd(-.5, .5); C.puff(V(c.x + Math.cos(b) * r, c.y + rnd(.2, .8), c.z + Math.sin(b) * r), 1, [.86, .84, .8], { v: .3, l: 3, s: 1.2, a: .26, g: -.1, gr: 1.6 }); } } const k = sm((t - T3) / 1.7); A.cam(V(c.x + 2.6, c.y + .42, c.z - 6.4), p.clone().add(V(0, mix(.9, 1.5, k), 0)), mix(50, 30, k)); } // 四：煙還沒散，車不急不徐開走
    } },
};
