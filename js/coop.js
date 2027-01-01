// 合作模式：房主算敵人、箱子誰在開、時間；每個人自己算自己的移動、血量、背包和開槍命中
import * as THREE from 'three';
import { net, esc } from './net.js';
import { Foe } from './ai.js';
import { Rig } from './actor.js';
import { gun } from './gun.js'; import { knifeLook } from './blades.js';
import { ITEMS, FOE, MODES, SKINS, grades } from './data.js';
import { mk, grid, gunOf, cleanMods, modKey } from './grid.js';
import { HEROES, SKILLS, hero } from './heroes.js';
import { ride } from './ride.js'; import { hello } from './more.js'; import { duel } from './duel.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r2 = (v) => Math.round(v * 100) / 100, num = (...a) => a.every(Number.isFinite), ax = V(), f1 = V(), f2 = V();
let C = null, G, P, wait = null, tp = 0, ts = 0, hold = [];
export const coop = { role: '', mates: new Map(), ready: new Set(), mode: 'easy', map: 'harbor', busy: false, loading: false };

// 物品打包：換一個新的編號，內容不合理的丟掉
const pack = (l) => l.map((i) => [i.id, i.n, i.x || 0, i.y || 0, i.rot ? 1 : 0, i.mag ?? null, i.dur ?? null, i.am ?? null, i.hid ? 1 : 0, i.mods || null, i.skin || 0]);
function unpack(l, g) {
  g.items = []; for (const q of Array.isArray(l) ? l.slice(0, 120) : []) {
    const [id, n, x, y, rot, mag, dur, am, hid, mods, skin] = q, d = Object.hasOwn(ITEMS, id) && ITEMS[id]; if (!d || !num(n, x, y) || n < 1) continue; const it = mk(id, Math.min(d.stack || 1, Math.floor(n)), { x, y, rot });
    if (d.gun) { const cm = cleanMods(id, mods); if (cm) it.mods = cm; it.mag = Math.max(0, Math.min(gunOf(it).mag, +mag || 0)); if (grades(d.gun.ammo).includes(am)) it.am = am; } if (d.dur) it.dur = Math.max(0, Math.min(d.dur, +dur || 0)); if (d.gun && typeof skin === 'string' && Object.hasOwn(SKINS, skin)) it.skin = skin; if (hid) it.hid = 1; g.items.push(it);
  } return g;
}
const find = (id) => String(id)[0] === 'b' ? C.boxes[+String(id).slice(1)] : C.piles.find((p) => p.id === id);
const label = (kind, from) => Object.hasOwn(FOE, kind) ? FOE[kind].n : kind === 'drop' ? '地上的物品' : `${esc(net.peers.get(from)?.name || '隊友')}的裝備`;

