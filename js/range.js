// 靶場：借東礁機場的跑道，沒有敵人、子彈無限；進場前的存檔由 main.js 記住，離開時整個還原
import * as THREE from 'three';
import { FOE, ITEMS, MODES, GRADE } from './data.js';
import { mk, grid, add, gunOf } from './grid.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const range = { on: 0, last: null, shots: 0, hits: 0, down: 0 };
export const LANE = { map: 'airport', x: -12, z: 77, box: [-15, -3, 74, 80] }; // 玩家只能在 box 裡走動
const AT = [[10, 75], [25, 79.5], [50, 78.6], [75, 77], [100, 78.1], [125, 79.4]]; // [距離, z]
let C = null, list = [];
// 骨頭位置：和敵人站著時差不多，main.js 的 bullet() 直接拿來算命中
const BONE = { head: [1.55, 0], neck_01: [1.42, 0], pelvis: [.98, 0], thigh_l: [.92, -.12], foot_l: [.1, -.16], thigh_r: [.92, .12], foot_r: [.1, .16] };
function label(t, k) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 96; g.font = '700 68px Bahnschrift,"Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#0a1315'; g.strokeText(t, 128, 50); g.fillStyle = '#ffd07a'; g.fillText(t, 128, 50); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false, fog: false })); s.scale.set(k * 2.67, k, 1); return s; }
function body() { // 形狀和判定範圍一樣大：頭 .155、身體 .24、腿 .11
  const o = new THREE.Group(), mat = (c) => C.M.shade(new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .35 })), w = mat(0xb8860f), h = mat(0xb9bfba), put = (g, m, y, z = 0, r = 0) => { const q = new THREE.Mesh(g, m); q.position.set(0, y, z); q.rotation.x = r; q.scale.x = .14; q.castShadow = true; o.add(q); };
  put(new THREE.SphereGeometry(.155, 24, 16), h, 1.62); put(new THREE.CapsuleGeometry(.24, .44, 8, 24), w, 1.2); for (const s of [-1, 1]) put(new THREE.CapsuleGeometry(.11, .82, 6, 16), w, .51, s * .14, s * -.05); return o;
}
class Target {
  constructor(d, z) { const x = LANE.x + d, y = C.M.floorAt(x, z, 1); Object.assign(this, { d, type: 'dummy', dead: false, state: 'dummy', sq: {}, h: 1.75, yaw: -Math.PI / 2, vis: 0, id: 'r' + d, hp: 0, ar: 0, dn: 0, a: 0, va: 0, p: V(x, y, z), eye: V(x, y + 1.62, z), k: 0, o: body(), tag: label(d + ' m', .3 + d * .011) }); this.full(); this.o.position.copy(this.p); this.tag.position.set(x, y + 2.1 + d * .006 + Math.max(0, d - 75) / 25 * .018 * d, z); C.scene.add(this.o, this.tag); this.rig = { pos: (n, v) => { const b = BONE[n]; return v.set(x, y + b[0], z + b[1]); } }; }
  full() { this.hp = FOE.guard.hp * MODES.easy.hp; this.ar = FOE.guard.ar; } // 靶子和普通難度的保全一樣耐打
  hit(dmg, head, pen) { if (this.dead) return 0; let q = dmg * (head ? 2.4 : 1); if (!head && this.ar > 0) { const k = .55 * (1 - pen * .8); this.ar -= q * .7; q *= 1 - k; } this.hp -= q; this.k = 1; range.hits++; range.last = { d: Math.round(this.p.distanceTo(C.P.p)), head, dmg: Math.round(dmg >= 9999 ? 9999 : dmg * (head ? 2.4 : 1)), n: ['scav', 'guard', 'rival'].map((t) => [FOE[t].n, need(t, dmg, head, pen)]), n_: range.hits }; if (this.hp > 0) return 1; this.dead = true; this.dn = UP; this.va = 1.5; range.down++; return 2; }
  update(dt) {
    if (this.dead) { this.va += 14 * dt; this.a += this.va * dt; if (this.a > 1.5) { this.a = 1.5; this.va = this.va > 1.2 ? -this.va * .22 : 0; } if ((this.dn -= dt) <= 0) { this.dead = false; this.k = 0; this.full(); } }
    else if (this.a > 0) this.a = Math.max(0, this.a - dt * 4.5);
    if (this.k) this.k = Math.max(0, this.k - dt * 3); this.o.rotation.z = -this.a - (this.dead ? 0 : Math.sin(this.k * 9) * this.k * .13);
  }
  alert() {} remove() { C.scene.remove(this.o, this.tag); this.o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); this.tag.material.map.dispose(); this.tag.material.dispose(); }
}
// 同樣的命中要幾發才會倒：算法和 ai.js 的 Foe.hit 一樣，用普通難度的血量
export function need(t, dmg, head, pen) { const f = FOE[t]; let hp = f.hp * MODES.easy.hp, ar = f.ar, n = 0; while (hp > 0 && n < 99) { let d = dmg * (head ? f.helm ? 1.5 : 2.4 : 1); if (!head && ar > 0) { const k = .55 * (1 - pen * .8); ar -= d * .7; d *= 1 - k; } hp -= d; n++; } return n; }
const UP = 2; // 倒下幾秒後立起來
export function setupRange(c) { C = c; }
export function openRange() { range.on = 1; range.last = null; range.shots = range.hits = range.down = 0; list = AT.map(([d, z]) => new Target(d, z)); return list; }
export function closeRange() { range.on = 0; list = []; }
// 試槍架：每把槍都有，彈匣裝滿
export function rack() { const g = grid(14, 14); for (const id of Object.keys(ITEMS)) if (ITEMS[id].gun) { const it = mk(id); it.mag = gunOf(it).mag; if (!add(g, it)) console.error('試槍架放不下', id); } return g; }
export function panel(am) { const r = range.last, a = GRADE[am || 1]; return `<div><b>靶場</b><span>子彈無限，按 T 換子彈等級${am ? `（${am}級，傷害 ×${a.x}）` : ''}<br>身後的試槍架可以拿別把槍，按 Esc 離開</span></div>${r ? `<div class="rg"><b>${r.d} 公尺，${r.head ? '頭部' : '身體或腿'}</b><span>傷害 <em>${r.dmg >= 9999 ? '一槍倒地' : r.dmg}</em></span>${r.n.map(([n, k]) => `<span>打倒${n}<em>${k} 發</em></span>`).join('')}</div>` : ''}<div class="rg"><span>命中<em>${range.hits} / ${range.shots}</em></span><span>打倒靶子<em>${range.down}</em></span></div>`; }
