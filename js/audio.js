// 音效全部自己算出來，沒有外部音檔（波形在 synth.js）
export const LINES = { spot1: '發現敵人！', spot2: '有人！在那邊！', spot3: '看到他了，開火！', hear1: '什麼聲音？', hear2: '那邊有動靜。', lost1: '人呢？', lost2: '他跑去哪了？', rl1: '我在換彈！', boss1: '敢闖我的碼頭！', boss2: '給我拿下他！' };
import { BLAST, blast, metal, shell, foot, hitwall, room, air } from './synth.js';
const LV = { pistol: .36, smg: .3, rifle: .4, shotgun: .5, dmr: .46, sniper: .6, mp: .29, bullpup: .38, battle: .44, lmg: .4, auto12: .48 }, MECH = { mp: [[.03, 2600, .12]], bullpup: [[.05, 2700, .11]], battle: [[.06, 1700, .13], [.1, 1300, .1]], lmg: [[.05, 1500, .14], [.09, 2900, .06]], auto12: [[.07, 1400, .15]], pistol: [[.05, 3100, .16], [.09, 2300, .14]], smg: [[.045, 1900, .13]], rifle: [[.055, 2200, .1]], dmr: [[.075, 1600, .11]] };
const NOVO = ['a_lost2', 'a_rl1']; // 這兩句線上服務一直產生失敗，改用 b 的聲音
const VOICES = [];
export class Sfx {
  constructor() { this.vol = .8; this.ear = { x: 0, z: 0, yaw: 0 }; }
  init() {
    if (this.c) return this.c.resume(); setTimeout(() => this.voices(VOICES), 0); const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.m = c.createGain(); this.m.gain.value = this.vol; const cp = c.createDynamicsCompressor(); cp.threshold.value = -9; cp.ratio.value = 6; this.m.connect(cp); cp.connect(c.destination);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.rev = c.createGain(); this.rm = [0, 1].map((k) => { const v = c.createConvolver(), g = c.createGain(); v.buffer = room(c, k); g.gain.value = k ? 0 : .5; this.rev.connect(v); v.connect(g); g.connect(this.m); return g; });
    this.bk = { metal: [0, 1, 2].map(() => metal(c)), shell: [0, 1, 2].map(() => shell(c)), hull: [shell(c, 1)], foot0: [0, 1, 2, 3, 4, 5].map(() => foot(c, 0)), foot1: [0, 1, 2, 3, 4].map(() => foot(c, 1)), wall: [0, 1, 2].map(() => hitwall(c)) }; for (const k in BLAST) this.bk[k] = [blast(c, BLAST[k])]; if (!c.startRendering) { const l = Object.keys(BLAST).flatMap((k) => [k, k]); const more = () => { const k = l.pop(); if (k) { this.bk[k].push(blast(c, BLAST[k])); setTimeout(more, 60); } }; setTimeout(more, 400); }
    const ab = air(c); for (const [f, v, lf, ty] of [[260, .034, .06, 'lowpass'], [700, .016, .11, 'bandpass'], [2600, .006, .17, 'bandpass']]) { const s = c.createBufferSource(); s.buffer = ab; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; const b = c.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = .4; const g = c.createGain(); g.gain.value = v; for (const q of [lf, lf * 2.7]) { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = q; og.gain.value = v * .4; o.connect(og); og.connect(g.gain); o.start(); } s.connect(b); b.connect(g); g.connect(this.m); s.start(0, Math.random() * 8); } // 風、海浪、遠處的車聲
    this.horn = setInterval(() => { if (this.raid && Math.random() < .3) { this.tone(92, 2.6, .05, 'sawtooth', null, .4); this.tone(116, 2.6, .035, 'sawtooth', null, .4); } if (this.raid && Math.random() < .5) for (let i = 0; i < 3; i++) setTimeout(() => this.tone(1400 + Math.random() * 300, .22, .008, 'triangle', null, .05, 950), i * 330); }, 14000);
  }
  inside(k) { if (!this.c || this.in_ === k) return; this.in_ = k; const t = this.c.currentTime; this.rm[0].gain.setTargetAtTime(k ? .1 : .5, t, .15); this.rm[1].gain.setTargetAtTime(k ? .75 : 0, t, .15); }
  play(n, v, p, ref = 10, rate = 1, dl = 0, wet = 0) { // 播算好的波形；遠處的聲音晚一點才到（每秒 343 公尺）
    if (!this.c) return; const c = this.c, [o, k, d] = this.out(p, ref); if (v * k < .002) return; const l = this.bk[n], s = c.createBufferSource(), g = c.createGain(); s.buffer = l[Math.random() * l.length | 0]; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = v * k; s.connect(g); g.connect(o); if (wet && !p) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.rev); } s.start(c.currentTime + dl + d / 343); }
  set(v) { this.vol = v; if (this.m) this.m.gain.value = v; }
  out(p, ref = 10) { // 依距離與方向決定音量、左右聲道、悶不悶
    const c = this.c, g = c.createGain(); if (!p) { g.connect(this.m); return [g, 1, 0]; } const dx = p.x - this.ear.x, dz = p.z - this.ear.z, d = Math.hypot(dx, dz), pn = c.createStereoPanner(); pn.pan.value = Math.max(-.85, Math.min(.85, (dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / Math.max(4, d))); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(500, 16000 / (1 + d / 14)); g.connect(f); f.connect(pn); pn.connect(this.m); pn.connect(this.rev); return [g, ref / (ref + d * 1.4), d];
  }
  noise(d, v, f, type = 'bandpass', q = 1, p = null, ref, dl = 0, f2, a = 0) { if (!this.c) return; const c = this.c, [o, k] = this.out(p, ref); if (v * k < .002) return; const t = c.currentTime + dl, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; if (a) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * k, t + a); } else g.gain.setValueAtTime(v * k, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(o); s.start(t, Math.random() * 1.2, d + .05); }
  tone(f, d, v, type = 'sine', p = null, a = .004, f2, dl = 0) { if (!this.c) return; const c = this.c, [o, k] = this.out(p), t = c.currentTime + dl, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * k, t + a); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(g); g.connect(o); s.start(t); s.stop(t + d + .05); }
  shot(k, p, q) { // 自己開槍加上機件聲和彈殼落地；q＝裝了消音器
    if (!this.c) return; const L = LV[k] * (this.gv ?? 1); if (q) { this.play(k, L * .2, p, 7, 1.35, 0, .05); this.noise(.09, .3 * (this.gv ?? 1), 700, 'lowpass', .8, p, 7, 0, 220); } else this.play(k, L * 1.15, p, 28, 1, 0, .5); if (p) return;
    for (const [t, q, e] of MECH[k] || []) this.click(q, e * (this.gv ?? 1), t); if (k !== 'sniper') this.play(k === 'shotgun' || k === 'auto12' ? 'hull' : 'shell', .05, null, 10, 1, .42 + Math.random() * .15);
  }
  step(p, v = 1, m = 0) { // 使用者要求腳步要柔和：波形本身就悶，這裡只控制大小
    if (!this.c || p && Math.hypot(p.x - this.ear.x, p.z - this.ear.z) > 42) return; this.play(m ? 'foot1' : 'foot0', (p ? .42 : .15) * v, p, p ? 13 : 5, .92 + Math.random() * .16, 0, .06);
  }
  // 敵人喊話：assets/voice/<聲音>_<代號>.mp3
  voices(names) { this.vo = {}; for (const n of names) fetch(`assets/voice/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => this.c.decodeAudioData(b)).then((b) => { this.vo[n] = b; }).catch(() => {}); }
  radio(p) { this.noise(.05, .12, 1500, 'bandpass', 2, p, 14); this.tone(620, .07, .07, 'triangle', p, .005, 700, .05); this.tone(820, .09, .07, 'triangle', p, .005, 760, .14); } // 沒有語音檔時用無線電聲代替
  say(n, p) { const b = this.vo?.[n]; if (!b) return 0; const c = this.c, [o, k] = this.out(p, 24), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = .96 + Math.random() * .08; g.gain.value = 1.5 * k; s.connect(g); g.connect(o); s.start(); return b.duration; }
  click(f = 2400, v = .16, dl = 0, p) { this.play('metal', v * .8, p, 6, Math.max(.4, Math.min(1.7, (f / 2300) ** .7)), dl, .12); } ui() { this.tone(900, .05, .05, 'triangle'); }
  reload(t, k) { // 時間點用換彈時間的比例
    const o = (u, f, v = .24) => this.click(f, v, u * t), slide = (u, f, v = .08, d = .11, f2) => this.noise(d, v, f, 'bandpass', 1.1, null, 0, u * t, f2), thud = (u, f = 170, v = .2) => this.tone(f, .07, v, 'sine', null, .002, f * .5, u * t);
    if (k === 'pistol' || k === 'mp') { o(.12, 2600); slide(.15, 2400, .07); o(.52, 1500, .3); thud(.52, 230, .16); slide(.76, 3000, .1, .07); o(.82, 2900, .32); }
    else if (k === 'smg') { o(.14, 2100); slide(.18, 1800, .07, .13); slide(.46, 1500, .06, .1); o(.55, 1200, .32); thud(.55, 200); o(.78, 2500, .22); slide(.8, 2700, .09, .09); o(.88, 1900, .34); }
    else if (k === 'shotgun') { for (let i = 0; i < 5; i++) { const u = .08 + i * .15; slide(u, 1100, .06, .07); o(u + .03, 900, .26); thud(u + .035, 150, .14); } slide(.86, 900, .16, .1, 1700); o(.89, 1000, .34); slide(.94, 1700, .16, .09, 800); o(.97, 1400, .4); thud(.97, 120, .22); }
    else if (k === 'sniper') { o(.08, 1500, .3); slide(.1, 1300, .13, .16, 2200); o(.17, 900, .34); o(.32, 800, .28); slide(.36, 700, .09, .2); o(.6, 620, .4); thud(.6, 110, .32); slide(.82, 2000, .14, .16, 1100); o(.9, 850, .42); thud(.9, 130, .25); }
    else { const h = { dmr: .72, battle: .84, auto12: .78, lmg: .62 }[k] || 1; o(.15, 1500 * h); slide(.19, 1300 * h, .08, .14); slide(.45, 1000 * h, .07, .12); o(.56, 900 * h, .36); thud(.56, 160 * h, .24); slide(.78, 1900 * h, .13, .1, 2600 * h); o(.83, 2000 * h, .3); o(.9, 1250 * h, .4); thud(.9, 170 * h, .16); }
  }
  hit(head) { this.tone(head ? 1350 : 900, .07, .13, 'triangle', null, .003, head ? 1600 : 680); }
  kill(head) { // 擊殺：一聲重擊＋兩個上行金屬音；爆頭多一聲清脆的鈴
    this.tone(150, .16, .6, 'sine', null, .001, 48); this.noise(.05, .22, 3200, 'bandpass', 1.4); for (const [f, t, v] of [[740, .05, .24], [1110, .13, .27]]) { this.tone(f, .22, v, 'triangle', null, .002, 0, t); this.tone(f * 2.76, .12, v * .3, 'sine', null, .001, 0, t); }
    if (head) for (const [f, v] of [[2217, .13], [3520, .07], [5274, .04]]) this.tone(f, .55, v, 'sine', null, .001, 0, .2);
  }
  hurt() { this.noise(.12, .4, 420, 'lowpass'); this.tone(110, .15, .3, 'sine', null, .002, 60); } imp(p) { this.play('wall', .34, p, 7); } whiz(p) { this.noise(.012, .2, 3800, 'lowpass', .6, p, 6, 0, 900, .001); this.noise(.16, .1, 2600, 'bandpass', 3, p, 5, .006, 700, .01); }
  found(r) { const n = [[520], [620], [700, 940], [740, 988, 1175], [784, 988, 1175, 1568], [523, 784, 1047, 1319, 1568, 2093]][r]; n.forEach((f, i) => this.tone(f, r > 3 ? .7 : .25, .07 + r * .012, 'triangle', null, .004, 0, i * (r > 3 ? .1 : .06))); }
  lid(k, p) { // 開箱：soft 塑膠／紙、metal 鐵櫃、latch 扣環、wood 木頭、glass 玻璃、heavy 保險箱
    if (!this.c) return; const n = (d, v, f, dl, f2, q = 1.2) => this.noise(d, v, f, 'bandpass', q, p, 8, dl, f2), c = (f, v, dl) => this.click(f, v, dl, p);
    if (k === 'soft') { n(.12, .1, 900, 0, 1500); n(.22, .06, 600, .12, 1100); } else if (k === 'metal') { c(1500, .2, 0); n(.34, .07, 1300, .06, 2300, 5); c(700, .14, .42); } else if (k === 'latch') { c(2300, .2, 0); c(2000, .2, .09); n(.26, .08, 700, .16, 1200); c(600, .12, .46); }
    else if (k === 'wood') { n(.34, .1, 420, 0, 760, 4); this.tone(150, .09, .12, 'sine', p, .002, 90, .34); } else if (k === 'glass') { c(3000, .14, 0); n(.3, .035, 3200, .05, 4200, 4); } else { c(900, .24, 0); c(700, .24, .13); this.tone(95, .2, .22, 'sine', p, .003, 55, .2); n(.6, .07, 300, .25, 520, 3); }
  }
  search() { this.noise(.13, .05, 1200 + Math.random() * 1500, 'bandpass', 1.5); } alarm() { for (let i = 0; i < 3; i++) this.tone(i % 2 ? 620 : 820, .28, .1, 'square', null, .01, 0, i * .3); } win() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, .9, .1, 'triangle', null, .01, 0, i * .13)); } lose() { [330, 262, 196, 131].forEach((f, i) => this.tone(f, 1, .1, 'triangle', null, .01, 0, i * .25)); } heart() { this.tone(58, .13, .35, 'sine', null, .005, 40); this.tone(52, .13, .25, 'sine', null, .005, 38, .2); }
}
