// 技能：丟出去的東西每台電腦各自用同一套固定步長算，落點會一樣；傷害只由丟的人算
import * as THREE from 'three';
import { HEROES, SKILLS, SKEYS, hero } from './heroes.js';
import { coop } from './coop.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), t1 = V(), t2 = V();
let C, G, P, M, acc = 0; const flying = [], smokes = [], heals = [], walls = [], darts = [], cd = [0, 0, 0], ghosts = [];
export const skill = { cd, smokes, walls, darts, heals, flying };
export const SMOKE_R = 4.4, REACH = 24;

// ---------- 外觀 ----------
const smokeMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 }, c: { value: new THREE.Color(.62, .68, .74) } }, vertexShader: 'varying vec3 o,w; uniform float t; void main(){ o=normalize(position); vec3 p=position*(1.+.035*sin(o.x*7.+t*.9)+.035*sin(o.y*8.-t*.7+o.z*5.)); vec4 q=modelMatrix*vec4(p,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
  fragmentShader: `varying vec3 o,w; uniform float t,k; uniform vec3 c; float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){ vec3 q=o*2.6+vec3(0.,t*.16,0.); float a=n(q+n(q*2.+t*.1)*1.8)*.55+n(q*2.9-t*.12+n(q*5.))*.3+n(q*7.+t*.2)*.15; if(a*.95+.02>k) discard; vec3 v=normalize(cameraPosition-w); float r=pow(1.-abs(dot(v,o)),2.5); a=smoothstep(.22,.8,a); vec3 s=c*mix(.38,1.18,a)*(.74+.34*o.y)+vec3(1.,.72,.45)*max(dot(o,normalize(vec3(-.55,.5,.42))),0.)*.24+r*.16; if(!gl_FrontFacing) s*=.62; gl_FragColor=vec4(s,1.); }` });
const smokeGeo = new THREE.SphereGeometry(1, 40, 26);
const ringMat = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(c) }, a: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t,a; uniform vec3 c; void main(){ float d=length(u); if(d>1.) discard; float e=smoothstep(.9,.985,d)*smoothstep(1.,.985,d)*2.+.1+.35*smoothstep(.12,0.,abs(d-fract(t*.5)))*(1.-d); float g=step(.86,fract((u.x+u.y)*6.))*.05; gl_FragColor=vec4(c*1.4,(e+g)*a); }' });
const disc = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2);
const ghostMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec3 n,v; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); v=-q.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,v; void main(){ float r=1.-abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(1.9,.22,.26,.16+.75*r*r); }' });
const shell = () => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CapsuleGeometry(.23, .55, 5, 14), ghostMat), h = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), ghostMat); b.position.y = 1.08; h.position.y = 1.66; g.add(b, h); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.085, .62, 3, 10), ghostMat); l.position.set(s * .11, .42, 0); g.add(l); } g.renderOrder = 9; g.traverse((m) => { m.renderOrder = 9; m.frustumCulled = false; }); g.visible = false; return g; };
const mm = {}, matOf = (c, r = .5, m = .3, e = 0) => mm[[c, r, m, e]] ||= C.M.shade(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e, emissiveIntensity: e ? 2.6 : 0 }));
function model(k) { // 手裡丟出去的小東西
  const g = new THREE.Group(), add = (geo, mat, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; g.add(m); return m; }, cy = (r, h, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 18);
  if (k === 'nade') { add(new THREE.SphereGeometry(.052, 18, 12).scale(1, 1.2, 1), matOf(0x3e4a34, .6)); add(cy(.02, .04), matOf(0x9a9c98, .35, .8), .072); add(cy(.055, .012), matOf(0xffb020, .5, 0, 0xff7a20)); }
  else if (k === 'recon') { add(cy(.012, .2), matOf(0x20262c, .4, .7)); add(new THREE.ConeGeometry(.026, .07, 14), matOf(0xb8c4cc, .3, .9), .13); add(cy(.03, .05), matOf(0x3a86c8, .4, .2, 0x2aa0ff), -.02); for (let i = 0; i < 3; i++) { const m = add(new THREE.BoxGeometry(.05, .06, .004), matOf(0xe9eef0), -.09); m.rotation.y = i * 1.05; } }
  else { const c = k === 'smoke' ? 0x7d8c98 : 0xe6e9ea; add(cy(.034, .12), matOf(c, .45, .3)); add(cy(.036, .022), matOf(k === 'smoke' ? 0xff8a3c : 0x2b6fb0), .02); add(cy(.016, .03), matOf(0x9a9c98, .35, .8), .074); }
  return g;
}
function wallModel() { const g = new THREE.Group(), p = (w, h, d, x, y, z, m) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; g.add(e); }, a = matOf(0x4c5a62, .45, .5), b = matOf(0xd08a2c, .5, .3), k = matOf(0x20272b, .6, .3); for (const s of [-1, 0, 1]) { p(1.02, 1.06, .16, s * 1.05, .62, 0, a); p(.86, .14, .2, s * 1.05, .95, 0, b); p(.7, .3, .19, s * 1.05, .5, 0, k); } for (const s of [-1.45, -.52, .52, 1.45]) p(.1, 1.24, .26, s, .62, 0, k); p(3.2, .08, .44, 0, .04, 0, k); return g; }

