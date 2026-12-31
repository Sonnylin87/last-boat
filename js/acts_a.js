// 撤離演法：貨櫃港、廢棄機場（每個 { len, init(A), tick(A, t, dt) }；工具在 actkit.js）
import { THREE, M, V, clamp, sm, mix, PI, rnd, now, seg, water, WET, gy, path } from './actkit.js';
const Y1 = V(0, 1, 0);

export const HARBOR = {
  // 南門檢查哨：車開到哨口，哨兵立正敬禮，柵欄慢慢升起，從容開進夕陽
  salute: { len: 7,
    init(A) {
      A.noSeat(); A.X = -19; const X = A.X, z = 66.3; A.g = [A.man0('guard', X + 1.2, z + 3.1, { type: 'guard', yaw: PI, bare: 1 }), A.man0('guard', X + 1.2, z - 3.1, { type: 'guard', yaw: 0, bare: 1 })];
      A.build((k) => { for (const s of [-1, 1]) { k.rb(X, .55, z + s * 4, .55, 1.1, .55, .05, 0xd9a02c, 'gloss'); k.bx(X, 1.14, z + s * 4, .6, .08, .6, 0x2a2f31); k.bx(X + 1.6, .06, z + s * 3.6, 9, .24, .5, 0xb8b4a6); } k.rb(X - .3, 1.3, z + 6.4, 2.4, 2.6, 2.4, .05, 0xe6e2d4, 'paint'); k.bx(X - .3, 2.68, z + 6.4, 3, .16, 3, 0x35566a, 'gloss'); k.bx(X - .3, 1.75, z + 5.18, 1.6, .9, .04, 0x10171b, 'cglass'); k.bx(X + .92, 1.75, z + 6.4, .04, .9, 1.5, 0x10171b, 'cglass'); });
      A.arm = A.build((k) => { for (let i = 0; i < 8; i++) k.bx(0, 0, -.5 - i * .95, .1, .14, .95, i % 2 ? 0xe9ebe6 : 0xc22018, 'gloss'); k.bx(0, 0, .5, .22, .3, .7, 0x3a4042); }); A.arm.position.set(X, 1.05, z + 4);
    },
    tick(A, t, dt) {
      const { C, v } = A, X = A.X, z = 66.3, stop = X + 5.6, x = t < 2 ? mix(6, stop, 1 - (1 - t / 2) ** 2.2) : t < 4 ? stop : stop - 1.0 * (t - 4) ** 2 - 1.1 * (t - 4) * sm((t - 4) / .5), up = sm(seg(t, 3, 4.4)); A.put(v, x, z, PI, dt, { pi: t < 2 ? -.012 * seg(t, 1, 2) : 0 }); A.arm.rotation.x = up * 1.42;
      const sal = seg(t, 2.45, 2.8); A.g.forEach((f, i) => { A.pm(f, f.p, i ? 0 : PI, dt); A.salute(f, sal); }); if (t > 2.4 && A.once('a')) C.sfx.noise(.09, .5, 900, 'bandpass', 1, A.g[0].p, 10, 0, 300); if (t > 3 && A.once('b')) { C.sfx.tone(92, 1.4, .1, 'sawtooth', A.arm.position, .1, 118); A.thud(A.arm.position, .3); }
      if (t < 1.9) { A.cutTo(0); A.cam(V(X - 1.2, .75, z - 1.9), A.trk(V(mix(x, X + 1, .35), 1.05, z + .5), 8, dt), mix(34, 44, sm(t / 1.9))); }
      else if (t < 3.35) { A.cutTo(1); const k = sm(seg(t, 1.9, 3.35)); A.cam(V(X + 3.6 - k * .4, 1.52, z + 5.0), V(X + 1.0 + k * .25, 1.5, z + 2), 42); }
      else if (t < 4.9) { A.cutTo(2); const k = seg(t, 3.35, 4.9); A.cam(V(X - 5.5, .4, z + 1.7), V(X + 2, 1.7 + k * .5, z - .2), 52, -.03); }
      else { if (A.cutTo(3)) A.last = 1; const k = sm(seg(t, 4.9, 7)); A.cam(V(X + 10.5, mix(1.5, 4.2, k), z + 1.5), V(mix(X - 1, X - 12, k), mix(1.5, 1.8, k), z), mix(50, 40, k)); }
    } },

  // 接駁小船：貼著停泊的大船出港，外海一艘更大的貨輪從旁邊滑過去，抬頭看不到頂
  giant: { len: 7.4,
    init(A) {
      A.stick(); A.forward(); const W = water(), rc = (i) => [0x9a3b26, 0x2f5f82, 0x3f7a52, 0xc48a2a, 0xb8b4a6, 0x7a2f3a][(i * 7 + (i >> 2) * 3) % 6];
      A.ship = A.build((k) => { const L = 62, H = 11, xs = [-L, -L + 3, 20, 34, 44, 52, 58, L], w = (x) => x < 20 ? 9.5 : 9.5 * Math.sqrt(Math.max(0, 1 - ((x - 20) / 42.5) ** 2.6)) + .1, fl = (x) => x > 40 ? (x - 40) / 22 * 2.6 : 0; k.loft(xs, (x) => [[H + fl(x), -w(x) - fl(x) * .3], [2.2, -w(x)], [-2.5, -w(x) * .9], [-2.5, w(x) * .9], [2.2, w(x)], [H + fl(x), w(x) + fl(x) * .3]], 'paint', 0x2c4658, { flat: 1, cap: 1 }); k.loft([L - .6, L, L + 1.6], (x) => { const e = x > L + 1 ? .12 : 1; return [[H + 2.6, -2.45 * e], [2.2, -1.75 * e, x > L + 1 ? -.9 : 0], [-2.5, -1.6 * e, x > L + 1 ? -1.4 : 0], [-2.5, 1.6 * e, x > L + 1 ? -1.4 : 0], [2.2, 1.75 * e, x > L + 1 ? -.9 : 0], [H + 2.6, 2.45 * e]]; }, 'paint', 0x2c4658, { flat: 1 }); k.bx(20, H - 2.2, 9.62, 26, 1.5, .06, 0xe8e6dc); for (const s of [-1, 1]) k.loft(xs, (x) => [[2.2, s * (w(x) + .04)], [-2.5, s * (w(x) * .9 + .04)]], 'paint', 0x8a2a1e, { flat: 1 }); k.loft(xs, (x) => [[H + fl(x) - .3, -w(x)], [H + fl(x) - .3, w(x)]], 'paint', 0x6a6f70);
        let n = 0; for (let i = 0; i < 11; i++) for (let j = -3; j <= 3; j++) { const h = 3 + (i * 5 + j * 3 + 21) % 3; for (let q = 0; q < h; q++) if (Math.abs(j) === 3 || q === h - 1 || i === 10) k.bx(-34 + i * 6.6, H + 1.4 + q * 2.6, j * 2.55, 6.1, 2.5, 2.4, rc(n++), 'paint'); }
        k.bx(-49, H + 8, 0, 9, 16, 17, 0xe8e6dc, 'gloss'); for (let q = 0; q < 5; q++) k.bx(-44.4, H + 3 + q * 2.8, 0, .1, 1.1, 15, 0x10171b, 'cglass'); k.bx(-47, H + 17, 0, 5, 2.6, 21, 0xe8e6dc, 'gloss'); k.bx(-44.4, H + 17.3, 0, .1, 1.3, 20, 0x10171b, 'cglass'); k.rod([-54, H + 14, 0], [-54, H + 22, 0], 2, 0xb03a22, 'gloss', 20); for (let q = 0; q < 10; q++) k.bx(-L + 14 + q * 10, H + .7, 9.4, .08, 1.2, .08, 0xe8e6dc); });
      A.ship.visible = false; A.r1 = path([[-4, -58.6], [-22, -59.4], [-45, -60.5]]);
    },
    tick(A, t, dt) {
      const { C, v } = A, W = water(), S = A.ship; S.visible = t > 2.1; const T1 = 2.3;
      if (t < T1) { const q = A.r1.at(1.2 * t + 1.9 * t * t); A.float(q.p.x, q.p.z, q.a, dt, { pi: .02 * t }); A.wake(1, .3, .35); A.cutTo(0); const c = V(v.o.position.x - mix(5.6, 4.6, t / T1), W + mix(.75, .55, t / T1), q.p.z + 1.9); A.cam(c, V(q.p.x + 3.5, W + mix(2.2, 4.8, sm(t / T1)), q.p.z - 3.2), 68, .05); return; } // 一：從船頭回頭看，停泊的大船像一面牆
      const q = t - T1, x = -62 - q * 7.5, z = -72 + Math.sin(q * .9) * .5; A.float(x, z, PI + Math.sin(q * 1.3) * .05, dt, { pi: .05, w: .1 }); A.wake(2, .4, .4); const sx = -150 + q * 15; S.position.set(sx, W, -87); S.rotation.set(0, 0, 0); if (A.once('h')) for (const [f, a] of [[74, .16], [111, .1], [148, .06]]) C.sfx.tone(f, 2.6, a, 'sawtooth', V(x - 10, 12, -85), .25, f * .985, .15);
      A.mist(sx + 40, W + 3, -80, 26, 1, 7, .16); A.mist(x - 16, W + .6, z, 14, 1, 4, .1); for (let i = 0; i < 3; i++) C.puff(V(sx + 62 - rnd(0, 26), W + .2, -87 + 9.6), 1, WET, { v: 1.6, l: 1.3, s: 1.1, a: .4, g: 1.4, gr: 1.6 });
      if (t < 5.1) { A.cutTo(1); const k = seg(t, T1, 5.1); A.cam(V(x + 7.6, W + 1.55, z + 2.7), V(x - 9, W + mix(2, 8.5, sm(k)), z - mix(2, 8, sm(k))), mix(62, 74, k), mix(0, .07, k)); } // 二：小船後面看，巨大的船頭壓過來、從旁邊滑過去
      else { if (A.cutTo(2)) A.last = 1; const k = sm(seg(t, 5.1, 7.4)); A.cam(V(x + mix(10, 20, k), W + mix(12, 40, k), z + mix(8, 7, k)), V(x - mix(8, 3, k), W, z - mix(5, 9, k)), 60); } // 三：拉高，小小一艘在大船旁邊
    } },

  // 退潮排水口：隧道盡頭一個亮點越來越大，漂出去是滿滿的海和海鷗
  daylight: { len: 7.4,
    init(A) {
      A.R.splice(2); A.stick(); A.forward(); const T = A.v.T; const g = (r, o) => { const m = A.add(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false }))); m.material.color.setRGB(2.4, 2.2, 1.8); m.rotation.y = PI / 2; return m; }; A.sunD = [g(2.6, 1), g(4.4, .25)]; A.Xe = T.x - 31;
      A.gull = Array.from({ length: 34 }, (_, i) => { const o = new THREE.Group(), w = [-1, 1].map((s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([.14, 0, 0, -.14, 0, 0, .05, 0, s * .42, .05, 0, s * .42, -.14, 0, 0, -.2, 0, s * .5, .05, 0, s * .42, -.2, 0, s * .5, -.12, -.04, s * .92], 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf4f4f0, side: THREE.DoubleSide })); o.add(m); return m; }), b = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); b.scale.set(2.6, .9, .9); o.add(b); o.w = w; o.r = [rnd(-1, 1), rnd(0, 1), rnd(-1, 1), rnd(0, 6), rnd(.8, 1.3)]; o.visible = false; A.add(o); return o; });
    },
    tick(A, t, dt) {
      const { C, v } = A, T = v.T, W = water(), T1 = 3.6;
      if (t < T1) { const d = t * 2.6 + t * t * .75, x = T.x + .6 - d, k = t / T1; T.o.visible = v.o.visible = true; A.pose(V(x, T.Y - .3 + Math.sin(now() * 1.7) * .025, T.z + Math.sin(t) * .1), PI + Math.sin(t * .9) * .05, 0, Math.sin(now() * 1.2) * .02, dt); A.sunD.forEach((m, i) => { m.position.set(A.Xe + i * .1, T.Y + 1.2, T.z); m.scale.setScalar(mix(.55, 1, k) * (i ? 1 + Math.sin(t * 5) * .03 : 1)); }); C.light(V(Math.max(A.Xe + 2, x - mix(16, 5, k)), T.Y + 1.7, T.z), mix(40, 190, k * k), 0xfff0d0); if (A.once('d')) for (const [a, f] of [[.4, 2000], [1.2, 1750], [2.1, 2300]]) C.sfx.tone(f, .16, .07, 'sine', V(x - 3, T.Y, T.z), .003, f * .6, a); if (t > 1.6 && A.once('g')) for (let i = 0; i < 5; i++) C.sfx.tone(1500 + i * 60, .22, .05, 'triangle', V(x - 9, T.Y, T.z), .03, 1050, .5 + i * .37);
        A.cutTo(0); A.cam(V(x + mix(4.6, 3.6, k), T.Y + mix(1.7, 1.45, k), T.z + mix(.9, .2, k)), V(x - 8, T.Y + 1.15, T.z), mix(58, 40, sm(k))); if (k > .93) C.puff(V(x - 1, T.Y + 1.4, T.z), 3, [3, 2.9, 2.6], { v: .4, l: .3, s: 3.5, a: .5 }); return; } // 一：只有盡頭的光，人是剪影
      const q = t - T1; if (A.cutTo(1)) { A.last = 1; T.o.visible = false; for (const m of A.sunD) m.visible = false; for (let i = 0; i < 9; i++) C.sfx.tone(rnd(1300, 1750), .24, .07, 'triangle', V(-60, 2, -90), .03, rnd(900, 1150), i * .33 + rnd(0, .15)); }
      const x = -72 - q * 2.6, z = -88; A.float(x, z, PI, dt, { w: .08 }); A.wake(1, .25, .25); const u = sm(q / 1.7); for (const g of A.gull) { const [a, b, c, f, s] = g.r, h = Math.max(0, q * s - b * .5); g.visible = true; g.position.set(x - 3 + a * (4 + h * 6) - h * 2.4, W + .35 + h * (2.2 + b * 2.4), z + c * (4 + h * 5)); g.rotation.set(0, PI + a * .5, .15); const fl = Math.sin(now() * (h > 0 ? 13 : 1) + f) * (h > 0 ? .75 : .1) + .15; g.w[0].rotation.x = fl; g.w[1].rotation.x = -fl; g.scale.setScalar(.85); }
      const k = sm(q / 3.8); A.cam(V(x + mix(4.4, 13, k), W + mix(1.5, 9.5, k), z - mix(1.2, 6, k)), V(x - mix(3, 9, k), W + mix(1.9, 3.4, k), z + mix(1.5, 4, k)), mix(66, 56, k)); // 二：一下全亮，整群海鷗飛起來，鏡頭慢慢升高
    } },

  // 黑市司機：三台黑頭車排成一列滑進來，中間那台等你上車，再一起開走
  convoy: { len: 7.6,
    init(A) { A.noSeat(); A.v.o.visible = true; A.ex = [A.car('sedan'), A.car('sedan')]; const X = 73.6; A.team((i) => [X - 5.2 - i * .3, 12.4 - i * .9], { yaw: PI / 2, bare: 1 }); A.N = A.men.length; A.b = [A.man0('guard', X - 1.6, 10.2, { type: 'guard', yaw: -PI / 2, bare: 1 }), A.man0('guard', X - 1.6, 14.4, { type: 'guard', yaw: -PI / 2, bare: 1 })]; },
    tick(A, t, dt) {
      const { C, v } = A, X = 73.6, Z = 12, T1 = 2.5, T3 = 5.3, gap = 6.6; let z = t < T1 ? mix(-26, Z, 1 - (1 - t / T1) ** 2) : Z; if (t > T3) { const q = t - T3; z = Z + 2.6 * q * q + .9 * q ** 3; }
      const br = -.02 * seg(t, 1.6, 2.4) * (1 - seg(t, 2.5, 2.8)) + (t > T3 ? .02 : 0); [A.ex[0], v, A.ex[1]].forEach((c, i) => A.put(c, X, z + (1 - i) * gap, -PI / 2, dt, { pi: br }));
      const W0 = 2.95, near = V(X - 1.35, 0, Z - .3); A.men.slice(0, A.N).forEach((f, i) => { f.S0 ||= f.p.clone(); const k = seg(t, W0 + i * .2, W0 + 1.9 + i * .1), b = V(near.x, f.S0.y, near.z - i * .5); A.stroll(f, f.S0, b, k, PI / 2, dt, t > .1 && t < T3 - .15); }); A.b.forEach((f, i) => { A.pm(f, f.p, -PI / 2 + (i ? .5 : -.5) * sm(seg(t, 3.3, 4)), dt, t > 2.62 && t < T3 - .15); });
      if (t > 2.6 && A.once('d')) A.thud(near, .5); if (t > T3 - .3 && A.once('e')) { A.thud(near, .6); C.sfx.noise(.12, .4, 200, 'lowpass', .8, near, 10, .18, 90); }
      if (t < 2.2) { A.cutTo(0); A.cam(V(X - 1.75, .42, Z + gap + 6.2), A.trk(V(X, .85, mix(z + gap, Z, .2)), 9, dt), mix(20, 40, sm(t / 2.2))); } // 一：長鏡頭壓扁，三台車排成一列過來
      else if (t < 3.6) { A.cutTo(1); const k = sm(seg(t, 2.2, 3.6)); A.cam(V(X - 7.4 + k * .3, 1.45, Z + 1.7), V(X, 1.05, Z + .4), 58); } // 二：站在你背後，兩個保鑣站好
      else if (t < T3) { A.cutTo(2); const k = sm(seg(t, 3.6, T3)); A.cam(V(X - 2.2, .55, Z + 5.6 - k * .8), V(X - 2.6, 1.3, Z), 46); } // 三：低角度，從容走過去
      else { if (A.cutTo(3)) A.last = 1; const k = seg(t, T3, 7.6); A.cam(V(X - 2.4, .35, Z + 22), A.trk(V(X - .2, .8, Math.min(z + 5, Z + 19)), 8, dt), mix(30, 62, sm(k))); if (z + gap > Z + 17) A.shk = Math.max(A.shk, .5); } // 四：三台一起從鏡頭旁邊開走
    } },
};