// ---------- 隊友 ----------
class Mate { // 欄位和玩家一樣，敵人可以直接拿來當目標
  constructor(id, name) {
    Object.assign(this, { id, name: esc(name), p: V(0, -40, 0), to: V(0, -40, 0), eye: V(0, -40, 0), h: 1.7, th: 1.7, hp: 100, v: 0, yaw: 0, ny: 0, np: 0, pitch: 0, aim: 0, A: 0, state: 'fight', net: 1, pain: 0, rl: 0, kick: 0, lean: 0, tl: 0, inRaid: true, alive: false, down: false, cr: 0, car: 0 });
    this.G = G; this.look(Object.keys(HEROES)[(id - 1) % 4]); this.el = document.createElement('div'); document.querySelector('#mates').append(this.el);
  }
  look(h) { if (h === this.hero) return; if (this.rig) { G.scene.remove(this.rig.o); this.rig.dispose(); } this.hero = h; this.rig = new Rig(C.chars[hero(h).rig]); this.rig.o.visible = false; this.rig.gun = this.gun; G.scene.add(this.rig.o); }
  get moving() { return this.v > .5; } get sprint() { return this.v > 4.6; } get crouch() { return this.th < 1.4; }
  arm(id, mods, skin) { const mo = Object.hasOwn(ITEMS, id) && ITEMS[id].gun ? cleanMods(id, mods) : null, key = id + modKey({ mods: mo }) + '|' + skin; if (key === this.gkey) return; this.gkey = key; if (this.gun) G.scene.remove(this.gun.o); this.gid = id; this.gun = id === 'knife' || Object.hasOwn(ITEMS, id) && ITEMS[id].gun ? gun(id, 1, mo, skin) : null; if (this.gun) { G.scene.add(this.gun.o); this.rig.gun = this.gun; } }
  pose(rig) { // 蹲下
    this.cr = damp(this.cr, this.th < 1.4 ? 1 : 0, 10, .033); const k = this.cr * (1 - (rig.gw || 0)); if (k < .02) return; ax.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); for (const [s, a] of [['l', -1.25], ['r', -.75]]) { rig.bend('thigh_' + s, ax, a * k); rig.bend('calf_' + s, ax, 1.85 * k); rig.bend('foot_' + s, ax, (-1.85 - a) * k); } rig.o.updateMatrixWorld(true); rig.o.position.y -= Math.max(0, Math.min(rig.pos('foot_l', f1).y, rig.pos('foot_r', f2).y) - this.p.y - .09); rig.o.updateMatrixWorld(true);
  }
  tick(dt) {
    const far = this.p.distanceTo(P.p), on = this.inRaid && far < 110 && this.to.y > -20; this.rig.o.visible = on && !(this.down && this.car === net.id); if (this.gun) this.gun.o.visible = on && !this.down;
    this.p.x = damp(this.p.x, this.to.x, 14, dt); this.p.y = damp(this.p.y, this.to.y, 14, dt); this.p.z = damp(this.p.z, this.to.z, 14, dt); this.yaw += wrap(this.ny + Math.PI - this.yaw) * (1 - Math.exp(-16 * dt)); this.h = damp(this.h, this.th, 12, dt); this.lean = Math.abs(this.tl - this.lean) < .004 ? this.tl : damp(this.lean, this.tl, 20, dt); const e = this.lean * .5; this.eye.set(this.p.x + Math.cos(this.ny) * e, this.p.y + this.h - .08 - Math.abs(this.lean) * .07, this.p.z - Math.sin(this.ny) * e);
    if (!on) return;
    const by = this.down && this.car && coop.mates.get(this.car); if (by) { if (!this.rig.dead) this.rig.die(-1); this.rig.drape(by.p, by.yaw); return; } if (this.down && this.rig.dr) { if (this.car) return; this.p.copy(this.to); this.rig.lay(this.p, this.yaw); }
    if (this.down && this.car === net.id && this.rig.dead) { this.rig.dr = 1; return; } // 我背著他：放下時要躺在新的位置
    if (this.down) { if (!this.rig.dead) { this.rig.o.position.copy(this.p); this.rig.fy = this.p.y; this.rig.die(-1); } this.rig.update(dt); return; } if (this.rig.dead) { this.rig.dead = this.rig.dr = 0; this.rig.o.rotation.set(0, this.yaw, 0); }
    if (this.v > .5 && (this.wt = (this.wt || 0) + this.v * dt) > (this.v > 4.6 ? 1.6 : 1)) { this.wt = 0; G.sfx.step(this.p, this.crouch ? .3 : this.v > 4.6 ? 1.3 : .8, G.surf(this.p)); }
    if (this.gun) Foe.prototype.show.call(this, dt, this.A, far, null, 0);
  }
  remove() { G.scene.remove(this.rig.o); if (this.gun) G.scene.remove(this.gun.o); this.rig.dispose(); this.el.remove(); }
}
coop.Mate = Mate; coop.standing = () => [...coop.mates.values()].some((m) => m.inRaid && m.alive);
coop.carrying = () => [...coop.mates.values()].find((m) => m.down && m.car === net.id);
coop.away = () => [...coop.mates.values()].some((m) => m.inRaid);

