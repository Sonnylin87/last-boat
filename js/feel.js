// 開槍手感（2026-12-31）：後座彈簧、鏡頭震動、槍口火花、槍機後退、彈殼、子彈軌跡。?feel=0 關掉鏡頭震動
// 只管畫面和手上的感覺，傷害、射速、散布都不在這裡
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), OFF = /[?&]feel=0/.test(location.search);
// 彈簧：w 快慢、z 阻尼（小於 1 會回彈）；hit(p) 大約會彈到 p 那麼遠
class Sp { constructor(w, z) { this.w = w; this.z = z; this.x = this.v = 0; } hit(p) { this.v += p * this.w * 1.75; } tick(dt) { const n = Math.ceil(dt / .004) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.w * this.w * this.x - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } } zero() { this.x = this.v = 0; } }
const g_ = { z: new Sp(36, .5), y: new Sp(26, .5), p: new Sp(25, .38), w: new Sp(22, .4), r: new Sp(20, .34) }, c_ = { p: new Sp(19, .46), w: new Sp(17, .42), r: new Sp(15, .3), f: new Sp(20, .7) };
// 每種槍：fl 火花大小、cs 彈殼 [半徑, 長, 顏色, 幾秒後退殼]、cam 鏡頭震動、bt 槍機行程
const K = {
  pistol: { fl: .1, cs: [.0056, .021, 0xa87c34, 0], cam: 1, bt: .036 }, mp: { fl: .09, cs: [.0056, .021, 0xa87c34, 0], cam: .9, bt: .036 }, smg: { fl: .1, cs: [.0056, .021, 0xa87c34, 0], cam: 1, bt: .045 },
  rifle: { fl: .15, cs: [.0056, .046, 0xa07632, 0], cam: 1, bt: .06 }, bullpup: { fl: .14, cs: [.0056, .046, 0xa07632, 0], cam: 1, bt: .055 }, battle: { fl: .18, cs: [.0066, .054, 0xa07632, 0], cam: .85, bt: .065 }, lmg: { fl: .17, cs: [.0056, .046, 0xa07632, 0], cam: 1.05, bt: .06 },
  shotgun: { fl: .25, cs: [.0115, .062, 0xb32a20, .42], cam: .7, bt: 0 }, auto12: { fl: .23, cs: [.0115, .062, 0xb32a20, 0], cam: .7, bt: .06 }, dmr: { fl: .2, cs: [.0066, .054, 0xa07632, 0], cam: .55, bt: .065 }, sniper: { fl: .28, cs: [.0075, .066, 0xa07632, .62], cam: .55, bt: 0 },
};
let C, fm, fT = 0, side = 1, heat = 0, wisp = 0, since = 9, bt = 0, climb = 0, pp = null, lastG = null; const late = [];

// ---------- 彈殼 ----------
const N = 40, sh = []; let im, si = 0; const O = new THREE.Object3D(), col = new THREE.Color();
function eject(cs) {
  const { vg, P } = C.st(); if (!vg?.bolt || vg.s.knife) return; const b = vg.bolt.geometry, m = (b.boundingBox || (b.computeBoundingBox(), b.boundingBox)), p = C.world(V(m.max.x + .004, (m.min.y + m.max.y) / 2 + .004, vg.s.pistol ? -.01 : (m.min.z + m.max.z) / 2)), q = C.cam.quaternion, zk = Math.min(1, Math.tan(C.cam.fov * Math.PI / 360) / .554), v = V(rnd(2.1, 3) * zk, rnd(1, 1.7) * zk, rnd(.1, .7)).applyQuaternion(q).add(P.v), s = sh[si++ % N] ||= {};
  Object.assign(s, { p, v, r: new THREE.Euler(rnd(0, 6), q ? P.yaw : 0, rnd(0, 6)), w: V(rnd(-24, 24), rnd(-14, 14), rnd(-24, 24)), t: 0, n: 0, z: zk * .62, sx: cs[0], sy: cs[1], f: C.M.floorAt(p.x, p.z, P.p.y, .05, .5) + cs[0], big: cs[0] > .01, on: 1 }); im.setColorAt((si - 1) % N, col.set(cs[2]));  im.instanceColor.needsUpdate = true;
}
function shells(dt) {
  let ch = 0; for (let i = 0; i < sh.length; i++) { const s = sh[i]; if (!s.on) continue; ch = 1; s.t += dt; if (s.t > 7) { s.on = 0; O.scale.setScalar(0); O.updateMatrix(); im.setMatrixAt(i, O.matrix); continue; }
    if (!s.still) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt; if (s.p.y < s.f) { s.p.y = s.f; if (!s.n++) C.sfx.play(s.big ? 'hull' : 'shell', { snow: .012, grass: .015, wood: .05 }[C.sfx.gnd] ?? .075); if (s.n > 3 || s.v.y > -.5) { s.still = 1; s.r.x = 0; s.r.z = Math.PI / 2; } else { s.v.y *= -.38; s.v.x *= .55; s.v.z *= .55; s.w.multiplyScalar(.6); } } }
    O.position.copy(s.p); O.rotation.copy(s.r); { const k = s.z + (1 - s.z) * clamp(s.t * 2 - .3, 0, 1); O.scale.set(s.sx * k, s.sy * k, s.sx * k); } O.updateMatrix(); im.setMatrixAt(i, O.matrix); } if (ch) im.instanceMatrix.needsUpdate = true;
}

