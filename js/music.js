// 配樂（自己作的曲子，tools/music.py 產生）：依狀況換曲並淡入淡出，壓低音量讓腳步聲聽得見
const LP = { menu: 64 * 60 / 76, raid: 48, fight: 64 * 60 / 132, extract: 24 }, V = { menu: .5, raid: .15, fight: .3, extract: .3 }, ON = .1;
export class Music {
  constructor(sfx) { this.x = sfx; this.b = {}; this.cur = ''; this.vol = .6; }
  get c() { return this.x.c; }
  async load(n) { return this.b[n] ||= fetch(`assets/music/${n}.mp3`).then((r) => r.arrayBuffer()).then((a) => this.c.decodeAudioData(a)).catch(() => null); }
  out() { if (!this.g) { this.g = this.c.createGain(); this.g.gain.value = this.vol; this.g.connect(this.x.m); } return this.g; }
  set(v) { this.vol = v; if (this.g) this.g.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  async play(n) { if (!this.c || this.cur === n) return; this.cur = n; const o = this.now, t = this.c.currentTime; this.now = null; if (o) { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, n === 'fight' ? .35 : 1.1); o.s.stop(t + (n === 'fight' ? 2.5 : 7)); } if (!n) return; const b = await this.load(n); if (!b || this.cur !== n) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), T = c.currentTime; s.buffer = b; s.loop = true; s.loopStart = ON; s.loopEnd = Math.min(b.duration, ON + LP[n]); g.gain.value = 0; g.gain.setTargetAtTime(V[n], T, n === 'fight' ? .25 : 1.2); s.connect(g); g.connect(this.out()); s.start(T, ON); this.now = { s, g }; }
  async sting(n, v = .6) { if (!this.c) return; const b = await this.load(n); if (!b) return false; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(this.out()); s.start(); return true; }
}
