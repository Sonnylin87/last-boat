// 格子背包：放置、自動整理、裝備欄
import { ITEMS, MODIDS, modFits } from './data.js';
let uid = 1; export const mk = (id, n = 1, o = {}) => ({ u: uid++ + Math.random().toString(36).slice(2, 6), id, n, ...(ITEMS[id].dur ? { dur: ITEMS[id].dur } : {}), ...(ITEMS[id].gun ? { mag: 0 } : {}), ...o });
export const D = (it) => ITEMS[it.id], size = (it, rot = it.rot) => rot ? [D(it).h, D(it).w] : [D(it).w, D(it).h];
// 槍裝上配件後的實際數值；同一組配件只算一次
const gc = new Map(); export const lookKey = (it) => modKey(it) + '|' + (it?.skin || ''); export const modKey = (it) => it?.mods ? Object.values(it.mods).sort().join() : '';
export function gunOf(it) {
  const g = it && D(it)?.gun; if (!g) return null; const mk_ = modKey(it); if (!mk_) return g; const k = it.id + '|' + mk_; let r = gc.get(k); if (r) return r; r = { ...g, adsT: 1, loud: 1 };
  for (const m of Object.values(it.mods)) { const q = ITEMS[m].mod; for (const f of ['rec', 'hip', 'ads', 'rl', 'rng', 'dmg', 'adsT', 'loud']) if (q[f]) r[f] = (r[f] ?? 1) * q[f]; if (q.mag) r.mag = Math.ceil(r.mag * q.mag); if (q.fovT) r.fov = q.fovT; for (const f of ['quiet', 'zoom', 'holo', 'laser']) if (q[f]) r[f] = 1; } gc.set(k, r); return r;
}
export const cleanMods = (id, m) => { const o = {}; if (m && typeof m === 'object') for (const v of Object.values(m)) if (typeof v === 'string' && Object.hasOwn(ITEMS, v) && modFits(id, v)) o[ITEMS[v].mod.s] = v; return Object.keys(o).length ? o : null; };
export function randMods(id, n) { const o = {}; for (let i = 0; i < n * 3 && Object.keys(o).length < n; i++) { const m = MODIDS[Math.floor(Math.random() * MODIDS.length)]; if (modFits(id, m) && Math.random() < 1.15 - ITEMS[m].r * .25) o[ITEMS[m].mod.s] = m; } return cleanMods(id, o); }
export const val = (it) => { const d = D(it); return Math.round(d.v * it.n * (d.dur ? .35 + .65 * it.dur / d.dur : 1) + (d.gun && it.mag ? it.mag * ITEMS[it.am || d.gun.ammo].v : 0) + (it.mods ? Object.values(it.mods).reduce((s, m) => s + ITEMS[m].v, 0) : 0)); };
export const grid = (w, h) => ({ w, h, items: [] });
export function fits(g, it, x, y, rot, skip) {
  const [w, h] = size(it, rot); if (x < 0 || y < 0 || x + w > g.w || y + h > g.h) return false;
  for (const o of g.items) { if (o === skip || o === it) continue; const [a, b] = size(o); if (x < o.x + a && o.x < x + w && y < o.y + b && o.y < y + h) return false; } return true;
}
export function spot(g, it) { for (const rot of [it.rot || 0, it.rot ? 0 : 1]) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (fits(g, it, x, y, rot)) return { x, y, rot }; return null; }
// 先疊進同類，再找空位；回傳 true＝全部放進去（沒放完時 it.n 會剩下）
export function add(g, it) {
  const st = D(it).stack; if (st) for (const o of g.items) if (o.id === it.id && o !== it && o.n < st) { const k = Math.min(st - o.n, it.n); o.n += k; it.n -= k; if (!it.n) return true; }
  while (st && it.n > st) { const p = { ...mk(it.id, st) }, s = spot(g, p); if (!s) return false; Object.assign(p, s); g.items.push(p); it.n -= st; }
  const s = spot(g, it); if (!s) return false; Object.assign(it, s); g.items.push(it); return true;
}
export const del = (g, it) => { const i = g.items.indexOf(it); if (i >= 0) g.items.splice(i, 1); return i >= 0; };
export const count = (g, id) => g.items.reduce((s, i) => s + (i.id === id ? i.n : 0), 0);
export function take(g, id, n) { let k = 0; for (const i of [...g.items]) if (i.id === id && k < n) { const q = Math.min(i.n, n - k); i.n -= q; k += q; if (!i.n) del(g, i); } return k; }
// 自動整理：同類疊在一起，再由大到小重排；三種排法都排不下就維持原樣
export function tidy(g) {
  for (const i of [...g.items]) { const st = D(i).stack; if (!st) continue; for (const o of g.items) if (o !== i && o.id === i.id && i.n && o.n >= i.n && o.n < st) { const k = Math.min(st - o.n, i.n); o.n += k; i.n -= k; } if (!i.n) del(g, i); }
  const old = g.items.map((i) => [i, i.x, i.y, i.rot]), long = (i) => Math.max(D(i).w, D(i).h);
  for (const by of [(p, q) => D(q).w * D(q).h - D(p).w * D(p).h, (p, q) => long(q) - long(p), (p, q) => D(q).h - D(p).h]) { g.items = []; let ok = true; for (const i of old.map((q) => q[0]).sort((p, q) => by(p, q) || p.id.localeCompare(q.id))) { const s = spot(g, { ...i, rot: 0 }); if (!s) { ok = false; break; } Object.assign(i, s); g.items.push(i); } if (ok) return true; }
  for (const [o, x, y, r] of old) Object.assign(o, { x, y, rot: r }); g.items = old.map((q) => q[0]); return false;
}
// 放進去；放不下就連同它一起重新整理再試
export function stow(g, it) { if (add(g, it)) return true; if (D(it).stack && it.n > D(it).stack) return false; g.items.push(it); if (tidy(g)) return true; del(g, it); return false; }
export const sum = (a) => a.reduce((s, i) => s + (i ? val(i) : 0), 0);