export function setupSkills(ctx) { C = ctx; ({ G, P, M } = C); for (let i = 0; i < 14; i++) { const g = shell(); G.scene.add(g); ghosts.push(g); } G.smoked = smoked; }
// 線段有沒有穿過煙：在煙裡很近的兩個人還是看得到彼此
export function smoked(a, b) { for (const s of smokes) { if (s.t < .25) continue; const r = SMOKE_R * .93 * s.g; t1.copy(b).sub(a); const L = t1.length(); if (L < 2.2) continue; const u = clamp(t2.copy(s.p).sub(a).dot(t1) / (L * L), 0, 1), d = t2.copy(a).addScaledVector(t1, u).distanceTo(s.p); if (d < r && 2 * Math.sqrt(r * r - d * d) > 1.6) return true; } return false; }

// ---------- 使用 ----------
export const mine = () => hero(C.S.hero).sk;
export function cast(i) {
  const k = mine()[i], d = SKILLS[k]; if (cd[i] > 0) { C.sfx.click(420, .14); return; } if (C.busy() || d.throw && C.throwing()) return; let msg = null;
  if (d.throw) { C.sfx.click(1900, .12); C.windup(model(k), () => { if (!P.alive || !G.raid) return; const dir = V(0, 0, -1).applyQuaternion(C.cam.quaternion), p = P.eye.clone().addScaledVector(dir, .35), v = dir.multiplyScalar(k === 'recon' ? 27 : k === 'flash' ? 13 : 16); v.y += k === 'recon' ? 1.2 : 3.2; v.x += P.v.x * .5; v.z += P.v.z * .5; const m = [k, p.x, p.y, p.z, v.x, v.y, v.z].map((q) => typeof q === 'number' ? Math.round(q * 100) / 100 : q); C.sfx.noise(.16, .16, 1500, 'bandpass', .8); spawn(1, ...m); coop.skill(m); }); }
  else if (k === 'dash') { const l = Math.hypot(P.v.x, P.v.z), s = l > .6 ? [P.v.x / l, P.v.z / l] : [-Math.sin(P.yaw), -Math.cos(P.yaw)]; P.dash = .24; P.v.x = s[0] * 21; P.v.z = s[1] * 21; P.crouch = false; C.sfx.noise(.34, .3, 900, 'bandpass', .6); C.noise(10, .3); }
  else if (k === 'stim') { P.stim = 8; C.sfx.noise(.3, .12, 3200); C.sfx.tone(300, .5, .12, 'triangle', null, .02, 900); C.toast('興奮劑 8 秒', 'good'); }
  else if (k === 'wall') { const ax = Math.abs(Math.sin(P.yaw)) > .707 ? 'z' : 'x', x = P.p.x - Math.sin(P.yaw) * 1.7, z = P.p.z - Math.cos(P.yaw) * 1.7, y = M.floorAt(x, z, P.p.y + .1); if (P.air || M.ray(P.eye, V(x, P.eye.y - .3, z)).c || Math.abs(y - P.p.y) > .6) { C.toast('這裡放不下掩體'); return; } msg = [k, r2(x), r2(y), r2(z), ax === 'x' ? 0 : 1]; }
  else if (k === 'heal') msg = [k, r2(P.p.x), r2(P.p.y), r2(P.p.z), 0];
  cd[i] = d.cd; if (msg) { spawn(1, ...msg); coop.skill(msg); }
}
const r2 = (v) => Math.round(v * 100) / 100;
// own：自己丟的才算傷害和致盲；隊友丟的只有畫面和煙
export function spawn(own, k, x, y, z, a, b, c) {
  const p = V(x, y, z); if (SKILLS[k].throw) { const o = model(k); o.position.copy(p); G.scene.add(o); flying.push({ k, own, p, v: V(a, b, c), o, t: 0, n: 0 }); return; }
  if (k === 'heal') { const m = new THREE.Mesh(disc, ringMat(0x5fe08a)); m.scale.setScalar(4); m.position.set(x, y + .05, z); G.scene.add(m); heals.push({ p, m, t: 8 }); C.sfx.tone(520, .5, .1, 'sine', p, .03, 1040); }
  if (k === 'wall') { const o = wallModel(); o.position.copy(p); o.rotation.y = a ? Math.PI / 2 : 0; o.scale.y = .05; G.scene.add(o); const w = a ? .2 : 1.6, d = a ? 1.6 : .2; walls.push({ o, t: 25, c: M.addCol({ x0: x - w, x1: x + w, y0: y, y1: y + 1.2, z0: z - d, z1: z + d, tmp: 1 }) }); C.sfx.click(500, .4, 0, p); C.sfx.click(300, .4, .12, p); C.sfx.noise(.25, .3, 420, 'lowpass', .7, p); }
}
function land(f) { // 落地或時間到
  const { k, p, own } = f, up = p.clone(); up.y += .25; G.scene.remove(f.o); f.dead = 1;
  if (k === 'smoke') { const m = new THREE.Mesh(smokeGeo, smokeMat.clone()); m.position.copy(p); m.position.y += .9; G.scene.add(m); smokes.push({ p: m.position, m, t: 0, g: 0 }); C.sfx.noise(1.3, .4, 1300, 'bandpass', .5, p); }
  if (k === 'nade') { C.boom(up); C.sfx.noise(.9, 1, 260, 'lowpass', .6, p, 30, 0, 60); C.sfx.noise(.12, .8, 2600, 'highpass', .6, p, 20); C.sfx.tone(70, .5, .7, 'sine', p, .002, 28); if (own) { for (const q of [...G.foes]) if (!q.dead) { const d = Math.min(q.eye.distanceTo(up), q.p.distanceTo(up)); if (d < 7 && (M.clear(up, q.eye) || M.clear(up, t1.set(q.p.x, q.p.y + .9, q.p.z).clone()))) C.strike(q, 215 * (1 - d / 7) ** .75, 0, .7); } C.noiseAt(p, 45); } const d = P.eye.distanceTo(up); if (d < 16) C.shake((1 - d / 16) * .05); if (own && d < 6 && P.alive && M.clear(up, P.eye)) C.selfHurt(95 * (1 - d / 6)); }
  if (k === 'flash') { C.boom(up, 1); C.sfx.noise(.35, .7, 4200, 'highpass', .5, p, 25); C.sfx.tone(3100, 1.1, .05, 'sine', p, .002, 2900); for (const q of G.foes) if (!q.dead && !q.net && q.eye.distanceTo(up) < 26) { const a = Math.atan2(up.x - q.p.x, up.z - q.p.z) - q.yaw; if (Math.cos(a) > -.25 && M.clear(q.eye, up)) q.blind = G.t + 3; } if (own && P.alive) { const l = t1.copy(up).sub(P.eye).normalize().dot(V(0, 0, -1).applyQuaternion(C.cam.quaternion)); if (l > .25 && P.eye.distanceTo(up) < 26 && M.clear(P.eye, up)) C.white(l); } }
  if (k === 'recon') { G.scene.add(f.o); f.o.position.copy(p); const m = new THREE.Mesh(disc, ringMat(0x3aa8ff)); m.position.set(p.x, M.floorAt(p.x, p.z, p.y) + .07, p.z); m.scale.setScalar(.1); G.scene.add(m); darts.push({ p: up, o: f.o, m, t: 8, s: 0, hit: new Set() }); }
}
const STEP = 1 / 60;
function fly(f) {
  f.t += STEP; f.v.y -= (f.k === 'recon' ? 6 : 14) * STEP; const to = f.p.clone().addScaledVector(f.v, STEP), r = M.ray(f.p, to); if (r.t < 1 && r.n) { const n = V(...r.n); f.p.lerp(to, r.t).addScaledVector(n, .05); if (f.k === 'recon') { f.o.quaternion.setFromUnitVectors(V(0, 1, 0), f.v.clone().normalize()); return land(f); } if (f.k === 'smoke' && n.y > .5) return land(f); const d = f.v.dot(n); if (d < -1.5) C.sfx.click(1900, .16, 0, f.p); f.v.addScaledVector(n, -1.4 * d).multiplyScalar(.62); } else f.p.copy(to);
  if (f.t > { nade: 2, flash: 1.15, smoke: 2.6, recon: 4 }[f.k]) land(f);
}
// ---------- 每格更新 ----------
export function tickSkills(dt) {
  for (let i = 0; i < 3; i++) if (cd[i] > 0) { cd[i] -= dt; if (cd[i] <= 0) { cd[i] = 0; C.sfx.tone(1250, .08, .05, 'triangle'); } } P.stim = Math.max(0, (P.stim || 0) - dt); if (P.pep > 0 && (P.pep -= dt) <= 0) { P.pep = 0; C.toast('體能藥退了'); }
  acc += dt; while (acc >= STEP) { acc -= STEP; for (const f of flying) if (!f.dead) fly(f); } for (const f of flying) if (!f.dead) { f.o.position.copy(f.p); if (f.k === 'recon') f.o.quaternion.setFromUnitVectors(t1.set(0, 1, 0), t2.copy(f.v).normalize()); else { f.o.rotation.x += dt * 9; f.o.rotation.z += dt * 5; } } prune(flying, (f) => f.dead);
  for (const s of smokes) { s.t += dt; s.g = Math.min(1, 1 - (1 - Math.min(1, s.t / .55)) ** 3); s.m.scale.setScalar(SMOKE_R * Math.max(.01, s.g)); s.m.material.uniforms.t.value += dt; s.m.material.uniforms.k.value = clamp((14 - s.t) / 1.4, 0, 1) * 1.02; if (s.t > 13.4) s.g = .01; } prune(smokes, (s) => s.t > 14, (s) => s.m.material.dispose());
  for (const h of heals) { h.t -= dt; h.m.material.uniforms.t.value += dt; h.m.material.uniforms.a.value = Math.min(1, h.t); if (P.alive && P.hp < 100 && Math.hypot(P.p.x - h.p.x, P.p.z - h.p.z) < 4 && Math.abs(P.p.y - h.p.y) < 2) P.hp = Math.min(100, P.hp + 9 * dt); } prune(heals, (h) => h.t <= 0);
  for (const w of walls) { w.t -= dt; w.o.scale.y = damp(w.o.scale.y, w.t < .4 ? .02 : 1, 14, dt); if (w.t <= 0) M.delCol(w.c); } prune(walls, (w) => w.t <= 0);
  let n = 0; for (const d of darts) { d.t -= dt; d.s = Math.min(1, d.s + dt * 1.6); d.m.scale.setScalar(REACH * d.s); d.m.material.uniforms.t.value += dt; d.m.material.uniforms.a.value = Math.min(1, d.t) * .55; if ((d.b = (d.b || 0) - dt) < 0) { d.b = 1.3; C.sfx.tone(1500, .16, .13, 'sine', d.p, .004, 2100); } for (const f of G.foes) if (!f.dead && f.p.distanceTo(d.p) < REACH * d.s) { if (!d.hit.has(f)) { d.hit.add(f); } f.seenBy = G.t + .3; } } prune(darts, (d) => d.t <= 0, (d) => G.scene.remove(d.o));
  for (const f of G.foes) if (!f.dead && f.seenBy > G.t && n < ghosts.length) { const g = ghosts[n++]; g.visible = true; g.position.copy(f.p); g.rotation.y = f.yaw; } for (; n < ghosts.length; n++) ghosts[n].visible = false;
}
function prune(l, dead, end) { for (let i = l.length - 1; i >= 0; i--) if (dead(l[i])) { const q = l[i]; if (q.m) { G.scene.remove(q.m); if (q.m.geometry === disc) q.m.material.dispose(); } if (q.o) G.scene.remove(q.o); end?.(q); l.splice(i, 1); } }
export function clearSkills() { for (const w of walls) M.delCol(w.c); for (const l of [flying, smokes, heals, walls, darts]) prune(l, () => 1); for (const g of ghosts) g.visible = false; cd.fill(0); P.stim = P.dash = P.pep = 0; }
export { HEROES, SKILLS, SKEYS, hero };
