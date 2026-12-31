// 存檔與裝備規則
import { ITEMS, UPG, TASKS, SKINS, KSKINS, KNIVES, modFits, PITY, MAPIDS, grades } from './data.js';
import { cleanRank } from './rank.js';
import { mk, grid, add, del, D, fits, tidy, stow, take, count, gunOf, cleanMods } from './grid.js';
const KEY = 'lastboat1';
export let S = null;
const fresh = () => { const s = { v: 1, hero: 'wind', map: 'harbor', money: 12000, stash: grid(10, 10), eq: { main: null, main2: null, side: null, helm: null, armor: null, bag: null }, bag: grid(4, 2), safe: grid(2, 1), up: { stash: 0, safe: 0, hand: 0, body: 0 }, prog: {}, done: {}, stat: { raid: 0, out: 0, kill: 0, best: 0 }, opt: { sens: 1, vol: .8, q: '' } };
  s.eq.main = mk('bee', 1, { mag: 32 }); s.eq.side = mk('p9', 1, { mag: 15 }); s.eq.armor = mk('ar1'); s.eq.bag = mk('bg1'); s.bag = grid(5, 4); add(s.bag, mk('a9', 90)); add(s.bag, mk('a9', 60)); add(s.bag, mk('bandage', 3)); add(s.stash, mk('k4', 1, { mag: 30 })); add(s.stash, mk('a556', 90)); add(s.stash, mk('ar1')); add(s.stash, mk('medkit')); add(s.stash, mk('he1')); add(s.stash, mk('plate', 2)); return s; };
// 每次開遊戲都另存一份上次的存檔（_b）；主檔壞掉就自動用它
const parse = (k) => { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v === 1 && o.stash && o.eq ? o : null; } catch { return null; } };
export const treasure = (d) => !d.slot && !d.ammo && !d.use && !d.mod && !d.card;
const rid = (n, c) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => c[b % c.length]).join('');
// 補上新版才有的欄位，舊存檔直接能用
function fill(o) { if (!/^[a-z0-9]{10}$/.test(o.uid || '')) o.uid = rid(10, 'abcdefghjkmnpqrstuvwxyz23456789'); if (!/^[1-9]\d{5}$/.test(o.room || '')) o.room = rid(1, '123456789') + rid(5, '0123456789'); o.fr ||= []; o.rk = cleanRank(o.rk); o.skins ||= {}; o.kns ||= {}; if (!o.kns[o.kn]) o.kn = ''; o.kts ||= {}; if (!o.kts[o.kt]) o.kt = ''; o.book ||= {}; o.show = Array.from({ length: 12 }, (_, i) => o.show?.[i] || null); return o; }
export function load() { let raw = null; try { raw = localStorage.getItem(KEY); } catch { /* 無痕模式 */ } S = parse(KEY); if (S) { try { localStorage.setItem(KEY + '_b', raw); } catch { /* 空間不夠就算了 */ } } else { try { if (raw) localStorage.setItem(KEY + '_bad', raw); } catch { /* 同上 */ } S = parse(KEY + '_b') || fresh(); } fill(S); navigator.storage?.persist?.().catch(() => {});
  if (!S.hero) S.hero = 'wind'; if (!MAPIDS.includes(S.map)) S.map = 'harbor'; if (!('main2' in S.eq)) S.eq.main2 = null; fixBag(); // 舊存檔沒有第二把主武器
  // 本機作弊：?money=1000000 加錢一次，加完就把網址改回來，重新整理不會再加
  const u = new URL(location.href), m = Math.floor(+u.searchParams.get('money')); if (m > 0 && /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(u.hostname)) { S.money = Math.min(1e9, S.money + m); save(); u.searchParams.delete('money'); history.replaceState(null, '', u); } return S; }