export const AIRPORT = {
  // 聯外道路：走上渡船船頭站定，一個鏡頭從臉拉高到整片海
  bow: { len: 7.4,
    init(A) { A.noSeat(); A.team((i) => [0, -101 - i], { yaw: PI }); A.L = (x, z = 0) => V(x, x > 7 ? .97 + (x - 6.85) * .16 : .66, z); },
    tick(A, t, dt) {
      const { C, v } = A, W = water(), T1 = 2.3; if (t < T1) { A.float(0, -116.5, -PI / 2, dt, { w: .02 }); A.men.forEach((f, i) => { const s = 11.2 + i * 1.2 - t * 2.1, w = v.o.localToWorld(A.L(Math.max(s, 5), (i % 2 ? 1 : -1) * (i ? .6 : 0))); if (s > 8.9) w.y = Math.max(w.y, gy(0, -104)); f.p.y = w.y; A.pm(f, w, PI, dt); }); A.cutTo(0); const k = t / T1; A.cam(V(1.5, W + 1.55, -110.8 + k * .6), V(-.5, W + 1.7 - k * .15, -106 - k * 2.2), 50); return; } // 一：貼著跳板，腳踩上來
      if (A.once('h')) { for (const [f, a] of [[130, .12], [196, .07]]) C.sfx.tone(f, 1.7, a, 'sawtooth', v.o.position, .12, f * .99, .1); } const q = t - T1, z = -150 - q * 3.6; A.float(0, z, PI / 2, dt, { w: .07 }); A.wake(3, .6, .4); for (const s of [-1, 1]) C.puff(v.o.localToWorld(V(6.6, .3, s * 2)).setY(W + .2), 1, WET, { v: 1, l: .9, s: .4, a: .4, g: 1.6 });
      A.men.forEach((f, i) => A.ride(f, V(6.1 - (i ? .9 : 0), .66, i ? (i - 2) * .9 : 0), PI, dt)); if (A.cutTo(1)) A.last = 1; const k = sm(seg(q, .5, 5.1)), h = V(0, W + 1.95, z - 6.1), e = k ** 1.7; A.cam(V(mix(.75, 13, e), W + mix(1.85, 46, e), z - 6.1 - mix(1.9, 5, e)), h.lerp(V(0, W, z + mix(0, 24, e)), e), mix(40, 58, k)); // 二：從臉一路拉高，整艘船、整片海
    } },

  // 海堤排水口：燈全關，水裡的光點一路亮起來，船像漂在星空上
  stars: { len: 7.2,
    init(A) {
      A.R.splice(2); A.stick(); A.forward(); const T = A.v.T, n = 1700, P = new Float32Array(n * 3), K = new Float32Array(n * 3), S = A.sd = []; for (let i = 0; i < n; i++) { const x = T.x + 4 - rnd(0, 34), z = T.z + rnd(-2.1, 2.1); P.set([x, T.Y + .03 + rnd(0, .03), z], i * 3); S.push([x, rnd(0, 6.3), Math.random() ** 3 * .9 + .1, Math.random()]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
      A.pts = A.add(new THREE.Points(g, new THREE.PointsMaterial({ size: .24, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); A.pts.frustumCulled = false;
      // 又黑又平的水面，蓋住原本反光的那片
      const m = A.add(new THREE.Mesh(new THREE.PlaneGeometry(50, 4.5), new THREE.MeshBasicMaterial({ color: 0x01060a }))); m.rotation.x = -PI / 2; m.position.set(T.x - 18, T.Y + .02, T.z);
    },
    tick(A, t, dt) {
      const { C, v } = A, T = v.T, d = t * 1.6 + t * t * .16, x = T.x + .4 - d, on = seg(t, 1.1, 1.2), a = A.pts.geometry.attributes.color; T.o.visible = v.o.visible = true; A.pose(V(x, T.Y - .1 + Math.sin(now() * 1.7) * .02, T.z + Math.sin(t * .8) * .12), PI + Math.sin(t * .7) * .06, 0, Math.sin(now() * 1.1) * .02, dt);
      const fr = 1.2 + Math.max(0, t - 1.2) * 11; A.sd.forEach(([sx, ph, b, h], i) => { const r = Math.abs(sx - x), sz = A.pts.geometry.attributes.position.getZ(i) - T.z, e = (r < 2.75 && Math.abs(sz - Math.sin(t * .8) * .12) < 1.05 ? 0 : 1) * on * sm((fr - r) / 2.5) * b * (.65 + .35 * Math.sin(t * 3 + ph)) * (1 + 2.6 * Math.exp(-Math.abs(r - fr) * .9)), near = r < 2.9 ? 1.5 : 1; a.setXYZ(i, (h > .8 ? .9 : .1) * e * near, (h > .8 ? .7 : 1.5) * e * near, (h > .8 ? 1.6 : 1.9) * e * near); }); a.needsUpdate = true; C.light(V(x - (on ? 3.5 : .4), T.Y + mix(2.3, .7, on), T.z), on ? 8 + 26 * sm(seg(t, 1.2, 2.6)) : 16, on ? 0x4fd8e8 : 0xffd9a8);
      if (t > 1.05 && A.once('c')) C.sfx.noise(.05, .5, 2600, 'bandpass', 2, v.o.position, 10); if (t > 1.3 && A.once('m')) [523, 659, 784, 988, 1175, 1319, 1568].forEach((f, i) => C.sfx.tone(f, 1.5, .05, 'sine', null, .04, 0, i * .26));
      if (t < 2.7) { A.cutTo(0); const k = t / 2.7; A.cam(V(x - 4.7, T.Y + 1.5, T.z - 1.2), V(x, T.Y + .7, T.z), mix(48, 54, k)); } // 一：關燈，全黑，水開始發光
      else if (t < 4.6) { A.cutTo(1); const k = seg(t, 2.7, 4.6); A.cam(V(x + mix(2.6, .6, k), T.Y + .75, T.z + 1.95), V(x - 1.4 - k, T.Y + .35, T.z - .4), 62, -.06); } // 二：貼著水面看光點流過去
      else { if (A.cutTo(2)) A.last = 1; const k = sm(seg(t, 4.6, 7.2)); A.cam(V(x - .6, T.Y + mix(2.5, 3.35, k), T.z + .05), V(x - .75, T.Y, T.z), mix(72, 86, k), .3 + k * .35); } // 三：正上方，船漂在星空上
    } },

  // 貨車司機：一把倒進窄縫，剛好停在你面前一步，你連眼都沒眨
  dock: { len: 8,
    init(A) {
      A.noSeat(); A.v.o.visible = true; const Z = A.Z = -52, X = A.X = -72.5; A.team((i) => [X - (i ? .9 : 0), Z + (i ? (i - 2) * .8 : 0)], { yaw: PI / 2 }); const cont = (k, x, z, c) => { k.bx(x, 1.3, z, 6.1, 2.6, 2.4, c); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) k.bx(x - 2.9 + i * .305, 1.3, z + s * 1.21, .12, 2.36, .06, c); for (const sx of [-1, 1]) for (const s of [-1, 1]) k.bx(x + sx * 3, 1.3, z + s * 1.17, .14, 2.66, .14, 0x3a4042); }; A.box = A.build((k) => { cont(k, -65.5, Z - 2.75, 0x9a3b26); cont(k, -65.5, Z + 2.75, 0x2f5f82); }); A.box.position.y = gy(-65.5, Z); A.end = X + .55 + 4.05;
      A.drs = [-1, 1].map((s) => { const o = A.build((k) => { k.bx(0, 0, -s * .57, .06, 2.3, 1.13, 0xc9ccc6, 'gloss'); k.rod([-.06, -1.05, -s * .95], [-.06, 1.05, -s * .95], .025, 0x6d7476); }); A.v.o.add(o); o.position.set(-4.02, 2.3, s * 1.14); return o; }); const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), P = (d, x, y) => [256 + x * d, 270 + y * d]; const quad = (a, col) => { g.fillStyle = col; g.beginPath(); a.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); }; for (let i = 0; i < 14; i++) { const d0 = 256 / (1 + i * .22), d1 = 256 / (1 + (i + 1) * .22), l = 1 - Math.abs(i - 4) * .06 - (i % 2) * .05, q = (r, gg, b) => `rgb(${r * l | 0},${gg * l | 0},${b * l | 0})`; for (const s of [-1, 1]) { quad([P(d0, s, -1), P(d1, s, -1), P(d1, s, .95), P(d0, s, .95)], q(150, 128, 96)); quad([P(d0, s, .45), P(d1, s, .45), P(d1, s * .62, .45), P(d0, s * .62, .45)], q(92, 62, 38)); quad([P(d0, s * .62, .45), P(d1, s * .62, .45), P(d1, s * .62, .6), P(d0, s * .62, .6)], q(60, 40, 26)); } quad([P(d0, -1, .95), P(d1, -1, .95), P(d1, 1, .95), P(d0, 1, .95)], q(96, 74, 52)); quad([P(d0, -1, -1), P(d1, -1, -1), P(d1, 1, -1), P(d0, 1, -1)], q(120, 104, 82)); if (i % 4 === 1) quad([P(d0, -.12, -.98), P(d1, -.12, -.98), P(d1, .12, -.98), P(d0, .12, -.98)], '#fff2cc'); } const d = 256 / (1 + 14 * .22); quad([P(d, -1, -1), P(d, 1, -1), P(d, 1, .95), P(d, -1, .95)], '#5c4c38'); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; A.room = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.3), new THREE.MeshBasicMaterial({ map: tx })); A.room.rotation.y = -PI / 2; A.room.position.set(-3.985, 2.3, 0); A.v.o.add(A.room); A.mesh.push(A.room); // 後車廂裡面：一點透視的圖，鏡頭在正後方看
      A.pa = path([[-24, -55.5], [-42, -55.4], [-50, -53.4], [-54, -49.6]]);
    },
    tick(A, t, dt) {
      const { C, v } = A, Z = A.Z, X = A.X, T1 = 2.1, T2 = 4.9; let x, z, a;
      if (t < T1) { const q = A.pa.at(A.pa.L * (1 - (1 - t / T1) ** 1.7)); x = q.p.x; z = q.p.z; a = q.a; } else { const k = seg(t, T1 + .15, T2), e = sm(k), q0 = A.pa.at(A.pa.L), g = sm(k * 2.6); x = mix(q0.p.x, A.end, 1 - (1 - e) ** 1.25); z = mix(q0.p.z, Z, sm(k * 2.2)); a = q0.a + (PI * (q0.a > 0 ? 0 : -2) - q0.a) * g; if (q0.a < 0) a = q0.a + (0 - q0.a) * g; } // 車尾對準縫，直直倒進來
      A.a1 = a; A.put(v, x, z, a, dt, { pi: t > T2 && t < T2 + .5 ? Math.sin((t - T2) * 14) * .008 * Math.exp(-(t - T2) * 6) : 0 }); const op = sm(seg(t, 5.35, 6.05)); A.drs.forEach((o, i) => { o.rotation.y = (i ? -1 : 1) * -op * 1.75; }); A.men.forEach((f) => A.pm(f, f.p, PI / 2, dt, t < 6.7));
      if (t > T1 && t < T2 && (A.bp = (A.bp || 0) - dt) < 0) { A.bp = .42; C.sfx.tone(1040, .2, .09, 'square', v.o.localToWorld(V(-4, 1, 0)), .005); } if (t > T2 && A.once('s')) C.sfx.noise(.5, .6, 2600, 'highpass', .6, v.o.position, 14, 0, 900); if (t > 5.3 && A.once('o')) A.thud(V(X, 1, Z), .6);
      const Y = gy(X, Z); if (t < 1.9) { A.cutTo(0); A.cam(V(X - 2.6, Y + 1.75, Z + .75), A.trk(V(mix(x, -60, .4), Y + 1.4, mix(z, Z, .5)), 7, dt), 46); } // 一：從窄縫看出去，貨車晃過去
      else if (t < 3.9) { A.cutTo(1); const k = seg(t, 1.9, 3.9); A.cam(V(-62.5, Y + mix(17, 14, k), Z + 1.5), V(-63, Y, Z), 56, mix(.1, -.05, k)); } // 二：正上方，兩邊只剩一點點
      else if (t < 5.3) { A.cutTo(2); A.cam(V(X + .2, Y + 1.55, Z + 2.9), V(X + .9, Y + 1.5, Z), 50); } // 三：側面，車尾停在鼻子前面
      else if (t < 6.75) { A.cutTo(3); const k = sm(seg(t, 5.3, 6.75)); A.cam(V(X - 2.7, Y + 2.1, Z + .5 - k * .4), V(X + 3, Y + 1.8, Z), 58); C.light(v.o.localToWorld(V(-2.6, 2.7, 0)), 26 * op, 0xffe2b0); } // 四：車門打開
      else { if (A.cutTo(4)) { A.last = 1; for (const o of A.drs) o.rotation.y = 0; } }
      if (t >= 6.75) { const q = t - 6.75; A.put(v, A.end + 2.6 * q * q + 1.5 * q, Z, 0, dt, { pi: .015 }); for (const o of A.drs) o.rotation.y = 0; A.cam(V(-57.5, Y + .5, Z + 3.1), A.trk(V(A.end + 3 + 2.6 * q * q + 1.5 * q, Y + 1.6, Z), 9, dt), 56); } // 五：開出窄縫
    } },
};
