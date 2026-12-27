// 單挑：兩個人在室內房間對打，先贏 WIN 回合。房主管回合和比分；開槍的人判斷打中，被打的人自己扣血、回報倒地
import { net, esc } from './net.js';
import { coop } from './coop.js';
import { ITEMS } from './data.js';
import { mk, grid, gunOf } from './grid.js';

export const WIN = 5, ROUND = 90;
export const duel = { on: 0, want: 0, gun: localStorage.lastboat_duel || 'k4', ph: '', t: 0, n: 0, sc: [0, 0], frozen: false };
export const DGUNS = Object.keys(ITEMS).filter((k) => ITEMS[k].gun && ITEMS[k].slot === 'main'); if (!DGUNS.includes(duel.gun)) duel.gun = 'k4';
let C = null, P, here = 0, peer = 0, dead = [], wait = 0, big = '', bigT = 0, res = null;
const num = (...a) => a.every(Number.isFinite), foe = () => coop.mates.values().next().value, H = () => coop.role === 'host', $ = (q) => document.querySelector(q);
const say = (t, s, k = '') => { big = t ? `<b class="${k}">${t}</b>${s ? `<span>${s}</span>` : ''}` : ''; bigT = 9; };
const me = () => duel.sc[H() ? 0 : 1], him = () => duel.sc[H() ? 1 : 0];
export function setupDuel(c) { C = c; P = c.P; }
export const pickGun = (id) => { if (DGUNS.includes(id)) localStorage.lastboat_duel = duel.gun = id; };

// 開始載入時叫 prep，載入完叫 enter；兩邊都進到房間，房主才開第一回合
duel.prep = () => { here = peer = duel.n = 0; duel.sc = [0, 0]; dead = []; res = null; duel.ph = 'wait'; duel.t = 0; duel.frozen = true; };
duel.enter = () => { duel.on = 1; here = 1; say('等對手進場', ''); };
duel.stop = () => { duel.on = 0; duel.ph = ''; duel.frozen = false; big = ''; const e = $('#duel'); e.innerHTML = e.h_ = ''; e.classList.remove('on'); };
// 兩個人裝備一樣：自己挑的主武器＋手槍、戰術背心、戰術頭盔。有這把槍的槍皮就帶著
duel.kit = (S) => {
  const own = [...Object.values(S.eq), ...S.bag.items, ...S.safe.items, ...S.stash.items].filter(Boolean), g = (id) => { const it = mk(id), k = own.find((q) => q.id === id && q.skin); if (k) it.skin = k.skin; return it; };
  S.eq = { main: g(duel.gun), main2: null, side: g('p9'), helm: mk('he2'), armor: mk('ar2'), bag: null }; S.bag = grid(4, 2); S.safe.items = []; for (const k in S.up) S.up[k] = 0; duel.fill(S);
};
duel.fill = (S) => { for (const k of ['main', 'side']) S.eq[k].mag = gunOf(S.eq[k]).mag; S.eq.armor.dur = ITEMS.ar2.dur; };

