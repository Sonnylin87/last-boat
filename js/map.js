// 舊港地圖：全部用程式擺放（牆、貨櫃、樓梯都是方塊，所以碰撞和導航可以直接從方塊算出來）
import { furnish } from './furni.js';
import * as THREE from 'three'; import { NEW1, setMap, TEX1, CONT, GLSL, corrugate, deck, levels, skip } from './harbor2.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { det, conts, detail, buildDetail, kit, off, resetDetail } from './detail.js';
import { NEW, tools } from './maps.js'; import { NEW2, parts } from './maps2.js'; import { KIND, boxMesh, propBox, extra } from './boxes.js'; import { SPOTS } from './spots.js'; import { DUEL } from './duelmap.js';
import { veg, buildVeg, resetVeg } from './veg.js'; export let tick = () => {};
export const B = { x: 70, z: 55 }; // 地圖半寬
export const cols = [];            // 碰撞方塊 {x0,x1,y0,y1,z0,z1}
let pcpu = null; function probeCpu(img, mx) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); pcpu = [g.getImageData(0, 0, c.width, c.height).data, mx]; }
// 某個位置上方/下方的環境光（給第一人稱的手和槍用）
export function lightAt(p, up, out) { const i = Math.min(PG.nx - 1, Math.max(0, Math.floor((p.x + B.x) / PG.s))), j = Math.min(PG.nz - 1, Math.max(0, Math.floor((p.z + B.z) / PG.s))), k = ((up ? 2 : 3) + (p.y - T(p.x, p.z) > 3 ? 6 : 0)) * PG.nz + j, o = (k * PG.nx + i) * 4, d = pcpu[0], f = (v) => (v / 255) ** 2.2 * pcpu[1]; return out.setRGB(f(d[o]), f(d[o + 1]), f(d[o + 2])); }
export const INDOOR = [];
export const boxes = [];           // 可搜索容器的位置 {t,x,y,z,r}
export const lamps = [];
export const EXITS = [], CAMPS = [], SPAWNS = [], ZONES = {}, AREAS = []; // 目前這張地圖的撤離點、敵人小隊、出生點、巡邏點、地名
export let cur = null; // 目前地圖的設定（見 maps.js 和下面的 HARBOR）
// 隊數按地圖面積算；大地圖的人集中在幾個區，所以封頂在這張地圖的重生點數
export const squadCount = (per) => Math.min(CAMPS.length, Math.max(2, Math.round(4 * B.x * B.z / per)));
const HARBOR = { id: 'harbor', n: '南埔港', d: '貨櫃場、倉庫、辦公樓，地方小、遭遇快', size: [70, 55], time: 1, bake: NEW1 ? 'bake_new' : 'bake', start: [0, 46], cam: [30, 17, 46, -6, 1, -8], indoor: [[-14, 22, 0, 8, -44, -20], [36, 60, 0, 7.4, -16, 4], [-58, -42, 0, 4.6, 20, 36], [8, 14, 0, 3.2, 40, 46], [52, 62, 0, 3.6, 34, 44], [27, 45, 0, 5, -46, -33]],
  exits: [
  { id: 'gate', n: '南門檢查哨', x: 0, z: 50, r: 4, d: '隨時可用' }, { id: 'boat', n: '接駁小船', x: -4, z: -51, r: 4, d: '先按 F 發信號，等 40 秒' },
  { id: 'sewer', n: '退潮排水口', x: -66, z: 15, r: 3.5, d: '剩 5 分鐘時退潮才會打開' }, { id: 'car', n: '黑市司機', x: 65, z: 11, r: 4, d: '車資 $2,500' },
],
  // 小隊的固定重生點，排在前面的先用；t 最多三人，普通只出前 e 個
  camps: [
  { z: 'up', p: [50, 3.6, -12], t: ['boss', 'guard', 'guard'], e: 3, stay: 1 }, { z: 'ware', p: [2, 0, -28], t: ['guard', 'guard', 'guard'], e: 3 },
  { z: 'yard', p: [-46, 0, -26], t: ['scav', 'scav', 'scav'], e: 3 }, { z: 'fuel', p: [50, 0, 28], t: ['rival', 'rival'], e: 2 }, { z: 'shop', p: [-44, 0, 27], t: ['scav', 'scav', 'scav'], e: 2 },
  { z: 'market', p: [38, 0, -36], t: ['scav', 'scav', 'guard'], e: 2 }, { z: 'gate', p: [4, 0, 44], t: ['scav', 'scav', 'scav'], e: 2 }, { z: 'tower', p: [-30, 0, 9], t: ['guard', 'guard'], e: 2 },
  { z: 'yard2', p: [14, 0, 14], t: ['rival', 'rival'], e: 2 }, { z: 'office', p: [33, 0, -2], t: ['guard', 'guard', 'guard'], e: 2 },
],
  spawns: [[-62, 48], [63, 49], [63, -46], [-64, -49], [30, 50]], zones: {
  yard: [[-60, -30], [-45, -20], [-30, -36], [-48, 2], [-28, -8], [-62, -6], ...(NEW1 ? [[-40.5, 2.6, -11.5]] : [])], ware: [[-10, -24], [2, -30], [10, -40], [18, -24], [3, -16], [24, -34]], office: [[48, 1], [40, -6], [56, -6], [33, -2], [48, 8]],
  shop: [[-50, 28], [-38, 27], [-50, 40], [-36, 14], ...(NEW1 ? [[-45.5, 4.85, 28.5]] : [])], fuel: [[36, 20], [46, 40], [50, 28], [64, 30], ...(NEW1 ? [[45.5, 2.4, 18.5]] : [])], yard2: [[0, 8], [14, 16], [-14, 22], [20, 34], [0, 34], ...(NEW1 ? [[25.5, 1.2, 15.5], [15.5, 1.2, -18]] : [])], gate: [[4, 44], [-12, 46], [18, 48], ...(NEW1 ? [[-13.5, 1.2, 39.5]] : [])], market: [[33.8, -39.5], [40, -35], [30, -35], [38, -44.2], [42, -39.5]], tower: [[-30, 3.6, 13], [-32, 3.6, 14.4]], up: [[50, 3.6, -12], [40, 3.6, -6], [57, 3.6, -11], [46, 3.6, 1]],
},
  areas: [['貨櫃場', -46, -22, 6], ['大倉庫', 4, -31, 8], ['辦公樓', 48, -5, 4], ['修車廠', -50, 29], ['油庫', 43, 29], ['泵房', 57, 40], ['停車場', 21, 21], ['拍賣場', 36, -40, 2], ['瞭望台', -31, 13]], rooms: [{ n: '機房', k: 'keycard', r: [52, 60, -4.4, 3.9], d: [55.7, 3.6, -4.4], at: '辦公樓二樓' }, { n: '檔案室', k: 'morse', r: [36, 44, -16, -7.6], d: [39.65, 3.6, -7.6], at: '辦公樓二樓西側' }, { n: '海關金庫', k: 'goldcard', r: [53.8, 59.2, -32.2, -26.8], d: [56.5, 0, -26.75], at: '辦公樓北邊的小屋' }], road: '港區道路', boss: '港務長',
  env: { sun: [-.55, .5, .42], sc: [1, .78, .52], se: 7.2, h: [1.05, .70, .44], m: [.60, .62, .72], z: [.24, .40, .72], fog: [0xc9a98c, .0048], water: { y: -1.7, z: -505 }, land: 1, wet: 1, far: [0xa79a98, 0x8f8785], exp: .95 }, build() { layout(); detail({ solid, box, H: INDOOR }); } };
export const MAPS = { harbor: HARBOR, ...NEW, ...NEW2, duel: DUEL };
let TEX = { asphalt: ['asphalt_02', 5], brick: ['brick_wall_006', 2.6], cont: ['container_gray', 2.6], iron: ['corrugated_iron_02', 2.4], floor: ['concrete_floor_02', 4], conc: ['concrete_wall_008', 3], plaster: ['grey_plaster_03', 3], tile: ['interior_tiles', 2], ground: ['ground', 1], pave2: ['concrete_tiles_02', 4], ltile: ['long_white_tiles', 2.4], panel: ['painted_plaster_wall', 5], wood: ['oak_wood_planks', 1.6], paint: ['painted_plaster_wall', 3], pave: ['concrete_pavers', 3], shut: ['worn_shutter', 2.6] }; const TEXS = [TEX, { ...TEX, ...TEX1 }];
const geo = {}; // 每種材質一堆三角形，最後合併成一個網格
const hex = (c) => new THREE.Color(c);
export function solid(x0, x1, y0, y1, z0, z1, o = {}) { const c = { x0, x1, y0: y0 + off.y, y1: y1 + off.y, z0, z1, ...o }; cols.push(c); return c; }
const quads = []; // 每個面在光照貼圖上佔一塊
function face(g, p, n, uv, c, w = 1) { const i = g.p.length / 3; if (off.y) p = p.map((q) => [q[0], q[1] + off.y, q[2]]); quads.push({ g, i, k: w, n, w: Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]), h: Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]) }); for (let k = 0; k < 4; k++) { g.p.push(...p[k]); g.n.push(...n); g.u.push(...uv[k]); g.c.push(c.r, c.g, c.b); } g.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
export function box(x0, x1, y0, y1, z0, z1, mat = 'conc', o = {}) {
  if (mat === 'glass') { const w = x1 - x0, d = z1 - z0, n = Math.max(1, Math.round(Math.max(w, d) / 1.3)); for (let i = 0; i < n; i++) { const u = (i + .5) / n; if (w > d) kit.bx(x0 + w * u, (y0 + y1) / 2, (z0 + z1) / 2, w / n - .03, y1 - y0, d, 0xffffff, 'sglass'); else kit.bx((x0 + x1) / 2, (y0 + y1) / 2, z0 + d * u, w, y1 - y0, d / n - .03, 0xffffff, 'sglass'); } } // 天窗切成一格一格，才能一片一片打破
  const g = geo[mat] ||= { p: [], n: [], u: [], c: [], i: [] }, s = 1 / ((TEX[mat]?.[1] || 1) * (o.s || 1)), c = hex(o.c ?? 0xffffff), W = o.d ?? 1;
  // o.in：某一面換材質（房子外牆的室內那面）{ 面: [材質, 顏色] }，面＝x X z Z d
  const side = (k, p, n, u) => { const t = o.in?.[k]; if (!t) return face(g, p, n, U(...u), c, W); const h = geo[t[0]] ||= { p: [], n: [], u: [], c: [], i: [] }, e = 1 / (TEX[t[0]]?.[1] || 1); face(h, p, n, [[u[0] * e, u[2] * e], [u[1] * e, u[2] * e], [u[1] * e, u[3] * e], [u[0] * e, u[3] * e]], hex(t[1]), W); };
  const q = o.fit ? (a, b) => [[0, 0], [a / b, 0], [a / b, 1], [0, 1]] : null, U = (a0, a1, b0, b1) => q ? q(a1 - a0, b1 - b0) : [[a0 * s, b0 * s], [a1 * s, b0 * s], [a1 * s, b1 * s], [a0 * s, b1 * s]];
  side('Z', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [x0, x1, y0, y1]); side('z', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [x0, x1, y0, y1]);
  side('X', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [z0, z1, y0, y1]); side('x', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [z0, z1, y0, y1]);
  face(g, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], U(x0, x1, z0, z1), c, W); if (y0 > .01) side('d', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [x0, x1, z0, z1]);
  if (o.col !== 0) { const q = solid(x0, x1, y0, y1, z0, z1); q.mt = mat; return q; }
}
// 牆：ax='x' 沿 x 走、c 是固定座標；holes = [起, 訖, 底, 頂]
const walls = [], rooms = [], stops = []; // 給房間擺設用：牆和門窗、每間房的用途、樓梯口
const room = (k, x, z, y = 0, o = {}) => rooms.push({ k, x, z, y: y + off.y, g: y === 0 ? .04 : 0, ...o });
function wall(ax, c, a0, a1, y0, y1, mat, holes = [], th = .3, o = {}) {
  walls.push({ ax, c, a0, a1, y0: y0 + off.y, y1: y1 + off.y, th, h: holes.map((h) => [h[0], h[1], h[2] + off.y, h[3] + off.y]) });
  const f = (a, b, l, h) => { if (b - a > .01 && h - l > .01) ax === 'x' ? box(a, b, l, h, c - th / 2, c + th / 2, mat, o) : box(c - th / 2, c + th / 2, l, h, a, b, mat, o); };
  let p = a0; for (const [a, b, l, h] of [...holes].sort((m, n) => m[0] - n[0])) { f(p, a, y0, y1); f(a, b, y0, l); f(a, b, h, y1); p = b; } f(p, a1, y0, y1);
}
const sacks = []; const inst = []; // 道具：同一種道具用一次繪製畫完
const DIM = {};
function prop(n, x, z, r = 0, s = 1, y = 0, solidOn = 1) { if (NEW1 && n === 'street_lamp_01') return lampPost(x, z, y); y += off.y; inst.push([n, x, y, z, r, s]); if (solidOn) later.push([n, x, z, r, s, y]); }
const later = [];
const put = (t, x, z, r = 0, y = 0) => boxes.push({ t, x, y: y + off.y, z, r });
const lamp = (x, y, z, c = 0xffd9a0, i = 1, d = 14, m = 0) => lamps.push({ x, y: y + off.y, z, c, i, d, m });