export function setup(ctx) { C = ctx; G = C.G; P = C.P; G.mates = []; const team = () => { G.mates = duel.on ? [] : [...coop.mates.values()].filter((m) => m.inRaid); /* 單挑時對手不是隊友，羅盤和地圖上看不到 */ }; coop.team = team; }
// ---------- 開局 ----------
coop.begin = (role) => { coop.clear(); coop.role = role; for (const p of net.peers.values()) coop.mates.set(p.id, new Mate(p.id, p.name)); coop.team(); coop.ready.clear(); wait = null; tp = ts = 0; };
coop.clear = () => { mine(null); for (const m of coop.mates.values()) m.remove(); coop.mates.clear(); coop.role = ''; G.mates = []; wait = null; };
coop.go = (mode, sp, boxes, wx) => net.send(['go', mode, C.M.cur.id, sp, boxes.map((b) => [b.g.w, b.g.h, pack(b.g.items)]), C.M.doors.map((q) => q.code || ''), wx]);
coop.boxes = (l) => C.M.boxes.map((b, i) => { const q = l?.[i] || [4, 4, []]; return { ...b, id: 'b' + i, g: unpack(q[2], grid(Math.min(12, q[0] | 0), Math.min(12, q[1] | 0))), seen: 0 }; });
coop.loaded = () => { coop.loading = false; const h = hold; hold = []; for (const [k, a] of h) net.on[k](...a); };

// ---------- 每格更新 ----------
let self = null; // 被背著時看得到自己掛在隊友肩上
function mine(by) { if (!by) { if (self) { G.scene.remove(self.o); self.dispose(); self = null; } return; } if (!self) { self = new Rig(C.chars[hero(C.S.hero).rig]); self.die(-1); G.scene.add(self.o); } self.drape(by.p, by.yaw); }
coop.tick = (dt) => {
  if (!coop.role) return; for (const m of coop.mates.values()) m.tick(dt); mine(G.raid && P.down > 0 && coop.mates.get(P.car));
  if (G.raid && (tp -= dt) < 0) { tp = .05; const it = C.S.eq[P.slot], v = Math.hypot(P.v.x, P.v.z); net.send(['p', r2(P.p.x), r2(P.p.y), r2(P.p.z), r2(P.yaw), r2(P.pitch), P.crouch ? 1.12 : 1.7, r2(P.lean), P.alive ? r2(v) : 0, P.sprint ? 0 : P.ads > .3 || C.shooting() ? 1 : .55, C.reloading() ? 1 : 0, Math.max(0, Math.round(P.hp)), P.alive ? 1 : P.down > 0 ? 2 : 0, P.slot === 'knife' ? 'knife' : it?.id || '', C.S.hero, P.down > 0 ? P.car : 0, P.slot !== 'knife' && it?.mods || null, (P.slot === 'knife' ? knifeLook(C.S.kt, C.S.kn) : it?.skin) || 0]); }
  if (coop.role === 'host' && (ts -= dt) < 0) { ts = .066; net.send(['s', r2(G.t), r2(C.left), G.foes.filter((f) => !f.dead).map((f) => [f.id, r2(f.p.x), r2(f.p.y), r2(f.p.z), r2(f.yaw), r2(f.pitch || 0), f.state === 'fight' ? 1 : 0, r2(f.aim), r2(f.v), f.rl > 0 ? 1 : 0])]); }
};
const pj = V(); coop.marks = (cam, hide) => { for (const m of coop.mates.values()) { const on = m.inRaid && m.to.y > -20 && !hide && !(m.down && m.car === net.id) && pj.set(m.p.x, m.p.y + (m.down ? m.car ? 2.25 : .7 : m.h + .28), m.p.z).project(cam).z < 1 && Math.abs(pj.x) < 1.02; m.el.style.display = on ? '' : 'none'; if (!on) continue; m.el.style.left = (pj.x + 1) * 50 + '%'; m.el.style.top = Math.max(8, Math.min(90, (1 - pj.y) * 50)) + '%'; m.el.className = m.down ? 'dn' : ''; const rt = net.peers.get(m.id)?.rk?.t, h = `${rt ? `<q>${rt}</q>` : ''}${m.name}${m.down ? m.car ? '<em>被背著</em>' : '<em>倒地，快去救</em>' : `<i><s style="width:${m.hp}%"></s></i>`}${m.p.distanceTo(P.p) > 12 ? `<b>${Math.round(m.p.distanceTo(P.p))} m</b>` : ''}`; if (m.h_ !== h) m.el.innerHTML = m.h_ = h; } };

