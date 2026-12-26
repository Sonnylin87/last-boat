// 存檔與裝備規則
import { ITEMS, UPG, TASKS } from './data.js';
import { mk, grid, add, del, D, fits, tidy, stow, take, count, modKey } from './grid.js';
const KEY = 'lastboat1';
export let S = null;
const fresh = () => { const s = { v: 1, hero: 'wind', map: 'harbor', money: 12000, stash: grid(10, 10), eq: { main: null, main2: null, side: null, helm: null, armor: null, bag: null }, bag: grid(4, 2), safe: grid(2, 1), up: { stash: 0, safe: 0, hand: 0, body: 0 }, prog: {}, done: {}, stat: { raid: 0, out: 0, kill: 0, best: 0 }, opt: { sens: 1, vol: .8, q: '' } };
  s.eq.main = mk('bee', 1, { mag: 32 }); s.eq.side = mk('p9', 1, { mag: 15 }); s.eq.armor = mk('ar1'); s.eq.bag = mk('bg1'); s.bag = grid(5, 4); add(s.bag, mk('a9', 90)); add(s.bag, mk('a9', 60)); add(s.bag, mk('bandage', 3)); add(s.stash, mk('k4', 1, { mag: 30 })); add(s.stash, mk('a556', 90)); add(s.stash, mk('ar1')); add(s.stash, mk('medkit')); add(s.stash, mk('he1')); add(s.stash, mk('plate', 2)); return s; };
export function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch { /* 無痕模式 */ } if (!S || S.v !== 1) S = fresh();
  if (!S.hero) S.hero = 'wind'; if (!['harbor', 'airport', 'valley'].includes(S.map)) S.map = 'harbor'; if (!('main2' in S.eq)) S.eq.main2 = null; // 舊存檔沒有第二把主武器
  // 本機作弊：?money=1000000 加錢一次，加完就把網址改回來，重新整理不會再加
  const u = new URL(location.href), m = Math.floor(+u.searchParams.get('money')); if (m > 0 && /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(u.hostname)) { S.money = Math.min(1e9, S.money + m); save(); u.searchParams.delete('money'); history.replaceState(null, '', u); } return S; }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 同上 */ } };
export const reset = () => { S = fresh(); save(); };
export const setS = (o) => { S = o; };
export const up = (k) => UPG[k].v[S.up[k]];
export function applyUp() { S.stash.h = up('stash'); [S.safe.w, S.safe.h] = up('safe'); }
// 換背包：裡面的東西要裝得進新的格子才准換
export function setBag(it) { const c = it ? D(it).cap : [4, 2], n = grid(...c), old = S.bag.items.filter((i) => i !== it).map((i) => ({ i, x: i.x, y: i.y, r: i.rot })); for (const o of [...old].sort((a, b) => D(b.i).w * D(b.i).h - D(a.i).w * D(a.i).h)) { if (fits(n, o.i, o.x, o.y, o.r)) { n.items.push(o.i); continue; } const s = add2(n, o.i); if (!s) { for (const q of old) Object.assign(q.i, { x: q.x, y: q.y, rot: q.r }); return false; } } S.eq.bag = it; S.bag = n; return true; }
const add2 = (g, i) => { for (const rot of [0, 1]) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (fits(g, i, x, y, rot)) { Object.assign(i, { x, y, rot }); g.items.push(i); return true; } return false; };
export function give(id, n) { const st = ITEMS[id].stack || 1; let lost = 0; while (n > 0) { const k = Math.min(st, n), it = mk(id, k); if (ITEMS[id].gun) it.mag = ITEMS[id].gun.mag; if (!add(S.stash, it) && !(tidy(S.stash) && add(S.stash, it))) lost += it.n; n -= k; } return lost; }
// 修護甲的價錢：全壞修到滿是新品半價，修好再賣不會賺
export const fixCost = (it) => { const d = ITEMS[it.id]; return d.dur && it.dur < d.dur ? Math.max(10, Math.ceil(d.buy * .5 * (1 - it.dur / d.dur) / 10) * 10) : 0; };
// 出擊時記下配裝（只記買得到的），下次可以一鍵買齊
export function remember() { const eq = {}, it = {}; for (const k in S.eq) if (S.eq[k]) eq[k] = S.eq[k].id; if (!eq.main && !eq.main2 && !eq.side) return; for (const i of [...S.bag.items, ...S.safe.items]) if (D(i).buy && !D(i).slot && !D(i).mod) it[i.id] = (it[i.id] || 0) + i.n; S.last = { eq, it }; }
// 在存檔的複本上補齊缺的：先用倉庫裡的，不夠才買。next 是補完的存檔，還沒套用
export function refit() {
  if (!S.last) return null; const old = S; S = JSON.parse(JSON.stringify(S)); let cost = 0, full = false; const list = [], { eq, it } = S.last;
  for (const k of ['bag', 'main', 'main2', 'side', 'helm', 'armor']) {
    const id = eq[k], d = ITEMS[id]; if (!id || S.eq[k]) continue;
    let t = S.stash.items.filter((i) => i.id === id && (!d.dur || i.dur >= d.dur * .6)).sort((a, b) => (b.dur || b.mag || 0) - (a.dur || a.mag || 0) + (modKey(b).length - modKey(a).length) * 9)[0];
    if (t) { del(S.stash, t); t.rot = 0; } else if (d.buy) { t = mk(id, 1, d.gun ? { mag: d.gun.mag } : {}); cost += d.buy; } else continue;
    if (k === 'bag') setBag(t); else S.eq[k] = t; list.push(d.n);
  }
  for (const id in it) {
    const d = ITEMS[id], st = d.stack || 1; let w = it[id] - count(S.bag, id) - count(S.safe, id), put = 0;
    while (w > 0) {
      const n = Math.min(st, w), own = take(S.stash, id, n), t = mk(id, n), miss = stow(S.bag, t) ? 0 : t.n, used = n - miss; w -= n; put += used; cost += d.buy * Math.max(0, used - own);
      if (miss) { if (own > used) add(S.stash, mk(id, own - used)); full = true; break; }
    }
    if (put) list.push(d.n + (put > 1 ? '×' + put : ''));
  }
  const next = S; S = old; next.money -= cost; return { cost, list, full, next };
}
export const carried = () => [...Object.values(S.eq).filter(Boolean), ...S.bag.items, ...S.safe.items];
export const prog = (k, n, max) => { S.prog[k] = max ? Math.max(S.prog[k] || 0, n) : (S.prog[k] || 0) + n; };
export const tprog = (t) => Math.min(t.n, S.prog[t.k] || 0);
export { TASKS, del };
// 禮物連結 ?gift=代碼：每個瀏覽器只能領一次；這裡只放代碼的雜湊值
const GIFT = { 'ef11b2ae001322222772d3f2a751d34475b388a9989060f3b25d83a20c6863cc': 10000000 };
export async function gift() { const u = new URL(location.href), c = u.searchParams.get('gift'); if (!c || !crypto.subtle) return 0; const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c)))].map((b) => b.toString(16).padStart(2, '0')).join(''), n = GIFT[h]; u.searchParams.delete('gift'); history.replaceState(null, '', u); if (!n) return 0; const id = h.slice(0, 8); if (S.gifts?.includes(id)) return -1; (S.gifts ||= []).push(id); S.money += n; save(); return n; }