function container(x, z, ax, col, y = 0, open = 0) {
  const L = 6.06, W = 2.44, H = 2.6, hx = ax === 'x' ? L / 2 : W / 2, hz = ax === 'x' ? W / 2 : L / 2, o = { c: col, d: .8 }; conts.push({ x, y: y + off.y, z, ax, col, open });
  if (!open) { box(x - hx, x + hx, y, y + H, z - hz, z + hz, 'cont', o); }
  else { const t = .08; box(x - hx, x + hx, y + H - t, y + H, z - hz, z + hz, 'cont', o); box(x - hx, x + hx, y, y + .06, z - hz, z + hz, 'wood', { c: 0x8a7a68 }); // 一端敞開可以走進去
    if (ax === 'x') { box(x - hx, x + hx, y, y + H, z - hz, z - hz + t, 'cont', o); box(x - hx, x + hx, y, y + H, z + hz - t, z + hz, 'cont', o); open > 0 ? box(x - hx, x - hx + t, y, y + H, z - hz, z + hz, 'cont', o) : box(x + hx - t, x + hx, y, y + H, z - hz, z + hz, 'cont', o); }
    else { box(x - hx, x - hx + t, y, y + H, z - hz, z + hz, 'cont', o); box(x + hx - t, x + hx, y, y + H, z - hz, z + hz, 'cont', o); open > 0 ? box(x - hx, x + hx, y, y + H, z - hz, z - hz + t, 'cont', o) : box(x - hx, x + hx, y, y + H, z + hz - t, z + hz, 'cont', o); } }
  const e = .03; for (const a of [-1, 1]) for (const b of [-1, 1]) box(x + a * hx - .09, x + a * hx + .09, y, y + H + .02, z + b * hz - .09, z + b * hz + .09, 'metal', { c: hex(col).multiplyScalar(.55).getHex(), col: 0 }); void e;
}
function rack(x0, x1, z0, z1, h = 3.4) { // 倉儲貨架
  const lv = 3; for (let k = 0; k <= lv; k++) box(x0, x1, .12 + k * h / lv, .2 + k * h / lv, z0, z1, 'metal', { c: 0xb4562a, col: 0 });
  const ax = x1 - x0 > z1 - z0, n = Math.round((ax ? x1 - x0 : z1 - z0) / 2.4); for (let i = 0; i <= n; i++) for (const s of [0, 1]) { const x = ax ? x0 + (x1 - x0) * i / n : s ? x1 : x0, z = ax ? s ? z1 : z0 : z0 + (z1 - z0) * i / n; box(x - .05, x + .05, 0, h + .3, z - .05, z + .05, 'metal', { c: 0x2c4a6e, col: 0 }); }
  const rnd = mul(x0 * 31 + z0 * 17); for (let k = 0; k < lv; k++) for (let i = 0; i < n * 2; i++) { if (rnd() < .18) continue; const u = (i + .5) / (n * 2), x = ax ? x0 + (x1 - x0) * u : (x0 + x1) / 2, z = ax ? (z0 + z1) / 2 : z0 + (z1 - z0) * u, w = .36 + rnd() * .14, hh = .45 + rnd() * .4, y = .2 + k * h / lv; box(x - w, x + w, y, y + hh, z - w, z + w, 'wood', { c: [0xb89468, 0x9c8560, 0x7d8a92, 0xc4a57a][rnd() * 4 | 0], col: 0, s: .8 }); }
  solid(x0, x1, 0, h + .3, z0, z1);
}
const mul = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function stairs(ax, a0, a1, b0, b1, y0, y1, mat = 'conc') { { const s = Math.sign(a1 - a0), R = (u0, u1, v0, v1, y) => stops.push([...(ax === 'x' ? [Math.min(u0, u1), Math.max(u0, u1), v0, v1] : [v0, v1, Math.min(u0, u1), Math.max(u0, u1)]), y + off.y]); R(a0 - s * 1.1, a0 + s * 1, b0 - 1.1, b1 + 1.1, y0); R(a1 - s * 1.7, a1 + s * 1.7, b0 - .6, b1 + .6, y1); } const n = Math.round((y1 - y0) / .24); for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, h = y0 + (y1 - y0) * (i + 1) / n, l = Math.max(y0, h - .5); ax === 'x' ? box(Math.min(u, v), Math.max(u, v), l, h, b0, b1, mat) : box(b0, b1, l, h, Math.min(u, v), Math.max(u, v), mat); } }
function rail(ax, c, a0, a1, y) { const m = { c: 0xc9a227, col: 0 }, f = (a, b, l, h) => ax === 'x' ? box(a, b, l, h, c - .03, c + .03, 'metal', m) : box(c - .03, c + .03, l, h, a, b, 'metal', m); f(a0, a1, y + 1, y + 1.06); f(a0, a1, y + .5, y + .54); const n = Math.ceil((a1 - a0) / 1.6); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; f(a - .03, a + .03, y, y + 1); } ax === 'x' ? solid(a0, a1, y, y + 1.05, c - .05, c + .05, { thin: 1 }) : solid(c - .05, c + .05, y, y + 1.05, a0, a1, { thin: 1 }); }