// 舊版的錯：卸下背包後格子沒變小。讀檔時改回口袋大小，放不下的移到倉庫
function fixBag() { if (S.eq.bag || S.bag.w * S.bag.h <= 8) return; const old = S.bag, ob = JSON.stringify(old), os = JSON.stringify(S.stash); S.bag = grid(4, 2); for (const i of [...old.items]) if (!add(S.bag, i) && !add(S.stash, i) && !(tidy(S.stash) && add(S.stash, i))) { S.bag = JSON.parse(ob); S.stash = JSON.parse(os); return; } }
export const hold = { on: 0 }; // 靶場裡不寫存檔
export const save = (bk) => { if (hold.on) return; try { if (bk) { const o = localStorage.getItem(KEY); if (o) localStorage.setItem(KEY + '_b', o); } localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 同上 */ } };
export const reset = () => { const { uid, room, fr } = S; S = fill({ ...fresh(), uid, room, fr }); save(1); }; // 好友和帳號編號留著，舊進度在備份裡
export function logBook() { for (const i of [...carried(), ...S.stash.items]) if (treasure(D(i))) S.book[i.id] = 1; for (const k of S.show) if (k) S.book[k] = 1; }
// 存檔碼：壓縮後的 JSON。讀進來時每一欄都檢查，不認得的丟掉
const flow = async (b, t) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
export async function packSave() { const z = await flow(new TextEncoder().encode(JSON.stringify({ ...S, name: localStorage.lastboat_name || '' })), new CompressionStream('gzip')); let t = ''; for (const c of z) t += String.fromCharCode(c); return 'LB1.' + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const nm = (v, a, b, d = a) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d, has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
function cleanItem(i) { if (!i || !has(ITEMS, i.id)) return null; const d = ITEMS[i.id], it = mk(i.id, Math.floor(nm(i.n, 1, d.stack || 1)), { x: Math.floor(nm(i.x, 0, 99)), y: Math.floor(nm(i.y, 0, 99)), rot: i.rot ? 1 : 0 }); if (d.gun) { const m = cleanMods(i.id, i.mods); if (m) it.mods = m; it.mag = Math.floor(nm(i.mag, 0, gunOf(it).mag)); if (grades(d.gun.ammo).includes(i.am)) it.am = i.am; if (has(SKINS, i.skin)) it.skin = i.skin; } if (d.dur) it.dur = nm(i.dur, 0, d.dur, d.dur); return it; }
function cleanGrid(g, w, h) { const o = grid(w, h); for (const i of (Array.isArray(g?.items) ? g.items : []).slice(0, 600)) { const it = cleanItem(i); if (it) fits(o, it, it.x, it.y, it.rot) ? o.items.push(it) : add(o, it); } return o; }
export function cleanSave(o) {
  if (!o || o.v !== 1 || !o.stash || !o.eq) throw Error('這不是末班船的存檔碼'); const s = fresh(), lv = {}; for (const k in UPG) lv[k] = Math.floor(nm(o.up?.[k], 0, UPG[k].c.length)); s.up = lv; s.money = Math.floor(nm(o.money, 0, 1e12)); if (/^[a-z]{1,12}$/.test(o.hero || '')) s.hero = ['wind', 'owl', 'rock', 'doc'].includes(o.hero) ? o.hero : 'wind'; if (MAPIDS.includes(o.map)) s.map = o.map;
  for (const k in s.eq) { const it = cleanItem(o.eq[k]); s.eq[k] = it && ITEMS[it.id].slot === (k === 'main2' ? 'main' : k) ? it : null; if (s.eq[k]) { delete it.x; delete it.y; delete it.rot; } } s.stash = cleanGrid(o.stash, 10, UPG.stash.v[lv.stash]); s.bag = cleanGrid(o.bag, ...(s.eq.bag ? ITEMS[s.eq.bag.id].cap : [4, 2])); s.safe = cleanGrid(o.safe, ...UPG.safe.v[lv.safe]);
  for (const t of TASKS) { if (o.done?.[t.id]) s.done[t.id] = 1; if (o.prog?.[t.k]) s.prog[t.k] = nm(o.prog[t.k], 0, 1e12); } for (const k in s.stat) s.stat[k] = Math.floor(nm(o.stat?.[k], 0, 1e12)); const p = o.opt || {}; Object.assign(s.opt, { sens: nm(p.sens, .3, 2.5, 1), vol: nm(p.vol, 0, 1, .8), auto: p.auto === 0 ? 0 : 1, q: ['low', 'mid', 'high'].includes(p.q) ? p.q : '' }); if ('gun' in p) s.opt.gun = nm(p.gun, 0, 1.4, 1); if ('real' in p) s.opt.real = p.real ? 1 : 0;
  if (Array.isArray(o.gifts)) s.gifts = o.gifts.filter((g) => /^[0-9a-f]{8}$/.test(g)).slice(0, 50); if (o.last?.eq) { const eq = {}, it = {}; for (const k in s.eq) if (has(ITEMS, o.last.eq[k])) eq[k] = o.last.eq[k]; for (const k in o.last.it || {}) if (has(ITEMS, k)) it[k] = Math.floor(nm(o.last.it[k], 0, 999)); const md = {}, sk = {}; for (const k of ['main', 'main2', 'side']) if (eq[k]) { const m = cleanMods(eq[k], o.last.md?.[k]); if (m) md[k] = m; if (has(SKINS, o.last.sk?.[k])) sk[k] = o.last.sk[k]; } s.last = { eq, it, md, sk }; }
  s.rk = o.rk; s.uid = o.uid; s.room = o.room; s.pity = Math.floor(nm(o.pity, 0, PITY - 1)); s.skins = {}; for (const k in o.skins || {}) if (has(SKINS, k)) s.skins[k] = 1; s.kns = {}; for (const k in o.kns || {}) if (has(KSKINS, k)) s.kns[k] = 1; s.kn = has(s.kns, o.kn) ? o.kn : ''; s.kts = {}; for (const k in o.kts || {}) if (has(KNIVES, k)) s.kts[k] = 1; s.kt = has(s.kts, o.kt) ? o.kt : ''; s.book = {}; for (const k in o.book || {}) if (has(ITEMS, k) && treasure(ITEMS[k])) s.book[k] = 1; s.show = (Array.isArray(o.show) ? o.show : []).map((k) => has(ITEMS, k) && treasure(ITEMS[k]) ? k : null);
  s.fr = (Array.isArray(o.fr) ? o.fr : []).slice(0, 60).filter((f) => /^[a-z0-9]{10}$/.test(f?.id || '')).map((f) => ({ id: f.id, n: String(f.n || '玩家').slice(0, 12), h: /^[a-z]{1,8}$/.test(f.h) ? f.h : 'wind', room: /^\d{6}$/.test(f.room) ? f.room : '', t: nm(f.t, 0, 1e14), c: Math.floor(nm(f.c, 0, 1e6)), sc: (Array.isArray(f.sc) ? f.sc : []).filter((k) => has(ITEMS, k)).slice(0, 12) })); return fill(s);
}
export async function readSave(t) {
  if (t === 'old') { const o = parse(KEY + '_b'); if (!o) throw Error('還沒有備份'); return cleanSave(o); } t = t.replace(/\s+/g, ''); if (!t.startsWith('LB1.') || t.length > 400000) throw Error('存檔碼不完整或貼錯了');
  let o; try { const b = atob(t.slice(4).replace(/-/g, '+').replace(/_/g, '/')), z = Uint8Array.from(b, (c) => c.charCodeAt(0)); o = JSON.parse(new TextDecoder().decode(await flow(z, new DecompressionStream('gzip')))); } catch { throw Error('存檔碼不完整或貼錯了'); } const s = cleanSave(o); if (typeof o.name === 'string' && o.name) localStorage.lastboat_name = o.name.slice(0, 8); return s;
}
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
export function remember() { const eq = {}, it = {}; for (const k in S.eq) if (S.eq[k]) eq[k] = S.eq[k].id; if (!eq.main && !eq.main2 && !eq.side) return; for (const i of [...S.bag.items, ...S.safe.items]) if (D(i).buy && !D(i).slot && !D(i).mod) it[i.id] = (it[i.id] || 0) + i.n; const md = {}, sk = {}; for (const k of ['main', 'main2', 'side']) { if (S.eq[k]?.mods) md[k] = { ...S.eq[k].mods }; if (S.eq[k]?.skin) sk[k] = S.eq[k].skin; } S.last = { eq, it, md, sk }; }
// 在存檔的複本上補齊缺的：先用倉庫裡的，不夠才買。next 是補完的存檔，還沒套用
export function refit() {
  if (!S.last) return null; const old = S; S = JSON.parse(JSON.stringify(S)); let cost = 0, full = false; const list = [], { eq, it, md = {}, sk = {} } = S.last;
  // 把上次的配件和槍皮裝回去：倉庫有就用，沒有就買；原本佔著位置的配件收回倉庫
  const dress = (t, k) => {
    for (const [s, id] of Object.entries(md[k] || {})) {
      if (!has(ITEMS, id) || t.mods?.[s] === id || !modFits(t.id, id)) continue; const own = take(S.stash, id, 1), old = t.mods?.[s]; if (!own && !ITEMS[id].buy) continue; if (old && !add(S.stash, mk(old))) { if (own) add(S.stash, mk(id)); full = true; continue; }
      if (!own) cost += ITEMS[id].buy; t.mods = { ...t.mods, [s]: id }; list.push(ITEMS[id].n);
    } const x = (t.mag || 0) - gunOf(t).mag; if (x > 0) { add(S.stash, mk(t.am || D(t).gun.ammo, x)); t.mag -= x; } if (sk[k] && S.skins[sk[k]] && t.skin !== sk[k]) { t.skin = sk[k]; list.push(`槍皮「${SKINS[sk[k]].n}」`); }
  }, fit = (i, k) => { const w = Object.values(md[k] || {}), h = Object.values(i.mods || {}), n = h.filter((m) => w.includes(m)).length; return n * 200 - (h.length - n) * 90; };
  for (const k of ['bag', 'main', 'main2', 'side', 'helm', 'armor']) {
    const id = eq[k], d = ITEMS[id], e = S.eq[k]; if (!id) continue; if (e) { if (d.gun && e.id === id && !e.mods && !e.skin) dress(e, k); continue; }
    let nw = 0, t = S.stash.items.filter((i) => i.id === id && (!d.dur || i.dur >= d.dur * .6)).sort((a, b) => (b.dur || b.mag || 0) - (a.dur || a.mag || 0) + fit(b, k) - fit(a, k))[0];
    if (t) { del(S.stash, t); t.rot = 0; } else if (d.buy) { t = mk(id, 1, d.gun ? { mag: d.gun.mag } : {}); cost += d.buy; nw = 1; } else continue;
    if (k === 'bag') setBag(t); else S.eq[k] = t; list.push(d.n); if (d.gun) { dress(t, k); if (nw) t.mag = gunOf(t).mag; }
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
// 禮物連結 ?gift=代碼、設定頁輸入序號：每份存檔各領一次；這裡只放代碼的雜湊值
const GIFT = { 'ef11b2ae001322222772d3f2a751d34475b388a9989060f3b25d83a20c6863cc': 10000000, '30261b4f960ce6a0f448d9bd5bb77c73fbe4d188e953e036c30c5f361760954f': 2000000 }, MORE = { '30261b4f': 1000000 }; // MORE：序號後來加碼，之前領過的補差額一次
// 回傳金額；0 = 沒有這個序號，-1 = 領過了，-2 = 這個網址不能驗證（不是 https）
export async function redeem(c) { if (!crypto.subtle) return -2; const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c)))].map((b) => b.toString(16).padStart(2, '0')).join(''), n = Object.hasOwn(GIFT, h) ? GIFT[h] : 0; if (!n) return 0; const id = h.slice(0, 8); const id2 = h.slice(8, 16), had = S.gifts?.includes(id); if (had && (!MORE[id] || S.gifts.includes(id2))) return -1; const v = had ? MORE[id] : n; S.gifts = [...new Set([...S.gifts || [], id, ...(MORE[id] ? [id2] : [])])]; S.money += v; save(); return v; }
export async function gift() { const u = new URL(location.href), c = u.searchParams.get('gift'); if (!c || !crypto.subtle) return 0; u.searchParams.delete('gift'); history.replaceState(null, '', u); return redeem(c); }
