// 港區重做（2026-12-30 定案）：預設就是新的，網址加 ?new=0 才是舊的。貼圖由 tools/harbor_tex.py 產生，光影在 assets/bake_new
export const ON = typeof location !== 'undefined' && !/[?&]new=0/.test(location.search);
// 只有港區用新的：map.js 的 use() 換地圖時會切。別張地圖的光影是照舊模型烤的，不能跟著變
export let NEW1 = ON; export function setMap(id) { NEW1 = ON && id === 'harbor'; }
export const TEX1 = { asphalt: ['asphalt_fine', 2.7], cont: ['steel_paint', 1.9] };
// 貨櫃顏色：褪色的船漆，不用鮮豔的紫和橘
export const CONT = [0x9c4231, 0x3a6688, 0x4d7555, 0xb8862f, 0xa0a3a1, 0x8a5238];

// ---------- 浪板 ----------
// 一面寬 w 的浪板，回傳折點 [位置, 往內多深(0~1)]；左右對稱
export const RIB = .028;
export function ribs(w) {
  const m = .11, n = Math.max(1, Math.round((w - m * 2) / .28)), p = (w - m * 2) / n, o = [[0, 0]];
  for (let i = 0; i < n; i++) { const a = m + i * p; o.push([a + p * .13, 0], [a + p * .37, 1], [a + p * .63, 1], [a + p * .87, 0]); }
  o.push([w, 0]); return o;
}
// 把「一面一個四邊形」的貨櫃換成真的有凹凸的浪板；光照貼圖座標照原來那一面內插，所以不用另外算
export function corrugate(d) {
  const o = { p: [], n: [], u: [], c: [], i: [], l: [], e: [] }, V = (a, s, i) => a.slice ? [...a.slice(i * s, i * s + s)] : 0;
  const put = (Q, u, dep, N, ao) => { for (const v of [0, 1]) { const mix = (A, B) => A.map((x, k) => x + (B[k] - x) * u), a = mix(Q[0], Q[1]), b = mix(Q[3], Q[2]), q = v ? b : a, nn = Q[4]; o.p.push(q[0] - nn[0] * dep, q[1] - nn[1] * dep, q[2] - nn[2] * dep); o.n.push(...N); o.c.push(q[3] * ao, q[4] * ao, q[5] * ao); o.u.push(q[6], q[7]); o.l.push(q[8], q[9]); o.e.push(q[10], q[11], q[12], q[13]); } };
  for (let i = 0; i < d.p.length / 3; i += 4) {
    let Q = [0, 1, 2, 3].map((k) => [...V(d.p, 3, i + k), ...V(d.c, 3, i + k), ...V(d.u, 2, i + k), ...V(d.l, 2, i + k), ...V(d.e, 4, i + k)]); const N = V(d.n, 3, i), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), roof = Math.abs(N[1]) > .5;
    let w = len(Q[0], Q[1]), h = len(Q[0], Q[3]); if (roof && h > w) { Q = [Q[1], Q[2], Q[3], Q[0]]; [w, h] = [h, w]; }
    const flat = Math.min(w, h) < .5 || N[1] < -.5, R = flat ? [[0, 0], [w, 0]] : ribs(w), dp = roof ? .018 : RIB, T = [0, 1, 2].map((k) => (Q[1][k] - Q[0][k]) / w); Q[4] = N;
    for (let k = 0; k < R.length - 1; k++) {
      const [a, da] = R[k], [b, db] = R[k + 1], L = b - a, D = (db - da) * dp, m = Math.hypot(L, D), n = [0, 1, 2].map((t) => (N[t] * L + T[t] * D) / m), j = o.p.length / 3;
      put(Q, a / w, da * dp, n, 1 - da * .3); put(Q, b / w, db * dp, n, 1 - db * .3); o.i.push(j, j + 2, j + 3, j, j + 3, j + 1);
    }
  }
  o.l = new Float32Array(o.l); o.e = new Float32Array(o.e); return o;
}