// ---------- 子彈軌跡：一條很快散掉的淡煙 ----------
const TR = []; let ti = 0; const tGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2);
const tMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, L: { value: 1 }, h: { value: 0 } }, vertexShader: 'uniform float L; varying float z; void main(){ z=position.z; vec4 c=modelViewMatrix*vec4(0.,0.,position.z,1.); float r=max(.0035,length(c.xyz)*.0012); vec3 n=normalMatrix*vec3(position.xy,0.); gl_Position=projectionMatrix*vec4(c.xyz+normalize(n)*r,1.); }', fragmentShader: 'uniform float a,L,h; varying float z; void main(){ float m=z*L; float k=smoothstep(.3,2.5,m)*(1.-.55*z)*exp(-max(0.,h-m)*.004); gl_FragColor=vec4(vec3(1.,.86,.66)*a*k,1.); }' });
function trail(a, b) { const L = a.distanceTo(b); if (L < 2) return; const q = TR[ti++ % TR.length]; q.m.position.copy(a); q.m.lookAt(b); q.m.scale.set(1, 1, L); q.m.material.uniforms.L.value = L; q.t = .2; q.m.visible = true; }

// ---------- 槍口火花：每一發形狀都不一樣 ----------
const fMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, s: { value: 0 }, n: { value: 5 }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float a,s,n,k; float h(float x){ return fract(sin(x*127.1+s*31.7)*4375.5); } float ns(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
  void main(){ float d=length(u),g; if(k<.5){ float q=atan(u.y,u.x)/6.2832+.5,m=mod(q*n+s,n),i=floor(m),f=abs(fract(m)-.5)*2.; float len=.45+.55*h(i); float p=pow(1.-f,2.2)*len+.24+.1*ns(q*40.); g=smoothstep(p,p*.25,d); g+=exp(-d*d*34.)*1.6; } else { float x=u.x*.5+.5,w=(.16+.5*x)*(1.-x*.75)*(.75+.5*ns(x*7.+s)); g=smoothstep(w,w*.15,abs(u.y))*smoothstep(1.,.35,x+.3*ns(u.y*6.+s*3.))*smoothstep(0.,.05,x); }
  g*=smoothstep(1.,.8,d); vec3 c=mix(vec3(2.6,.75,.12),vec3(7.,5.2,3.),clamp(g*g,0.,1.)); gl_FragColor=vec4(c*g*a,1.); }` });

export function setupFeel(ctx) { // st()：目前的槍和玩家；world(v)：槍上的點換成場景裡的位置
  C = ctx; im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.86, 1, 1, 9), new THREE.MeshStandardMaterial({ metalness: .85, roughness: .42, envMapIntensity: 1.1 }), N); im.frustumCulled = false; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) { im.setMatrixAt(i, O.matrix); im.setColorAt(i, col.set(0xd0a040)); } C.scene.add(im);
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(tGeo, tMat()); m.visible = false; m.frustumCulled = false; C.scene.add(m); TR.push({ m, t: 0 }); }
  fm = new THREE.Group(); const pg = new THREE.PlaneGeometry(2, 2); for (const k of [0, 1, 1]) { const m = new THREE.Mesh(k ? pg.clone().translate(1, 0, 0).rotateY(Math.PI / 2) : pg, fMat()); m.material.uniforms.k.value = k; m.frustumCulled = false; fm.add(m); } fm.visible = false; C.vs.add(fm);
}
// 開一槍。a＝瞄準程度，rc＝這一發的後座（已算配件、蹲下）
export function shotFeel(g, a, rc, hits, mz) {
  const k = K[g.k] || K.rifle, { vg, P } = C.st(), s = vg.s, u = 1 - a, m = s.kick * clamp(rc / Math.max(.001, g.rec), .7, 1) * (g.quiet ? .85 : 1), J = () => rnd(.82, 1.18); side = Math.random() < .68 ? -side : side;
  g_.z.hit((.026 + .017 * u) * Math.min(m, 2.3) * J()); g_.y.hit((.0012 + .006 * u) * m * J()); g_.p.hit((.0065 + .034 * u) * Math.min(m, 2.4) * J()); g_.w.hit(side * (.0018 + .01 * u) * m * J()); g_.r.hit(side * (.012 + .026 * u) * Math.min(m, 2) * J());
  if (!OFF) { const e = Math.min(.042, rc * k.cam) * J(); c_.p.hit(e); c_.w.hit(side * e * .22); c_.r.hit(-side * Math.min(.02, e * .55)); c_.f.hit(Math.min(2.4, rc * 62)); }
  since = 0; bt = 1; heat = Math.min(14, heat + (g.pel ? 4 : 1)); lastG = g; for (const h of hits) trail(mz, h);
  const dir = V(0, 0, -1).applyQuaternion(C.cam.quaternion); if (!g.quiet) { fT = .055; const z = k.fl * .84 * (1 - a * .5) * rnd(.8, 1.2); fm.position.set(...s.muz).applyMatrix4(vg.o.matrixWorld); fm.quaternion.copy(vg.o.quaternion); fm.children.forEach((q, i) => { const U = q.material.uniforms; U.s.value = Math.random() * 50; U.n.value = 4 + Math.floor(Math.random() * 3); q.scale.setScalar(z); if (i) { q.rotation.z = i * 1.57 + rnd(-.3, .3); q.scale.z = z * 1.5; } else q.rotation.z = rnd(0, 6.28); }); }
  C.puff(mz, g.quiet ? 1 : 2, [.6, .58, .55], { n: dir, v: .55, l: .55, s: g.pel ? .075 : .045, a: a > .6 ? .07 : .13, gr: 4 });
  if (k.cs[3]) late.push({ t: k.cs[3], cs: k.cs }); else eject(k.cs);
}
// 每格：回傳槍要偏多少；槍機往後跑
export function gunFeel(dt, a) {
  for (const n in g_) g_[n].tick(dt); since += dt; const { vg } = C.st(); fT -= dt; fm.visible = fT > 0 && !!vg?.o.visible; if (fm.visible) for (const q of fm.children) q.material.uniforms.a.value = clamp(fT / .04, .25, 1) * (1 - a * .72);
  return { x: 0, y: g_.y.x, z: g_.z.x, rx: g_.p.x, ry: g_.w.x, rz: g_.r.x };
}
export function boltFeel(vg, g, empty) { // 往後 25 毫秒、往前 45 毫秒；手槍打完最後一發滑套停在後面
  if (!vg.bolt || vg.s.bolt || vg.s.pump) return; const k = (K[g.k] || K.rifle).bt, t = since, u = t < .025 ? t / .025 : clamp(1 - (t - .025) / .045, 0, 1); vg.bolt.position.z = k * (empty && vg.s.pistol && t > .02 ? .9 : u);
}
// 鏡頭：回傳加在視角上的震動；停火後把視角拉回一部分（自己有壓槍就少拉一點）
export function camFeel(dt, P, firing) {
  for (const n in c_) c_[n].tick(dt); if (pp !== null) { const by = P.pitch - pp; if (by < 0) climb = Math.max(0, climb + by); } if (!firing && since > .11 && climb > 1e-4) { const b = climb * (1 - Math.exp(-7 * dt)); climb -= b; P.pitch -= b; } pp = P.pitch; return { p: c_.p.x, w: c_.w.x, r: c_.r.x, f: c_.f.x };
}
export const climbed = (d) => { climb = Math.min(.12, climb + d * .5); pp += d; };
export function tickFeel(dt) {
  shells(dt); for (const q of TR) if (q.t > 0) { q.t -= dt; const U = q.m.material.uniforms; U.a.value = .6 * clamp(q.t / .2, 0, 1) ** 1.6; U.h.value = 0; if (q.t <= 0) q.m.visible = false; }
  for (let i = late.length - 1; i >= 0; i--) if ((late[i].t -= dt) <= 0) { eject(late[i].cs); late.splice(i, 1); }
  heat = Math.max(0, heat - dt * 3.2); if (heat > 4 && since > .12 && since < 1.6 && (wisp -= dt) < 0) { wisp = .05; const { vg, P } = C.st(); if (vg?.o.visible && !vg.s.knife && P.ads < .9) C.puff(C.world(V(...vg.s.muz)), 1, [.62, .61, .59], { v: .07, l: 1, s: .02, a: .13 * (1 - since / 1.7), g: -.55, gr: 5 }); }
}
export function resetFeel() { for (const o of [g_, c_]) for (const n in o) o[n].zero(); climb = heat = 0; pp = null; since = 9; late.length = 0; fT = 0; if (fm) fm.visible = false; for (const q of TR) { q.t = 0; q.m.visible = false; } O.scale.setScalar(0); O.updateMatrix(); if (im) { for (let i = 0; i < N; i++) { im.setMatrixAt(i, O.matrix); if (sh[i]) sh[i].on = 0; } im.instanceMatrix.needsUpdate = true; } }
export const feelDebug = () => ({ g_, c_, sh, TR, fm, climb, heat, since });
