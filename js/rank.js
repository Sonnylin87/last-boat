// 排位（2026-12-31）：段位、加減分、稱號。分數存在存檔的 S.rk，只在自己的瀏覽器，沒有全部玩家的排行榜
// rk = { p 分數, hi 到過的最高大段位, on 出擊要不要算排位, m 每張地圖拿過的分 }
import { MAPIDS } from './data.js';
export const TIERS = [['舢舨', '#9a8468'], ['漁船', '#8fa3a8'], ['渡輪', '#7fb0a0'], ['拖船', '#d8a24a'], ['貨輪', '#d8743f'], ['巡防艦', '#5fa8d8'], ['驅逐艦', '#7d86f0'], ['旗艦', '#d65fd0'], ['末班船長', '#ffcf5a']];
export const STEP = 100, BIG = STEP * 4, TOP = TIERS.length - 1, KILL = { scav: 4, guard: 6, rival: 10, boss: 30 };
const OUT = { easy: 20, hard: 35 }, LOSS = [0, 0, 15, 15, 15, 30, 30, 30, 30], TT = { 6: '排位獵人', 7: '排位戰將', 8: '排位戰神' }, RN = ['IV', 'III', 'II', 'I'], int = (v, a, b) => Number.isFinite(+v) ? Math.floor(Math.min(b, Math.max(a, +v))) : a;
export const tier = (p) => Math.min(TOP, Math.floor(p / BIG));
export function info(p) { const b = tier(p), top = b === TOP, s = Math.floor(p % BIG / STEP); return { b, c: TIERS[b][1], s: top ? 4 : s, n: TIERS[b][0] + (top ? '' : ' ' + RN[s]), top, at: top ? p - TOP * BIG : p % STEP }; }
export const best = (rk) => { let k = '', v = 0; for (const q of MAPIDS) if ((rk.m[q] || 0) > v) { v = rk.m[q]; k = q; } return k; };
// 稱號：最高三個段位才有，前面放拿最多分的地圖
export const title = (p, map, maps) => { const t = TT[tier(p)]; return t ? (map && Object.hasOwn(maps, map) ? maps[map].n : '末班船') + t : ''; };
export function cleanRank(o) { const rk = { p: int(o?.p, 0, 1e6), hi: 0, on: o?.on ? 1 : 0, m: {} }; rk.hi = Math.max(tier(rk.p), int(o?.hi, 0, TOP)); rk.p = Math.max(rk.p, rk.hi * BIG); for (const k of MAPIDS) { const v = int(o?.m?.[k], 0, 1e7); if (v) rk.m[k] = v; } return rk; }
// 一場打完：win 有沒有撤離、v 淨帶出多少錢、kp 擊殺分、mode easy/hard。擊殺分失敗也給；大段位到過就不會掉回去
export function settle(rk, { win, v, kp, mode, map }) {
  const p0 = rk.p, parts = []; let d = 0; const add = (n, k) => { d += k; if (k) parts.push([n, k]); };
  if (win) { add('撤離成功', OUT[mode] || OUT.easy); add('帶出物資', Math.min(15, Math.floor(Math.max(0, v) / 1e4))); } add('擊殺', kp); if (!win) add('行動失敗', -LOSS[tier(p0)]);
  rk.p = Math.max(rk.hi * BIG, p0 + d); const kept = rk.p !== p0 + d; rk.hi = Math.max(rk.hi, tier(rk.p)); if (d > 0) rk.m[map] = (rk.m[map] || 0) + d; return { p0, p1: rk.p, d: rk.p - p0, parts, kept };
}
// 徽章：段位名稱加四格小階；sm 小的（名單用）
export const badge = (p, sm) => { const i = info(p); return `<span class="rb${sm ? ' sm' : ''}${i.top ? ' tp' : ''}" style="--rk:${i.c}"><b>${i.n}</b>${i.top ? `<em>${i.at} 分</em>` : `<i>${[0, 1, 2, 3].map((q) => `<u class="${q <= i.s ? 'f' : ''}"></u>`).join('')}</i>`}</span>`; };
export const bar = (p) => { const i = info(p); return `<div class="rkp" style="--rk:${i.c}"><s style="width:${i.top ? 100 : i.at}%"></s></div>`; };
export const left = (p) => { const i = info(p); return i.top ? '已經是最高段位，分數會一直往上加' : `再 ${STEP - i.at} 分升上${info(p + STEP - i.at).n}`; };
// 結算畫面那一塊
export const endHTML = (r, tt) => { const a = info(r.p0), b = info(r.p1), up = r.p1 > r.p0 && a.n !== b.n, dn = r.p1 < r.p0 && a.n !== b.n; return `<div class="rke"><div>${badge(r.p1)}<strong class="${r.d < 0 ? 'mi' : ''}">${r.d < 0 ? '−' : '+'}${Math.abs(r.d)}</strong><span>${up ? `升上${b.n}` : dn ? `掉到${b.n}` : left(r.p1)}</span></div>${bar(r.p1)}<p>${r.parts.map(([n, k]) => `${n} ${k < 0 ? '−' : '+'}${Math.abs(k)}`).join('，') || '這場沒有加減分'}${r.kept ? '（大段位保護，不會再往下掉）' : ''}${tt ? `<b>${tt}</b>` : ''}</p></div>`; };