// ---------- 材質 ----------
export const GLSL = {
  // 柏油：細顆粒照片＋16 公尺一張的裂縫、膠條、補丁（uGk）＋水泥地照片當灰塵和污漬（uGr）
  asphalt: `{ vec2 g=vWP.xz+200.; vec3 mk=texture2D(uGk,g/16.).rgb; float ph=texture2D(uGr,g/6.3).g, p2=texture2D(uGr,mat2(.8,.6,-.6,.8)*g/23.).g, a=fb2(g*.075), lum=dot(diffuseColor.rgb,vec3(.33));
    float pt=(mk.b-.5)*2.; diffuseColor.rgb*=vec3(.60,.635,.69)*mix(.72,1.20,a)*mix(.76,1.22,smoothstep(.25,.75,p2))*mix(.92,1.08,smoothstep(.25,.75,ph)); diffuseColor.rgb*=1.+pt*.55;
    float dust=smoothstep(.50,.70,fb2(g*.13+70.)+(ph-.5)*.45)*(1.-smoothstep(.0,.5,-pt)*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.205,.195,.175)*(.55+ph*.9),dust*.26);
    float oil=smoothstep(.62,.74,fb2(g*.38+130.)+(p2-.5)*.25); diffuseColor.rgb*=1.-oil*.45;
    diffuseColor.rgb*=1.-mk.r*.72; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.018,.02),mk.g*.86); roughnessFactor_=mix(1.,.62,max(mk.g,oil*.8));
    float w=fb2(g*.15+40.)+(.5-ph)*.10-lum*.08-pt*.02; float damp=smoothstep(.52,.635,w)*uWet; wet_=smoothstep(.640,.662,w)*uWet; diffuseColor.rgb*=mix(1.,.48,damp)*mix(1.,.62,wet_); roughnessFactor_*=mix(1.,.72,damp); }`,
  // 貨櫃：褪色、掉漆露出鏽、鏽水往下流、底部積灰。vE.z、vE.w 是離底和離頂多遠
  cont: `{ vec2 g=vec2(vWP.x+vWP.z,vWP.y)+200.; float c1=texture2D(roughnessMap,vMapUv).r, c2=texture2D(roughnessMap,vMapUv*.31+.4).r, lo=vE.z>8.?9.:vE.z, hi=vE.w>8.?9.:vE.w; float big=fb2(g*vec2(.55,.5)+vColor.r*37.);
    float amt=c1*.55+c2*.30+.075+(big-.5)*.75+.15*exp(-lo*4.)+.10*exp(-hi*6.); float k=smoothstep(.745,.785,amt), ed=smoothstep(.70,.745,amt)*(1.-k); diffuseColor.rgb*=1.42;
    float run=fb2(vec2(g.x*7.,g.y*.35))*smoothstep(.50,.72,fb2(vec2(g.x*1.7,g.y*.18)+20.)); float gy=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gy)*1.18+.012,.05+.20*smoothstep(.45,.72,fb2(g*.35+60.)));
    diffuseColor.rgb*=mix(.86,1.08,fb2(vec2(g.x*2.6,g.y*.3)))*mix(.94,1.05,c2*1.4-.2); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.50,.40),run*.50); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.015,ed*.5);
    vec3 rs=mix(vec3(.045,.018,.010),vec3(.135,.055,.024),smoothstep(.45,.85,c1+.25*n2(g*23.))); diffuseColor.rgb=mix(diffuseColor.rgb,rs,k); float du=smoothstep(.55,.0,lo)*(.35+.5*n2(g*5.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.095),du*.55); wet_=-max(k,du*.4); }`,
  // 貨櫃被撞過的凹痕：大塊的淺凹，只改受光方向
  dent: `{ vec2 g=vec2(vWP.x+vWP.z,vWP.y)+200.; vec3 N_=inverseTransformDirection(nonPerturbedNormal,viewMatrix); if(abs(N_.y)<.5){ float e=.05; vec2 q=g*vec2(1.15,1.5); float a=smoothstep(.55,.85,n2(q)),b=smoothstep(.55,.85,n2(q+vec2(e*1.15,0.))),c=smoothstep(.55,.85,n2(q+vec2(0.,e*1.5)));
    vec3 T_=normalize(vec3(1.,0.,1.)-N_*dot(N_,vec3(1.,0.,1.))+vec3(1e-4,0.,0.)); normal=normalize(normal+mat3(viewMatrix)*(T_*(a-b)+vec3(0.,1.,0.)*(a-c))*.9); } }`,
  // 地上的漆：磨掉一塊一塊的
  tank: `{ vec2 g=vec2(vWP.x*.8+vWP.z*.9,vWP.y)+200.; float s=fb2(vec2(g.x*3.1,g.y*.16)),b=fb2(g*.6),f=fb2(g*7.); float k=smoothstep(.50,.74,s)*smoothstep(-1.,5.5,vWP.y); diffuseColor.rgb*=mix(.74,.98,b)*mix(.93,1.03,f); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.56,.46,.36),k*.7); float r=smoothstep(.62,.72,s*.6+f*.4+.10*smoothstep(1.2,.0,vWP.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.058,.028)*(.6+f),r*.8); diffuseColor.rgb*=mix(.55,1.,smoothstep(-.1,1.1+b,vWP.y)); }`,
  // 遠處的樓：不要整排橘黃，越遠越淡
  city: `{ float l_=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(vec3(l_),diffuseColor.rgb,.36)*vec3(.80,.84,.90); vec2 g=vec2(vWP.x+vWP.z,vWP.y)+400.; diffuseColor.rgb*=mix(.72,1.1,fb2(g*.16))*mix(vec3(1.),vec3(.7,.68,.64),smoothstep(.5,.75,fb2(vec2(g.x*.8,g.y*.06)))); }`,
  brick: `{ float l_=dot(diffuseColor.rgb,vec3(.3,.55,.15)); vec2 g=vec2(vWP.x+vWP.z,vWP.y)+200.; diffuseColor.rgb=mix(vec3(l_),diffuseColor.rgb,.60)*mix(vec3(.74,.72,.72),vec3(1.02,.96,.92),fb2(g*.8)); } `,
  worn: `{ if(vWP.y<.06&&dot(diffuseColor.rgb,vec3(.33))>.12&&abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y)>.9){ vec2 g=mat2(.83,.56,-.56,.83)*vWP.xz+200.; g+=vec2(n2(g*9.),n2(g*9.+31.))*.035; float w=n2(g*61.)*.24+n2(mat2(.6,.8,-.8,.6)*g*27.)*.26+fb2(mat2(.4,.917,-.917,.4)*g*2.6)*.85; WORN } }`,
};

