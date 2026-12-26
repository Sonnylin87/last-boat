// 全部用 WebAudio 即時合成，沒有外部音檔
export const LINES = { spot1: '發現敵人！', spot2: '有人！在那邊！', spot3: '看到他了，開火！', hear1: '什麼聲音？', hear2: '那邊有動靜。', lost1: '人呢？', lost2: '他跑去哪了？', rl1: '我在換彈！', boss1: '敢闖我的碼頭！', boss2: '給我拿下他！' };
// body [長度, 音量, 起始頻率, 結束頻率]、crack [頻率, 音量, 長度]、thump [頻率, 長度, 音量, 結束]、tail [長度, 音量, 頻率]
const GUN = {
  pistol: { body: [.11, .5, 2900, 420], crack: [4200, .3, .022], thump: [210, .09, .4, 80], tail: [.35, .05, 900], mech: [[.045, 3100, .14], [.085, 2300, .12]] },
  smg: { body: [.075, .46, 3900, 700], crack: [5600, .22, .014], thump: [255, .055, .3, 120], tail: [.22, .035, 1100], mech: [[.035, 1700, .13]] },
  rifle: { body: [.17, .62, 2500, 230], crack: [5000, .5, .03], thump: [138, .15, .55, 46], tail: [.75, .1, 800], mech: [[.05, 2200, .07]] },
  shotgun: { body: [.36, .95, 1250, 95], crack: [2600, .3, .05], thump: [82, .3, .85, 30], tail: [1.1, .16, 480], wave: 'sine' },
  dmr: { body: [.22, .78, 3300, 170], crack: [6800, .75, .045], thump: [112, .24, .65, 38], tail: [1.3, .15, 950], echo: [[.19, .16]], mech: [[.07, 1500, .1]] },
  sniper: { body: [.5, 1.1, 1900, 60], crack: [7200, .95, .06], thump: [62, .5, 1.05, 24], tail: [2.4, .24, 620], echo: [[.24, .3], [.52, .15], [.86, .07]], wave: 'sine' },
};
const NOVO = ['a_lost2', 'a_rl1']; // 這兩句線上服務一直產生失敗，改用 b 的聲音
const VOICES = [];
export class Sfx {
  constructor() { this.vol = .8; this.ear = { x: 0, z: 0, yaw: 0 }; }
  init() {
    if (this.c) return this.c.resume(); setTimeout(() => this.voices(VOICES), 0); const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.m = c.createGain(); this.m.gain.value = this.vol; const cp = c.createDynamicsCompressor(); cp.threshold.value = -9; cp.ratio.value = 6; this.m.connect(cp); cp.connect(c.destination);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .32; this.rev.connect(rg); rg.connect(this.m);
    for (const [f, v, lf] of [[320, .05, .07], [900, .018, .13]]) { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; const g = c.createGain(); g.gain.value = v; const o = c.createOscillator(), og = c.createGain(); o.frequency.value = lf; og.gain.value = v * .6; o.connect(og); og.connect(g.gain); o.start(); s.connect(b); b.connect(g); g.connect(this.m); s.start(); } // 海風與浪
    this.horn = setInterval(() => { if (this.raid && Math.random() < .3) { this.tone(92, 2.6, .05, 'sawtooth', null, .4); this.tone(116, 2.6, .035, 'sawtooth', null, .4); } if (this.raid && Math.random() < .5) for (let i = 0; i < 3; i++) setTimeout(() => this.tone(1400 + Math.random() * 300, .22, .008, 'triangle', null, .05, 950), i * 330); }, 14000);
  }
  set(v) { this.vol = v; if (this.m) this.m.gain.value = v; }
  out(p, ref = 10) { // 依距離與方向決定音量、左右聲道、悶不悶
    const c = this.c, g = c.createGain(); if (!p) { g.connect(this.m); return [g, 1, 0]; } const dx = p.x - this.ear.x, dz = p.z - this.ear.z, d = Math.hypot(dx, dz), pn = c.createStereoPanner(); pn.pan.value = Math.max(-.85, Math.min(.85, (dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / Math.max(4, d))); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(500, 16000 / (1 + d / 14)); g.connect(f); f.connect(pn); pn.connect(this.m); pn.connect(this.rev); return [g, ref / (ref + d * 1.4), d];
  }
  noise(d, v, f, type = 'bandpass', q = 1, p = null, ref, dl = 0, f2, a = 0) { if (!this.c) return; const c = this.c, [o, k] = this.out(p, ref); if (v * k < .002) return; const t = c.currentTime + dl, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; if (a) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * k, t + a); } else g.gain.setValueAtTime(v * k, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(o); s.start(t, Math.random() * 1.2, d + .05); }
  tone(f, d, v, type = 'sine', p = null, a = .004, f2, dl = 0) { if (!this.c) return; const c = this.c, [o, k] = this.out(p), t = c.currentTime + dl, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * k, t + a); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(g); g.connect(o); s.start(t); s.stop(t + d + .05); }
  shot(k, p) { // 每把槍一組：爆聲、尖聲、悶響、尾音、回音、機件聲
    if (!this.c) return; const g = GUN[k], r = .96 + Math.random() * .08, L = 1.35 * (this.gv ?? 1), [d, v0, f, f2] = g.body, [cf, cv0, cd] = g.crack, [tf, td, tv0, t2] = g.thump, [ld, lv0, lf] = g.tail, v = v0 * L, cv = cv0 * L, tv = tv0 * L, lv = lv0 * L;
    // 使用者說槍聲刺耳：尖聲改成中頻、爆聲壓低高頻、起音慢 2～4 毫秒，力道改由低頻給
    this.noise(d * 1.1, v, f * .55 * r, 'lowpass', .5, p, 26, 0, f2, .003); this.noise(cd * 1.6, cv * .5, cf * .3 * r, 'bandpass', .6, p, 15, 0, cf * .15, .002); this.tone(tf * r, td * 1.15, tv * 1.15, 'sine', p, .004, t2); this.noise(ld, lv, lf, 'lowpass', .5, p, 42, .03, lf * .25);
    for (const [t, e] of g.echo || []) this.noise(d * 1.6, v * e, f * .35, 'lowpass', .6, p, 48, t, f2 * .7); if (g.mech && !p) for (const [t, q, e] of g.mech) this.click(q * .7 * r, e * .6 * (this.gv ?? 1), t);
  }
  step(p, v = 1, m = 0) { // 腳跟、鞋底摩擦、悶響三層；別人的腳步傳得比較遠，聽得出方向
    if (!this.c || p && Math.hypot(p.x - this.ear.x, p.z - this.ear.z) > 42) return; const r = .85 + Math.random() * .3, k = p ? 4 : 1.6, ref = p ? 13 : 5;
// 聲音要悶、要軟：高頻壓低，起音慢 8～15 毫秒，才不會每一步都「喀」一下刺耳
    this.noise(.09, .15 * v * k, (m ? 760 : 430) * r, 'lowpass', .6, p, ref, 0, 180, .008); this.noise(.08, .035 * v * k, (m ? 1200 : 950) * r, 'lowpass', .5, p, ref * .8, .04, 400, .015); this.tone(88 * r, .1, .13 * v * k, 'sine', p, .008, 44);
  }
  // 敵人喊話：assets/voice/<聲音>_<代號>.mp3
  voices(names) { this.vo = {}; for (const n of names) fetch(`assets/voice/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => this.c.decodeAudioData(b)).then((b) => { this.vo[n] = b; }).catch(() => {}); }
  radio(p) { this.noise(.05, .12, 1500, 'bandpass', 2, p, 14); this.tone(620, .07, .07, 'triangle', p, .005, 700, .05); this.tone(820, .09, .07, 'triangle', p, .005, 760, .14); } // 沒有語音檔時用無線電聲代替
  say(n, p) { const b = this.vo?.[n]; if (!b) return 0; const c = this.c, [o, k] = this.out(p, 24), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = .96 + Math.random() * .08; g.gain.value = 1.5 * k; s.connect(g); g.connect(o); s.start(); return b.duration; }
  click(f = 2400, v = .16, dl = 0, p) { this.noise(.035, v, f, 'bandpass', 3, p, 6, dl); } ui() { this.tone(900, .05, .05, 'triangle'); }
  reload(t, k) { // 時間點用換彈時間的比例
    const o = (u, f, v = .24) => this.click(f, v, u * t), slide = (u, f, v = .08, d = .11, f2) => this.noise(d, v, f, 'bandpass', 1.1, null, 0, u * t, f2), thud = (u, f = 170, v = .2) => this.tone(f, .07, v, 'sine', null, .002, f * .5, u * t);
    if (k === 'pistol') { o(.12, 2600); slide(.15, 2400, .07); o(.52, 1500, .3); thud(.52, 230, .16); slide(.76, 3000, .1, .07); o(.82, 2900, .32); }
    else if (k === 'smg') { o(.14, 2100); slide(.18, 1800, .07, .13); slide(.46, 1500, .06, .1); o(.55, 1200, .32); thud(.55, 200); o(.78, 2500, .22); slide(.8, 2700, .09, .09); o(.88, 1900, .34); }
    else if (k === 'shotgun') { for (let i = 0; i < 5; i++) { const u = .08 + i * .15; slide(u, 1100, .06, .07); o(u + .03, 900, .26); thud(u + .035, 150, .14); } slide(.86, 900, .16, .1, 1700); o(.89, 1000, .34); slide(.94, 1700, .16, .09, 800); o(.97, 1400, .4); thud(.97, 120, .22); }
    else if (k === 'sniper') { o(.08, 1500, .3); slide(.1, 1300, .13, .16, 2200); o(.17, 900, .34); o(.32, 800, .28); slide(.36, 700, .09, .2); o(.6, 620, .4); thud(.6, 110, .32); slide(.82, 2000, .14, .16, 1100); o(.9, 850, .42); thud(.9, 130, .25); }
    else { const h = k === 'dmr' ? .72 : 1; o(.15, 1500 * h); slide(.19, 1300 * h, .08, .14); slide(.45, 1000 * h, .07, .12); o(.56, 900 * h, .36); thud(.56, 160 * h, .24); slide(.78, 1900 * h, .13, .1, 2600 * h); o(.83, 2000 * h, .3); o(.9, 1250 * h, .4); thud(.9, 170 * h, .16); }
  }
  hit(head) { this.tone(head ? 1350 : 900, .07, .13, 'triangle', null, .003, head ? 1600 : 680); }
  kill(head) { // 擊殺：一聲重擊＋兩個上行金屬音；爆頭多一聲清脆的鈴
    this.tone(150, .16, .6, 'sine', null, .001, 48); this.noise(.05, .22, 3200, 'bandpass', 1.4); for (const [f, t, v] of [[740, .05, .24], [1110, .13, .27]]) { this.tone(f, .22, v, 'triangle', null, .002, 0, t); this.tone(f * 2.76, .12, v * .3, 'sine', null, .001, 0, t); }
    if (head) for (const [f, v] of [[2217, .13], [3520, .07], [5274, .04]]) this.tone(f, .55, v, 'sine', null, .001, 0, .2);
  }
  hurt() { this.noise(.12, .4, 420, 'lowpass'); this.tone(110, .15, .3, 'sine', null, .002, 60); } imp(p) { this.noise(.07, .25, 2600, 'bandpass', 1.5, p, 5); } whiz(p) { this.noise(.13, .16, 3400, 'bandpass', 5, p, 5, 0, 1100); }
  found(r) { const n = [[520], [620], [700, 940], [740, 988, 1175], [784, 988, 1175, 1568], [523, 784, 1047, 1319, 1568, 2093]][r]; n.forEach((f, i) => this.tone(f, r > 3 ? .7 : .25, .07 + r * .012, 'triangle', null, .004, 0, i * (r > 3 ? .1 : .06))); }
  search() { this.noise(.13, .05, 1200 + Math.random() * 1500, 'bandpass', 1.5); } alarm() { for (let i = 0; i < 3; i++) this.tone(i % 2 ? 620 : 820, .28, .1, 'square', null, .01, 0, i * .3); } win() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, .9, .1, 'triangle', null, .01, 0, i * .13)); } lose() { [330, 262, 196, 131].forEach((f, i) => this.tone(f, 1, .1, 'triangle', null, .01, 0, i * .25)); } heart() { this.tone(58, .13, .35, 'sine', null, .005, 40); this.tone(52, .13, .25, 'sine', null, .005, 38, .2); }
}