// ---------- 房主送出 ----------
const H = () => coop.role === 'host', all = (m) => { if (coop.role) net.send(m); };
coop.foe = (f) => { if (H()) net.send(['foe', f.id, f.type, f.gid, f.sk, f.hm ? 1 : 0, r2(f.p.x), r2(f.p.y), r2(f.p.z), G.squads.indexOf(f.sq)]); };
coop.foeShot = (f, dirs) => { if (H()) net.send(['fs', f.id, dirs.map((d) => Math.round(d * 1000) / 1000)]); };
coop.foeDead = (f, from) => { if (H()) net.send(['dead', f.id, r2(from.x), r2(from.z), f.hdd ? 1 : 0, r2(f.p.x), r2(f.p.y), r2(f.p.z)]); };
coop.foeGone = (f) => { if (H()) net.send(['rmf', f.id]); };
coop.say = (f, n) => { if (H()) net.send(['say', f.id, n]); };
coop.boat = (t) => { if (H()) net.send(['boat', r2(t)]); };
coop.hurt = (m, f, head, d) => net.send(['hurt', f.id, head ? 1 : 0, r2(d)], m.id);
// ---------- 大家送出 ----------
coop.pile = (p, kind) => all(['pile', p.id, kind, p.g.w, p.g.h, pack(p.g.items), r2(p.p.x), r2(p.p.y), r2(p.p.z)]);
coop.hit = (f, dm, hd, pen) => net.send(['hit', f.id, r2(dm), hd ? 1 : 0, r2(pen)], 1);
coop.noise = (r, l) => net.send(['n', r, l], 1);
coop.shot = (k, to, q) => all(['ps', k, r2(to.x), r2(to.y), r2(to.z), q ? 1 : 0]);
coop.ping = (p, foe) => all(p ? ['pin', r2(p.x), r2(p.y), r2(p.z), foe] : ['pin']);
coop.skill = (m) => all(['sk', ...m]); coop.slash = () => all(['sl']); coop.door = (i) => all(['door', i]); coop.glass = (l, d) => all(['gl', l, r2(d.x), r2(d.y), r2(d.z)]); coop.askBoat = () => net.send(['boatq'], 1); coop.revive = (m) => net.send(['rev'], m.id); coop.carry = (m, v) => net.send(['cr', v ? 1 : 0], m.id); coop.out = (win, e) => all(['out', win ? 1 : 0, C.M.EXITS.findIndex((q) => q.id === e?.id)]);
// 開箱：同一時間只有一個人能開；內容在關上時同步
coop.open = (b) => {
  if (b.by && b.by !== net.id) return C.toast(`${esc(net.peers.get(b.by)?.name || '隊友')}正在搜這裡`);
  if (H()) { b.by = 1; net.send(['lock', b.id, 1]); return C.showBox(b); } if (wait && performance.now() - wait < 2500) return; wait = performance.now(); net.send(['req', b.id], 1);
};
coop.shut = (b) => { if (!coop.role || !b.id) return; b.by = 0; for (const i of b.g.items) { delete i.now; delete i.st; } if (H()) net.send(['box', b.id, pack(b.g.items), b.seen ? 1 : 0]); else net.send(['rel', b.id, pack(b.g.items), b.seen ? 1 : 0], 1); };

