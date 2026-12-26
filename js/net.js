// 合作模式的連線：房主（1 號）的電腦計算敵人，其他人的訊息都經過中間人轉送
// 訊息是陣列 [種類, ...內容]；on[種類](來自誰, ...內容)。線路上是「給誰|內容」和「來自誰|內容」，{ 開頭是房間通知
// 兩種中間人：自己電腦或區網用 tools/serve.py（WebSocket）；公開網址用 PeerJS，瀏覽器直接互連，房主的瀏覽器負責轉送
const q_ = new URLSearchParams(location.search), PRE = 'lastboat-tw-', MAX = 4;
export const P2P = q_.has('p2p') || !/^(localhost|[\d.]+|\[::1\])$/.test(location.hostname), DIGITS = P2P ? 6 : 4;
let lib = null; const load = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(); }; document.head.append(s); });
const post = (c, t) => { try { if (c.open) c.send(t); } catch { /* 對方剛好斷線 */ } };
export const net = {
  ln: null, id: 0, code: '', room: '', urls: [], peers: new Map(), on: {}, sys: {}, up: false, busy: false, changed: () => {}, err: '',
  get host() { return this.id === 1; },
  connect(name, code = '') { this.leave(); this.err = ''; this.busy = true; P2P ? this.p2p(name, code) : this.sock(name, code); this.changed(); },
  // 收到一行文字
  take(t) {
    if (typeof t !== 'string') return; const i = t.indexOf('|');
    if (t[0] === '{') { let m; try { m = JSON.parse(t); } catch { return; } if (m.s === 'err') { this.err = m.m; this.leave(); } else if (m.s === 'hi') { this.busy = false; this.id = m.id; this.code = m.code; this.urls = m.urls; this.up = true; for (const [q, n] of m.peers) this.peers.set(q, { id: q, name: n }); this.sys.hi?.(); } else if (m.s === 'join') { this.peers.set(m.id, { id: m.id, name: m.name }); this.sys.join?.(m.id); } else if (m.s === 'left') { const p = this.peers.get(m.id); this.peers.delete(m.id); this.sys.left?.(m.id, p); if (m.id === 1) this.leave('房主離開了，房間關閉'); } return this.changed(); }
    let m; try { m = JSON.parse(t.slice(i + 1)); } catch { return; } const from = +t.slice(0, i); if (Array.isArray(m) && Object.hasOwn(this.on, m[0]) && this.peers.has(from)) this.on[m[0]](from, ...m.slice(1));
  },
  sock(name, code) {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?${new URLSearchParams({ name, ...(code && { room: code }) })}`), ln = this.ln = { send: (t) => { if (ws.readyState === 1) ws.send(t); }, close: () => ws.close() }, mine = () => this.ln === ln;
    ws.onmessage = (e) => { if (mine()) this.take(e.data); }; ws.onclose = () => { if (mine()) this.leave(this.err || (this.up ? '連線中斷了' : '連不上伺服器')); }; ln.hb = setInterval(() => ln.send('ping|'), 10000);
  },
  async p2p(name, code) {
    const ln = this.ln = { send() {}, close() {} }, mine = () => this.ln === ln, fail = (m) => { if (mine()) this.leave(m); };
    try { await load(); } catch { return fail('連線元件載入失敗，請重新整理再試'); } if (!mine()) return;
    if (code) { // 加入：直接連到房主的瀏覽器
      const pr = new Peer(); ln.close = () => pr.destroy(); const late = setTimeout(() => { if (!this.up) fail('連不上房主。可能是其中一方的網路擋住直接連線，換個網路（例如手機熱點）再試'); }, 20000);
      pr.on('error', (e) => { if (mine() && !this.up) { clearTimeout(late); fail(e.type === 'peer-unavailable' ? '找不到這個房間，請確認房號' : '連不上配對服務，等一下再試'); } });
      pr.on('open', () => { if (!mine()) return; const c = pr.connect(PRE + code, { reliable: true, metadata: { name } }); let seen = performance.now(); ln.send = (t) => post(c, t); c.on('data', (t) => { seen = performance.now(); if (mine()) this.take(t); }); c.on('close', () => { clearTimeout(late); fail(this.err || (this.up ? '和房主的連線中斷了' : '房主沒有回應')); }); ln.hb = setInterval(() => { ln.send('ping|'); if (this.up && performance.now() - seen > 45000) fail('和房主的連線中斷了'); }, 5000); });
      return;
    }
    const cs = new Map(); let pr, tries = 0; const out = (from, t, to = '*') => { for (const [i, q] of cs) if (i !== from && (to === '*' || to === String(i))) post(q.c, t); };
    const drop = (i, q) => { if (cs.get(i) !== q) return; cs.delete(i); q.c.close(); if (!mine()) return; const t = JSON.stringify({ s: 'left', id: i }); out(0, t); this.take(t); };
    const accept = (c) => c.on('open', () => { // 房主：發編號、轉送
      if (!mine()) return c.close(); const i = [2, 3, 4].find((k) => !cs.has(k)); if (!i || cs.size >= MAX - 1) { post(c, JSON.stringify({ s: 'err', m: '房間滿了（最多 4 人）' })); setTimeout(() => c.close(), 1500); return; }
      const nm = String(c.metadata?.name || '玩家').slice(0, 12), q = { c, nm, seen: performance.now() }; post(c, JSON.stringify({ s: 'hi', id: i, code: this.code, urls: this.urls, peers: [[1, name], ...[...cs].map(([k, v]) => [k, v.nm])] })); const t = JSON.stringify({ s: 'join', id: i, name: nm }); out(0, t); cs.set(i, q); this.take(t);
      c.on('data', (d) => { q.seen = performance.now(); if (!mine() || cs.get(i) !== q || typeof d !== 'string' || d.length > 300000) return; const k = d.indexOf('|'), to = d.slice(0, k), body = d.slice(k + 1); if (k < 1 || to === 'ping' || !body) return; const m = `${i}|${body}`; out(i, m, to); if (to === '*' || to === '1') this.take(m); }); c.on('close', () => drop(i, q));
    });
    ln.send = (t) => { const k = t.indexOf('|'); out(1, `1|${t.slice(k + 1)}`, t.slice(0, k)); }; ln.close = () => { for (const q of cs.values()) q.c.close(); pr?.destroy(); };
    const open = () => {
      const id = !tries && this.room || String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); pr = new Peer(PRE + id); // 先用自己固定的房號，好友才能直接加入
      pr.on('open', () => { if (mine() && !this.up) this.take(JSON.stringify({ s: 'hi', id: 1, code: id, urls: [location.origin + location.pathname.replace(/\/(index\.html)?$/, '')], peers: [] })); }); pr.on('connection', accept);
      pr.on('disconnected', () => { if (mine() && this.up) setTimeout(() => { if (mine() && pr.disconnected && !pr.destroyed) pr.reconnect(); }, 3000); }); // 配對服務斷了不影響已經連上的人，接回去才能讓新的人加入
      pr.on('error', (e) => { if (!mine() || this.up) return; if (e.type === 'unavailable-id' && tries++ < 5) { pr.destroy(); return open(); } fail('連不上配對服務，等一下再試'); });
    }; open(); ln.hb = setInterval(() => { out(0, 'ping|'); for (const [i, q] of cs) if (performance.now() - q.seen > 45000) drop(i, q); }, 5000);
  },
  leave(why) { const ln = this.ln, was = this.up; clearInterval(ln?.hb); this.ln = null; this.up = this.busy = false; this.id = 0; this.code = ''; this.peers.clear(); ln?.close(); if (why) this.err = why; if (was) this.sys.gone?.(why); this.changed(); },
  send(m, to = '*') { if (this.up) this.ln.send(`${to}|${JSON.stringify(m)}`); },
};
addEventListener('pagehide', () => net.ln?.close()); // 關掉分頁時馬上通知對方
export const esc = (s) => String(s).slice(0, 12).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