function layout() {
  const { x: X, z: Z } = B;
  // 地面
  box(-X, X, -1, 0, -Z, Z, 'asphalt', { col: 0 }); box(-X, X, 0, .02, -Z, -47, 'pave', { col: 0 }); box(-X, X, -1.6, .25, -Z - .5, -Z, 'conc');
  // 黃線與停車格
  for (let i = 0; i < 12; i++) box(-18 + i * 4, -16 + i * 4, .0, .012, 38, 38.15, 'paint', { c: 0xd8b43a, col: 0 }); for (let i = 0; i < 7; i++) box(14 + i * 2.8, 14.1 + i * 2.8, 0, .012, 24, 29, 'paint', { c: 0xd0d0c8, col: 0 }); box(-X, X, .02, .03, -47.3, -47, 'paint', { c: 0xd8b43a, col: 0 });
  // 外牆（南門留缺口）
  wall('x', Z, -X, X, 0, 4.2, 'conc', [[-4, 4, 0, 4.2]], .5); wall('z', -X, -Z, Z, 0, 4.2, 'conc', [[13, 17, 0, 2.4]], .5); wall('z', X, -Z, Z, 0, 4.2, 'conc', [[8, 14, 0, 4.2]], .5);
  solid(-X, X, 0, 9, -Z - .6, -Z, { ghost: 1 }); solid(-4, 4, 0, 9, Z, Z + 1, { ghost: 1 }); solid(-X - 1, -X, 0, 9, 13, 17, { ghost: 1 }); solid(X, X + 1, 0, 9, 8, 14, { ghost: 1 });
  box(-X - 3, -X - .3, 0, 2.4, 12.6, 12.9, 'conc', { col: 0 }); box(-X - 3, -X - .3, 0, 2.4, 17, 17.3, 'conc', { col: 0 }); box(-X - 3, -X - 2.8, 0, 2.4, 13, 17, 'black', { col: 0 }); for (let i = 0; i < 9; i++) box(-X - .1, -X, 0, 2.4, 13.2 + i * .45, 13.25 + i * .45, 'metal', { c: 0x55504a, col: 0 });
  // 南門
  for (const s of [-1, 1]) box(s * 4.6 - .5, s * 4.6 + .5, 0, 5, Z - .6, Z + .4, 'brick'); box(-5.1, 5.1, 5, 5.5, Z - .6, Z + .4, 'conc'); box(-3.6, -.2, .9, 1.02, Z - 5, Z - 4.9, 'paint', { c: 0xd14a35, col: 0 });
  for (let i = 0; i < 3; i++) prop('concrete_road_barrier', 6.5 + i * 1.7, 48.5); prop('concrete_road_barrier', -6.5, 48, .4); prop('concrete_road_barrier', -8.2, 47.5, .2);
  // 警衛亭
  wall('x', 40, 8, 14, 0, 3.2, 'paint', [[9, 13, 1, 2.3]], .2, { c: 0xb9c2b4 }); wall('x', 46, 8, 14, 0, 3.2, 'paint', [], .2, { c: 0xb9c2b4 }); wall('z', 8, 40, 46, 0, 3.2, 'paint', [[42, 43.4, 0, 2.2]], .2, { c: 0xb9c2b4 }); wall('z', 14, 40, 46, 0, 3.2, 'paint', [[42, 45, 1, 2.3]], .2, { c: 0xb9c2b4 }); box(7.6, 14.4, 3.2, 3.4, 39.6, 46.4, 'conc'); box(8, 14, 0, .03, 40, 46, 'tile', { col: 0 });
  desk(11, 41, 0); put('desk', 11, 41); put('med', 13.6, 45.6, Math.PI, 1.2); prop('plastic_monobloc_chair_01', 11, 42.1, 3); lamp(11, 2.9, 43, 0xfff0d0, .8, 9);

  // ===== 大倉庫 =====
  const W = { c: 0x9fb0b5 }; box(-14, 22, 0, .04, -44, -20, 'floor', { col: 0 });
  wall('x', -20, -14, 22, 0, 8, 'iron', [[0, 6, 0, 4.4], [-11, -8, 4.6, 6.2], [10, 18, 4.6, 6.2]], .25, W); wall('x', -44, -14, 22, 0, 8, 'iron', [[-9, -7.2, 0, 2.4], [0, 8, 4.6, 6.2]], .25, W);
  wall('z', -14, -44, -20, 0, 8, 'iron', [[-33.6, -31.6, 0, 2.4], [-30, -24, 4.6, 6.2]], .25, W); wall('z', 22, -44, -20, 0, 8, 'iron', [[-34, -30, 0, 3.6], [-28, -22, 4.6, 6.2]], .25, W);
  // 屋頂留兩條天窗
  box(-14.4, 22.4, 8, 8.25, -44.4, -38, 'iron', { c: 0x77868a }); box(-14.4, 22.4, 8, 8.25, -36.6, -27.4, 'iron', { c: 0x77868a }); box(-14.4, 22.4, 8, 8.25, -26, -19.6, 'iron', { c: 0x77868a }); box(-14.4, 22.4, 8.05, 8.12, -38, -36.6, 'glass', { col: 0 }); box(-14.4, 22.4, 8.05, 8.12, -27.4, -26, 'glass', { col: 0 });
  for (let x = -12; x <= 20; x += 8) { box(x - .12, x + .12, 0, 8, -32.12, -31.88, 'metal', { c: 0x5c6468 }); box(x - .1, x + .1, 7.5, 7.9, -44, -20, 'metal', { c: 0x5c6468, col: 0 }); }
  rack(-11, -1.6, -41, -39.9); rack(-11, -1.6, -36.6, -35.5); rack(-11, -3, -28.6, -27.5); rack(-11, -3, -24.2, -23.1); rack(8.6, 9.7, -30, -22.4); rack(13, 14.1, -30, -22.4); rack(17.4, 18.5, -29, -22.4);
  // 夾層
  box(11, 22, 3.36, 3.6, -44, -35.5, 'metal', { c: 0x6a7278 }); for (const [x, z] of [[11.2, -43.8], [11.2, -35.7], [16.5, -35.7], [21.7, -35.7]]) box(x - .1, x + .1, 0, 3.4, z - .1, z + .1, 'metal', { c: 0x6a7278 });
  stairs('x', 3.4, 11, -43.7, -42.2, 0, 3.6, 'metalb'); rail('x', -35.5, 11, 22, 3.6); rail('z', 11, -42.1, -35.5, 3.6);
  put('safe', 20.9, -43.3, 0, 3.6); put('chest', 16, -43, 0, 3.6); desk(18.5, -37, 3.6, Math.PI); put('desk', 18.5, -37, Math.PI, 3.6); put('crate', 13, -36.6, Math.PI, 3.6); prop('steel_frame_shelves_01', 13, -43.6, 0, 1, 3.6);
  put('crate', 20.6, -41.5, -Math.PI / 2); put('tool', 14.5, -43.4); put('chest', -12.8, -42.5, .3); put('carton', -12.6, -21.4, .5); put('crate', 7, -26, 1.57); put('tool', 21.3, -26, -1.57); put('carton', 15.7, -21.2, 0); put('chest', 11.4, -31.4, 2.8); put('carton', 1, -38, 1);
  prop('industrial_storage_cart', 2.6, -34.5, .4); prop('hand_truck', -13, -30.6, 1.4); prop('wooden_crate_01', 6.6, -36, .2, 1.5); prop('wooden_crate_01', 6.6, -36, .5, 1.3, .53); prop('Barrel_01', 21, -38.6); prop('Barrel_01', 20.3, -38.9); prop('barrel_03', -13.2, -26); prop('trashbag', 5.2, -43, 2); prop('industrial_pastic_container', 3, -28, .5, 1.6); prop('industrial_pastic_container', 3.1, -28.9, 1.3, 1.6);
  lamp(-5, 6.8, -32, 0xffc27a, 1.5, 20); lamp(11, 6.8, -28, 0xffc27a, 2, 20); lamp(17, 6.8, -24, 0xffc27a, 1.4, 20); lamp(-9, 6.8, -39, 0xffc27a, 1.4, 20); lamp(16.5, 6.2, -40, 0xffe2b0, 1.2, 14);

  // ===== 辦公樓（兩層） =====
  const O = { c: NEW1 ? 0xb9b4ae : 0xd8cbb8 }, OU = NEW1 ? 'plaster' : 'brick', OV = NEW1 ? { c: 0xc4c5bb } : O, I = { c: 0xc3cabf }, H2 = 3.6, wn = (y) => [[37.2, 39.4], [40.6, 43], [51.4, 54], [55.4, 58.4]].map(([a, b]) => [a, b, y + 1, y + 2.4]);
  const PW = ['paint', 0xdcd8c8]; off.no.push([36, 60, -16, 4]);
  box(36, 60, 0, .04, -16, 4, 'tile', { col: 0 });
  for (const y of [0, H2]) {
    wall('x', 4, 36, 60, y, y + H2, y ? OU : 'brick', [...wn(y), y ? [45.4, 49.6, y + 1, y + 2.4] : [46, 49, 0, 2.5]], .3, { ...(y ? OV : O), in: { z: PW } }); wall('x', -16, 36, 60, y, y + H2, y ? OU : 'brick', [[38, 41, y + 1, y + 2.4], [46, 49, y + 1, y + 2.4], [54, 57, y + 1, y + 2.4]], .3, { ...(y ? OV : O), in: { Z: PW } });
    wall('z', 36, -16, 4, y, y + H2, y ? OU : 'brick', [y ? [-7, -5, y + 1, y + 2.4] : [-7, -5.4, 0, 2.3], [-14, -11, y + 1, y + 2.4]], .3, { ...(y ? OV : O), in: { X: PW } }); wall('z', 60, -16, 4, y, y + H2, y ? OU : 'brick', [y ? [-7, -5, y + 1, y + 2.4] : [-7, -5.4, 0, 2.3], [-13, -10, y + 1, y + 2.4]], .3, { ...(y ? OV : O), in: { x: PW } });
  }
  // 一樓隔間：走廊 z -7.6..-4.4
  wall('x', -7.6, 36, 60, 0, 3.36, 'paint', [[39, 40.3, 0, 2.2], [47, 48.3, 0, 2.2], [55, 56.3, 0, 2.2]], .16, I); wall('x', -4.4, 38.6, 60, 0, 3.36, 'paint', [[46, 49, 0, 2.6], [55, 56.3, 0, 2.2]], .16, I); wall('z', 44, -16, -7.6, 0, 3.36, 'paint', [], .16, I); wall('z', 52, -16, -7.6, 0, 3.36, 'paint', [[-10.4, -9.2, 0, 2.2]], .16, I); wall('z', 44.4, -4.4, 4, 0, 3.36, 'paint', [[-2.4, -1.1, 0, 2.2]], .16, I); wall('z', 51.4, -4.4, 4, 0, 3.36, 'paint', [], .16, I);
  // 樓板留樓梯口 x36.2..38.4, z -4..3.4
  box(38.4, 60, 3.36, 3.6, -16, 4, 'tile', { c: 0xb9b4a8 }); box(36, 38.4, 3.36, 3.6, -16, -4.2, 'tile', { c: 0xb9b4a8 }); box(36, 38.4, 3.36, 3.6, 3.4, 4, 'tile');
  stairs('z', 3.2, -4.2, 36.2, 38.2, 0, 3.6); rail('z', 38.45, -4.2, 3.8, 3.6);
  // 二樓
  wall('x', -7.6, 36, 60, 3.6, 7.2, 'paint', [[39, 40.3, 3.6, 5.8], [50, 52, 3.6, 5.9]], .16, I); wall('z', 44, -16, -7.6, 3.6, 7.2, 'paint', [], .16, I); wall('x', -4.4, 41, 60, 3.6, 7.2, 'paint', [[45, 46.4, 3.6, 5.8], [55, 56.4, 3.6, 5.8]], .16, I); wall('z', 41, -4.4, 4, 3.6, 7.2, 'paint', [], .16, I); wall('z', 52, -4.4, 4, 3.6, 7.2, 'paint', [], .16, I);
  box(35.6, 60.4, 7.2, 7.45, -16.4, 4.4, 'conc'); wall('x', 4.3, 35.6, 60.4, 7.45, 8.2, 'conc', [], .2); wall('x', -16.3, 35.6, 60.4, 7.45, 8.2, 'conc', [], .2); wall('z', 35.7, -16.4, 4.4, 7.45, 8.2, 'conc', [], .2); wall('z', 60.3, -16.4, 4.4, 7.45, 8.2, 'conc', [], .2); box(46, 49, 2.7, 2.85, 4.1, 5.6, 'conc', { col: 0 });
  put('med', 43.8, -12, -1.57, 1.2); put('carton', 37.2, -15, 0); put('carton', 37.3, -9, 1, 3.6); put('safe', 45, -15.2, 0, 3.6); put('safe', 59.2, -9, -1.57); put('chest', 58.6, -14.8, -.4, 3.6); put('crate', 57.5, -8.6, 3.14, 3.6);
  for (const x of [53.4, 55, 56.6, 58.2]) { box(x - .4, x + .4, 3.6, 5.7, 2.7, 3.7, 'black'); for (let k = 0; k < 8; k++) box(x - .3, x + .3, 3.8 + k * .22, 3.83 + k * .22, 2.68, 2.7, k % 3 ? 'ledg' : 'ledb', { col: 0 }); } put('server', 53.4, 2.7, 3.14, 3.6); put('server', 56.6, 2.7, 3.14, 3.6); put('server', 58.2, 2.7, 3.14, 3.6);
  for (const [k, x, z, y] of [['office', 40, -12, 0], ['staff', 48, -12, 0], ['office', 56, -12, 0], ['lobby', 48, 0, 0], ['canteen', 56, 0, 0], ['office', 40, -12, 3.6], ['boss', 52, -12, 3.6], ['office', 46.5, 0, 3.6], ['fill', 56, -1, 3.6]]) room(k, x, z, y);
  // 港務長的辦公室在二樓；檔案室和海關金庫要刷卡
  parts(KIT).strong(56.5, -29.5, 1); put('safe', 38.2, -15.3, 0, 3.6); put('file', 39.8, -15.4, 0, 3.6); put('mil', 41.6, -15.4, 0, 3.6); put('jewel', 43.4, -13, -1.57, 3.6);
  prop('korean_fire_extinguisher_01', 41.4, -4.9, 0, 1, 0, 0); prop('exterior_aircon_unit', 60.6, -2, 1.57);
  for (const [x, y, z] of [[48, 3, 0], [40, 3, -12], [56, 3, -12], [55, 3, 0], [42, 3, -2], [40, 6.7, -12], [46.5, 6.7, 0], [48, 6.7, -6], [56, 6.7, -12]]) lamp(x, y, z, 0xe8f2ff, .7); lamp(48, 3, -6, 0xe8f2ff, 1, 13); lamp(48, 6.7, -11.5, 0xffd9a0, 1.2, 13); lamp(56, 6.4, 0, 0x66c8ff, 1.1, 8); lamp(38, 6.7, -1, 0xe8f2ff, .8, 10);

  // ===== 修車廠 =====
  const G = { c: NEW1 ? 0xaaa39a : 0xc7b49a }; box(-58, -42, 0, .04, 20, 36, 'floor', { col: 0, c: 0x9a948a });
  wall('z', -42, 20, 36, 0, 4.6, 'brick', [[24.5, 30.5, 0, 3.4]], .3, G); wall('z', -58, 20, 36, 0, 4.6, 'brick', [[24, 27, 1.4, 2.8], [30, 33, 1.4, 2.8]], .3, G); wall('x', 20, -58, -42, 0, 4.6, 'brick', [[-52, -50.5, 0, 2.3]], .3, G); wall('x', 36, -58, -42, 0, 4.6, 'brick', [[-48, -44, 1.4, 2.8]], .3, G); box(-58.4, -41.6, 4.6, 4.85, 19.6, 36.4, 'iron', { c: 0x8a5a44 }); box(-42.2, -41.8, 3.4, 3.7, 24.3, 30.7, 'shut', { col: 0 });
  prop('covered_car', -50, 30.5, 1.57); put('tool', -57.4, 22, 1.57); put('tool', -55, 35.4, 3.14); put('carton', -44, 35, 2.6); put('crate', -57, 34.6, 2.2); put('med', -57.7, 28.5, 1.57, 1.3); prop('barrel_03', -43, 21.2); prop('barrel_03', -43.8, 21.1); prop('hand_truck', -46.5, 21, .3); prop('utility_box_01', -53.6, 20.6); prop('wooden_crate_01', -51, 35.3, .1, 1.6); lamp(-46, 4.1, 28, 0xffe0b0, 1.8, 14); lamp(-54, 4.1, 28, 0xffe0b0, 1.8, 14);
  for (let i = 0; i < 5; i++) { cyl(-40.8, .11 + i * .22, 33, .36, .22, 'rubber'); } solid(-41.2, -40.4, 0, 1.1, 32.6, 33.4);

  // ===== 貨櫃場 =====
  const C = NEW1 ? CONT : [0xb04a34, 0x3f6f9a, 0x4c7d57, 0xb98a35, 0x8a8f92, 0x7a4a6a];
  [[-61, -40, 0], [-54, -40, 1], [-47, -40, 2], [-40, -40, 3], [-61, -33, 4], [-50, -33, 0], [-43.5, -33, 1], [-61, -26, 2], [-54.5, -26, 5], [-40, -26, 4], [-33, -26, 0], [-52, -19, 1], [-45.5, -19, 3], [-34, -19, 2], [-61, -12, 0], [-54.5, -12, 4], [-41, -12, 1], [-34.5, -12, 5], [-61, -4, 3], [-47, -4, 0], [-40.5, -4, 2], [-29, -4, 1]].forEach(([x, z, c]) => container(x, z, 'x', C[c]));
  [[-54, -40, 4], [-61, -33, 1], [-50, -33, 3], [-61, -26, 0], [-33, -26, 1], [-45.5, -19, 4], [-61, -12, 5], [-34.5, -12, 0], [-47, -4, 2]].forEach(([x, z, c]) => container(x, z, 'x', C[c], 2.62));
  container(-30, -38, 'x', C[2], 0, 1); container(-26.5, -13, 'z', C[3], 0, 1); container(-66, -19, 'z', C[1], 0, -1); container(-53, 4, 'x', C[0], 0, -1); container(-24, -28, 'z', C[4]); container(-22, -20, 'z', C[0]); container(-33, 5, 'x', C[4], 0, 1);
  put('chest', -32, -38, 1.57, .06); put('crate', -26.5, -15, 0, .06); put('chest', -66, -17.2, 3.14, .06); put('crate', -51.2, 4, -1.57, .06); put('chest', -35, 5, 1.57, .06);
  put('carton', -57.6, -36.8, .4); put('tool', -37, -30, 1); put('carton', -48.6, -14.5, 2); put('carton', -66.5, -36, 1); prop('Barrel_01', -47, -29.4); prop('Barrel_01', -46.3, -29.2); prop('wooden_crate_01', -38, -16, .6, 1.7); prop('wooden_crate_01', -56, -8, 1.2, 1.7); prop('concrete_road_barrier', -24, 2, 1.2);
  // 橋式起重機
  for (const x of [-46, -28]) for (const z of [-53.4, -46]) solid(x - .5, x + .5, 0, 15, z - .5, z + .5);

  // ===== 油庫 =====
  for (const [x, z] of [[40, 24], [40, 34], [50, 22]]) { cyl(x, 3, z, 3.6, 6, 'white'); cyl(x, 6.15, z, 3.7, .3, 'metal'); for (const [a, b] of [[3.55, 1.5], [2.6, 2.6], [1.5, 3.55]]) solid(x - a, x + a, 0, 6.3, z - b, z + b); }
  box(43.6, 44, .5, .8, 22, 36, 'metal', { c: 0xa33a2a }); box(40, 52, .5, .8, 28.8, 29.1, 'metal', { c: 0xa33a2a }); box(34.5, 35, 0, .8, 18, 38.5, 'conc'); box(34.5, 46, 0, .8, 38.2, 38.7, 'conc');
  wall('x', 34, 52, 62, 0, 3.6, 'plaster', [[55, 57, 0, 2.3]], .25); wall('x', 44, 52, 62, 0, 3.6, 'plaster', [[55, 58, 1.2, 2.4]], .25); wall('z', 52, 34, 44, 0, 3.6, 'plaster', [[40, 41.5, 0, 2.3]], .25); wall('z', 62, 34, 44, 0, 3.6, 'plaster', [[37, 40, 1.2, 2.4]], .25); box(51.6, 62.4, 3.6, 3.85, 33.6, 44.4, 'conc'); box(52, 62, 0, .04, 34, 44, 'floor', { col: 0 });
  put('tool', 61.3, 35.2, -1.57); put('crate', 60.6, 43, 3.14); put('safe', 53, 43.3, 3.14); put('carton', 58, 43, 3); put('med', 52.2, 37, 1.57, 1.2); prop('machine', 59, 39.6, 1.57, .6); for (const [x, z] of [[63.6, 22], [64.3, 22.2], [64, 22.9], [47, 31.5], [47.7, 31.2], [55, 30]]) prop('barrel_03', x, z, x); put('carton', 65.5, 25, 1); lamp(57, 3.2, 39, 0xffe0b0, 1, 12);

  // ===== 漁獲拍賣場（開放式棚子） =====
  box(27, 45, 0, .04, -46, -33, 'tile', { col: 0, c: 0xc9d2d2 }); box(26.6, 45.4, 5.1, 5.3, -46.4, -41.4, 'iron', { c: 0x5f8f9c }); box(26.6, 45.4, 5.1, 5.3, -40.2, -32.6, 'iron', { c: 0x5f8f9c }); box(26.6, 45.4, 5.14, 5.2, -41.4, -40.2, 'glass', { col: 0 });
  for (const x of [28, 36, 44]) for (const z of [-45, -39.5, -34]) box(x - .13, x + .13, 0, 5.1, z - .13, z + .13, 'metal', { c: 0x4c7a86 }); wall('x', -46, 27, 45, 0, 2.8, 'paint', [[34.6, 37.4, 0, 2.8]], .2, { c: 0xc3d0d0 }); wall('z', 45, -46, -40.5, 0, 2.8, 'paint', [], .2, { c: 0xc3d0d0 });
  put('carton', 28, -39.6, 1.2); put('crate', 33.6, -44.9, 0); put('safe', 38.8, -45.4, 0); put('med', 44.85, -43, -1.57, 1.3); put('chest', 41.6, -39.4, 1.57); for (const x of [32, 40]) lamp(x, 4.7, -37, 0xf2f6ff, 1, 14); lamp(36, 4.7, -43.5, 0xf2f6ff, .9, 12);
  // ===== 瞭望台 =====
  { const T = { c: 0x6f7f84 }; box(-33, -28.6, 3.4, 3.6, 10.5, 15.5, 'metalb'); stairs('x', -39.6, -33, 10.5, 11.9, 0, 3.6, 'metalb'); for (const [x0, x1, z0, z1] of [[-33, -28.6, 10.5, 10.58], [-33, -28.6, 15.42, 15.5], [-28.68, -28.6, 10.5, 15.5], [-33, -32.92, 11.9, 15.5]]) box(x0, x1, 3.6, 4.6, z0, z1, 'iron', T); box(-33.4, -28.2, 6.2, 6.3, 10.1, 15.9, 'iron', { c: 0x8a5a44 }); for (const x of [-32.9, -28.7]) for (const z of [10.6, 15.4]) solid(x - .1, x + .1, 0, 6.2, z - .1, z + .1); put('chest', -29.4, 14.7, -1.57, 3.6); put('med', -30.8, 15.32, Math.PI, 4); lamp(-30.8, 5.9, 13, 0xffd9a0, .6, 9); }

  // ===== 中央廣場 =====
  prop('truck', 8, 6, .0, 1.15); prop('truck', -8, 28, 1.57, 1.15); prop('covered_car', 18, 26.5); prop('covered_car', 23.6, 26.6, 3.1); prop('covered_car', 29.2, 26.4); put('chest', 13.6, 6, 1.57); put('carton', -8, 33.6, 0);
  for (const [x, z, r] of [[-2, -10, 0], [0, -10, .1], [12, -8, 1.4], [20, 6, 1.57], [20, 8, 1.57], [-16, 10, .3], [-14, 10.6, .3], [2, 20, 0], [4, 20.1, 0], [-22, 34, 1.5], [26, 14, .6], [-30, 24, 1.57], [-30, 26, 1.6], [28, -6, 1.57], [28, -24, 1.5], [30, 40, .1], [-34, 44, 0]]) if (!skip(x, z)) prop('concrete_road_barrier', x, z, r);
  container(-20, 44, 'x', C[1]); container(24, -14, 'x', C[4]); container(-14, 2, 'z', C[2]); container(30, 30, 'z', C[5]); container(-30, 38, 'z', C[0], 0, -1); put('chest', -30, 40, 3.14, .06); container(48, -30, 'x', C[3]); container(48, -30, 'x', C[1], 2.62); container(56, -38, 'x', C[0], 0, 1); put('crate', 54.2, -38, 1.57, .06); container(62, -26, 'z', C[4]); container(40, -22, 'x', C[5]);
  for (const [x, z, s] of [[-18, 20, 1.8], [-17, 20.6, 1.5], [10, 22, 1.8], [32, -10, 1.8], [54, -22, 1.7], [-4, 14, 1.8], [22, 44, 1.7], [44, 14, 1.7], [-36, 20, 1.8]]) { prop('wooden_crate_01', x, z, x * 1.3, s); prop('wooden_crate_01', x + .1, z + .05, x * 1.3 + .2, s * .9, .35 * s); }
  for (const [x, z] of [[-24, 14], [2, -12], [26, 18], [-4, 42], [32, 12], [-36, 46], [34, 48], [25.4, -47.4]]) if (!skip(x, z)) prop('street_lamp_01', x, z, x, 1.25); put('tool', 43.6, -44.6, 0); put('carton', 44, 11, .4); put('carton', -34, 47.6, 1); if (!NEW1) put('crate', 29, 20, 2.6); put('tool', -20, 41.6, 3.14); put('chest', 60, -50, .4);
  prop('metal_trash_can', 34.6, 1, 1.57); prop('trashbag', 34.8, 2.6, 1); prop('trashbag', 34.7, -9, 2); prop('industrial_pastic_container', 25, -30, .3, 1.7); prop('hand_truck', 24, -37, .3);
  // 外牆壁柱、碉堡沙包、輪胎堆、棧板：把空曠的廣場切成一段一段的掩體
  for (let x = -66; x <= 66; x += 6) if (Math.abs(x) > 6) { box(x - .3, x + .3, 0, 4.5, 54.3, 54.75, 'conc', { c: 0xb8b2a6 }); } for (let z = -52; z <= 52; z += 6) { if (z < 10 || z > 19) box(-69.75, -69.3, 0, 4.5, z - .3, z + .3, 'conc', { c: 0xb8b2a6 }); if (z < 5 || z > 17) box(69.3, 69.75, 0, 4.5, z - .3, z + .3, 'conc', { c: 0xb8b2a6 }); } box(-70, 70, 4.2, 4.34, 54.6, 55.4, 'paint', { c: 0x8c3b2a, col: 0 });
  const N = NEW1 ? 5 : 4; bags(-1, 11, 'x', 6, N); bags(-3.2, 9, 'z', 5); bags(14, 34, 'x', 6, N); bags(-22, 18, 'z', 6, N); bags(27, 2, 'z', 6, N); bags(3, 42, 'x', 5); bags(44, 7.2, 'x', 5, N); bags(52, 7.2, 'x', 5, N); bags(-36, 30, 'z', 5); bags(-6, -15, 'x', 6, N); if (!skip(10, -16)) bags(10, -16, 'x', 5); bags(64, -14, 'z', 6, N);
  for (const [x, z, n] of [[-12, 17, 5], [-11.2, 17.3, 3], [16, -12, 5], [23, 33, 4], [-26, 32, 5], [-26.1, 31.2, 4], [32, 6, 5], [6, 14, 4]]) tyres(x, z, n);
  for (const [x, z, n] of [[-9, 9, 8], [18, 13, 7], [-16, 30, 9], [36, -27, 7], [-20, -2, 8], [10, 30, 6], [55, 13, 7]]) pal(x, z, n);
  container(6, -2, 'x', C[3]); container(-2, 30, 'z', C[4]); container(-24, 27, 'x', C[2]); container(16, 18, 'z', C[0], 0, 1); put('crate', 16, 16.2, 0, .06); if (!NEW1) container(16, 18, 'z', C[1], 2.62); container(-6, -4, 'z', C[1]); container(38, 12, 'x', C[5]);
  for (let x = -64; x <= 64; x += 8) { cyl(x, .3, -54.1, .2, .6, 'black'); cyl(x, .62, -54.1, .3, .12, 'black'); cyl(x, .05, -54.1, .36, .06, 'black'); }
  if (NEW1) deck({ box, solid, face, geo: (k) => geo[k] ||= { p: [], n: [], u: [], c: [], i: [] }, hex, bags, container, cyl, prop, stairs, rail, pal, put, lampPost });
  if (NEW1) levels({ box, solid, face, geo: (k) => geo[k] ||= { p: [], n: [], u: [], c: [], i: [] }, hex, bags, cyl, prop, stairs, rail, pal, put, lampPost, kit });
  // 接駁船棧板與停靠的大貨輪（只是背景）
  box(-8, 0, -.6, .1, -58, -55, 'wood', { col: 0 }); box(46, 58, 7, 21, -82, -66, 'metal', { c: 0xdad6cc, col: 0, d: .25 }); box(51, 54, 21, 26, -76, -72, 'metal', { c: 0xc05a2c, col: 0, d: .2 }); { const r = mul(7); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) for (let k = 0; k < 1 + r() * 3; k++) box(3 + i * 7, 9.3 + i * 7, 7.1 + k * 2.6, 9.7 + k * 2.6, -82.4 + j * 3.4, -79.9 + j * 3.4, 'cont', { c: C[r() * 6 | 0], col: 0, d: .22 }); }
}
function desk(x, z, y = 0, r = 0, w = 1.6) { const q = Math.abs(Math.sin(r)) > .5, hx = q ? .38 : w / 2, hz = q ? w / 2 : .38, m = { c: 0x7a5a40, col: 0 }; box(x - hx, x + hx, y + .72, y + .77, z - hz, z + hz, 'wood', m); for (const s of [-1, 1]) q ? box(x - hx + .04, x + hx - .04, y, y + .72, z + s * (hz - .25) - .2, z + s * (hz - .25) + .2, 'wood', m) : box(x + s * (hx - .25) - .2, x + s * (hx - .25) + .2, y, y + .72, z - hz + .04, z + hz - .04, 'wood', m); box(x - .2, x + .2, y + .77, y + 1.1, z - .03, z + .03, 'black', { col: 0 }); solid(x - hx, x + hx, y, y + .77, z - hz, z + hz); }
const cyls = []; function cyl(x, y, z, r, h, mat) { cyls.push([x, y + off.y, z, r, h, mat]); }
const at = (y, fn) => { const o = off.y; off.y = o + y; fn(); off.y = o; }; // 把一整組東西抬高
const bags = (x, z, ax, n, rows = 4, y = 0) => { const Y = off.y + y; for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) { const u = (i - (n - r % 2 - 1) / 2) * .62, j = ((i * 7 + r * 3) % 5 - 2) * .012; sacks.push(ax === 'x' ? [x + u, Y + r * .22 + .12, z + j, j * 4] : [x + j, Y + r * .22 + .12, z + u, 1.571 + j * 4]); } const h = n * .31; ax === 'x' ? solid(x - h, x + h, y, y + rows * .22 + .08, z - .22, z + .22) : solid(x - .22, x + .22, y, y + rows * .22 + .08, z - h, z + h); };
function lampPost(x, z, y = 0) { box(x - .22, x + .22, y, y + .45, z - .22, z + .22, 'conc', { c: 0xb5afa3 }); cyl(x, y + 4.2, z, .075, 7.6, 'metalb'); solid(x - .09, x + .09, y, y + 8, z - .09, z + .09); box(x - .04, x + 1.5, y + 7.9, y + 7.98, z - .04, z + .04, 'metal', { c: 0x8a9298, col: 0 }); box(x + 1.1, x + 1.75, y + 7.82, y + 7.9, z - .15, z + .15, 'metal', { c: 0x6a7074, col: 0 }); }
const tyres = (x, z, n) => { for (let i = 0; i < n; i++) cyl(x, .11 + i * .22, z, .38, .2, 'rubber'); solid(x - .34, x + .34, 0, n * .22, z - .34, z + .34); };
const pal = (x, z, n, Y = 0) => { for (let i = 0; i < n; i++) { const y = Y + i * .16; if (NEW1 && i === n - 1) for (let k = 0; k < 6; k++) box(x - .6 + k * .204, x - .42 + k * .204, y + .1, y + .125, z - .5, z + .5, 'wood', { col: 0, c: [0xa08a68, 0x8d7a5e, 0xab9674][(k * 7 + n) % 3] }); else box(x - .6, x + .6, y + .1, y + .14, z - .5, z + .5, 'wood', { col: 0, c: 0xb59a72 }); for (const u of [-.5, 0, .5]) box(x + u - .05, x + u + .05, y, y + .1, z - .5, z + .5, 'wood', { col: 0, c: 0x8f7650 }); } solid(x - .6, x + .6, Y, Y + n * .16, z - .5, z + .5); };

