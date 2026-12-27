// 擊殺回饋：準星記號、中下方的擊倒字卡、連殺。只管畫面，傷害和統計在 main.js
const $ = (q) => document.querySelector(q), GAP = 6, NAMES = ['', '', '雙連殺', '三連殺', '四連殺', '五連殺'];
const SKULL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2C6.9 2 3 5.7 3 10.4c0 3 1.5 5.2 3.6 6.5V20c0 .9.6 1.5 1.5 1.5h1.4V19h1.6v2.5h1.8V19h1.6v2.5h1.4c.9 0 1.5-.6 1.5-1.5v-3.1c2.1-1.3 3.6-3.5 3.6-6.5C21 5.7 17.1 2 12 2zM8.3 9a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2zm7.4 0a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2zM12 13.4l1.3 2.6h-2.6z"/></svg>';
let n = 0, last = -99, card = null;
const pop = (e, k, ms) => { e.getAnimations().forEach((a) => a.cancel()); e.animate(k, { duration: ms, easing: 'ease-out' }); };
// 準星記號：'' 打中、h 頭、k 擊倒、kh 爆頭擊倒
export function mark(c) {
  const e = $('#hm'), k = c[0] === 'k'; e.className = c === 'kh' ? 'k kh' : c;
  pop(e, k ? [{ opacity: 1, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(1.45)', offset: .16 }, { opacity: 1, transform: 'scale(1.1)', offset: .6 }, { opacity: 0, transform: 'scale(1.3)' }] : [{ opacity: 1, transform: `scale(${c ? 1.35 : 1.2})` }, { opacity: 1, transform: 'scale(1)', offset: .5 }, { opacity: 0, transform: 'scale(1)' }], k ? 520 : c ? 260 : 190);
}
// 6 秒內接著擊倒算連殺；回傳第幾個，音效用來升高音
export function streak(t) { n = t >= last && t - last < GAP ? n + 1 : 1; last = t; return n; }
export function reset() { n = 0; last = -99; card?.remove(); card = null; }
// name 是遊戲裡固定的名字或已經處理過的玩家名
export function show(name, { head, boss, dist, n: c = 1 } = {}) {
  card?.remove(); const e = card = document.createElement('div'), sub = [head && '<em>爆頭</em>', dist >= 1 && `<span>${Math.round(dist)} 公尺</span>`].filter(Boolean).join('');
  e.id = 'kc'; e.className = (boss ? 'boss ' : '') + (head ? 'hd' : ''); e.innerHTML = `<i>${SKULL}</i><p><b>${c > 1 ? `<u>${NAMES[c] || c + ' 連殺'}</u>` : ''}擊倒 ${name}</b>${sub}</p>`; $('#hud').append(e);
  e.addEventListener('animationend', (v) => { if (v.target === e) { e.remove(); if (card === e) card = null; } });
  if (boss) { const f = document.createElement('div'); f.id = 'kf'; $('#hud').append(f); f.addEventListener('animationend', () => f.remove()); }
}
