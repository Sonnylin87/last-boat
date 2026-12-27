// 摩斯密碼門：門旁的燈閃四個數字（同時嗶嗶響），聽出來輸入就能開門，不用門禁卡
export const CODE = ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'], U = .17;
let C = null, at = -1, typed = '', lockT = 0; const $ = (q) => document.querySelector(q);
export const newCode = () => String(Math.random() * 1e4 | 0).padStart(4, '0');
// 時間表：[開始, 長度, 第幾碼]；最前面一聲長音是起頭
export function plan(code) { const L = []; let t = 0; [...code].forEach((c, k) => { for (const s of CODE[c]) { const d = s === '-' ? U * 3 : U; L.push([t, d, k]); t += d + U; } t += U * 5; }); return { L, T: t + U * 9 }; }
export const morse = { get on() { return at >= 0; }, get code() { return at >= 0 ? C.doors()[at].code : ''; } };
export function setupMorse(c) { C = c; const e = $('#morsep');
  e.innerHTML = `<div class="mo"><header><h2>摩斯密碼鎖</h2><button class="x">離開 <kbd>Esc</kbd></button></header><div class="lamp"><i></i><span></span></div><div class="cd">${'<b></b>'.repeat(4)}</div><p>看燈、聽聲音。短的是點，長的是橫，五個一組是一個數字，共四個，會一直重播。</p><div class="mt">${CODE.map((s, i) => `<button data-k="${i}"><b>${i}</b><span>${[...s].map((q) => `<i class="${q === '-' ? 'l' : ''}"></i>`).join('')}</span></button>`).join('')}</div><footer><button data-k="x">刪除</button><button data-k="ok" class="big">開門</button></footer></div>`;
  e.addEventListener('click', (v) => { const k = v.target.closest('[data-k]')?.dataset.k; if (v.target.closest('.x')) return openMorse(-1); if (k) press(k); }); }
function show() { $('#morsep').querySelectorAll('.cd b').forEach((b, i) => { b.textContent = typed[i] ?? ''; b.className = i === typed.length ? 'cur' : ''; }); }
export function openMorse(i) { const e = $('#morsep'); at = i; typed = ''; e.classList.toggle('on', i >= 0); if (i >= 0) { $('#morsep h2').textContent = C.doors()[i].n; show(); C.opened(); } else C.closed(); }
function press(k) { if (at < 0 || lockT > 0) return; if (k === 'x') typed = typed.slice(0, -1); else if (k === 'ok') return go(); else if (typed.length < 4) typed += k; C.sfx.key(k === 'x' ? 0 : +k + 1); show(); }
function go() { const q = C.doors()[at], i = at; if (typed.length < 4) return C.sfx.key(0); if (typed === q.code) { at = -1; $('#morsep').classList.remove('on'); C.open(i); return; } typed = ''; lockT = 2.5; show(); $('.mo').classList.add('bad'); C.wrong(q); }
export function morseKey(c) { if (at < 0) return false; const m = /^(?:Digit|Numpad)(\d)$/.exec(c); if (c === 'Escape' || c === 'Tab') openMorse(-1); else if (c === 'Backspace') press('x'); else if (c === 'Enter' || c === 'NumpadEnter' || c === 'KeyF') press('ok'); else if (m) press(m[1]); return true; }
// 燈和嗶聲跟著遊戲時間走，全隊看到的一樣
export function morseTick(t, dt, ear) { if (lockT > 0 && (lockT -= dt) <= 0) $('.mo').classList.remove('bad');
  C.doors().forEach((q, i) => { if (q.k !== 'morse' || q.open) return; const pl = q.plan?.c === q.code ? q.plan : q.plan = { c: q.code, ...plan(q.code) }, u = t % pl.T, s = pl.L.find((l) => u >= l[0] && u < l[0] + l[1]), on = s ? s[0] + 1 : 0; q.lt.emissive.setHex(on ? 0xffd27a : 0x140a02); q.lt.emissiveIntensity = on ? 9 : 1;
    if (on !== q.was) { q.was = on; const near = q.p.distanceTo(ear); if (s && near < 16) C.sfx.beep(s[1], at === i ? null : q.p); if (at === i) { $('#morsep .lamp i').className = on ? 'on' : ''; const n = pl.L.find((l) => l[0] + l[1] > u); $('#morsep .lamp span').textContent = n && u < pl.L.at(-1)[0] + pl.L.at(-1)[1] ? `第 ${n[2] + 1} 個數字` : '重新播放'; } } });
  if (at >= 0 && (C.doors()[at].open || C.doors()[at].p.distanceTo(ear) > 4)) openMorse(-1); }
