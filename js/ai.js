// 敵人：巡邏 → 起疑 → 交火 → 搜索，會找掩體、繞路、換彈
import * as THREE from 'three';
import { FOE, ITEMS } from './data.js';
import { Rig } from './actor.js';
import { gun } from './gun.js';
import { ZONES, clear, path, push, floorAt, nav, B } from './map.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = (a) => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt)), UP = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V();
export class Foe {
  constructor(G, type, sq, src, at, o = {}) {
    const f = FOE[type]; Object.assign(this, { G, type, f, sq, tgt: null, hp: f.hp * G.mode.hp, ar: f.ar, state: 'patrol', aw: 0, path: null, wait: rnd(0, 4), v: 0, aim: 0, tick: Math.random() * .2, cd: 0, burst: 0, seenT: -99, on: 0, walkT: 0, strafe: 0, pain: 0 });
    this.id = o.id ?? (G.nid = (G.nid || 0) + 1); this.net = o.net; this.gid = o.gid || pick(f.g); this.gs = ITEMS[this.gid].gun; this.mag = this.gs.mag; this.p = V(...at); this.yaw = rnd(-3, 3); this.rig = new Rig(src); G.scene.add(this.rig.o); this.hm = o.hm ?? !!src.hm; this.helm = f.helm; this.gun = gun(this.gid, 1); G.scene.add(this.gun.o); this.rig.gun = this.gun; this.last = V(); this.eye = V(at[0], at[1] + 1.62, at[2]); this.rig.o.position.copy(this.p); this.rig.o.updateMatrixWorld(true);
  }
  remove() { this.G.scene.remove(this.rig.o, this.gun.o); this.rig.dispose(); }
  go(to, run) { this.want = { to, run }; }
  // 當別隊的目標時，用和玩家一樣的欄位
  get alive() { return !this.dead; } get h() { return 1.7; } get moving() { return this.v > .5; } get lean() { return 0; }
  foeOf(o) { return o !== this && !o.dead && o.sq !== this.sq; }
  zonePt() { const q = this.sq; if (!(q.ptT > this.G.t)) { q.ptT = this.G.t + rnd(14, 26); q.pt = pick(ZONES[q.zone]); } const z = q.pt; return z.length === 3 ? { x: z[0] + rnd(-.6, .6), y: z[1], z: z[2] + rnd(-.6, .6) } : { x: z[0] + rnd(-2.5, 2.5), y: 0, z: z[1] + rnd(-2.5, 2.5) }; }
  scan() { // 看玩家和最近的兩個別隊的人，選最近的；正在打的那個優先
    const G = this.G, L = G.foes.filter((o) => this.foeOf(o) && o.p.distanceTo(this.p) < 45).sort((a, b) => a.p.distanceToSquared(this.p) - b.p.distanceToSquared(this.p)).slice(0, 2); L.push(G.P, ...G.mates); if (this.tgt && this.tgt.alive && !L.includes(this.tgt)) L.push(this.tgt);
    let best = null, bs = 1e9, sv = 0, pt = false; for (const T of L) { const s = this.sees(T); if (!s) continue; const d = this.eye.distanceTo(T.eye) * (T === this.tgt ? .6 : 1); if (d < bs) { bs = d; best = T; sv = s; pt = this.partial; } } this.vis = sv; this.partial = pt; return best;
  }
  sees(P) { // 0..1：看得到多少
    const d = this.eye.distanceTo(P.eye); if (this.blind > this.G.t || this.G.smoked?.(this.eye, P.eye)) return 0; if (!P.alive || d > (P.f ? 45 : 62) * (this.G.wx?.see || 1)) return 0; const a = Math.abs(wrap(Math.atan2(P.p.x - this.p.x, P.p.z - this.p.z) - this.yaw)); if (this.state !== 'fight' && a > 1.15 && d > 2.2) return 0; const h = clear(this.eye, P.eye), c = clear(this.eye, t1.set(P.p.x, P.p.y + P.h * .55, P.p.z)); this.partial = h && !c; return h || c ? (h && c ? 1 : .6) * (a > .7 ? .5 : 1) : 0;
  }
  alert(at, lv = 1) { if (this.dead || this.state === 'fight') return; this.last.copy(at); this.aw = Math.max(this.aw, lv * .7); if (this.state !== 'hunt') { this.state = 'hunt'; this.wait = rnd(.3, 1.1); this.look = 0; } this.go({ x: at.x + rnd(-3, 3), y: at.y, z: at.z + rnd(-3, 3) }, lv > .7); }
  hit(dmg, head, pen, from, who = this.G.P) {
    if (this.dead) return 0; let d = dmg * (head ? this.helm ? 1.5 : 2.4 : 1); if (this.type === 'boss' && who.f) d = this.hp < this.f.hp * .5 ? 0 : d * .4; /* 頭目留給玩家打 */ if (!head && this.ar > 0) { const k = .55 * (1 - pen * .8); this.ar -= d * .7; d *= 1 - k; } this.hp -= d; this.pain = .25; this.seenT = Math.max(this.seenT, this.G.t - 1.5); if (this.hp <= 0) { this.die(from); return 2; }
    if (this.state !== 'fight') { this.tgt = who; this.last.copy(from); this.start(); } else if (who !== this.tgt && Math.random() < .5) { this.tgt = who; this.last.copy(from); this.seenT = this.G.t - .6; this.on = 0; } else if (Math.random() < .35) this.cover(); return 1;
  }
  die(from) { this.dead = true; this.from = from; const s = Math.sin(this.yaw) * (from.x - this.p.x) + Math.cos(this.yaw) * (from.z - this.p.z); this.rig.fy = this.p.y; this.rig.die(s > 0 ? -1 : 1); this.gv = V(rnd(-.6, .6), 1.4, rnd(-.6, .6)); }
  start() { this.state = 'fight'; this.on = 0; if (!this.tgt?.f) this.G.say(this, this.type === 'boss' ? 'boss' : 'spot'); this.cd = rnd(.6, 1) * this.G.mode.react; this.path = null; this.want = null; for (const o of this.G.foes) if (o !== this && !o.dead && o.sq === this.sq && o.p.distanceTo(this.p) < 28) o.alert(this.last, .9); }
  cover() { // 附近找一格玩家看不到的位置
    if (this.coverT > this.G.t) return; this.coverT = this.G.t + 2.5; let best = null, bs = 1e9; const E = (this.tgt || this.G.P).eye; for (let i = 0; i < 26; i++) { const x = this.p.x + rnd(-9, 9), z = this.p.z + rnd(-9, 9), c = nav.cells[Math.floor(z + B.z) * nav.w + Math.floor(x + B.x)]?.find((n) => n.ok && Math.abs(n.y - this.p.y) < .6); if (!c || clear(t1.set(c.x, c.y + 1.3, c.z), E)) continue; const s = Math.hypot(c.x - this.p.x, c.z - this.p.z) + Math.max(0, 7 - Math.hypot(c.x - E.x, c.z - E.z)) * 2; if (s < bs) { bs = s; best = c; } } if (best) { this.go(best, 1); this.hide = this.G.t + rnd(1.2, 2.6); }
  }
  drop(dt) { const rig = this.rig; if (rig.dead < 1) { rig.update(dt); const g = this.gun.o; this.gv.y -= 9 * dt; g.position.addScaledVector(this.gv, dt); const fl = floorAt(g.position.x, g.position.z, this.p.y, .05) + .03; if (g.position.y < fl) { g.position.y = fl; this.gv.set(0, 0, 0); g.rotation.set(0, g.rotation.y, 1.5); } } }
  // 隊員的畫面：位置和動作由房主送來
  follow(dt) {
    const G = this.G, n = this.n, far = this.p.distanceTo(G.P.p); this.rig.o.visible = this.gun.o.visible = far < 110; if (this.dead) return this.drop(dt); this.p.x = damp(this.p.x, n.x, 11, dt); this.p.y = damp(this.p.y, n.y, 11, dt); this.p.z = damp(this.p.z, n.z, 11, dt); this.yaw += wrap(n.yaw - this.yaw) * (1 - Math.exp(-12 * dt)); this.v = n.v; this.pain -= dt; this.eye.set(this.p.x, this.p.y + 1.62, this.p.z);
    if (this.v > .25 && (this.walkT += this.v * dt) > (this.v > 2.6 ? 1.5 : .8)) { this.walkT = 0; G.sfx.step(this.p, this.v > 2.6 ? 1.7 : 1.1, G.surf(this.p)); } this.show(dt, n.a, far, null, 0);
  }
  update(dt) {
    if (this.net) return this.follow(dt);
    const G = this.G, rig = this.rig, far = this.p.distanceTo(G.P.p), vis = far < 95 || this.dead; rig.o.visible = this.gun.o.visible = far < 110;
    if (this.dead) return this.drop(dt);
    this.eye.set(this.p.x, this.p.y + 1.62, this.p.z); this.pain -= dt;
    // ---- 感知（每 0.15 秒） ----
    if ((this.tick -= dt) < 0) { this.tick = .15; const P = this.scan(), s = this.vis; if (s) { if (P !== this.tgt) { if (!P.f && this.state === 'fight') G.say(this, 'spot'); this.tgt = P; this.on = Math.min(this.on, .4); } const D = this.p.distanceTo(P.p), near = D < 7 ? 5 : 2.3 * (1 - D / 66); this.aw += .15 * s * near * (P.crouch ? .6 : 1) * (P.moving ? 1 : .8) * (this.state === 'hunt' ? 1.8 : 1) / G.mode.react; this.last.copy(P.p); if (this.state !== 'fight' && this.aw >= 1) this.start(); else if (this.state === 'patrol' && this.aw > .45) { this.state = 'hunt'; this.wait = .9; this.path = this.want = null; this.look = 1; if (!P.f) G.say(this, 'hear'); } if (this.state === 'fight') this.seenT = G.t; } else this.aw = Math.max(0, this.aw - .15 * .22); }
    // ---- 決策 ----（P 是這個人現在的目標，可能是玩家或別隊的人）
    const P = this.tgt || G.P, D = this.p.distanceTo(P.p);
    let face = null, aimT = 0;
    if (this.state === 'patrol') { if (!this.path && !this.want && (this.wait -= dt) < 0) { this.go(this.zonePt()); this.wait = rnd(3, 9); } }
    else if (this.state === 'hunt') { aimT = .75; if (this.look) { face = Math.atan2(this.last.x - this.p.x, this.last.z - this.p.z); if ((this.wait -= dt) < 0) { this.look = 0; this.go(this.last); this.wait = rnd(2, 4); } } else if (!this.path && !this.want) { this.sweep = (this.sweep || 0) + dt; face = this.yaw + Math.sin(G.t * 1.7 + this.tick) * .03; if ((this.wait -= dt) < 0) { this.wait = rnd(2, 4); this.turns = (this.turns || 0) + 1; if (this.turns > 4) { this.turns = 0; this.state = 'patrol'; this.aw = 0; } else this.go({ x: this.last.x + rnd(-9, 9), y: this.last.y, z: this.last.z + rnd(-9, 9) }); } } }
    else { // fight
      aimT = 1; const lost = G.t - this.seenT, hid = this.hide > G.t; if (!P.alive) { this.state = 'patrol'; this.aw = 0; this.tgt = null; this.wait = rnd(.5, 2.5); } if (this.rl > 0) { this.rl -= dt; if (this.rl <= 0) this.mag = this.gs.mag; } else if (this.mag <= 0) { this.rl = this.gs.rl * 1.25; if (!P.f) G.say(this, 'rl'); G.sfx.click(1200, .3, .2, this.p); G.sfx.click(1900, .3, this.rl * .8, this.p); this.cover(); }
      if (lost < .5) { face = Math.atan2(P.p.x - this.p.x, P.p.z - this.p.z); this.on += dt; const best = this.gs.pel ? 9 : this.type === 'boss' ? 16 : 20; if (!this.path && !this.want) { if (D > best * 1.7) this.go(P.p, 1); else if ((this.strafeT = (this.strafeT || 0) - dt) < 0) { this.strafeT = rnd(.7, 2); this.strafe = pick([-1, 0, 0, 1]); } } else if (D < best && !hid) { this.path = this.want = null; } this.fire(dt, D); }
      else { this.on = Math.max(0, this.on - dt); this.strafe = 0; if (lost > 1.4 && !hid && !this.path && !this.want) { if (this.near(this.last, 2.2)) { if (!P.f) G.say(this, 'lost'); this.state = 'hunt'; this.wait = 1; this.turns = 0; } else this.go(this.last, lost < 5); } if (!this.path) face = Math.atan2(this.last.x - this.p.x, this.last.z - this.p.z); }
    }
    // ---- 移動 ----
    if (this.want && G.pathBudget > 0) { G.pathBudget--; const w = this.want; this.want = null; this.path = path(this.p, w.to); this.run = w.run; this.stuck = 0; }
    let sp = 0, mx = 0, mz = 0; if (this.path && this.path.length) { const n = this.path[0], dx = n.x - this.p.x, dz = n.z - this.p.z, l = Math.hypot(dx, dz); if (l < .35) { this.path.shift(); if (!this.path.length) this.path = null; } else { mx = dx / l; mz = dz / l; sp = this.run ? 3.7 : this.state === 'patrol' ? 1.25 : 2; if (face === null || this.state !== 'fight') face = Math.atan2(mx, mz); } } else { this.path = null; if (this.state === 'fight' && this.strafe) { const r = Math.atan2(P.p.x - this.p.x, P.p.z - this.p.z); mx = Math.cos(r) * this.strafe; mz = -Math.sin(r) * this.strafe; sp = 1.5; } }
    for (const o of G.foes) if (o !== this && !o.dead) { const dx = this.p.x - o.p.x, dz = this.p.z - o.p.z, l = Math.hypot(dx, dz); if (l < .8 && l > .01 && Math.abs(o.p.y - this.p.y) < 1) { this.p.x += dx / l * dt * 1.5; this.p.z += dz / l * dt * 1.5; } }
    this.v = damp(this.v, sp, 8, dt); const ox = this.p.x, oz = this.p.z; this.p.x += mx * this.v * dt; this.p.z += mz * this.v * dt; push(this.p, .28); const mv = Math.hypot(this.p.x - ox, this.p.z - oz); if (this.path && mv < sp * dt * .25) { if ((this.stuck += dt) > .8) { this.path = null; this.wait = 0; this.stuck = 0; } } this.p.y = damp(this.p.y, floorAt(this.p.x, this.p.z, this.p.y + .1), 14, dt);
    if (face !== null) this.yaw += Math.max(-7 * dt, Math.min(7 * dt, wrap(face - this.yaw) * Math.min(1, dt * 9))); if (sp && (this.walkT += this.v * dt) > (this.run ? 1.5 : .8)) { this.walkT = 0; G.sfx.step(this.p, this.run ? 1.7 : 1.1); }
    this.show(dt, aimT, far, P, D);
  }
  show(dt, aimT, far, P, D) { const rig = this.rig;
    this.aim = damp(this.aim, aimT, 7, dt); if (far >= 95) return; this.skip = (this.skip || 0) + dt; if (far > 40 && this.skip < .05) return; const rdt = this.skip; this.skip = 0; rig.play('idle'); { const l = this.lp ||= this.p.clone(), dx = this.p.x - l.x, dz = this.p.z - l.z, m = Math.hypot(dx, dz); l.copy(this.p); this.gv_ = damp(this.gv_ || 0, m > 1.5 ? 0 : Math.min(8, m / Math.max(rdt, .004)), 14, rdt); if (m > .002) this.gd = Math.atan2(dx, dz); } rig.o.position.copy(this.p); rig.o.rotation.y = this.yaw; rig.cr = this.cr || 0; rig.update(rdt, this.gv_, (this.gd ?? this.yaw) - this.yaw); this.pose?.(rig);
    this.pitch = damp(this.pitch || 0, this.net ? this.np || 0 : this.state === 'fight' ? Math.atan2(P.p.y + P.h * .7 - this.eye.y + .15, D) : 0, 8, rdt); if (this.pain > 0) rig.bend('spine_02', t1.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), -.3 * this.pain / .25); rig.bend('spine_02', UP, -.42 * this.aim); { const A0 = this.gun.s.pistol ? this.aim * .55 : this.aim, rx = t1.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); rig.bend('spine_01', rx, .1 * A0); rig.bend('spine_03', rx, .07 * A0 - (this.pitch || 0) * .45 * this.aim); } rig.o.updateMatrixWorld(true); const ln = this.lean ? rig.leanTo(this.lean * .5, this.yaw) : 0; // 探頭：身體真的歪出去，看得到也打得到
    const f = t1.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), r = t2.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), g = this.gun.o, A = this.aim, sh = rig.pos('neck_01', V()), pis = this.gun.s.pistol; g.position.copy(sh).addScaledVector(f, (pis ? .42 : .24) + (pis ? .02 : -.015) * A - (this.kick || 0) * .05).addScaledVector(r, pis ? .1 - .06 * A : .13 - .035 * A); g.position.y += -.3 + (pis ? .3 : .27) * A + Math.sin(this.pitch) * .2 * A; if (ln) g.position.sub(sh).applyAxisAngle(f, ln * .5).add(sh); this.kick = damp(this.kick || 0, 0, 14, rdt); g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = this.yaw + Math.PI + (1 - A) * .75; g.rotation.x = this.pitch * A - (1 - A) * .55 + this.kick * .05 - (this.rl > 0 ? .4 : 0); g.rotation.z = -this.lean * .2; if (this.gun.s.knife) g.rotation.x += .75 - (this.kick || 0) * .2; g.updateMatrixWorld(true); if (far < 60) { if (A > .05) { const k = pis ? .35 : 1; rig.bend('head', t3.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), .24 * A * k); rig.bend('head', t3.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), (.1 * k - this.pitch * .5) * A); rig.bend('head', UP, .3 * A); rig.o.updateMatrixWorld(true); } rig.grip(null); }
  }
  near(a, r) { return Math.hypot(a.x - this.p.x, a.z - this.p.z) < r; }
  fire(dt, D) {
    if (this.blind > this.G.t) this.vis = 0; if ((this.cd -= dt) > 0 || this.rl > 0 || this.mag <= 0 || this.vis === 0) return; const G = this.G, P = this.tgt || G.P, g = this.gs; if (this.burst <= 0) { if (P.f) for (const o of G.foes) if (this.foeOf(o) && o.state === 'patrol' && !o.sq.stay && this.near(o.p, 34) && Math.random() < .1) o.alert(this.p, .5); this.burst = g.auto ? Math.round(rnd(2, D < 14 ? 7 : 5)) : 1; } this.burst--; this.mag--; this.cd = this.burst > 0 ? 60 / g.rpm * 1.15 : rnd(.45, 1.05) * (g.auto ? 1 : g.k === 'pistol' ? .55 : 1.1) * Math.sqrt(G.mode.react); this.kick = 1;
    // 好幾個人同時打玩家時，越多人越不準，不會一露頭就倒
    this.shT = G.t; const gang = !P.f ? G.foes.filter((o) => o !== this && !o.dead && o.tgt === P && G.t - (o.shT ?? -9) < 1.2).length * G.mode.gang : 0;
    const mz = this.gun.o.localToWorld(V(...this.gun.s.muz)), s = .06 * (1 + gang) * this.f.sp * Math.max(.6, 1.9 - this.on * .3) * (P.sprint ? 1.5 : P.moving ? 1.12 : .9) * (P.crouch ? 1.05 : 1), n = g.pel || 1; G.sfx.shot(g.k, this.p); G.flash(mz); const dirs = []; for (let i = 0; i < n; i++) { const e = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15 * s, to = (this.partial && Math.abs(P.lean) > .3 ? V(P.eye.x, P.eye.y - .08, P.eye.z) : V(P.p.x, P.p.y + P.h * .68, P.p.z)).sub(this.eye).normalize(); to.x += e(); to.y += e(); to.z += e(); to.normalize(); dirs.push(to.x, to.y, to.z); G.bullet(this.eye, to, mz, this); } G.shot(this, dirs);
  }
}