// ---------- 樣本區：高起來的卸貨平台 ----------
// 站著的視線 1.7、蹲著 1.12。胸牆做 1.2 公尺：站著剛好架槍，蹲下整個人藏住；0.9 的缺口給蹲著打
export const DECK = 1.2;
export function skip(x, z) { return NEW1 && ((x === 20 && z === 8) || (x === 26 && z === 14) || (x === 26 && z === 18) || (x === 10 && z === -16)); }
// 高台佔的地，地上的雜物不要放進去 [x0, x1, z0, z1]
import { PLANT, PLANT_PADS } from './harbor3.js';
export const PADS = [...(PLANT ? PLANT_PADS : []), [19.8, 31.3, 8.4, 23.8], [6.6, 26.6, -19.9, -16.2], [-18.4, -4, 37.3, 43.6], [37.8, 47.6, 16.8, 36.3], [-51, -41, 17.8, 20], [-41.5, -39.6, -3, 2.6]];
export function deck({ box, solid, face, geo, hex, bags, container, cyl, prop, stairs, rail, pal, put, tyres, lampPost, dec }) {
  const Y = DECK, X0 = 20, X1 = 31, Z0 = 11, Z1 = 22, cc = { c: 0xb6b1a6 };
  box(X0, X1, 0, Y, Z0, Z1, 'conc', cc); box(27, X1, 0, Y, 8.6, Z0, 'conc', cc); // 平台和坡道頂端
  box(X0 - .06, X1 + .06, Y - .22, Y + .012, Z1 - .02, Z1 + .08, 'metal', { c: 0x6e6a62, col: 0 }); box(X0 - .08, X0 + .02, Y - .22, Y + .012, Z0, Z1, 'metal', { c: 0x6e6a62, col: 0 }); // 護邊鋼條
  // 坡道：畫一片斜面，碰撞用 12 階小階梯
  { const a = 20.2, b = 27, z0 = 8.6, z1 = Z0, n = 12, g = geo('conc'), c = hex(0xaaa59a), q = Math.hypot(b - a, Y), N = [-Y / q, (b - a) / q, 0], s = 1 / 3;
    for (let i = 0; i < n; i++) solid(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, 0, Y * (i + 1) / n, z0, z1).mt = 'conc';
    face(g, [[a, .004, z1], [b, Y, z1], [b, Y, z0], [a, .004, z0]], N, [[a * s, z1 * s], [b * s, z1 * s], [b * s, z0 * s], [a * s, z0 * s]], c);
    face(g, [[b, 0, z0], [a, 0, z0], [a, .004, z0], [b, Y, z0]], [0, 0, -1], [[b * s, 0], [a * s, 0], [a * s, 0], [b * s, Y * s]], c);
  }
  rail('x', 8.68, 27, X1, Y); rail('z', X1 - .08, 8.7, Z1, Y); rail('x', Z1 - .08, 26.8, 27.9, Y); rail('x', Z1 - .08, 30.1, X1, Y);
  stairs('z', 23.6, 22, 28, 30, 0, Y);
  // 架槍點一：西北角，看倉庫大門和中央廣場
  const wall = (x0, x1, z0, z1, h) => { box(x0, x1, Y, Y + h, z0, z1, 'conc', { c: 0xc2bdb1 }); box(x0 - .025, x1 + .025, Y + h, Y + h + .045, z0 - .025, z1 + .025, 'conc', { c: 0x9d988d, col: 0 }); };
  wall(X0, 22.2, Z0, Z0 + .28, 1.2); wall(22.2, 23.6, Z0, Z0 + .28, .9); wall(23.6, 25.8, Z0, Z0 + .28, 1.2);
  wall(X0, X0 + .28, Z0 + .28, 13.2, 1.2); wall(X0, X0 + .28, 13.2, 14.4, .9);
  // 架槍點二：西側沙包，看停車場和南門
  bags(20.35, 17, 'z', 5, 5, Y);
  // 架槍點三：平台上的貨櫃頂，看得最遠，但是背後沒有遮
  container(23.6, 20.2, 'x', CONT[1], Y);
  for (const [x, z, s] of [[26.2, 18.35, 1], [25.0, 18.35, 1.8]]) { box(x - .56, x + .56, Y, Y + .86 * (s > 1 ? 2 : 1), z - .5, z + .5, 'wood', { c: 0x9a8262 }); for (let k = 0; k < (s > 1 ? 2 : 1); k++) for (const t of [.06, .8]) box(x - .59, x + .59, Y + k * .86 + t - .05, Y + k * .86 + t + .05, z - .53, z + .53, 'wood', { c: 0x7d684c, col: 0 }); }
  if (!PLANT) bags(20.9, 20.2, 'z', 4, 4, Y + 2.6); bags(23.4, 21.2, 'x', 5, 4, Y + 2.6);
  put('crate', 29.9, 17.4, -1.57, Y); pal(29.6, 14.6, 5, Y); prop('Barrel_01', 30.2, 12.9, .4, 1, Y); prop('Barrel_01', 29.55, 12.5, 1.4, 1, Y); prop('wooden_crate_01', 26.9, 13.2, .3, 1.7, Y);
  for (const z of [12.4, 15.2, 18.6, 21]) box(X0 - .2, X0 - .02, .45, .95, z - .13, z + .13, 'black', { col: 0 }); // 防撞橡膠
  lampPost(30.4, 9.3, Y); void tyres; void cyl; void dec;
}

