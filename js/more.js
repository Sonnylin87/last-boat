// 改槍台、槍皮、展示櫃、好友、帳號搬家
import { knifeTile } from './knives.js'; import { knifeIcon, knifeLook } from './blades.js';
import { ITEMS, RC, RN, GUNS, MSLOT, MODIDS, SKINS, KSKINS, KNIVES, ODDS, PITY, MAPIDS, modFits, modSlots } from './data.js';
import { S, save, packSave, readSave, setS, applyUp, treasure } from './state.js';
import { D, val, gunOf, mk, add, del, stow, tidy } from './grid.js';
import { net, esc, P2P } from './net.js';
import { HEROES } from './heroes.js';
import { ui, $, $$, fmt, toast, base, icon, fitMod, offMod, money } from './ui.js';
import { openBench } from './bench.js';
import { cleanRank, title, best } from './rank.js'; import { MAPS } from './map.js';
const click = (f = 1100, v = .2) => ui.G.sfx.click(f, v), owns = (id) => !!S.skins?.[id];
// ---------- 改槍台 ----------
const guns = () => [...GUNS.map((k) => [S.eq[k], '身上']), ...S.bag.items.map((i) => [i, '背包']), ...S.safe.items.map((i) => [i, '安全箱']), ...S.stash.items.map((i) => [i, '倉庫'])].filter((q) => q[0] && D(q[0]).gun);
// 名稱、取值、越大越好、顯示方式
const ST = [['傷害', (g) => g.dmg * (g.pel || 1), 1, (v) => Math.round(v)], ['射速', (g) => g.rpm, 1, (v) => Math.round(v)], ['彈匣', (g) => g.mag, 1, (v) => v], ['後座力', (g) => g.rec, 0, (v) => Math.round(v * 1000)], ['腰射散布', (g) => g.hip, 0, (v) => Math.round(v * 1000)], ['瞄準散布', (g) => g.ads, 0, (v) => (v * 1000).toFixed(1)], ['舉槍速度', (g) => g.adsT || 1, 1, (v) => Math.round(v * 100) + '%'], ['換彈時間', (g) => g.rl, 0, (v) => v.toFixed(1) + ' 秒'], ['射程', (g) => g.rng, 1, (v) => Math.round(v) + ' m'], ['槍聲', (g) => g.loud || 1, 0, (v) => Math.round(v * 100) + '%']];
const diff = (a, b) => ST.map(([n, f, up]) => { const x = f(a), y = f(b), p = Math.round((y / x - 1) * 100); return p ? `<i class="${p > 0 === !!up ? 'u' : 'd'}">${n} ${p > 0 ? '+' : ''}${p}%</i>` : ''; }).join('');
const withMod = (it, s, id) => { const m = { ...it.mods }; if (id) m[s] = id; else delete m[s]; return gunOf({ ...it, mods: Object.keys(m).length ? m : null }); };
const kbtn = () => `<button data-gu="knife" class="kf ${ui.gu === 'knife' ? 'on' : ''}" style="--rc:${RC[KNIVES[S.kt]?.r || 1]}">${knifeIcon(S.kt)}<b>${KNIVES[S.kt]?.n || '軍刀'}</b><small>${KSKINS[S.kn] ? KSKINS[S.kn].n : '原廠'}</small></button>`;
const glist = (L, it) => `<div class="gl scroll">${L.map(([i, w]) => `<button data-gu="${i.u}" class="${i === it ? 'on' : ''}" style="--rc:${RC[D(i).r]}">${icon(i)}<b>${D(i).n}</b><small>${w}${i.mods ? `，${Object.keys(i.mods).length} 個配件` : ''}${i.skin ? `，${SKINS[i.skin]?.n}` : ''}</small></button>`).join('')}${kbtn()}</div>`;
function knifeTab(b, L) { // ui.pt 試看中的刀型（null＝沒有在試看、''＝軍刀）、ui.pv 試看中的刀皮
  const pt = ui.pt ?? null, pv = ui.pv, nt = S.kt || '', now = S.kn || '', t = pt ?? nt, k = pv || now, t1 = $('.bn .gl', b)?.scrollTop || 0, t2 = $('.bn .pp', b)?.scrollTop || 0, price = (d, own, use, look) => use ? '使用中' : own ? '套用' : look ? `買 $${fmt(d.buy)}` : '$' + fmt(d.buy);
  b.innerHTML = `<div class="bn">${glist(L)}<div class="gm"><canvas></canvas><h2>${KNIVES[t]?.n || '軍刀'}${KSKINS[k] ? `「${KSKINS[k].n}」` : ''}</h2><p class="gh">拖曳轉動，滾輪拉近</p><button class="tr" data-rng="knife">去靶場試刀</button></div><div class="pp scroll"><h3>刀型 <small>${Object.keys(S.kts).length + 1} / ${Object.keys(KNIVES).length + 1}</small></h3><div class="sks ks kt"><button data-kt="" class="${nt ? '' : 'on'} ${pt === '' ? 'pv' : ''}" style="--rc:${RC[1]}">${knifeIcon('')}<b>軍刀</b><small>${nt ? '套用' : '使用中'}</small></button>${Object.entries(KNIVES).map(([q, d]) => `<button data-kt="${q}" class="${nt === q ? 'on' : ''} ${pt === q ? 'pv' : ''} ${S.kts[q] ? '' : 'no'}" style="--rc:${RC[d.r]}">${knifeIcon(q)}<b>${d.n}</b><small>${price(d, S.kts[q], nt === q, pt === q)}</small></button>`).join('')}</div>
  <h3>刀皮 <small>${Object.keys(S.kns).length} / ${Object.keys(KSKINS).length}</small></h3><button class="pt ${now ? '' : 'on'}" data-kk=""><span class="ic"></span><b>原廠</b></button><div class="sks ks">${Object.entries(KSKINS).map(([q, d]) => `<button data-kk="${q}" class="${now === q ? 'on' : ''} ${pv === q ? 'pv' : ''} ${S.kns[q] ? '' : 'no'}" style="--rc:${RC[d.r]}"><span class="tl_" style="background-image:url(${knifeTile(q)})"></span><b>${d.n}</b><small>${price(d, S.kns[q], now === q, pv === q)}</small></button>`).join('')}</div><p class="nt">沒有的按一下先試看，再按一下購買。每種刀都能套每一種刀皮。只用遊戲裡的錢，只有外觀不同，傷害都一樣。</p></div></div>`;
  $('.gl', b).scrollTop = t1; $('.pp', b).scrollTop = t2; openBench($('.gm canvas', b), { id: 'knife' }, knifeLook(t, k), () => {});
}
export function gunTab(b) {
  const L = guns(); if (ui.gu === 'knife') return knifeTab(b, L); let it = L.find((q) => q[0].u === ui.gu)?.[0] || L[0]?.[0]; if (!it) { b.innerHTML = '<div class="bn0"><h2>沒有槍可以改</h2><p>到黑市買一把，或進場撿一把回來。</p><button class="big" data-t="shop">去黑市</button> <button data-rng="1">去靶場試槍</button> <button data-gu="knife">看刀皮</button></div>'; return; }
  ui.gu = it.u; const sl = modSlots(it.id), cur = ui.gs === 'skin' || sl.includes(ui.gs) ? ui.gs : sl[0] || 'skin', now = gunOf(it), stock = D(it).gun; ui.gs = cur; const top = $('.bn .gl', b)?.scrollTop || 0, pt = $('.bn .pp', b)?.scrollTop || 0; let R = '';
  if (cur === 'skin') R = skinPanel(it); else {
    const on = it.mods?.[cur], own = {}; for (const g of [S.stash, S.bag, S.safe]) for (const i of g.items) if (D(i).mod) own[i.id] = i; const all = MODIDS.filter((m) => ITEMS[m].mod.s === cur && modFits(it.id, m));
    R = `<h3>${MSLOT[cur]}</h3><button class="pt ${on ? '' : 'on'}" data-gm=""><span class="ic"></span><b>原廠</b><span>${on ? diff(now, withMod(it, cur, null)) : '目前使用'}</span></button>${all.map((m) => { const d = ITEMS[m], use = on === m; return `<button class="pt ${use ? 'on' : ''} ${!use && !own[m] && S.money < d.buy ? 'poor' : ''}" data-gm="${m}" style="--rc:${RC[d.r]}"><span class="ic">${icon(m)}</span><b>${d.n}<em>${use ? '使用中' : own[m] ? '倉庫有' : '買 $' + fmt(d.buy)}</em></b><span>${use ? d.d : diff(now, withMod(it, cur, m)) || d.d}</span></button>`; }).join('')}`; }
  b.innerHTML = `<div class="bn">${glist(L, it)}
  <div class="gm"><canvas></canvas><h2>${D(it).n}</h2><p class="gh">拖曳轉動，滾輪拉近</p><button class="tr" data-rng="${it.u}">去靶場試槍</button>${sl.map((s) => `<button class="hs ${s === cur ? 'on' : ''} ${it.mods?.[s] ? 'has' : ''}" data-gs="${s}">${MSLOT[s]}</button>`).join('')}<div class="sg"><button data-gs="${sl[0] || 'skin'}" class="${cur === 'skin' ? '' : 'on'}">配件</button><button data-gs="skin" class="${cur === 'skin' ? 'on' : ''}">槍皮</button></div>
  <div class="gs">${ST.map(([n, f, up, sh]) => { const x = f(stock), y = f(now), p = Math.round((y / x - 1) * 100); return `<div><small>${n}</small><b>${sh(y)}</b>${p ? `<i class="${p > 0 === !!up ? 'u' : 'd'}">${p > 0 ? '+' : ''}${p}%</i>` : ''}</div>`; }).join('')}</div></div><div class="pp scroll">${R}</div></div>`;
  $('.gl', b).scrollTop = top; $('.pp', b).scrollTop = pt; const hs = $$('.hs', b); openBench($('.gm canvas', b), it, ui.pv && ui.gs === 'skin' ? ui.pv : it.skin, (q) => { for (const h of hs) { const p = q[h.dataset.gs]; h.style.display = p ? '' : 'none'; if (p) { h.style.left = Math.max(6, Math.min(94, p[0])) + '%'; h.style.top = Math.max(12, Math.min(84, p[1])) + '%'; } } });
}
// ---------- 槍皮 ----------
const DRAW = 12000, tile = (id) => `<span class="tl_" style="background-image:url(assets/skins/${id}.webp)"></span>`;
function skinPanel(it) {
  return `<h3>槍皮 <small>${Object.keys(S.skins || {}).length} / ${Object.keys(SKINS).length}</small></h3><div class="dr"><button class="big" data-dw="1" ${S.money < DRAW ? 'disabled' : ''}>抽一次 $${fmt(DRAW)}</button><p>${ODDS.map(([r, p]) => `<i style="color:${RC[r]}">${RN[r]} ${p}%</i>`).join('')}</p><p>每 ${PITY} 抽內一定會出史詩以上（還剩 ${PITY - (S.pity || 0)} 抽）。抽到重複的退 $${fmt(DRAW * .4)}。只用遊戲裡的錢。</p></div>
  <button class="pt ${it.skin ? '' : 'on'}" data-sk=""><span class="ic"></span><b>原廠塗裝</b></button><div class="sks">${Object.entries(SKINS).map(([k, d]) => `<button data-sk="${k}" class="${it.skin === k ? 'on' : ''} ${ui.pv === k ? 'pv' : ''} ${owns(k) ? '' : 'no'}" style="--rc:${RC[d.r]}">${tile(k)}<b>${d.n}</b><small>${it.skin === k ? '使用中' : owns(k) ? '套用' : ui.pv === k ? `買 $${fmt(d.buy)}` : '$' + fmt(d.buy)}</small></button>`).join('')}</div><p class="nt">沒有的槍皮按一下先試看，再按一下購買。買到或抽到後，每把槍都能用。</p>`;
}
export function drawSkin(rnd = Math.random) {
  if (S.money < DRAW) return null; S.money -= DRAW; S.pity = (S.pity || 0) + 1; let q = rnd() * 100, r = 1; if (S.pity >= PITY) r = rnd() < .8 ? 4 : 5; else for (const [k, p] of ODDS) { r = k; if ((q -= p) < 0) break; } if (r >= 4) S.pity = 0;
  const l = Object.keys(SKINS).filter((k) => SKINS[k].r === r), id = l[Math.floor(rnd() * l.length)], dup = owns(id); if (dup) S.money += DRAW * .4; else (S.skins ||= {})[id] = 1; save(); return { id, dup };
}
function reveal(o) {
  const e = document.createElement('div'), ks = Object.keys(SKINS), d = SKINS[o.id]; e.id = 'rv'; e.innerHTML = `<div style="--rc:${RC[d.r]}">${tile(ks[0])}<b></b><small></small><p></p></div>`; document.body.append(e); const box = e.firstChild, t = $('.tl_', e); let n = 0, done = 0;
  const end = () => { if (done) return; done = 1; clearInterval(iv); t.style.backgroundImage = `url(assets/skins/${o.id}.webp)`; box.className = 'end'; $('b', e).textContent = d.n; $('small', e).textContent = RN[d.r]; $('p', e).innerHTML = `${o.dup ? `已經有了，退回 $${fmt(DRAW * .4)}` : '每把槍都能套用'}<br><button data-ok="1">${o.dup ? '好' : '套用到這把槍'}</button> <button data-ok="0">關閉</button>`; ui.G.sfx.found(d.r); };
  const iv = setInterval(() => { t.style.backgroundImage = `url(assets/skins/${ks[n % ks.length]}.webp)`; click(700 + n * 25, .08); if (++n > 17) end(); }, 85);
  e.onclick = (v) => { if (!done) return end(); const k = v.target.dataset.ok; if (k === undefined) return; e.remove(); if (k === '1' && !o.dup) { const it = guns().find((q) => q[0].u === ui.gu)?.[0]; if (it) it.skin = o.id; save(); } ui.pv = null; base('gun'); };
}
// ---------- 展示櫃 ----------
const SLOT = 12, bag3 = () => [S.stash, S.bag, S.safe], TR = Object.keys(ITEMS).filter((k) => treasure(ITEMS[k]));
const cab = (l, own) => `<div class="cab">${Array.from({ length: SLOT }, (_, i) => { const id = l[i], d = id && ITEMS[id]; return `<${own ? 'button' : 'div'} ${own ? `data-cs="${i}"` : ''} class="${d ? 'r' + d.r : 'em'} ${own && ui.cs === i ? 'on' : ''}" style="--rc:${d ? RC[d.r] : '#567'}">${d ? `<span class="${d.w * d.h > 5 ? 'xl' : d.w * d.h > 2 ? 'lg' : ''}">${icon(id)}</span><b>${d.n}</b><small>$${fmt(d.v)}</small>` : own ? '<i>＋</i>' : ''}</${own ? 'button' : 'div'}>`; }).join('')}</div>`;
const worth = (l) => l.reduce((s, k) => s + (ITEMS[k]?.v || 0), 0);
export function showTab(b) {
  const fr = ui.vf && S.fr.find((f) => f.id === ui.vf); if (fr) { b.innerHTML = `<div class="sh"><div class="hh"><h2>${esc(fr.n)}的展示櫃</h2><p>總價值 <em>$${fmt(worth(fr.sc))}</em></p><button data-vf="">回到我的展示櫃</button></div>${cab(fr.sc, 0)}</div>`; return; } ui.vf = null;
  const l = S.show, i = ui.cs, id = i >= 0 ? l[i] : null, own = new Map(); for (const g of bag3()) for (const q of g.items) if (treasure(D(q))) own.set(q.id, (own.get(q.id) || 0) + q.n); const got = Object.keys(S.book).length;
  b.innerHTML = `<div class="sh"><div class="hh"><h2>我的展示櫃</h2><p>總價值 <em>$${fmt(worth(l.filter(Boolean)))}</em></p><p>收集過 <em>${got} / ${TR.length}</em> 種寶物</p><p class="nt">放進來的寶物不佔倉庫，陣亡也不會掉。一起玩過的好友看得到。</p></div>${cab(l, 1)}
  <div class="pk">${i >= 0 ? id ? `<h3>${ITEMS[id].n}</h3><p>${RN[ITEMS[id].r]}，價值 $${fmt(ITEMS[id].v)}</p><button data-ct="1">收回倉庫</button>` : `<h3>放一件寶物到第 ${i + 1} 格</h3>${own.size ? `<div class="ow scroll">${[...own].sort((x, y) => ITEMS[y[0]].v - ITEMS[x[0]].v).map(([k, n]) => `<button data-cp2="${k}" style="--rc:${RC[ITEMS[k].r]}">${icon(k)}<b>${ITEMS[k].n}${n > 1 ? ` ×${n}` : ''}</b><small>$${fmt(ITEMS[k].v)}</small></button>`).join('')}</div>` : '<p>倉庫裡還沒有寶物。進場搜到的收藏品帶回來就能放。</p>'}` : `<h3>圖鑑</h3><div class="bk scroll">${TR.map((k) => `<span class="${S.book[k] ? '' : 'q'}" title="${S.book[k] ? ITEMS[k].n : '還沒找到'}">${icon(k)}</span>`).join('')}</div>`}</div></div>`;
}
// ---------- 好友 ----------
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? '今天' : d < 2 ? '昨天' : d < 60 ? d + ' 天前' : '很久以前'; };
export const friendsHTML = () => `<section class="fr"><h3>好友 ${S.fr.length ? `<small>${S.fr.length}</small>` : ''}</h3>${S.fr.length ? `<div class="scroll">${[...S.fr].sort((a, b) => b.t - a.t).map((f) => `<div class="mem"><b>${esc(f.n)}</b><span>${HEROES[f.h]?.n || ''}，一起玩 ${f.c} 次，${ago(f.t)}</span><div>${P2P && f.room && !net.up ? `<button data-fj="${f.id}">加入他的房間</button>` : ''}<button data-vf="${f.id}">看展示櫃</button>${ui.fd === f.id ? `<button data-fx="${f.id}" class="rd">確定刪除</button>` : `<button data-fd="${f.id}">刪除</button>`}</div></div>`).join('')}</div>` : '<p>一起進過同一個房間的人會自動留在這裡，下次不用再問房號。</p>'}${P2P && !net.up ? '<p>朋友要先開好房間，你才加得進去。</p>' : ''}</section>`;
const me = () => (localStorage.lastboat_name || '玩家').slice(0, 8);
export const hello = (to) => net.send(['me', S.uid, me(), S.hero, P2P ? S.room : '', S.show.filter(Boolean), [S.rk.p, best(S.rk)]], to);
net.on.me = (i, id, n, h, room, sc, rk) => {
  const pr = net.peers.get(i); if (pr && Array.isArray(rk)) { const p = cleanRank({ p: rk[0] }).p; pr.rk = { p, t: title(p, typeof rk[1] === 'string' && MAPIDS.includes(rk[1]) ? rk[1] : '', MAPS) }; } // 對方的段位；舊版的人沒有這一欄
  if (!/^[a-z0-9]{10}$/.test(id) || id === S.uid) return; const f = S.fr.find((q) => q.id === id) || { id, c: 0, t: 0 }; if (!S.fr.includes(f)) { S.fr.push(f); if (S.fr.length > 60) S.fr.splice(S.fr.indexOf(S.fr.reduce((a, b) => b.t < a.t && b !== f ? b : a)), 1); }
  if (Date.now() - f.t > 36e5) f.c++; Object.assign(f, { n: String(n || '玩家').slice(0, 12), h: Object.hasOwn(HEROES, h) ? h : 'wind', room: /^\d{6}$/.test(room) ? room : '', t: Date.now(), sc: (Array.isArray(sc) ? sc : []).filter((k) => typeof k === 'string' && Object.hasOwn(ITEMS, k) && treasure(ITEMS[k])).slice(0, SLOT) }); save(); net.changed();
};
// ---------- 帳號搬家 ----------
export const acctHTML = () => `<section class="ac"><h3>帳號與存檔</h3><p>帳號編號 <b>${S.uid.slice(0, 5).toUpperCase()}</b>。更新遊戲不會動到存檔。存檔放在這個瀏覽器裡，要換電腦或換瀏覽器時，用存檔碼搬過去。</p><div class="rw"><button data-ex="copy">複製存檔碼</button><button data-ex="file">存成檔案</button></div><textarea id="ci" rows="3" placeholder="在這裡貼上存檔碼" spellcheck="false"></textarea><div class="rw"><button data-ex="in">讀入存檔碼</button><button data-ex="old">回到上一份備份</button></div></section>`;
let sure = '';
async function acct(a) {
  if (a === 'copy' || a === 'file') { const t = await packSave(); if (a === 'file') { const u = URL.createObjectURL(new Blob([t], { type: 'text/plain' })), l = document.createElement('a'); l.href = u; l.download = '末班船存檔.txt'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); return toast('存檔檔案下載好了', 'good'); } try { await navigator.clipboard.writeText(t); toast('存檔碼複製好了，貼到安全的地方收好', 'good'); } catch { $('#ci').value = t; $('#ci').select(); toast('請自己複製框裡的存檔碼'); } return; }
  const t = a === 'in' ? $('#ci').value.trim() : 'old'; if (!t) return toast('先貼上存檔碼'); let o; try { o = await readSave(t); } catch (e) { return toast(e.message); }
  if (sure !== t) { sure = t; return toast(`會換成 $${fmt(o.money)}、出擊 ${o.stat.raid} 次的存檔，再按一次確定`); } sure = ''; setS(o); applyUp(); save(1); toast('存檔讀好了', 'good'); base('go');
}
// 分頁裡的按鈕；有處理就回傳 true
export function moreClick(e) {
  const q = (a) => e.target.closest(`[data-${a}]`)?.dataset[a]; let v; const it = ui.tab === 'gun' ? guns().find((x) => x[0].u === ui.gu)?.[0] : null;
  if ((v = q('rng'))) { ui.G.range(v); return true; }
  if ((v = q('kt')) !== undefined) { if (!v || S.kts[v]) { S.kt = v; ui.pt = null; click(1300, .2); } else if (ui.pt !== v) { ui.pt = v; ui.G.sfx.ui(); } else { const p = KNIVES[v].buy; if (S.money < p) { toast('錢不夠'); return true; } S.money -= p; S.kts[v] = 1; S.kt = v; ui.pt = null; toast(`買了${KNIVES[v].n}，已經帶上`, 'good'); ui.G.sfx.found(KNIVES[v].r); } save(); base('gun'); return true; }
  if ((v = q('kk')) !== undefined) { if (!v || S.kns[v]) { S.kn = v; ui.pv = null; click(1300, .2); } else if (ui.pv !== v) { ui.pv = v; ui.G.sfx.ui(); } else { const p = KSKINS[v].buy; if (S.money < p) { toast('錢不夠'); return true; } S.money -= p; S.kns[v] = 1; S.kn = v; ui.pv = null; toast(`買了刀皮「${KSKINS[v].n}」，已經套用`, 'good'); ui.G.sfx.found(KSKINS[v].r); } save(); base('gun'); return true; }
  if ((v = q('gu'))) { ui.gu = v; ui.pv = ui.pt = null; click(900, .12); base('gun'); return true; } if ((v = q('gs'))) { ui.gs = v; ui.pv = null; ui.G.sfx.ui(); base('gun'); return true; }
  if ((v = q('gm')) !== undefined && it) { const s = ui.gs; if (!v) offMod(it, s); else if (it.mods?.[s] !== v) { let m = null; for (const g of bag3()) m ||= g.items.find((i) => i.id === v); if (!m) { const p = ITEMS[v].buy; if (S.money < p) { toast('錢不夠'); return true; } m = mk(v); if (!stow(S.stash, m)) { toast('倉庫滿了，先賣掉一些東西'); return true; } S.money -= p; } fitMod(it, m); } save(); base('gun'); return true; }
  if ((v = q('sk')) !== undefined && it) { if (!v) { delete it.skin; ui.pv = null; } else if (owns(v)) { it.skin = v; ui.pv = null; click(1300, .2); } else if (ui.pv !== v) ui.pv = v; else { const p = SKINS[v].buy; if (S.money < p) { toast('錢不夠'); return true; } S.money -= p; (S.skins ||= {})[v] = 1; it.skin = v; ui.pv = null; toast(`買了「${SKINS[v].n}」，已經套用`, 'good'); ui.G.sfx.found(SKINS[v].r); } save(); base('gun'); return true; }
  if (q('dw')) { const o = drawSkin(); if (o) { money(); reveal(o); } return true; }
  if ((v = q('cs'))) { ui.cs = ui.cs === +v ? -1 : +v; ui.G.sfx.ui(); base('show'); return true; }
  if ((v = q('cp2'))) { if (ui.cs >= 0 && !S.show[ui.cs]) for (const g of bag3()) { const t = g.items.find((i) => i.id === v); if (!t) continue; if (--t.n <= 0) del(g, t); S.show[ui.cs] = v; ui.cs = -1; ui.G.sfx.found(ITEMS[v].r); save(); break; } base('show'); return true; }
  if (q('ct')) { const t = mk(S.show[ui.cs]); if (!stow(S.stash, t)) toast('倉庫滿了'); else { S.show[ui.cs] = null; ui.cs = -1; click(800); save(); } base('show'); return true; }
  if ((v = q('vf')) !== undefined) { ui.vf = v || null; base('show'); return true; } if ((v = q('fd'))) { ui.fd = v; base('coop'); return true; } if ((v = q('fx'))) { S.fr = S.fr.filter((f) => f.id !== v); ui.fd = null; save(); base('coop'); return true; }
  if ((v = q('fj'))) { const f = S.fr.find((x) => x.id === v), nm = ($('#cn')?.value.trim() || me()).slice(0, 8); if (!f || net.busy) return true; localStorage.lastboat_name = nm; ui.join = f.room; ui.G.sfx.init(); net.connect(nm, f.room); return true; }
  if ((v = q('ex'))) { acct(v); return true; } return false;
}
void add; void val; void tidy;