// ---------- 收到 ----------
const on = net.on, mate = (i) => coop.mates.get(i), raid = (host, fn) => (from, ...a) => { if (!coop.role || host && from !== 1) return; fn(from, ...a); };
const guest = (k, fn) => { on[k] = (from, ...a) => { if (from !== 1 || H()) return; if (coop.loading) { hold.push([k, [from, ...a]]); return; } if (coop.role === 'guest') fn(...a); }; };
const boss = (k, fn) => { on[k] = (from, ...a) => { const m = mate(from); if (H() && m) fn(m, ...a); }; };
net.sys.hi = () => { coop.ready.clear(); duel.want = 0; hello(); }; net.sys.join = (i) => { hello(i); if (net.host) net.changed(); C.toast(`${esc(net.peers.get(i).name)}加入房間`); };
net.sys.left = (i, p) => { coop.ready.delete(i); const m = mate(i); if (p) C.toast(`${esc(p.name)}離開了`); if (!m) return; C.setPing(i, null); m.remove(); coop.mates.delete(i); coop.team(); if (H()) for (const b of [...C.boxes, ...C.piles]) if (b.by === i) { b.by = 0; net.send(['lock', b.id, 0]); } };
net.sys.gone = (why) => { const r = coop.role; coop.ready.clear(); if (r === 'guest' || coop.loading) { coop.loading = false; hold = []; C.abort(why || '離開房間了'); } else if (r) { coop.clear(); if (!G.raid) C.clean(); } };
on.rdy = (i, v) => { v ? coop.ready.add(i) : coop.ready.delete(i); net.changed(); };
on.lob = (i, m, mp, du) => { if (i === 1) duel.want = du ? 1 : 0; if (i === 1 && Object.hasOwn(MODES, m) && Object.hasOwn(C.M.MAPS, mp)) { coop.mode = m; coop.map = mp; net.changed(); } };
on.go = (i, mode, map, sp, boxes, codes, wx) => { if (i !== 1 || net.host || G.raid || !coop.ready.has(net.id) || !Object.hasOwn(MODES, mode) || !Object.hasOwn(C.M.MAPS, map) || !C.M.MAPS[map].spawns[sp]) return; coop.loading = true; hold = []; C.start({ mode, map, sp, boxes, wx, codes: Array.isArray(codes) ? codes.map((q) => /^\d{4}$/.test(q) ? q : '') : [] }); };
on.p = raid(0, (i, x, y, z, yaw, pitch, h, lean, v, aim, rl, hp, st, gid, hr, car, mods, skin) => { const m = mate(i); if (!m || !num(x, y, z, yaw, pitch, h, lean, v, aim, hp)) return; if (Object.hasOwn(HEROES, hr)) m.look(hr); if (m.to.y < -20 || duel.on && Math.hypot(x - m.p.x, z - m.p.z) > 4) { m.p.set(x, y, z); m.yaw = yaw + Math.PI; } m.to.set(x, y, z); Object.assign(m, { ny: yaw, np: pitch, th: h, tl: Math.max(-1, Math.min(1, lean)), v, A: aim, rl, hp: Math.max(0, Math.min(100, hp)), alive: st === 1 && m.inRaid }); if (duel.on) m.down = st !== 1; else if (st === 2 && !m.down) { C.feed(`<b>${m.name}</b>倒地了`); G.sfx.alarm(); } if (!duel.on) m.down = st === 2; m.car = m.down && Number.isInteger(car) ? car : 0; m.arm(gid, mods, typeof skin === 'string' ? skin : ''); });
on.ps = raid(0, (i, k, x, y, z, q) => { const m = mate(i); if (!m?.gun || !num(x, y, z) || !['pistol', 'smg', 'rifle', 'shotgun', 'dmr', 'sniper', 'mp', 'bullpup', 'battle', 'lmg', 'auto12'].includes(k)) return; const mz = m.gun.o.localToWorld(V(...m.gun.s.muz)); m.kick = 1; G.sfx.shot(k, m.p, q); if (!q) G.flash(mz); C.tracer(mz, V(x, y, z)); if (duel.on && P.alive) { const b = V(x, y, z).sub(m.eye), l = b.length() || 1, t = V().copy(P.eye).sub(m.eye).dot(b) / l; if (t > 0 && t < l && V().copy(m.eye).addScaledVector(b, t / l).distanceTo(P.eye) < 1.2) G.sfx.whiz(P.eye); } });
on.cr = raid(0, (i, v) => { const m = mate(i); if (!m || !G.raid || !(P.down > 0)) return; if (v) { if (!P.car && m.alive && m.to.distanceTo(P.p) < 4) C.carried(m); } else if (P.car === i) C.dropped(); });
on.out = raid(0, (i, win, ex) => { const m = mate(i); if (!m) return; const mine = win && G.raid && P.down > 0 && P.car === i; m.inRaid = m.alive = m.down = false; coop.team(); C.feed(`<b>${m.name}</b>${win ? '撤離成功' : '陣亡了'}`); if (mine) C.finish(true, { n: C.M.EXITS[ex]?.n || '撤離點', id: 'carry', by: m.name, x_: ex }); else if (win && C.M.EXITS[ex]) ride.off(ex, m); });
on.pile = raid(0, (i, id, kind, w, h, items, x, y, z) => { if (!num(w, h, x, y, z) || typeof id !== 'string' || id[0] !== 'f' && id.split('_')[0] !== 'p' + i || id[0] === 'f' && i !== 1) return; const old = find(id); if (old) { if (!old.by) unpack(items, old.g); return; } const p = { id, t: kind === 'drop' ? 'drop' : 'body', n: label(kind, i), g: unpack(items, grid(Math.min(12, w), Math.min(12, h))), p: V(x, y, z) }; if (id[0] === 'f') { p.foe = G.foes.find((f) => 'f' + f.id === id); if (p.foe) p.foe.pile = p; } else C.pileMesh(p); C.piles.push(p); });
on.pin = raid(0, (i, x, y, z, foe) => { const m = mate(i); if (!m || !G.raid) return; C.setPing(i, num(x, y, z) ? V(x, y, z) : null, foe ? 1 : 0, m.name); });
on.sk = raid(0, (i, k, x, y, z, a, b, c) => { const m = mate(i); if (!m || !G.raid && !H() || !Object.hasOwn(SKILLS, k) || !num(x, y, z, a) || SKILLS[k].throw && !num(b, c) || Math.hypot(x - m.to.x, z - m.to.z) > 8) return; C.skill(k, x, y, z, a, b, c); });
on.sl = raid(0, (i) => { const m = mate(i); if (!m) return; m.kick = 4; G.sfx.noise(.14, .2, 2200, 'bandpass', .7, m.p); });
on.door = raid(0, (_, i) => { const d = C.M.doors[i]; if (d && !d.open) { C.M.setDoor(true, i); G.sfx.unlock(d.p); } });
on.gl = raid(0, (_, l, x, y, z) => { if (G.raid) C.glass.net(l, x, y, z); });
on.rev = raid(0, (i) => C.revived(mate(i)?.name));
// 只有房主會處理
boss('hit', (m, id, dm, hd, pen) => { const f = G.foes.find((q) => q.id === id); if (!f || f.dead || !num(dm, pen)) return; if (f.hit(Math.max(0, Math.min(9999, dm)), hd, Math.max(0, Math.min(1, pen)), m.p, m) === 2) { C.corpse(f); net.send(['kill', f.type, hd ? 1 : 0], m.id); } });
boss('n', (m, r, l) => { if (num(r, l)) C.noise(Math.min(80, r), Math.min(1, l), m); });
boss('req', (m, id) => { const b = find(id); if (!b || b.by) return net.send(['deny'], m.id); b.by = m.id; net.send(['lock', b.id, m.id]); net.send(['grant', b.id, pack(b.g.items), b.seen ? 1 : 0], m.id); });
boss('rel', (m, id, items, seen) => { const b = find(id); if (!b || b.by !== m.id) return; unpack(items, b.g); b.seen = seen; b.by = 0; net.send(['box', b.id, pack(b.g.items), b.seen ? 1 : 0]); });
boss('boatq', (m) => C.callBoat(m));
// 只有隊員會處理
guest('foe', (id, type, gid, sk, hm, x, y, z, q) => { if (!Object.hasOwn(FOE, type) || !C.chars[sk] || !Object.hasOwn(ITEMS, gid) || !ITEMS[gid].gun) return; const sq = (G.squads[q] ||= { mem: [] }), f = new Foe(G, type, sq, C.chars[sk], [x, y, z], { id, gid, hm, net: 1 }); f.n = { x, y, z, yaw: f.yaw, a: 0, v: 0 }; G.foes.push(f); });
guest('s', (t, left, l) => { if (Math.abs(G.t - t) > .3) G.t = t; if (Math.abs(C.left - left) > .5) C.left = left; const by = new Map(G.foes.map((f) => [f.id, f])); for (const [id, x, y, z, yaw, pitch, st, a, v, rl] of l) { const f = by.get(id); if (f) { f.n = { x, y, z, yaw, a, v }; f.np = pitch; f.state = st ? 'fight' : 'patrol'; f.rl = rl; } } });
guest('fs', (id, d) => { const f = G.foes.find((q) => q.id === id); if (!f || f.dead) return; const mz = f.gun.o.localToWorld(V(...f.gun.s.muz)); f.kick = 1; G.sfx.shot(f.gs.k, f.p); G.flash(mz); for (let i = 0; i + 2 < d.length; i += 3) G.bullet(f.eye, V(d[i], d[i + 1], d[i + 2]), mz, f, 1); });
guest('hurt', (id, head, d) => { const f = G.foes.find((q) => q.id === id); if (f && P.alive && G.raid) C.hurt(f, head, d); });
guest('dead', (id, x, z, hd, px, py, pz) => { const f = G.foes.find((q) => q.id === id); if (!f || f.dead) return; if (num(px, py, pz) && f.p.distanceTo(f1.set(px, py, pz)) > 1) f.p.copy(f1); /* 剛卡頓過、還沒追上：用房主那邊的位置倒 */ f.die({ x, z }, hd === 1); if (f.type === 'boss') C.bossDown(); });
guest('rmf', (id) => { const f = G.foes.find((q) => q.id === id); if (!f) return; f.remove(); G.foes = G.foes.filter((q) => q !== f); C.piles = C.piles.filter((p) => p.id !== 'f' + id || p.by === net.id); });
guest('kill', (type, hd) => { if (Object.hasOwn(FOE, type)) C.credit(type, hd); });
guest('say', (id, n) => { const f = G.foes.find((q) => q.id === id); if (f) C.speak(f, n); });
guest('lock', (id, by) => { const b = find(id); if (b) b.by = by; });
guest('box', (id, items, seen) => { const b = find(id); if (!b) return; b.by = 0; b.seen = seen; unpack(items, b.g); });
guest('grant', (id, items, seen) => { wait = null; const b = find(id); if (!b) return net.send(['rel', id, items, seen], 1); unpack(items, b.g); b.seen = seen; b.by = net.id; if (!P.alive || !G.raid || C.menuOpen()) return coop.shut(b); C.showBox(b); });
guest('deny', () => { wait = null; C.toast('隊友正在搜這裡'); });
guest('boat', (t) => C.setBoat(t));