// ---------- 整個港區：每一區一個高點，都有兩條路上去 ----------
export function levels(K) {
  const { box, solid, face, geo, hex, bags, cyl, prop, stairs, rail, pal, put, lampPost, kit } = K, Y = DECK, cc = { c: 0xb6b1a6 }, ns = { col: 0 };
  // 斜坡：a 是低的那頭、b 是高的那頭（沿 x）
  const ramp = (a, b, z0, z1, h) => { const n = Math.ceil(h / .1), g = geo('conc'), c = hex(0xaaa59a), s = 1 / 3, L = Math.abs(b - a), q = Math.hypot(L, h), d = Math.sign(b - a), N = [-h / q * d, L / q, 0], top = d > 0 ? [[a, .004, z1], [b, h, z1], [b, h, z0], [a, .004, z0]] : [[b, h, z1], [a, .004, z1], [a, .004, z0], [b, h, z0]];
    for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n; solid(Math.min(u, v), Math.max(u, v), 0, h * (i + 1) / n, z0, z1).mt = 'conc'; }
    face(g, top, N, top.map((p) => [p[0] * s, p[2] * s]), c); const lo = Math.min(a, b), hi = Math.max(a, b), yl = d > 0 ? .004 : h, yh = d > 0 ? h : .004;
    face(g, [[hi, 0, z0], [lo, 0, z0], [lo, yl, z0], [hi, yh, z0]], [0, 0, -1], [[hi * s, 0], [lo * s, 0], [lo * s, yl * s], [hi * s, yh * s]], c); face(g, [[lo, 0, z1], [hi, 0, z1], [hi, yh, z1], [lo, yl, z1]], [0, 0, 1], [[lo * s, 0], [hi * s, 0], [hi * s, yh * s], [lo * s, yl * s]], c); };
  const wall = (x0, x1, z0, z1, y, h) => { box(x0, x1, y, y + h, z0, z1, 'conc', { c: 0xc2bdb1 }); box(x0 - .025, x1 + .025, y + h, y + h + .045, z0 - .025, z1 + .025, 'conc', { c: 0x9d988d, col: 0 }); };
  const plate = (x0, x1, z0, z1, y, h) => { box(x0, x1, y, y + h, z0, z1, 'metal', { c: 0x5b666a }); const X = x1 - x0 > z1 - z0, n = Math.max(1, Math.round((X ? x1 - x0 : z1 - z0) / .9)); for (let i = 0; i <= n; i++) { const a = X ? x0 + (x1 - x0) * i / n : (x0 + x1) / 2, b = X ? (z0 + z1) / 2 : z0 + (z1 - z0) * i / n; box(a - .045, a + .045, y, y + h + .03, b - .045, b + .045, 'metal', { c: 0x3f484c, col: 0 }); } }; // 鋼板胸牆
  const hand = (p, q) => { for (const h of [.55, 1]) kit.rod([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .025, 0xc99a24); const n = 5; for (let i = 0; i <= n; i++) { const t = i / n, a = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t); kit.rod(a, [a[0], a[1] + 1, a[2]], .022, 0xc99a24); } }; // 樓梯扶手，只是看的

  // 鋼樓梯：薄踏板加兩條斜樑；碰撞跟一般樓梯一樣是一階一階
  const steel = (ax, a0, a1, b0, b1, h) => { const n = Math.round(h / .24), dir = Math.sign(a1 - a0), P = (u, v, y) => ax === 'x' ? [u, y, v] : [v, y, u]; for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, y = h * (i + 1) / n, l = Math.min(u, v), r = Math.max(u, v); (ax === 'x' ? solid(l, r, Math.max(0, y - .5), y, b0, b1) : solid(b0, b1, Math.max(0, y - .5), y, l, r)).mt = 'metalb'; const e = dir > 0 ? [l - .03, r] : [l, r + .03]; ax === 'x' ? box(e[0], e[1], y - .045, y, b0 + .05, b1 - .05, 'metalb', ns) : box(b0 + .05, b1 - .05, y - .045, y, e[0], e[1], 'metalb', ns); }
    for (const b of [b0 + .03, b1 - .03]) for (const d of [-.05, -.13, -.21]) kit.rod(P(a0, b, Math.max(.05, d + .12)), P(a1, b, h + d), .045, 0x4a5458); };
  // 一、大倉庫南邊的裝卸台：貨車倒車靠過來的高度。看中央廣場
  { const x0 = 8, x1 = 20, z0 = -19.8, z1 = -16.4; box(x0, x1, 0, Y, z0, z1, 'conc', cc); box(x0, x1, Y - .22, Y + .012, z1 - .02, z1 + .08, 'metal', { c: 0x6e6a62, col: 0 }); ramp(26.4, x1, -19.6, -17.1, Y); stairs('x', 6.8, 8, -18.8, -17.1, 0, Y);
    for (const a of [9.6, 14.6]) { box(a, a + 3.4, Y, Y + 2.9, -19.86, -19.79, 'shut', { col: 0, c: 0xaab0ae }); for (const x of [a - .1, a + 3.5]) box(x - .1, x + .1, Y, Y + 3, -19.86, -19.7, 'metal', { c: 0xc9a227, col: 0 }); box(a - .2, a + 3.6, Y + 2.9, Y + 3.2, -19.86, -19.55, 'metal', { c: 0x59605f, col: 0 }); }
    box(8.2, 19.8, 4.42, 4.5, -19.86, -17.2, 'iron', { c: 0x77868a, col: 0 }); for (const x of [8.6, 14, 19.4]) kit.rod([x, 4.5, -17.4], [x, 5.9, -19.8], .025, 0x59605f);
    wall(9, 11.6, z1 - .28, z1, Y, 1.2); wall(11.6, 13, z1 - .28, z1, Y, .9); bags(15.6, z1 - .25, 'x', 5, 5, Y); wall(x1 - .28, x1, -17.05, z1, Y, 1.2);
    pal(13.6, -18.9, 6, Y); prop('wooden_crate_01', 18.6, -18.9, .3, 1.7, Y); prop('Barrel_01', 8.9, -19.2, 1, 1, Y); for (const x of [10, 12.6, 15, 17.6]) box(x - .13, x + .13, .45, .95, z1 + .02, z1 + .2, 'black', ns); }

  // 二、貨櫃場：樓梯上貨櫃頂，再走鋼橋到另一個貨櫃頂。看貨櫃巷子和修車廠
  { const R = 2.6; steel('z', 2.6, -2.78, -41.3, -39.7, R); hand([-41.25, .2, 2.4], [-41.25, R, -2.7]); hand([-39.75, .2, 2.4], [-39.75, R, -2.7]);
    box(-41.3, -39.7, R - .12, R + .01, -10.8, -5.2, 'metalb'); rail('z', -41.25, -10.75, -5.25, R); rail('z', -39.75, -10.75, -5.25, R); for (const z of [-9, -7]) box(-41.3, -39.7, R - .3, R - .12, z - .06, z + .06, 'metal', { c: 0x4a5458, col: 0 });
    bags(-38.6, -2.98, 'x', 3, 5, R); bags(-42.6, -3, 'x', 2, 5, R); bags(-37.75, -4.1, 'z', 3, 5, R); bags(-42.6, -13, 'x', 4, 5, R); bags(-39.4, -13, 'x', 3, 4, R); bags(-43.75, -11.9, 'z', 3, 5, R); }

  // 三、修車廠屋頂：外牆樓梯上去，矮牆架槍，另一邊可以跳到輪胎堆旁
  { const R = 4.85; steel('x', -41.2, -49.2, 17.9, 19.5, R); box(-51, -49.2, R - .14, R, 17.9, 19.62, 'metalb'); hand([-41.4, .2, 17.95], [-49.2, R, 17.95]); rail('x', 17.95, -51, -49.2, R); rail('z', -50.95, 17.9, 19.6, R); for (const x of [-45, -49.4]) box(x - .06, x + .06, 0, x < -46 ? R - .4 : 1.9, 17.92, 18.04, 'metal', { c: 0x4a5458, col: 0 });
    wall(-41.95, -41.67, 21, 24.4, R, 1.2); wall(-41.95, -41.67, 24.4, 25.8, R, .9); wall(-41.95, -41.67, 30, 34.2, R, 1.2); wall(-46.2, -41.67, 36.05, 36.33, R, 1.2); wall(-52, -47.6, 36.05, 36.33, R, .9); wall(-58.33, -58.05, 24, 30, R, .9); bags(-42.1, 28, 'z', 4, 5, R);
    box(-54.6, -52.6, R, R + 1.25, 27, 28.6, 'metal', { c: 0x9aa1a2 }); box(-48.8, -47.4, R, R + 1.1, 30.6, 31.9, 'metal', { c: 0x8c9494 }); kit.vent(-51, R, 33); put('tool', -53.4, 34.8, 3.14, R); prop('wooden_crate_01', -45.4, 22.4, .5, 1.6, R); }

  // 四、油庫中間的鋼架走道。看辦公樓門口和東邊出口
  { const R = 2.4, C = { c: 0x4a5458, col: 0 }; box(44.4, 46, R - .12, R, 20, 30.6, 'metalb'); box(43, 47.4, R - .12, R, 17, 20, 'metalb'); steel('z', 36.2, 30.6, 44.4, 46, R); hand([44.45, .2, 36], [44.45, R, 30.7]); hand([45.95, .2, 36], [45.95, R, 30.7]);
    steel('x', 37.9, 43, 17.2, 18.8, R); hand([38.1, .2, 17.25], [43, R, 17.25]);
    for (const z of [17.15, 19.85, 24, 28.2]) for (const x of z < 20 ? [43.15, 47.25] : [44.5, 45.9]) { box(x - .07, x + .07, 0, R - .12, z - .07, z + .07, 'metal', C); solid(x - .07, x + .07, 0, R - .12, z - .07, z + .07); }
    rail('z', 44.45, 20, 30.6, R); rail('z', 45.95, 20, 30.6, R); rail('x', 19.95, 46, 47.4, R); rail('z', 43.05, 18.9, 20, R); rail('x', 19.95, 43, 44.4, R);
    plate(43, 45.3, 17, 17.06, R, 1.2); plate(45.3, 46.5, 17, 17.06, R, .9); plate(46.5, 47.4, 17, 17.06, R, 1.2); plate(47.34, 47.4, 17.06, 19.9, R, 1.2); }

  // 五、南門檢查台：看馬路和大門，兩邊都有路
  { const x0 = -17, x1 = -10, z0 = 37.4, z1 = 41.6; box(x0, x1, 0, Y, z0, z1, 'conc', cc); ramp(-4.4, x1, 37.6, 40, Y); stairs('x', -18.2, -17, 38.6, 40.3, 0, Y);
    wall(x0, -14.6, z0, z0 + .28, Y, 1.2); wall(-14.6, -13.2, z0, z0 + .28, Y, .9); wall(-13.2, x1, z0, z0 + .28, Y, 1.2); wall(x1 - .28, x1, 40.05, z1, Y, 1.2); bags(-12.4, z1 - .25, 'x', 4, 5, Y); wall(x0, -14.4, z1 - .28, z1, Y, 1.2); wall(x0, x0 + .28, 40.4, z1 - .28, Y, .9);
    pal(-15.9, 40.7, 4, Y); prop('Barrel_01', -10.7, 41, .3, 1, Y); lampPost(-16.6, 38, Y); }

  // 六、碼頭和拍賣場：平地上的胸牆，跑去坐船的路上有東西擋
  wall(-11, -8, -48.9, -48.62, .02, 1.2); wall(-8, -6.8, -48.9, -48.62, .02, .9); wall(2.4, 5.4, -48.9, -48.62, .02, 1.2); wall(5.12, 5.4, -51, -48.9, .02, 1.2); bags(31, -31.7, 'x', 5, 5); bags(41.6, -31.7, 'x', 5, 5); bags(-18, -47.6, 'z', 5, 5);

  // ---------- 房子 ----------
  const base = (ax, c, a0, a1, out, h, holes, col) => { let p = a0; for (const [a, b] of [...holes, [a1, a1]]) { if (a - p > .05) { const l = Math.min(c, c + out), r = Math.max(c, c + out); ax === 'x' ? box(p, a, 0, h, l, r, 'conc', { c: col, col: 0 }) : box(l, r, 0, h, p, a, 'conc', { c: col, col: 0 }); } p = b; } };
  { const h = .8, c = 0x9d988c, t = .08; base('x', -19.875, -14.2, 22.2, t, h, [[0, 6]], c); base('x', -44.125, -14.2, 22.2, -t, h, [[-9, -7.2]], c); base('z', -14.125, -44.2, -19.8, -t, h, [[-33.6, -31.6]], c); base('z', 22.125, -44.2, -19.8, t, h, [[-34, -30]], c); } // 倉庫的水泥牆腳
  { const h = .7, c = 0x8f8a80, t = .06; base('z', -41.85, 19.8, 36.2, t, h, [[24.5, 30.5]], c); base('z', -58.15, 19.8, 36.2, -t, h, [], c); base('x', 19.85, -58.2, -41.8, -t, h, [[-52, -50.5]], c); base('x', 36.15, -58.2, -41.8, t, h, [], c); }
  { const h = .5, c = 0x7f7b72, t = .06; base('x', 33.875, 51.8, 62.2, -t, h, [[55, 57]], c); base('x', 44.125, 51.8, 62.2, t, h, [], c); base('z', 51.875, 33.8, 44.2, -t, h, [[40, 41.5]], c); base('z', 62.125, 33.8, 44.2, t, h, [], c); }
  const eave = (ax, c, a, b, y, out) => { const l = Math.min(c, c + out), r = Math.max(c, c + out); ax === 'x' ? box(a - .15, b + .15, y, y + .09, l, r, 'conc', { c: 0xb1aca0, col: 0 }) : box(l, r, y, y + .09, a - .15, b + .15, 'conc', { c: 0xb1aca0, col: 0 }); }; // 窗上的遮陽板
  for (const y of [0, 3.6]) { for (const [a, b] of [[37.2, 39.4], [40.6, 43], [51.4, 54], [55.4, 58.4]]) eave('x', 4.15, a, b, y + 2.62, .55); for (const [a, b] of [[38, 41], [46, 49], [54, 57]]) eave('x', -16.15, a, b, y + 2.62, -.55); eave('z', 35.85, -14, -11, y + 2.62, -.5); eave('z', 60.15, -13, -10, y + 2.62, .5); }
  for (const [x, z, w] of [[47.5, 4.2, 3.4]]) { box(x - w / 2, x + w / 2, 0, .1, z, z + .9, 'conc', { c: 0xa9a498, col: 0 }); } // 大門前的台階
  for (const [a, b, c, d] of [[35.5, 60.5, 4.15, 4.5], [35.5, 60.5, -16.5, -16.15]]) box(a, b, 8.2, 8.28, c, d, 'conc', { c: 0x8f8a80, col: 0 }); for (const [a, b] of [[35.5, 35.85], [60.15, 60.5]]) box(a, b, 8.2, 8.28, -16.15, 4.15, 'conc', { c: 0x8f8a80, col: 0 }); // 女兒牆壓頂
}