// ---------- 回合 ----------
function round() { duel.n++; dead = []; const side = duel.n % 2; net.send(['dr', duel.n, ...duel.sc, 1 - side]); begin(side); }
function begin(side) { duel.ph = 'count'; duel.t = 3; duel.frozen = true; C.spawn(side); say(3, `第 ${duel.n} 回合`); const m = foe(); if (m) m.down = false; }
function close(w) { // w：0 平手，1 房主贏，2 隊員贏
  if (w) duel.sc[w - 1]++; const over = Math.max(...duel.sc) >= WIN; net.send(['de', w, ...duel.sc, over ? 1 : 0]); ended(w, over);
}
function ended(w, over) {
  const win = w && (w === 1) === H(); duel.ph = over ? 'over' : 'end'; duel.t = over ? 2.6 : 3; say(w ? win ? '你贏了這回合' : '對手贏了這回合' : '這回合平手', w ? `${me()} 比 ${him()}` : '不計分，再來一次', w ? win ? 'w' : 'l' : ''); C.sfx.tone(win ? 880 : 330, .16, .1, 'triangle'); if (over) res = win;
}
duel.clock = () => duel.ph === 'live' ? duel.t : ROUND;
duel.tick = (dt) => {
  if (!duel.on) return; const m = foe(); if (!m) return C.abort(net.up ? '對手離開了' : '連線中斷了', 'coop'); duel.t -= dt;
  if (duel.ph === 'wait') { if (here === 1) { here = 2; net.send(['drd']); } if (H() && peer) round(); }
  else if (duel.ph === 'count') { const k = Math.ceil(duel.t); if (k > 0) { if (!big.includes(`>${k}<`)) { say(k, `第 ${duel.n} 回合`); C.sfx.tone(520, .08, .07, 'triangle'); } } else { duel.ph = 'live'; duel.t = ROUND; duel.frozen = false; say('開始', ''); bigT = .7; C.sfx.tone(1040, .2, .1, 'triangle'); } }
  else if (duel.ph === 'live') {
    if (H()) { if (dead.length) { if ((wait -= dt) <= 0) close(dead.length > 1 ? 0 : dead[0] === 1 ? 2 : 1); } else if (duel.t <= 0) { const a = Math.round(P.hp), b = Math.round(m.hp); close(a === b ? 0 : a > b ? 1 : 2); } }
  } else if (duel.t <= 0) { if (duel.ph === 'over') { const r = res, a = me(), b = him(), n = m.name; C.over(r, a, b, n); return; } if (H()) round(); }
  bigT -= dt; if (bigT <= 0) big = ''; const h = `<div class="ds"><span>你</span><b>${me()}</b><i>先贏 ${WIN} 回合</i><b>${him()}</b><span>${m.name}</span></div><div class="db">${big}</div>`, e = $('#duel'); if (e.h_ !== h) e.innerHTML = e.h_ = h; e.classList.add('on');
};
const died = (id) => { if (duel.ph !== 'live' || dead.includes(id)) return; if (!dead.length) wait = .25; dead.push(id); }; // 等 0.25 秒，看是不是同時倒地
duel.died = (head) => { net.send(['dk', head ? 1 : 0]); if (H()) died(1); };
duel.hit = (dm, hd, pen, knife) => { if (duel.ph === 'live') net.send(['dh', Math.round(Math.min(9999, dm) * 10) / 10, hd ? 1 : 0, Math.round(pen * 100) / 100, knife ? 1 : 0]); };
duel.quit = () => { net.send(['dx']); };

// ---------- 收到 ----------
const on = net.on, inn = (fn) => (i, ...a) => { if (duel.on && coop.mates.has(i)) fn(i, ...a); }, boss = (fn) => inn((i, ...a) => { if (i === 1 && !H()) fn(...a); });
on.dgo = (i) => { if (i === 1 && !net.host && coop.ready.has(net.id)) C.start(1); };
on.drd = (i) => { if (duel.ph === 'wait' && net.peers.has(i)) peer = 1; };
on.dr = boss((n, a, b, side) => { if (!num(n, a, b, side)) return; duel.n = n; duel.sc = [a, b]; begin(side ? 1 : 0); });
on.de = boss((w, a, b, over) => { if (!num(w, a, b)) return; duel.sc = [a, b]; ended(w, !!over); });
on.dh = inn((i, dm, hd, pen, knife) => { if (duel.ph === 'live' && P.alive && num(dm, pen)) C.wound(coop.mates.get(i), Math.max(0, Math.min(9999, dm)), !!hd, Math.max(0, Math.min(1, pen)), !!knife); });
on.dk = inn((i, head) => { const m = coop.mates.get(i); m.down = true; m.alive = false; C.killed(m, head); if (H()) died(2); });
on.dx = (i) => { if ((duel.on || duel.ph) && net.peers.has(i) && (coop.mates.has(i) || !coop.role)) C.abort('對手離開單挑了', 'coop'); };

// ---------- 組隊頁 ----------
export const duelHTML = (icon, fmtName) => `<h3>選主武器</h3><div class="dg">${DGUNS.map((k) => `<button data-dg="${k}" class="${duel.gun === k ? 'on' : ''}">${icon({ id: k })}<b>${fmtName(k)}</b></button>`).join('')}</div>`;
export const duelRules = `先贏 ${WIN} 回合的人獲勝，每回合 ${ROUND} 秒。兩個人都是戰術背心、戰術頭盔和 P9 手槍，子彈無限，不能用角色技能。不花錢，裝備也不會掉。`; void esc;
