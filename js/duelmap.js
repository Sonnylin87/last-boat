// 單挑房：28×20 公尺的室內訓練倉，左右轉 180 度完全一樣，兩邊才公平。改了擺放要重跑 tools/bake.sh <暫存夾> duel
const OR = 0xd8702c, TE = 0x2f8f8a;
export const DUEL = {
  id: 'duel', n: '單挑房', d: '室內，一對一', size: [14, 10], time: 1, bake: 'bake_duel', start: [-12.5, 0], cam: [-10.5, 4.3, 8, 3, .6, -3], indoor: [[-14, 14, -.5, 5, -10, 10]],
  exits: ['a', 'b', 'c', 'd'].map((id) => ({ id, n: '', x: 0, z: 0, r: 1, d: '', off: true })), camps: [], spawns: [[-12.6, 0], [12.6, 0]], zones: {}, areas: [], rooms: [], road: '單挑房', boss: '',
  env: { sun: [-.4, .8, .3], sc: [1, .9, .8], se: .01, h: [.3, .32, .36], m: [.25, .28, .34], z: [.2, .24, .3], fog: [0x8a9094, .002], water: { y: -30, z: -505 }, cl: 0, wet: 0, far: [0x889098, 0x778088], exp: .95 },
  build(K) {
    const { box, wall, prop, lamp, bx, rod, pipe, dec, container } = K, X = 14, Z = 10, H = 5;
    box(-X, X, -.5, 0, -Z, Z, 'floor', { col: 0 }); box(-X - .3, X + .3, H, H + .3, -Z - .3, Z + .3, 'conc', { c: 0x8f9698 });
    // 四面牆：下半深色護牆，上半浪板
    for (const s of [-1, 1]) {
      const a = (u, v) => [Math.min(u * s, v * s), Math.max(u * s, v * s)], bz = a(Z, Z + .3), bX = a(X, X + .3);
      box(-X - .3, X + .3, 0, 1.3, ...bz, 'conc', { c: 0x6f7a7e }); box(-X - .3, X + .3, 1.3, H, ...bz, 'iron', { c: 0xb4bdc0 }); box(...bX, 0, 1.3, -Z, Z, 'conc', { c: s > 0 ? TE : OR }); box(...bX, 1.3, H, -Z, Z, 'iron', { c: 0xb4bdc0 });
    }
    // 以下每樣東西放兩份，第二份繞中心轉 180 度
    for (const s of [1, -1]) {
      const c = s > 0 ? OR : TE, b = (x0, x1, y0, y1, z0, z1, m, o) => box(Math.min(x0 * s, x1 * s), Math.max(x0 * s, x1 * s), y0, y1, Math.min(z0 * s, z1 * s), Math.max(z0 * s, z1 * s), m, o), P = (n, x, z, r = 0, k = 1, y = 0) => prop(n, x * s, z * s, r + (s < 0 ? Math.PI : 0), k, y);
      // 出生點前面的高牆，開局互相看不到；左右都能出去
      b(-10.6, -10.3, 0, 2.8, -3.4, 3.4, 'conc', { c: 0xc4c8c4 }); b(-10.66, -10.24, 2.8, 2.9, -3.45, 3.45, 'metal', { c, col: 0 }); b(-10.62, -10.28, 0, .18, -3.42, 3.42, 'metal', { c: 0x33393c, col: 0 });
      // 有窗口的隔板：可以從窗口架槍，也看得到人
      wall('x', -5.9 * s, ...(s > 0 ? [-8.4, -4.2] : [4.2, 8.4]), 0, 2.6, 'paint', [s > 0 ? [-7, -5.6, 1.05, 1.95] : [5.6, 7, 1.05, 1.95]], .22, { c: 0xd6d2c4 }); b(-8.46, -8.34, 0, 2.66, -6.05, -5.75, 'metal', { c: 0x4a5458, col: 0 }); b(-4.26, -4.14, 0, 2.66, -6.05, -5.75, 'metal', { c: 0x4a5458, col: 0 });
      // 矮牆：蹲下全遮、站著露頭
      b(-6.9, -6.5, 0, 1.15, .4, 3.2, 'conc', { c: 0xa9aeac }); b(-6.92, -6.48, 1.15, 1.2, .38, 3.22, 'metal', { c, col: 0 });
      b(-3.6, -1.4, 0, 1.15, 8.1, 8.5, 'conc', { c: 0xa9aeac }); b(-3.62, -1.38, 1.15, 1.2, 8.08, 8.52, 'metal', { c, col: 0 });
      // 中路兩側的短高牆，貨櫃的角才不會一路看到底
      b(-4.4, -4.1, 0, 2.6, -2.9, -.9, 'conc', { c: 0xc4c8c4 }); b(-4.46, -4.04, 2.6, 2.7, -2.95, -.85, 'metal', { c, col: 0 });
      // 木箱堆：一高一矮
      P('wooden_crate_01', -5.2, 6.2, .08, 1.7); P('wooden_crate_01', -5.2, 6.2, .3, 1.5, .85); P('wooden_crate_01', -6.6, 6.5, -.14, 1.7);
      P('Barrel_01', -9.2, 8.9); P('Barrel_01', -8.5, 9.1, 1); P('barrel_03', -8.9, 8.3, 2); P('concrete_road_barrier', -10.4, 6.2, Math.PI / 2);
      // 出生區的顏色標記、牆上管線
      box(Math.min(-13.6 * s, -11.6 * s), Math.max(-13.6 * s, -11.6 * s), 0, .012, -1.2, 1.2, 'paint', { c, col: 0 }); pipe([[-13.8 * s, 4.3, -9.7 * s], [13.8 * s, 4.3, -9.7 * s]], .08, 0x5c6468); pipe([[-13.8 * s, 4.05, -9.75 * s], [13.8 * s, 4.05, -9.75 * s]], .05, c, 'paint');
      dec('yline', -8.4 * s, .012, 4.6 * s, 6, .12, 'y', Math.PI / 2); for (const x of [-10, -5, 0, 5, 10]) bx(x, 2.6, -9.95 * s, .22, 4.8, .14, 0x59646a, 'steel');
    }
    // 正中間的貨櫃，擋住中線
    container(0, 0, 'z', 0x3f6478); dec('haz', 0, .55, 3.045, 2.2, .28, 'z'); dec('haz', 0, .55, -3.045, 2.2, .28, '-z');
    for (let x = -12; x <= 12; x += 6) bx(x, 4.86, 0, .18, .26, 19.8, 0x59646a, 'steel');
    for (const x of [-12.2, -7, 0, 7, 12.2]) for (const z of [-5.6, 5.6]) { lamp(x, 4.3, z, 0xfff1dc, Math.abs(x) > 12 ? .5 : .75, 14); for (const q of [-.4, .4]) rod([x + q, 4.42, z], [x + q, 5, z], .012, 0x2a2f31); }
    for (const x of [-9.2, 9.2]) { lamp(x, 4.3, 0, 0xfff1dc, .5, 14); for (const q of [-.4, .4]) rod([x + q, 4.42, 0], [x + q, 5, 0], .012, 0x2a2f31); } // 出生牆後面和中間都要夠亮
  },
};