// 把所有面塞進一張 4096 的光照貼圖；遊戲和 Blender 用同一套算法，座標一定對得上
export const LM = 4096; let packed = 0;
let tick0 = null, root = null; const Tz = { on: 0, v: null, w: 0, h: 0, s: 2, x0: 0, z0: 0, max: 0, m: 0 };
// 地形高度：平地地圖是 0，有山的地圖查高度格
export function T(x, z) { if (!Tz.on) return 0; const u = Math.min(Tz.w - 1.001, Math.max(0, (x - Tz.x0) / Tz.s)), v = Math.min(Tz.h - 1.001, Math.max(0, (z - Tz.z0) / Tz.s)), i = u | 0, j = v | 0, f = u - i, g = v - j, a = Tz.v, k = j * Tz.w + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + Tz.w] * (1 - f) + a[k + Tz.w + 1] * f) * g; }
export function use(id) { // 選一張地圖：清掉舊的，把新地圖的設定倒進共用的容器
  if (cur?.id === id) return cur; const m = cur = MAPS[id]; setMap(id); TEX = TEXS[+NEW1]; furnLog.length = far.length = 0; for (const a of [walls, rooms, stops, cols, boxes, lamps, quads, sacks, inst, later, cyls, INDOOR, EXITS, CAMPS, SPAWNS, AREAS]) a.length = 0; for (const o of [geo, ZONES]) for (const k in o) delete o[k]; resetDetail(id); resetVeg(); packed = 0; off.y = 0; B.x = m.size[0]; B.z = m.size[1]; nav.w = B.x * 2; nav.h = B.z * 2; nav.G = null; PG.nx = B.x; PG.nz = B.z; Tz.on = 0; Tz.max = 0;
  if (m.height) { const mg = m.margin || 60; Tz.x0 = -B.x - mg; Tz.z0 = -B.z - mg; Tz.w = (B.x + mg) + 1; Tz.h = (B.z + mg) + 1; Tz.v = new Float32Array(Tz.w * Tz.h); for (let j = 0; j < Tz.h; j++) for (let i = 0; i < Tz.w; i++) { const y = Tz.v[j * Tz.w + i] = m.height(Tz.x0 + i * Tz.s, Tz.z0 + j * Tz.s); if (y > Tz.max) Tz.max = y; } Tz.on = 1; }
  INDOOR.push(...m.indoor); EXITS.push(...m.exits.map((e) => ({ ...e, y: T(e.x, e.z) }))); CAMPS.push(...m.camps.map((c) => ({ ...c, p: [c.p[0], c.p[1] ?? T(c.p[0], c.p[2]), c.p[2]] }))); SPAWNS.push(...m.spawns); Object.assign(ZONES, m.zones); AREAS.push(...m.areas); return m;
}
// 地形：每格一個四邊形，整片在光照貼圖上佔一大塊；頂點顏色就是草、土、岩石的顏色
const TD = 5; function ground() {
  if (!Tz.on) return null; const g = geo.ground = { p: [], n: [], u: [], c: [], i: [], e: [], gr: 1 }, { w, h, s: d, x0, z0, v } = Tz, tw = Math.ceil((w - 1) * d * TD), th = Math.ceil((h - 1) * d * TD), l = [], C = new THREE.Color(), at_ = (i, j) => v[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))], N = (i, j) => { const x = at_(i - 1, j) - at_(i + 1, j), z = at_(i, j - 1) - at_(i, j + 1), q = Math.hypot(x, 2 * d, z); return [x / q, 2 * d / q, z / q]; };
  const cc = [], nn = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = N(i, j); nn.push(n); cur.tint(C, x0 + i * d, z0 + j * d, at_(i, j), n[1]); cc.push([C.r, C.g, C.b]); }
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const o = g.p.length / 3; for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { const I = i + a, J = j + b, k = J * w + I; g.p.push(x0 + I * d, v[k], z0 + J * d); g.n.push(...nn[k]); g.u.push(I * d / 4, J * d / 4); g.c.push(...cc[k]); l.push((I * d * TD + 1) / LM, (J * d * TD + 1) / LM); } g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.l = new Float32Array(l); return [tw + 4, th + 4];
}
// 每個面離邊緣多遠：給倒角和掉漆用。跟別的面接在一起、或貼著地面的邊不算
function edges() {
  const H = new Map(), Es = []; for (const q of quads) { const P = (k) => q.g.p.slice((q.i + k) * 3, (q.i + k) * 3 + 3), a = q.n[0] ? 0 : q.n[1] ? 1 : 2, p = [0, 1, 2, 3].map(P), mt = q.g; mt.id ??= edges.n = (edges.n || 0) + 1; q.of = [0, 0, 0, 0]; [[0, 3], [1, 2], [0, 1], [3, 2]].forEach(([m, n], k) => { const A = p[m], C_ = p[n], run = [0, 1, 2].filter((t) => t !== a).sort((s, t) => Math.abs(A[t] - C_[t]) - Math.abs(A[s] - C_[s]))[0], ln = 3 - a - run, key = `${mt.id}|${a}${q.n[a]}|${Math.round(p[0][a] * 100)}|${run}|${Math.round(A[ln] * 100)}`, lo = Math.min(A[run], C_[run]), hi = Math.max(A[run], C_[run]), e = { q, k, lo, hi }; if (a !== 1 && run !== 1 && A[1] < T(A[0], A[2]) + .06) { q.of[k] = 1; return; } if (!H.has(key)) H.set(key, []); H.get(key).push(e); Es.push([key, e]); }); }
  for (const [key, e] of Es) { let s = 0; const L = H.get(key); if (L.length > 1) for (const o of L) if (o !== e) s += Math.max(0, Math.min(o.hi, e.hi) - Math.max(o.lo, e.lo)); if (s > (e.hi - e.lo) * .5) e.q.of[e.k] = 1; }
  for (const q of quads) { const e = q.g.e ||= new Float32Array(q.g.p.length / 3 * 4), [a, b, c, d] = q.of.map((v) => v * 9), f = [[0, q.w, 0, q.h], [q.w, 0, 0, q.h], [q.w, 0, q.h, 0], [0, q.w, q.h, 0]]; f.forEach((v, k) => e.set([v[0] + a, v[1] + b, v[2] + c, v[3] + d], (q.i + k) * 4)); }
}
export function geometry() {
  if (packed) return geo; packed = 1; const [TW, TH] = ground() || [0, 0]; cur.build(KIT); off.y = 0; for (let i = veg.length; i--;) if (off.no.some(([a, b, c, d]) => veg[i][1] > a && veg[i][1] < b && veg[i][3] > c && veg[i][3] < d)) veg.splice(i, 1); if (!/nospot/.test(location.search)) for (const [t, x, z, r, y] of SPOTS[cur.id] || []) put(t, x, z, r, y); furnish({ ...KIT, KIND, lamp, lamps }, rooms, walls, obst).forEach((l) => furnLog.push(l)); edges(); let D = 30; const P = 2;
  for (;; D *= .97) { let x = TW, y = 0, rh = 0, ok = true; const px = (v, k) => Math.max(2, Math.ceil(v * D * k)) + P * 2; for (const q of quads) { q.t = q.h > q.w; q.a = px(q.t ? q.h : q.w, q.k); q.b = px(q.t ? q.w : q.h, q.k); if (q.a > LM) ok = false; } if (!ok) continue; quads.sort((m, n) => n.b - m.b || n.a - m.a); for (const q of quads) { if (x + q.a > LM) { y += rh; rh = 0; x = y < TH ? TW : 0; if (x + q.a > LM) { y = TH; x = 0; } } if (y + q.b > LM) { ok = false; break; } q.x = x; q.y = y; x += q.a; rh = Math.max(rh, q.b); } if (ok) break; }
  for (const k in geo) if (!geo[k].gr) geo[k].l = new Float32Array(geo[k].p.length / 3 * 2);
  for (const q of quads) { const u0 = (q.x + P) / LM, v0 = (q.y + P) / LM, u1 = (q.x + q.a - P) / LM, v1 = (q.y + q.b - P) / LM, c = q.t ? [[u0, v0], [u0, v1], [u1, v1], [u1, v0]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; c.forEach((e, k) => q.g.l.set(e, (q.i + k) * 2)); }
  geometry.D = D; return geo;
}
// 看不到的不畫：家具按 18 公尺分區，太遠就藏起來；室內的東西只有走近才有即時影子
const far = [], under = (x, y, z) => INDOOR.some((r) => x > r[0] - .1 && x < r[1] + .1 && z > r[4] - .1 && z < r[5] + .1 && y > r[2] - .3 && y < r[3]);
export function cull(p, zoom = 1) { const zi = zoom * (under(p.x, p.y, p.z) ? 1 : .58); for (const m of far) { const s = m.boundingSphere, d = Math.hypot(s.center.x - p.x, s.center.y - p.y, s.center.z - p.z) - s.radius; m.visible = d < m.userData.far * (m.userData.io ? zi : zoom); m.castShadow = d < (m.userData.io ? 5 : 60); } }
// 下雪：雪片只存在鏡頭周圍的方塊裡，用屋頂高度圖擋掉，室內不會下雪
let rainM = null; export const setRain = (k) => { if (rainM) rainM.visible = !!k; };
function snowfall(scene, q) {
  rainM = null;
  const W = B.x * 2, H = B.z * 2, h = new Float32Array(W * H).fill(-50); for (const c of cols) { if (c.x1 - c.x0 < 1.5 || c.z1 - c.z0 < 1.5) continue; for (let i = Math.max(0, Math.floor(c.x0 + B.x)); i < Math.min(W, Math.ceil(c.x1 + B.x)); i++) for (let j = Math.max(0, Math.floor(c.z0 + B.z)); j < Math.min(H, Math.ceil(c.z1 + B.z)); j++) h[j * W + i] = Math.max(h[j * W + i], c.y1); }
  const t = new THREE.DataTexture(h, W, H, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; const n = q.low ? 2600 : 6500, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  if (!cur.env.snow) { // 雨：每滴兩個點連成一條短線，平常藏著，那一局下雨才顯示
    const r = new THREE.BufferGeometry(), k = q.low ? 1300 : 3200, a = new Float32Array(k * 6), e = new Float32Array(k * 2); for (let i = 0; i < k; i++) { for (let j = 0; j < 3; j++) a[i * 6 + j] = a[i * 6 + 3 + j] = Math.random(); e[i * 2 + 1] = 1; } r.setAttribute('position', new THREE.BufferAttribute(a, 3)); r.setAttribute('e', new THREE.BufferAttribute(e, 1));
    rainM = new THREE.LineSegments(r, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: ENV.uT, uH: { value: t }, uB: { value: new THREE.Vector2(B.x, B.z) } }, vertexShader: `attribute float e; uniform float uT; uniform sampler2D uH; uniform vec2 uB; varying float a;
      void main(){ vec3 S=vec3(30.,18.,30.), w=position*S; float k=fract(position.x*91.7+position.z*37.3); w.y-=uT*(13.+k*4.); w.x+=uT*1.6; w=mod(w-cameraPosition+S*.5,S)-S*.5+cameraPosition; float l=length(w-cameraPosition);
      a=smoothstep(.8,2.2,l)*(1.-smoothstep(10.,15.,l))*step(texture2D(uH,(w.xz+uB)/(2.*uB)).r,w.y)*(1.-e*.8); w+=e*vec3(-.05,.42,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(.82,.88,.95,a*.34); }' })); rainM.frustumCulled = false; rainM.renderOrder = 5; rainM.visible = false; rainM.name = 'rain'; scene.add(rainM); return;
  }
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: ENV.uT, uH: { value: t }, uB: { value: new THREE.Vector2(B.x, B.z) } }, vertexShader: `uniform float uT; uniform sampler2D uH; uniform vec2 uB; varying float a;
    void main(){ vec3 S=vec3(34.,18.,34.), w=position*S; float k=fract(position.x*91.7+position.z*37.3); w.y-=uT*(1.1+k*.8); w.x+=uT*.7+sin(uT*.9+k*40.)*.35; w.z+=uT*.25+cos(uT*.7+k*61.)*.35; w=mod(w-cameraPosition+S*.5,S)-S*.5+cameraPosition;
    vec4 v=viewMatrix*vec4(w,1.); float d=-v.z; a=smoothstep(.5,1.6,d)*(1.-smoothstep(12.,17.,length(w-cameraPosition)))*step(texture2D(uH,(w.xz+uB)/(2.*uB)).r,w.y); gl_Position=projectionMatrix*v; gl_PointSize=a<.01?0.:clamp((.018+.022*k)*projectionMatrix[1][1]*540./max(d,.3),1.,9.); }`, fragmentShader: `varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.5,1.55,1.65),a*.8*smoothstep(.5,.15,r)); }` })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'snowfall'; scene.add(m);
}
// 房間裡已經有什麼：碰撞方塊、箱子、沒有樓板的洞；keep 是要留空的地方，pts 是一定要走得到的點
function obst(x0, x1, Y, z0, z1) {
  const inn = (x, z) => x > x0 && x < x1 && z > z0 && z < z1, solid = [], keep = [], pts = [], fl = [];
  for (const c of cols) { if (c.x1 <= x0 + .02 || c.x0 >= x1 - .02 || c.z1 <= z0 + .02 || c.z0 >= z1 - .02) continue; if (c.y1 > Y + .12 && c.y0 < Y + 1.7) solid.push([c.x0, c.x1, c.z0, c.z1]); if (Math.abs(c.y1 - Y) < .3) fl.push(c); }
  for (const [, x, z, , s, y] of later) if (inn(x, z) && Math.abs(y - Y) < .4) solid.push([x - .5 * s, x + .5 * s, z - .5 * s, z + .5 * s]);
  for (const b of boxes) if (inn(b.x, b.z) && b.y > Y - .3 && b.y < Y + 1.8) { const k = KIND[b.t], q = Math.abs(Math.sin(b.r)) > .5, w = (k?.w || .8) / 2, d = (k?.d || .55) / 2, hx = q ? d : w, hz = q ? w : d, X = b.x + Math.sin(b.r) * (d + .45), Z = b.z + Math.cos(b.r) * (d + .45); if (b.t !== 'med') solid.push([b.x - hx, b.x + hx, b.z - hz, b.z + hz]); keep.push([Math.min(X, b.x) - .35, Math.max(X, b.x) + .35, Math.min(Z, b.z) - .35, Math.max(Z, b.z) + .35]); pts.push([X, Z]); }
  if (Y - T((x0 + x1) / 2, (z0 + z1) / 2) > .35) for (let x = x0 + .2; x < x1; x += .4) for (let z = z0 + .2; z < z1; z += .4) if (!fl.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)) solid.push([x - .2, x + .2, z - .2, z + .2]);
  for (const s of stops) if (Math.abs(s[4] - Y) < .4 && s[1] > x0 && s[0] < x1 && s[3] > z0 && s[2] < z1) { keep.push(s.slice(0, 4)); const p = [(Math.max(s[0], x0) + Math.min(s[1], x1)) / 2, (Math.max(s[2], z0) + Math.min(s[3], z1)) / 2]; pts.push(p); }
  for (const p of [...CAMPS.map((c) => c.p), ...Object.values(ZONES).flat().map((q) => q.length > 2 ? q : [q[0], T(q[0], q[1]), q[1]])]) if (inn(p[0], p[2]) && Math.abs(p[1] - Y) < 1) { keep.push([p[0] - .45, p[0] + .45, p[2] - .45, p[2] + .45]); pts.push([p[0], p[2]]); }
  return { solid, keep, pts };
}
export { rooms, walls }; export const furnLog = [];
const KIT = { ...kit, oy: () => off.y, no: off.no, EX: EXITS, SP: SPAWNS, inside: (x0, x1, h, z0, z1) => { const y = off.y; if (!INDOOR.some((r) => x0 >= r[0] - .5 && x1 <= r[1] + .5 && z0 >= r[4] - .5 && z1 <= r[5] + .5)) INDOOR.push([x0, x1, y, y + h, z0, z1]); }, rack, B, T, box, solid, wall, prop, put, lamp, container, stairs, rail, desk, cyl, at, room, bags, tyres, pal, mul, veg, hex };
export const PG = { nx: 70, nz: 55, s: 2, y: [1.1, 4.7] }; // 給人物和道具用的環境光格點
export const dump = (id) => { use(id); geometry(); const o = {}; for (const k in geo) o[k] = { p: geo[k].p.map((v) => +v.toFixed(4)), l: [...geo[k].l].map((v) => +v.toFixed(6)), c: geo[k].c.filter((_, i) => i % 12 < 3).map((v) => +v.toFixed(3)) }; const D2 = {}; for (const k in det) if (!['glow', 'pane', 'sglass', 'decal', 'stain', 'wire', 'city', 'leaf'].includes(k)) { const d = det[k], n = d.c.length / 3; let a = [0, 0, 0]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[j] += d.c[i * 3 + j] / n; if (k === 'rubber') a = [.01, .01, .01]; D2[k] = { p: d.p.map((v) => +v.toFixed(3)), i: d.i, a }; } const hy = []; for (let j = 0; j < PG.nz; j++) for (let i = 0; i < PG.nx; i++) hy.push(+T(i * 2 + 1 - B.x, j * 2 + 1 - B.z).toFixed(2)); return { id: cur.id, env: cur.env, hy, veg: veg.map((v) => v.slice(0, 7)), geo: o, det: D2, cyls, sacks, inst, lamps, boxes, PG, LM, D: geometry.D, tex: Object.fromEntries(Object.entries(TEX).map(([k, v]) => [k, v[0]])) }; };

// ---------- 導航：每公尺一格，可有多層 ----------
export const nav = { w: B.x * 2, h: B.z * 2, cells: null };
const hash = new Map(), HS = 6; function buildHash() { hash.clear(); for (const c of cols) for (let i = Math.floor(c.x0 / HS); i <= Math.floor(c.x1 / HS); i++) for (let j = Math.floor(c.z0 / HS); j <= Math.floor(c.z1 / HS); j++) { const k = i * 1000 + j; let a = hash.get(k); if (!a) hash.set(k, a = []); a.push(c); } }
const NONE = []; export function addCol(c) { cols.push(c); for (let i = Math.floor(c.x0 / HS); i <= Math.floor(c.x1 / HS); i++) for (let j = Math.floor(c.z0 / HS); j <= Math.floor(c.z1 / HS); j++) { const k = i * 1000 + j; if (!hash.has(k)) hash.set(k, []); hash.get(k).push(c); } return c; }
export function delCol(c) { c.off = true; const i = cols.indexOf(c); if (i >= 0) cols.splice(i, 1); for (const a of hash.values()) { const j = a.indexOf(c); if (j >= 0) a.splice(j, 1); } }
export const near = (x, z) => hash.get(Math.floor(x / HS) * 1000 + Math.floor(z / HS)) || NONE;
export function nearR(x, z, r) { const s = new Set(); for (const i of [Math.floor((x - r) / HS), Math.floor((x + r) / HS)]) for (const j of [Math.floor((z - r) / HS), Math.floor((z + r) / HS)]) for (const c of hash.get(i * 1000 + j) || NONE) s.add(c); return s; }
// 腳下的地面高度（只認比腳高 0.55 以內的檯面）
export function floorAt(x, z, y, r = .22, up = .55) { let h = T(x, z); for (const c of nearR(x, z, r)) if (!c.ghost && !c.off && !c.thin && c.y1 <= y + up && c.y1 > h && x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) h = c.y1; return h; }
export function push(p, r, h = 1.7, step = .55) { for (let k = 0; k < 2; k++) for (const c of nearR(p.x, p.z, r)) { if (c.off || c.y1 <= p.y + step || c.y0 >= p.y + h) continue; const nx = Math.min(c.x1, Math.max(c.x0, p.x)), nz = Math.min(c.z1, Math.max(c.z0, p.z)), dx = p.x - nx, dz = p.z - nz, l = Math.hypot(dx, dz); if (l >= r) continue; if (l > 1e-5) { p.x = nx + dx / l * r; p.z = nz + dz / l * r; } else { const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.z = c.z0 - r; else p.z = c.z1 + r; } } }
// 射線：回傳 {t, n}，t 是 0..1，沒碰到 t=1。沿路只查經過的格子
const seen = { id: 0 };
export function ray(a, b, sight) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 3)), id = ++seen.id; let best = 1, bn = null, bc = null;
  for (let s = 0; s <= n; s++) { const u = s / n; if (u - 3.2 / (L || 1) > best) break; for (const ox of [-.8, .8]) for (const oz of [-.8, .8]) for (const c of near(a.x + dx * u + ox, a.z + dz * u + oz)) {
    if (c.sid === id || c.off || c.ghost || c.thin) continue; c.sid = id; void sight; let t0 = 0, t1 = best, ax = -1, ok = true;
    const f = (o, d, lo, hi, i) => { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) ok = false; return; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; if (p > t0) { t0 = p; ax = i; } if (q < t1) t1 = q; if (t0 > t1) ok = false; };
    f(a.x, dx, c.x0, c.x1, 0); if (ok) f(a.y, dy, c.y0, c.y1, 1); if (ok) f(a.z, dz, c.z0, c.z1, 2); if (ok && t0 < best) { best = t0; bc = c; bn = ax === 0 ? [-Math.sign(dx), 0, 0] : ax === 1 ? [0, -Math.sign(dy), 0] : ax === 2 ? [0, 0, -Math.sign(dz)] : null; }
  } }
  if (!Tz.on) { if (dy < 0 && a.y + dy < 0) { const t = a.y / -dy; if (t < best) { best = t; bn = [0, 1, 0]; bc = null; } } }
  else if (Math.min(a.y, a.y + dy * best) < Tz.max) { const m = Math.max(1, Math.ceil(L / 1.4)); let p = 0; for (let s = 1; s <= m; s++) { let u = s / m; if (p >= best) break; if (a.y + dy * u < T(a.x + dx * u, a.z + dz * u)) { let lo = p; for (let k = 0; k < 7; k++) { const q = (lo + u) / 2; if (a.y + dy * q < T(a.x + dx * q, a.z + dz * q)) u = q; else lo = q; } if (lo < best) { best = lo; bc = null; const x = a.x + dx * lo, z = a.z + dz * lo, gx = T(x - .5, z) - T(x + .5, z), gz = T(x, z - .5) - T(x, z + .5), l = Math.hypot(gx, 1, gz); bn = [gx / l, 1 / l, gz / l]; } break; } p = u; } }
  return { t: best, n: bn, c: bc };
}
export const clear = (a, b) => ray(a, b).t >= .999;
export const TOWER = [[-41.5, 0, 11.3], [-32.2, 3.6, 11.3], [-30, 3.6, 13.8], [-32.2, 3.6, 11.3], [-41.5, 0, 11.3]]; // 測試用：走上瞭望台再下來
export function buildNav() {
  const W = nav.w, H = nav.h; nav.cells = new Array(W * H); nav.nodes = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i - B.x + .5, z = j - B.z + .5, cs = [...nearR(x, z, .4)], over = cs.filter((c) => !c.off && !c.tmp && x > c.x0 - .34 && x < c.x1 + .34 && z > c.z0 - .34 && z < c.z1 + .34), t0 = T(x, z), hs = new Set([t0]), inn = (c, u, w) => u > c.x0 + 1e-3 && u < c.x1 - 1e-3 && w > c.z0 + 1e-3 && w < c.z1 - 1e-3, on = (c) => { if (inn(c, x, z)) return true; if (!(x > c.x0 - 1e-3 && x < c.x1 + 1e-3 && z > c.z0 - 1e-3 && z < c.z1 + 1e-3)) return false; const u = x + (x < c.x0 + 1e-3 ? -.01 : x > c.x1 - 1e-3 ? .01 : 0), w = z + (z < c.z0 + 1e-3 ? -.01 : z > c.z1 - 1e-3 ? .01 : 0); return over.some((d) => d !== c && !d.ghost && !d.thin && Math.abs(d.y1 - c.y1) < .6 && inn(d, u, w)); }; /* 剛好在兩階交界才算，外側邊緣不算 */ for (const c of over) if (!c.ghost && !c.thin && c.y1 < t0 + (cur.navH || 5) && c.y1 > t0 - .2 && on(c)) { hs.add(c.y1); if (c.y0 <= t0 + .02 && c.y1 !== t0) hs.delete(t0); }
    const l = []; for (const h of [...hs].sort((a, b) => a - b)) if (!over.some((c) => c.y1 > h + .5 && c.y0 < h + 1.65)) { if (l.length && h - l[l.length - 1].y < .5) l.pop(); l.push({ x, y: h, z, i, j, e: null, g: Tz.on && h === t0 }); } nav.cells[j * W + i] = l; for (const n of l) { n.k = nav.nodes.length; nav.nodes.push(n); }
  }
  const at = (i, j) => i < 0 || j < 0 || i >= W || j >= H ? NONE : nav.cells[j * W + i], stepped = (n, m) => { const lo = Math.min(n.y, m.y), hi = Math.max(n.y, m.y), y = floorAt((n.x + m.x) / 2, (n.z + m.z) / 2, hi, .01, .02); return hi - lo <= 1 && y > lo + .1 && y < hi - .1; }, cross = (n, m) => { const x = (n.x + m.x) / 2, z = (n.z + m.z) / 2, h = Math.max(n.y, m.y); for (const c of near(x, z)) if (!c.off && !c.tmp && x > c.x0 - .18 && x < c.x1 + .18 && z > c.z0 - .18 && z < c.z1 + .18 && c.y1 > h + .5 && c.y0 < h + 1.65) return true; return false; }, link = (n, i, j) => at(i, j).find((m) => (Math.abs(m.y - n.y) <= (n.g && m.g ? .62 : .5) || stepped(n, m)) && !cross(n, m)); // cross：薄牆剛好在兩格中間
  // 陡樓梯：兩格中間還有一階就算走得過
  for (const n of nav.nodes) { n.e = []; const d = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const m = link(n, n.i + a, n.j + b); if (m) n.e.push(m, 1); return m; }); for (const [a, b, p, q] of [[1, 1, 0, 2], [1, -1, 0, 3], [-1, 1, 1, 2], [-1, -1, 1, 3]]) if (d[p] && d[q]) { const m = link(n, n.i + a, n.j + b); if (m && Math.abs(m.y - n.y) <= (n.g && m.g ? .62 : .5)) n.e.push(m, 1.42); } }
  // 只保留從南門走得到的格子，敵人就不會被指派到屋頂
  for (const n of nav.nodes) n.ok = 0; const s = nodeAt({ x: cur.start[0], y: T(...cur.start), z: cur.start[1] }, 1), q = [s]; s.ok = 1; while (q.length) { const n = q.pop(); for (let k = 0; k < n.e.length; k += 2) if (!n.e[k].ok) { n.e[k].ok = 1; q.push(n.e[k]); } }
}
export function nodeAt(p, any) { const I = Math.floor(p.x + B.x), J = Math.floor(p.z + B.z); let best = null, bd = 1e9; for (let r = 0; r < 5 && !(best && (!NEW1 || Math.abs(best.y - p.y) < 2)); r++) for (let j = J - r; j <= J + r; j++) for (let i = I - r; i <= I + r; i++) { if (i < 0 || j < 0 || i >= nav.w || j >= nav.h) continue; for (const n of nav.cells[j * nav.w + i]) { if (!any && !n.ok) continue; const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 3; if (d < bd) { bd = d; best = n; } } } return best; }
export function path(a, b) {
  let s = nodeAt(a); const g = nodeAt(b); if (!s || !g) return null; { const see = (n) => ray({ x: a.x, y: a.y + .8, z: a.z }, { x: n.x, y: n.y + .8, z: n.z }).t > .999; if (!see(s)) { let bd = 9; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) for (const n of nav.cells[(Math.floor(a.z + B.z) + j) * nav.w + Math.floor(a.x + B.x) + i] || NONE) { const d = Math.hypot(n.x - a.x, n.z - a.z) + Math.abs(n.y - a.y) * 3; if (n.ok && d < bd && see(n)) { bd = d; s = n; } } } } if (s === g) return [{ x: b.x, y: g.y, z: b.z }]; const N = nav.nodes.length; nav.G ||= new Float32Array(N); if (nav.G.length !== N) nav.G = new Float32Array(N); nav.G.fill(1e9); const from = new Map(), hp = [], G = nav.G;
  const up = (f, n) => { let i = hp.length; hp.push([f, n]); while (i) { const p = i - 1 >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } }, pop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[i][0] <= hp[c][0]) break; [hp[c], hp[i]] = [hp[i], hp[c]]; i = c; } } return r; };
  const h = (n) => (Math.hypot(n.x - g.x, n.z - g.z) + Math.abs(n.y - g.y)) * (Tz.on ? 1.25 : 1); G[s.k] = 0; up(h(s), s); let it = 0; while (hp.length && it++ < 60000) { const [f, n] = pop(); if (n === g) break; if (f > G[n.k] + h(n) + .001) continue; for (let k = 0; k < n.e.length; k += 2) { const m = n.e[k], c = G[n.k] + n.e[k + 1]; if (c < G[m.k] - 1e-4) { G[m.k] = c; from.set(m, n); up(c + h(m), m); } } }
  if (!from.has(g)) return null; const r = [g]; let n = g; while ((n = from.get(n)) && n !== s) r.push(n); r.reverse();
  const o = []; let p = s, i = 0; while (i < r.length) { let j = i; while (j + 1 < r.length && j - i < 14 && walk(p, r[j + 1])) j++; o.push(r[j]); p = r[j]; i = j + 1; } return o; // 拉直路徑
}
function walk(a, b) { const gr = a.g && b.g; if (!gr && Math.abs(a.y - b.y) > .02) return false; { const X = (b.z - a.z), Z = (a.x - b.x), L = Math.hypot(X, Z) || 1; for (const k of [-.24, .24]) for (const h of [.62, 1.5]) if (ray({ x: a.x + X / L * k, y: a.y + h, z: a.z + Z / L * k }, { x: b.x + X / L * k, y: b.y + h, z: b.z + Z / L * k }).t < .999) return false; } const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d * 2.5); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; for (const [u, v] of [[.28, 0], [-.28, 0], [0, .28], [0, -.28]]) if (!nav.cells[Math.floor(z + v + B.z) * nav.w + Math.floor(x + u + B.x)]?.some((m) => gr ? m.g : Math.abs(m.y - a.y) < .1)) return false; } return true; }

// ---------- 材質 ----------
// 間接光是 4070 用 Cycles 先算好的：場景用光照貼圖（lm），人物和道具用環境光格點；太陽直射與影子是即時的
export const ENV = { uLM: { value: null }, uPB: { value: null }, uMax: { value: new THREE.Vector2(1, 1) }, uSun: { value: null }, uHt: { value: null }, uPG: { value: new THREE.Vector4(70, 55, 70, 55) }, uT: { value: 0 }, uWet: { value: 1 }, uSk: { value: new THREE.Color(.6, .66, .8) }, uCN: { value: null }, uCl: { value: new THREE.Vector3(1, 0, 0) }, uAm: { value: new THREE.Color(1, 1, 1) }, uG0: { value: null }, uG1: { value: null }, uG2: { value: null }, uG3: { value: null } };
// 飄過去的雲影：一張會接起來的雲圖。cloud() 給 CPU 用（手上的槍也要一起變暗），兩邊算法要一樣
const CN = 128, CW = 190, cnD = (() => { const g = (n, seed) => { const a = []; for (let i = 0; i < n * n; i++) { const x = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; a.push(x - Math.floor(x)); } return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const q = (p, o) => a[(o % n) * n + p % n]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; }; }, L = [[4, .5], [8, .28], [16, .15], [32, .07]].map(([n, k], i) => [g(n, i + 1), k]), d = new Uint8Array(CN * CN); for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) d[y * CN + x] = 255 * L.reduce((t, [f, k]) => t + f(x / CN, y / CN) * k, 0); return d; })();
{ const d = new Uint8Array(CN * CN * 4); for (let i = 0; i < CN * CN; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = cnD[i], d[i * 4 + 3] = 255; const t = new THREE.DataTexture(d, CN, CN); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; ENV.uCN.value = t; }
export function cloud(p) { const c = ENV.uCl.value, t = ENV.uT.value, w = (v) => ((Math.floor(v * CN) % CN) + CN) % CN, n = cnD[w((p.z - c.z * p.y) / CW + t * .0034) * CN + w((p.x - c.y * p.y) / CW + t * .0055)] / 255, k = Math.min(1, Math.max(0, (n - .5) / .13)); return 1 - .72 * c.x * k * k * (3 - 2 * k); }
const CLOUD = 'directLight.color*=1.-.72*uCl.x*smoothstep(.5,.63,texture2D(uCN,(vWP.xz-uCl.yz*vWP.y)/%s.+uT*vec2(.0055,.0034)).r);'.replace('%s', CW), SHD = /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/;
// 大範圍的髒污、水窪、鏽斑：用世界座標的雜訊畫，貼圖就不會看起來一直重複
const NOI = `float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*13.7); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float fb2(vec2 p){ return n2(p)*.55+n2(p*2.1+5.)*.28+n2(p*4.3+11.)*.17; } float wet_=0.,roughnessFactor_=1.;`;
const FX = { asphalt: `{ vec2 g=vWP.xz+200.; float a=fb2(g*.11),w=fb2(g*.17+40.); wet_=smoothstep(.605,.655,w)*uWet; diffuseColor.rgb*=mix(.72,1.16,a)*mix(.86,1.05,fb2(g*1.3))*mix(1.,.62,smoothstep(.66,.74,fb2(g*.7+80.))*.6)*mix(1.,.72,smoothstep(.5,.62,w)*uWet)*mix(1.,.6,wet_); }`,
  pave: `{ vec2 g=vWP.xz+200.; float w=fb2(g*.3+9.); wet_=smoothstep(.62,.68,w)*uWet; vec2 t_=floor(g/2.); diffuseColor.rgb*=mix(.74,1.14,fb2(g*.2))*mix(.9,1.06,h2(t_))*mix(.88,1.06,fb2(g*1.7))*mix(1.,.7,smoothstep(.52,.64,w)*uWet); }`,
  floor: `{ vec2 g=vWP.xz+200.; diffuseColor.rgb*=mix(.7,1.16,fb2(g*.35))*mix(1.,.6,smoothstep(.6,.72,fb2(g*.8+30.))*.7); roughnessFactor_=mix(.55,1.1,fb2(g*.6+12.)); }`,
  cont: `{ vec2 g=vec2(vWP.x+vWP.z,vWP.y)+200.; float r=fb2(vec2(g.x*1.1,g.y*.9)); float k=smoothstep(.64,.78,r*.8+.2*n2(g*vec2(9.,5.))+.09*smoothstep(1.,0.,vWP.y)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(.88,1.08,fb2(vec2(g.x*2.2,g.y*.35))),vec3(.13,.05,.022)*(.6+r),k*.85); wet_=-k; }`,
  wall: `if(abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y)>.75){ vec2 g=vWP.xz+200.; float a=fb2(g*.6),b=fb2(g*3.1+9.); diffuseColor.rgb*=mix(.72,1.12,a)*mix(.88,1.06,b)*mix(vec3(1.),vec3(.52,.5,.42),smoothstep(.6,.74,fb2(g*.33+50.))*.6); } else { vec2 g=vec2(vWP.x+vWP.z,vWP.y)+200.; float n=fb2(g*vec2(.5,.5)),s=fb2(vec2(g.x*2.6,g.y*.22)); float y_=vWP.y-texture2D(uHt,(vWP.xz+uPG.zw)*.5/uPG.xy).r; diffuseColor.rgb*=mix(.8,1.1,n)*mix(vec3(1.),vec3(.66,.62,.56),smoothstep(.5,.78,s))*mix(vec3(.5,.47,.42),vec3(1.),smoothstep(-.15,.9+n*1.2,y_))*mix(1.,1.07,smoothstep(1.5,6.,y_)); }` };
// 室內牆：貼圖本身的污漬壓淡、去掉偏黃，只留局部水痕和手碰的髒
FX.room = `{ vec3 av=pow(textureLod(map,vec2(.5),10.).rgb,vec3(1.)); vec3 t_=diffuseColor.rgb/max(vColor.rgb,vec3(.01)); t_=mix(vec3(dot(av,vec3(.34))),t_,.42)*vec3(1.06,1.05,1.08); diffuseColor.rgb=t_*vColor.rgb; vec2 g=abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y)>.75?vWP.xz+200.:vec2(vWP.x+vWP.z,vWP.y)+200.; float n=fb2(g*.45),s=fb2(vec2(g.x*2.2,g.y*.2)),p=smoothstep(.56,.72,fb2(vec2(g.x*.21,g.y*.12)+31.)); diffuseColor.rgb*=mix(.9,1.07,n)*mix(vec3(1.),vec3(.72,.67,.6),smoothstep(.52,.76,s)*p); }`;
// 野外地面：頂點顏色決定是草、泥還是岩，再換成四張實拍感的貼圖；兩種大小疊在一起才看不出重複
FX.ground = `{ vec3 vc=max(vColor.rgb,vec3(.004)); vec2 g=vWP.xz; float rk=smoothstep(.68,.84,vc.b/vc.g),dt=smoothstep(1.,1.22,vc.r/vc.g)*(1.-rk),fo=smoothstep(.47,.62,fb2(g*.055+61.)+.12*(n2(g*1.7)-.5))*(1.-dt)*(1.-rk);
  vec2 a=g/2.6,b=mat2(.8,.6,-.6,.8)*g/8.3; vec2 rv=vec2(g.x*.7+g.y*.7,vWP.y*1.1+(g.x-g.y)*.55); vec3 c=vec3(0.); float w=1.-rk-dt-fo;
  #define GT(T,u,v) (mix(texture2D(T,u).rgb,texture2D(T,v).rgb,.42)/max(textureLod(T,vec2(.5),10.).rgb,vec3(.01)))
  #define GM(T) mix(vc,textureLod(T,vec2(.5),10.).rgb,.6)
  if(w>.01) c+=w*GT(uG0,a,b)*GM(uG0); if(fo>.01) c+=fo*GT(uG1,a,b)*textureLod(uG1,vec2(.5),10.).rgb; if(dt>.01) c+=dt*GT(uG2,a,b)*GM(uG2); if(rk>.01) c+=rk*GT(uG3,rv/3.4,rv.yx/9.)*GM(uG3);
  diffuseColor.rgb=c*mix(.78,1.16,fb2(g*.12+7.)); }`;
const FX2 = { ...FX, asphalt: GLSL.asphalt, cont: GLSL.cont, brick: GLSL.brick + FX.wall, room: FX.room + GLSL.worn.replace('WORN', 'if(w<.6) discard;') };
const FXK = { ground: 'ground', pave2: 'pave', asphalt: 'asphalt', pave: 'pave', floor: 'floor', cont: 'cont', iron: 'wall', brick: 'wall', conc: 'wall', plaster: 'wall', paint: 'room' };
// 即時影子只有玩家附近有，遠處改用 Cycles 算好的太陽遮蔽
const FAR = THREE.ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/, '$1\n { vec3 q_=abs(vDirectionalShadowCoord[i].xyz/vDirectionalShadowCoord[i].w-.5)*2.; float k_=smoothstep(.88,.98,max(q_.x,max(q_.y,q_.z))); directLight.color*=mix(1.,texture2D(uSun,vL).r,k_); }' + CLOUD);
const NEAR = THREE.ShaderChunk.lights_fragment_begin.replace(SHD, '$1\n ' + CLOUD);
// 倒角：離邊 2.5 公分內把法線往外彎，邊緣再提亮一點，方塊就不會像紙盒
const BEV = `{ vec4 e_=vE; float d_=min(min(e_.x,e_.y),min(e_.z,e_.w)), w_=max(.028,fwidth(d_)*1.3), k_=1.-smoothstep(0.,w_,d_), f_=clamp(.05/max(fwidth(d_),1e-4),0.,1.); if(k_>0.){ vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,nonPerturbedNormal),r2=cross(nonPerturbedNormal,dx); float dt=dot(dx,r1); vec3 gr=sign(dt)*(dFdx(d_)*r1+dFdy(d_)*r2)/max(abs(dt),1e-7); normal=normalize(normal-gr*k_*.7*f_); diffuseColor.rgb*=1.+k_*.1*f_; } }`;
function tyre(r, h) { // 輪胎：胎唇、胎壁、胎面兩道溝
  const P = [[.56, -.34], [.6, -.46], [.8, -.5], [.95, -.44], [1, -.32], [1, -.14], [.965, -.12], [.965, -.07], [1, -.05], [1, .05], [.965, .07], [.965, .12], [1, .14], [1, .32], [.95, .44], [.8, .5], [.6, .46], [.56, .34], [.62, .2], [.62, -.2], [.56, -.34]], g = new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a * r, b * h)), 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z) / r; if (q > .99 && Math.round(Math.atan2(z, x) / 6.2832 * 40) % 2 === 0) { p.setX(i, x * .98); p.setZ(i, z * .98); } } g.computeVertexNormals(); return g; }
const NOB = new Set(['asphalt', 'pave', 'pave2', 'floor', 'glass', 'ground', 'ledg', 'ledb']);
// 布料的織紋（含防撕裂格）和硬殼的細顆粒、髒污
function weave(s, cl) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP=position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', NOI + '\nvarying vec3 vBP; float gh_=0.;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g=vec2(vBP.x+vBP.z*.8,vBP.y+vBP.z*.35)+9.; float a=fb2(g*9.),b=fb2(g*38.+3.); vec2 w=g*${cl ? '900.' : '260.'}; float fd=clamp(1.4-fwidth(w.x)*.9,0.,1.); gh_=${cl ? '(sin(w.x*3.14)*sin(w.y*3.14)*.5+n2(w*.7)*.7)' : 'n2(w)'}*fd;${cl ? ' { vec2 r_=abs(fract(g*150.)-.5); float rp=(1.-smoothstep(.0,.07,min(r_.x,r_.y)))*clamp(1.3-fwidth(g.x*150.)*2.2,0.,1.); gh_+=rp*.45; }' : ''} diffuseColor.rgb*=mix(.74,1.16,smoothstep(.25,.75,a))*mix(.86,1.08,b)*(1.+${cl ? '.1' : '.06'}*(gh_-.35*fd)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.09,.065),smoothstep(.55,.8,a*.6+b*.4)*.3); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1); vec3 gr=sign(dt)*(dFdx(gh_)*r1+dFdy(gh_)*r2)/max(abs(dt),1e-9)*${cl ? '.00013' : '.00016'}; normal=normalize(normal-clamp(gr,-.6,.6)); }`); }
// 角色頁和第一人稱手臂：不吃地圖光照，只加布紋
export function studio(m, kind) { if (kind === 'char') return m; m.onBeforeCompile = (s) => weave(s, kind === 'gear'); m.customProgramCacheKey = () => 'st' + kind; return m; }
export function shade(m, lm, kind) { const nw = NEW1, fx = lm && (nw ? FX2[kind === 'brick' ? 'brick' : FXK[kind]] : FX[FXK[kind]]), bev = lm && !NOB.has(kind);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ENV); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec2 vL; ${lm ? 'attribute vec2 uv1; attribute vec4 aE; varying vec4 vE;' : ''} uniform float uT;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${lm ? 'vE=aE;' : ''}${kind === 'leaf' ? `{ vec3 q_=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
      #ifdef USE_INSTANCING
        q_=instanceMatrix[3].xyz;
      #endif
      float a_=smoothstep(0.,3.,position.y+uv.y*.4); transformed.x+=sin(uT*1.3+q_.x*.7+position.y*.8)*.05*a_; transformed.z+=sin(uT*1.7+q_.z*.6+position.x*1.3)*.045*a_; }` : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp_=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_;
      #endif
      vWP=(modelMatrix*wp_).xyz; vL=${lm ? 'uv1' : 'vec2(0.)'};`);
    if (nw && kind === 'cont' && fx) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GLSL.dent);
    if (kind === 'iron' || kind === 'cont') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n { float ff_=smoothstep(.003,.012,max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))); diffuseColor*=mix(texture2D(map,vMapUv),texture2D(map,vMapUv,5.),ff_*.85); }\n#endif'); // 浪板的細溝離遠了就糊掉，不然會閃成一條一條
    if (fx) s.fragmentShader = s.fragmentShader.replace('void main() {', NOI + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_MAP\n { float a_=max(.05,textureLod(map,vMapUv,10.).g); float b_=texture2D(map,vMapUv*.27+.31).g/a_; diffuseColor.rgb*=mix(1.,clamp(b_,.5,1.5),.55); }\n#endif\n' + fx).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor=mix(clamp(roughnessFactor*roughnessFactor_,.05,1.),.05,max(wet_,0.)); if(wet_<0.){ roughnessFactor=mix(roughnessFactor,.95,-wet_); metalnessFactor*=1.+wet_; }').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,max(wet_,0.)*.96));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec2 vL; ${lm ? 'varying vec4 vE;' : ''} uniform sampler2D uLM,uPB,uSun,uHt; uniform float uWet; uniform vec2 uMax; uniform vec4 uPG; uniform sampler2D uCN; uniform vec3 uCl,uAm; uniform float uT; ${kind === 'ground' && fx ? 'uniform sampler2D uG0,uG1,uG2,uG3;' : ''}${nw && kind === 'asphalt' && fx ? 'uniform sampler2D uGk,uGr;' : ''}
      vec3 lmc(vec3 q){ float k=smoothstep(.8,.97,q.r); return vec3(q.r,mix(q.g,min(q.g,q.r*.9),k),mix(q.b,min(q.b,q.r*.76),k)); } // 燈光太亮、超出上限時顏色會偏綠偏紫，拉回暖色
      vec3 dec(vec3 c,float m){ return pow(c,vec3(2.2))*m; }
      vec3 pf(vec2 g,float k,float y){ g=clamp(g,vec2(.5),uPG.xy-.5); vec3 a=texture2D(uPB,vec2(g.x/uPG.x,(g.y+k*uPG.y)/(uPG.y*12.))).rgb,b=texture2D(uPB,vec2(g.x/uPG.x,(g.y+(k+6.)*uPG.y)/(uPG.y*12.))).rgb; return dec(mix(a,b,y),uMax.y); }
      vec3 probe(vec3 p,vec3 n){ vec2 g=(p.xz+uPG.zw)*.5; float y=smoothstep(2.6,3.7,p.y-texture2D(uHt,g/uPG.xy).r); vec3 q=n*n; return pf(g,n.x>0.?0.:1.,y)*q.x+pf(g,n.y>0.?2.:3.,y)*q.y+pf(g,n.z>0.?4.:5.,y)*q.z; }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix); vec3 bl=${lm ? 'dec(lmc(texture2D(uLM,vL).rgb),uMax.x)' : 'probe(vWP+wn*.2,wn)'}; bl*=uAm; irradiance=bl*PI; radiance*=clamp(dot(bl,vec3(.33))*2.2,0.,1.)${nw && kind === 'asphalt' && fx ? '*mix(1.,.55,max(wet_,0.))' : ''}; }`); // 水窪不要比天空還亮
    if (kind === 'leaf') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor=material.specularColorBlended=vec3(0.); material.specularF90=0.;'); // 葉子背面不翻法線，才不會一半是黑的
    if (kind === 'old') s.fragmentShader = s.fragmentShader.replace('void main() {', NOI + '\nfloat ru_=0.;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>\n { vec2 g=vec2(vWP.x+vWP.z*.9,vWP.y+vWP.z*.2)+200.; float a=fb2(g*1.3),b=fb2(vec2(g.x*6.,g.y*1.1)),c=fb2(g*11.); ru_=smoothstep(.62,.76,a*.55+c*.33+b*.16); diffuseColor.rgb*=mix(.72,1.12,b)*mix(.86,1.06,c); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.052,.024)*(.5+c),ru_*.8); }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.95,ru_); metalnessFactor*=1.-ru_;');
    if (kind === 'leaf') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float g_=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(g_),diffuseColor.rgb,.8)*vec3(.85,.92,.68); }');
    if (nw && (kind === 'tank' || kind === 'city')) s.fragmentShader = s.fragmentShader.replace('void main() {', NOI + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n' + GLSL[kind]);
    if (nw && kind === 'decal') s.fragmentShader = s.fragmentShader.replace('void main() {', NOI + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n' + GLSL.worn.replace('WORN', 'diffuseColor.a*=smoothstep(.50,.70,w);'));
    if (kind === 'gear' || kind === 'hard') weave(s, kind === 'gear');
    if (kind === 'char' || kind === 'gear' || kind === 'hard') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float r_=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.); outgoingLight+=(diffuseColor.rgb*.75+.1)*probe(vWP+vec3(0.,.6,0.),vec3(0.,1.,0.))*smoothstep(.45,1.,r_)*.34; }\n#include <opaque_fragment>'); // 人物輪廓的天光，遠遠就看得出來
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', lm ? FAR : NEAR);
    if (bev) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BEV);
  }; m.customProgramCacheKey = () => (nw ? 'N' + kind : '') + (kind === 'iron' || kind === 'cont' ? 'wv' : '') + (lm ? 'lm' + (fx ? FXK[kind] : '') + (bev ? 'b' : '') : kind === 'leaf' ? 'pbl' : kind === 'char' ? 'pbc' : kind === 'gear' ? 'pbg' : kind === 'hard' ? 'pbh' : kind === 'old' ? 'pbo' : kind === 'decal' ? 'pbd' : 'pb'); return m;
}
// 依 40 公尺一格切開，看不到的區塊就不畫
function chunks(g, mat, add) { const S_ = 40, by = new Map(), ix = g.index.array, p = g.attributes.position.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, k = Math.floor((p[a] + 500) / S_) * 100 + Math.floor((p[a + 2] + 500) / S_); if (!by.has(k)) by.set(k, []); by.get(k).push(ix[i], ix[i + 1], ix[i + 2]); } for (const l of by.values()) { const h = new THREE.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(l); const b = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) b.expandByPoint(v.fromArray(p, i * 3)); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); add(new THREE.Mesh(h, mat)); } }
const KMS = []; let KM = null, props = null; const keep = new Set();
export async function build(scene_, q, onp, id = 'harbor') {
  if (root) { scene_.remove(root); root.traverse((m) => { if (m.isInstancedMesh) m.dispose(); if (m.geometry && !keep.has(m.geometry)) m.geometry.dispose(); }); root = null; for (const k of ['uLM', 'uPB', 'uSun', 'uHt']) ENV[k].value?.dispose(); cur = null; }
  use(id); const scene = root = new THREE.Group(); scene_.add(root); geometry(); ENV.uPG.value.set(PG.nx, PG.nz, B.x, B.z); ENV.uWet.value = cur.env.wet ?? 0;
  { const o = KMS[+!NEW1]; if (o) for (const k in o) for (const t of ['map', 'normalMap', 'roughnessMap']) o[k][t]?.dispose(); KM = KMS[+NEW1] || null; } // 另一套材質的貼圖先從顯示卡拿掉，回去時會自己再傳
  const tl = new THREE.TextureLoader(), M = KM || {}, Tx = (f, srgb) => { const t = tl.load('assets/tex/' + f + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = q.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  if (!KM) { if (!KMS.length) ['grass', 'forest', 'dirt', 'rock'].forEach((n, i) => { ENV['uG' + i].value = Tx('nat_' + n, 1); }); if (NEW1) { ENV.uGk = { value: Tx('ground_marks') }; ENV.uGr = { value: Tx('concrete_floor_02') }; } for (const k in TEX) { const n = TEX[k][0], arm = Tx(n + '_arm'); M[k] = new THREE.MeshStandardMaterial({ map: Tx(n, 1), normalMap: Tx(n + '_nor'), roughnessMap: arm, metalnessMap: arm, vertexColors: true, metalness: k === 'cont' || k === 'iron' ? .35 : 0 }); }
  const S = (c, r, m, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, vertexColors: true, emissive: e || 0, emissiveIntensity: e ? 2.5 : 0 });
  if (NEW1) M.cont.normalScale.set(.3, .3); Object.assign(M, { metal: S(0xffffff, .62, .35), metalb: S(0x8a9298, .6, .4), black: S(0x15171a, .5, .3), rubber: S(0x2b2a28, .92, 0), sack: S(0x8d7b58, .95, 0), white: S(0xc9ccc6, .5, .2), glass: S(0xaec8d0, .2, 0, 0x91a8b0), ledg: S(0x113311, 1, 0, 0x37ff7a), ledb: S(0x112233, 1, 0, 0x3aa0ff) });
  M.glass.transparent = true; M.glass.opacity = .35; M.glass.emissiveIntensity = .4; for (const k in M) shade(M[k], 1, k); for (const k in M) M['c_' + k] = shade(M[k].clone(), 0, k === 'rubber' ? 'hard' : NEW1 && k === 'white' ? 'tank' : undefined); KM = KMS[+NEW1] = M; } const cyM = {};
  { const dir = 'assets/' + cur.bake, im = await (await fetch(dir + '/meta.json')).json(), [L, pb, su] = await Promise.all(['lm.webp', 'probe.png', 'sun.webp'].map((f) => tl.loadAsync(dir + '/' + f))); su.flipY = su.generateMipmaps = false; su.minFilter = THREE.LinearFilter; su.format = THREE.RedFormat; ENV.uSun.value = su;
    const hd = new Float32Array(PG.nx * PG.nz); for (let j = 0; j < PG.nz; j++) for (let i = 0; i < PG.nx; i++) hd[j * PG.nx + i] = T(i * 2 + 1 - B.x, j * 2 + 1 - B.z); const ht = new THREE.DataTexture(hd, PG.nx, PG.nz, THREE.RedFormat, THREE.FloatType); ht.needsUpdate = true; ENV.uHt.value = ht; L.flipY = pb.flipY = false; L.generateMipmaps = pb.generateMipmaps = false; L.minFilter = pb.minFilter = THREE.LinearFilter; ENV.uLM.value = L; ENV.uPB.value = pb; ENV.uMax.value.fromArray(im.max); probeCpu(pb.image, im.max[1]); onp(); }
  for (const [x, y, z, r, h, mat] of cyls) { const g = (mat === 'rubber' ? tyre(r, h) : new THREE.CylinderGeometry(r, r, h, NEW1 && r > 2 ? 56 : 20)).toNonIndexed(), t = cyM[mat] ||= { p: [], n: [], u: [], c: [], i: [] }, a = g.attributes, o = t.p.length / 3; for (let i = 0; i < a.position.count; i++) { t.p.push(a.position.getX(i) + x, a.position.getY(i) + y, a.position.getZ(i) + z); t.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); t.u.push(a.uv.getX(i), a.uv.getY(i)); t.c.push(1, 1, 1); t.i.push(o + i); } }
  for (const [k, d, lm] of [...Object.entries(geo).filter((e) => e[0] !== 'glass').map(([k, d]) => [k, NEW1 && k === 'cont' ? corrugate(d) : d, 1]), ...Object.entries(cyM)]) { const g = new THREE.BufferGeometry(); if (lm) { g.setAttribute('uv1', new THREE.BufferAttribute(d.l, 2)); g.setAttribute('aE', new THREE.BufferAttribute(d.gr ? new Float32Array(d.p.length / 3 * 4) : d.e, 4)); } g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.setIndex(d.i); chunks(g, M[lm ? k : 'c_' + k], (m) => { m.castShadow = k !== 'glass' && !['asphalt', 'pave', 'pave2'].includes(k); m.receiveShadow = true; m.name = k; m.matrixAutoUpdate = false; scene.add(m); }); }
  // 道具
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pr = props || {}; if (!props) await Promise.all(['a', 'b', 'c', 'd'].map(async (f) => { const g = await gl.loadAsync(`assets/props_${f}.glb`); for (const o of [...g.scene.children]) pr[o.name] ||= o; onp(); })); if (!props) for (const n in pr) pr[n].traverse((m) => { if (m.isMesh) { keep.add(m.geometry); const br = /barrel/i.test(n); if (br && !m.material.sh_) { m.material.sh_ = 1; m.material.metalness = .35; m.material.color.set(/03/.test(n) ? 0xffffff : 0xdfe6e8).multiplyScalar(2.6); } shade(m.material, 0, br || /cart|truck|shelves|utility|aircon|trash_can|tool_chest/.test(n) ? 'old' : undefined); } }); props = pr;
  const by = {}; for (const i of inst) (by[i[0]] ||= []).push(i); const d = new THREE.Object3D(); for (const n in by) { const src = pr[n]; if (!src) { console.warn('缺道具', n); continue; } const bb = new THREE.Box3().setFromObject(src); DIM[n] = bb; src.updateMatrixWorld(true); const cell = {}; for (const q of by[n]) { const o = under(q[1], q[2], q[3]); (cell[(o ? 'i' : 'o') + Math.floor((q[1] + 500) / (o ? 18 : 30)) + '_' + Math.floor((q[3] + 500) / (o ? 18 : 30))] ||= []).push(q); } const sz = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
    for (const ck in cell) src.traverse((m) => { if (!m.isMesh) return; const L = cell[ck], io = ck[0] === 'i', im = new THREE.InstancedMesh(m.geometry, m.material, L.length); L.forEach(([, x, y, z, r, s], k) => { d.position.set(x, y, z); d.rotation.set(0, r, 0); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(k, d.matrix.clone().multiply(m.matrixWorld)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); const s1 = Math.max(...L.map((q) => q[5])) * sz; im.userData = { io, far: io ? Math.min(58, 20 + s1 * 20) : Math.min(210, 34 + s1 * 48) }; im.matrixAutoUpdate = false; far.push(im); scene.add(im); }); }
  { const im = new THREE.InstancedMesh(new RoundedBoxGeometry(.64, .25, .42, 3, .105), shade(new THREE.MeshStandardMaterial({ color: 0x7d6f56, roughness: .97 }), 0, 'gear'), sacks.length); sacks.forEach(([x, y, z, r], k) => { d.position.set(x, y, z); d.rotation.set(0, r, 0); d.scale.setScalar(1); d.updateMatrix(); im.setMatrixAt(k, d.matrix); im.setColorAt(k, new THREE.Color().setScalar(.8 + (k * 37 % 10) * .035)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }
  for (const [n, x, z, r, s, y] of later) { const b = DIM[n]; if (!b) continue; const c = Math.abs(Math.cos(r)), k = Math.abs(Math.sin(r)), hx = Math.min(b.max.x - b.min.x, 9) / 2 * s, hz = (b.max.z - b.min.z) / 2 * s, sl = n === 'street_lamp_01' ? .4 : .94; solid(x - (hx * c + hz * k) * sl, x + (hx * c + hz * k) * sl, y, y + b.max.y * s, z - (hx * k + hz * c) * sl, z + (hx * k + hz * c) * sl); }
  const tk = buildDetail(scene, shade, q, cur, chunks); buildVeg(scene, shade, solid); snowfall(scene, q); tick = (t) => { ENV.uT.value = t; tk(t); };
  M.props = pr; makeBoxes(scene, pr, M); buildDoor(scene, M);
  for (const l of lamps) if (!l.m) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, .08, .22), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: l.c, emissiveIntensity: 3 })); s.position.set(l.x, l.y + .1, l.z); scene.add(s); }
  buildHash(); buildNav(); return M;
}
// ---------- 容器外觀 ----------
function makeBoxes(scene, pr, M) {
  const src = { carton: pr.cardboard_box_01, tool: pr.metal_tool_chest, chest: pr.treasure_chest };
  for (const b of boxes) { b.far = under(b.x, b.y, b.z) ? 48 : 85; const nk = KIND[b.t], f = src[b.t] ? () => propBox(b.t, src[b.t], shade) : nk && (() => boxMesh(b.t, shade, Math.abs(Math.round(b.x * 3 + b.z)))); if (f) { const g = f(); g.traverse((m) => { if (m.isMesh) { m.receiveShadow = !m.userData.glass; m.castShadow = m.receiveShadow && b.far > 50; } }); g.position.set(b.x, b.y, b.z); g.rotation.y = b.r; scene.add(g); b.o = g; if (b.t !== 'med') { const bb = new THREE.Box3().setFromObject(g); solid(bb.min.x, bb.max.x, b.y, bb.max.y, bb.min.z, bb.max.z); } b.top = nk ? nk.h : .5; } else { const q = Math.abs(Math.sin(b.r)) > .5, d = b.t === 'desk' && cols.find((c) => b.x > c.x0 && b.x < c.x1 && b.z > c.z0 && b.z < c.z1 && Math.abs(c.y1 - b.y - .77) < .1), hw = d && (q ? d.z1 - d.z0 : d.x1 - d.x0) / 2; if (b.t === 'server' || d) { const g = extra(b.t, hw, shade); g.position.set(d ? (d.x0 + d.x1) / 2 : b.x, b.y, d ? (d.z0 + d.z1) / 2 : b.z); g.rotation.y = b.r; g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(g); b.o = g; } } if (!f) b.top = b.t === 'server' ? 1.2 : .8; b.p = new THREE.Vector3(b.x, b.y + b.top, b.z); }
}
// 刷卡房：cur.rooms 每間 { n 名稱, r 範圍 [x0,x1,z0,z1], d 門 [x, 地板高, z, 'z'＝門板朝東西], k 門卡種類, at 說明 }
export const doors = [];
function buildDoor(scene) {
  doors.length = 0; for (const q of cur.rooms) { const [x, y, z, ax] = q.d, g = new THREE.Group(), gold = q.k === 'goldcard', m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, .1), shade(new THREE.MeshStandardMaterial({ color: gold ? 0x6b5a34 : q.k === 'morse' ? 0x3a4038 : 0x3c5566, roughness: .4, metalness: .6 }))), l = new THREE.Mesh(new THREE.BoxGeometry(.12, .18, .05), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff3322, emissiveIntensity: 3 })), l2 = new THREE.Mesh(l.geometry, l.material), s = new THREE.Mesh(new THREE.BoxGeometry(1.1, .12, .115), new THREE.MeshStandardMaterial({ color: gold ? 0xd9a53a : q.k === 'morse' ? 0xd8c27a : 0x8fb4c8, roughness: .5 }));
    m.position.y = 1.1; m.castShadow = true; s.position.set(0, .5, 0); m.add(s); l.position.set(-.95, 1.3, -.15); l2.position.set(-.95, 1.3, .15); if (q.k === 'morse') { l.scale.set(1.5, 1.2, 1); l2.scale.copy(l.scale); for (const s_ of [-1, 1]) { const pd = new THREE.Mesh(new THREE.BoxGeometry(.24, .34, .05), new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: .5, metalness: .5 })); pd.position.set(-.95, 1.0, s_ * .13); g.add(pd); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.045, .045, .02), new THREE.MeshStandardMaterial({ color: 0xaeb6b2, roughness: .6 })); b.position.set(-.95 + (i % 3 - 1) * .065, 1.07 - (i / 3 | 0) * .075, s_ * .16); g.add(b); } } } g.add(m, l, l2); g.position.set(x, y, z); if (ax === 'z') g.rotation.y = Math.PI / 2; scene.add(g); doors.push({ ...q, p: new THREE.Vector3(x, y + 1.2, z), open: false, m, lt: l.material, c: ax === 'z' ? solid(x - .1, x + .1, y, y + 2.2, z - .7, z + .7) : solid(x - .7, x + .7, y, y + 2.2, z - .1, z + .1) }); }
}
// 不給編號就是全部的門一起開或關
export function setDoor(o, i = -1) { doors.forEach((q, k) => { if (i >= 0 && k !== i) return; q.open = !!o; q.m.visible = !o; q.c.off = !!o; q.lt.emissive.set(o ? 0x33ff66 : 0xff3322); q.lt.emissiveIntensity = 3; }); buildNav(); }
// 小地圖底圖
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
export function mapImg(k = 6) { // 俯瞰地圖：海、路面、建築、貨櫃分色，太小的東西不畫
  const c = document.createElement('canvas'), W = c.width = B.x * 2 * k, H = c.height = B.z * 2 * k, g = c.getContext('2d'), R = (x0, z0, x1, z1, m = 1.5) => g.fillRect((x0 + B.x) * k, (z0 + B.z) * k, Math.max(m, (x1 - x0) * k), Math.max(m, (z1 - z0) * k));
  g.fillStyle = '#22343a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#cfe8e312'; g.lineWidth = 1; for (let q = 0; q < Math.max(W, H); q += 10 * k) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, H); g.moveTo(0, q); g.lineTo(W, q); g.stroke(); }
  if (Tz.on) for (let z = -B.z; z < B.z; z += 1) for (let x = -B.x; x < B.x; x += 1) { const y = T(x + .5, z + .5), l = clampN((T(x - .5, z - .5) - T(x + 1.5, z + 1.5)) * .32 + .5 + y * .012, .12, 1), w = cur.env.water && y < cur.env.water.y - .02; g.fillStyle = w ? '#1b6480' : cur.paint?.(x, z, y) || `hsl(${y > .4 ? 128 : 170},${y > .4 ? 16 : 12}%,${10 + l * 24}%)`; R(x, z, x + 1, z + 1, k + .6); }
   g.shadowColor = '#0009'; g.shadowBlur = 10; g.fillStyle = '#3c545b'; for (const [a, b, , , d, e] of INDOOR) R(a, d, b, e); g.shadowBlur = 0;
  for (const o of cols) { const gy = T((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2); if (o.ghost || o.tree || o.y0 - gy > 1.2 || o.y1 - gy < .5) continue; const w = o.x1 - o.x0, d = o.z1 - o.z0, a = Math.max(w, d), b = Math.min(w, d); if (a < 1.1) continue; const cont = o.y1 - gy > 2.2 && o.y1 - gy < 3.2 && b > 2 && b < 3.2 && a > 5; g.fillStyle = cont ? '#c9784a' : o.y1 - gy > 2 ? '#d5e2df' : '#6c868c'; R(o.x0, o.z0, o.x1, o.z1); if (cont) { g.strokeStyle = '#0005'; g.strokeRect((o.x0 + B.x) * k, (o.z0 + B.z) * k, w * k, d * k); } } return c;
}
