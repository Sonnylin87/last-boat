// 開槍手感（2026-12-31）：後座彈簧、鏡頭震動、槍口火花、槍機後退、彈殼、子彈軌跡。?feel=0 關掉鏡頭震動
// 只管畫面和手上的感覺，傷害、射速、散布都不在這裡
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), OFF = /[?&]feel=0/.test(location.search);
// 後座（2027-01-01 重做，照 CS 的感覺）：開槍那一下瞬間頂到底，再一路穩穩回來，不會像彈簧一樣來回晃
// t 目標、x 現在；at 頂上去多快、rc 回來多快（每秒）。連發時還沒回完又被頂，槍就會一直抵在肩上抖
class Kp { constructor(at, rc) { this.at = at; this.rc = rc; this.x = this.t = 0; } hit(p) { this.t += p * 1.14; } tick(dt) { const n = Math.ceil(dt / .004) || 1, h = dt / n, a = 1 - Math.exp(-this.at * h), r = Math.exp(-this.rc * h); for (let i = 0; i < n; i++) { this.t *= r; this.x += (this.t - this.x) * a; } } zero() { this.x = this.t = 0; } }
const g_ = { z: new Kp(110, 14), y: new Kp(95, 14), p: new Kp(95, 13), w: new Kp(80, 13), r: new Kp(80, 14), sx: new Kp(70, 24), sy: new Kp(70, 24) }, c_ = { p: new Kp(120, 12), w: new Kp(100, 12), r: new Kp(90, 11), f: new Kp(90, 14) };
// 每把槍的後座：z 往後頂（公尺）、up 槍口上揚（弧度）、ad 瞄準時剩多少上揚、yw 左右、rl 翻轉、rc 回正速度、cam 鏡頭、jt 連發時手的抖動、dip 打完槍口往下沉一點再擺正
const R = {
  pistol: { z: .030, up: .150, ad: .42, yw: .012, rl: .030, rc: 12.5, cam: .75, jt: .0010, dip: .10 }, mp: { z: .020, up: .052, ad: .40, yw: .012, rl: .022, rc: 19, cam: .62, jt: .0026 }, smg: { z: .018, up: .017, ad: .35, yw: .006, rl: .012, rc: 20, cam: .62, jt: .0018 },
  rifle: { z: .031, up: .026, ad: .26, yw: .008, rl: .018, rc: 16, cam: .72, jt: .0020 }, bullpup: { z: .029, up: .019, ad: .26, yw: .007, rl: .014, rc: 18, cam: .68, jt: .0020 }, battle: { z: .046, up: .046, ad: .26, yw: .012, rl: .030, rc: 12.5, cam: .70, jt: .0026 }, lmg: { z: .030, up: .016, ad: .30, yw: .010, rl: .012, rc: 13.5, cam: .70, jt: .0034 },
  shotgun: { z: .088, up: .150, ad: .34, yw: .016, rl: .040, rc: 7.5, cam: .62, jt: 0, dip: .10 }, auto12: { z: .064, up: .078, ad: .34, yw: .018, rl: .036, rc: 9.5, cam: .62, jt: .0020, dip: .06 }, dmr: { z: .070, up: .070, ad: .30, yw: .012, rl: .030, rc: 9, cam: .52, jt: 0, dip: .12 }, sniper: { z: .110, up: .125, ad: .30, yw: .014, rl: .045, rc: 6.5, cam: .50, jt: 0, dip: .12 },
};
// 彈道：每把槍有固定的路線，跟 CS 一樣先直直往上、再往兩邊甩，練熟了可以壓。up 往上、sd 往左（負的往右），乘上槍的後座值；超過就從 lp 那格重複
const SP = {
  rifle: { up: [.7, 1, 1.25, 1.35, 1.35, 1.25, 1.05, .8, .5, .3, .2, .2, .15, .15, .2], sd: [0, .05, -.1, 0, .1, .2, .25, .1, -.35, -.6, -.7, -.55, -.2, .35, .6, .75, .7, .45, .15, -.3, -.55, -.5, -.2, .2, .4], lp: 13 },
  bullpup: { up: [.7, .95, 1.15, 1.25, 1.2, 1.1, .95, .75, .5, .35, .25, .2, .2], sd: [0, -.05, .1, .05, -.1, -.25, -.35, -.2, .2, .5, .6, .5, .2, -.2, -.5, -.6, -.45, -.1, .3, .45], lp: 12 },
  battle: { up: [.85, 1.15, 1.3, 1.3, 1.15, .95, .7, .5, .35, .3], sd: [0, -.1, .1, .25, .35, .1, -.4, -.7, -.7, -.3, .3, .65, .7, .35, -.2, -.55], lp: 6 },
  lmg: { up: [.8, 1.05, 1.2, 1.2, 1.1, .9, .65, .4, .25, .15, .1, .1], sd: [0, .1, .05, -.15, -.25, -.1, .25, .45, .4, .1, -.3, -.5, -.4, -.1, .25, .45], lp: 8 },
  smg: { up: [.7, .9, 1.1, 1.2, 1.15, 1, .85, .65, .45, .3, .25, .2], sd: [0, 0, .1, .15, .05, -.15, -.3, -.35, -.15, .2, .45, .5, .3, 0, -.3, -.45], lp: 10 },
  mp: { up: [.8, 1.05, 1.25, 1.35, 1.3, 1.15, .95, .7, .5, .35, .3], sd: [0, .1, -.05, -.25, -.4, -.3, 0, .35, .6, .55, .2, -.25, -.55, -.55, -.2], lp: 7 },
};
const sAt = (a, i, lp) => a[i < a.length ? i : lp + (i - a.length) % (a.length - lp)];
let si_ = 0; export function spray(g) { // 這一發往上、往左各幾倍後座；停火越久越接近從頭開始
  const T = 60 / g.rpm, q = SP[g.k]; si_ = since > T * 1.6 ? Math.max(0, Math.floor(si_ - (since - T) * 22)) : si_; if (!q || !g.auto) return [rnd(.94, 1.08), rnd(-.2, .2)];
  const i = si_++; return [(i < q.up.length ? q.up[i] : q.up[q.up.length - 1]) * rnd(.93, 1.07), sAt(q.sd, i, q.lp) * 1.6 + rnd(-.08, .08)];
}
// 每種槍：fl 火花大小、cs 彈殼 [半徑, 長, 顏色, 幾秒後退殼]、cam 鏡頭震動、bt 槍機行程
const K = {
  pistol: { fl: .1, cs: [.0056, .021, 0xa87c34, 0], cam: 1, bt: .036 }, mp: { fl: .09, cs: [.0056, .021, 0xa87c34, 0], cam: .9, bt: .036 }, smg: { fl: .1, cs: [.0056, .021, 0xa87c34, 0], cam: 1, bt: .045 },
  rifle: { fl: .15, cs: [.0056, .046, 0xa07632, 0], cam: 1, bt: .06 }, bullpup: { fl: .14, cs: [.0056, .046, 0xa07632, 0], cam: 1, bt: .055 }, battle: { fl: .18, cs: [.0066, .054, 0xa07632, 0], cam: .85, bt: .065 }, lmg: { fl: .17, cs: [.0056, .046, 0xa07632, 0], cam: 1.05, bt: .06 },
  shotgun: { fl: .25, cs: [.0115, .062, 0xb32a20, .36], cam: .7, bt: 0 }, auto12: { fl: .23, cs: [.0115, .062, 0xb32a20, 0], cam: .7, bt: .06 }, dmr: { fl: .2, cs: [.0066, .054, 0xa07632, 0], cam: .55, bt: .065 }, sniper: { fl: .28, cs: [.0075, .066, 0xa07632, .62], cam: .55, bt: 0 },
};
let rq = R.rifle, upA = 0, climbY = 0, py = null; let C, fm, fT = 0, side = 1, heat = 0, wisp = 0, since = 9, bt = 0, climb = 0, pp = null, lastG = null; const late = [];

// ---------- 彈殼 ----------
const N = 40, sh = []; let im, si = 0; const O = new THREE.Object3D(), col = new THREE.Color();
function eject(cs) {
  const { vg, P } = C.st(); if (!vg?.bolt || vg.s.knife) return; const b = vg.bolt.geometry, m = (b.boundingBox || (b.computeBoundingBox(), b.boundingBox)), p = C.world(V(m.max.x + .004, (m.min.y + m.max.y) / 2 + .004, vg.s.pistol ? -.01 : (m.min.z + m.max.z) / 2)), q = C.cam.quaternion, zk = Math.min(1, Math.tan(C.cam.fov * Math.PI / 360) / .554), v = V(rnd(2.1, 3) * zk, rnd(1, 1.7) * zk, rnd(.1, .7)).applyQuaternion(q).add(P.v), s = sh[si++ % N] ||= {};
  Object.assign(s, { p, v, r: new THREE.Euler(rnd(0, 6), q ? P.yaw : 0, rnd(0, 6)), w: V(rnd(-24, 24), rnd(-14, 14), rnd(-24, 24)), t: 0, n: 0, still: 0, z: zk * .62, sx: cs[0], sy: cs[1], f: C.M.floorAt(p.x, p.z, P.p.y, .05, .5) + cs[0], big: cs[0] > .01, on: 1 }); im.setColorAt((si - 1) % N, col.set(cs[2]));  im.instanceColor.needsUpdate = true;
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
  const k = K[g.k] || K.rifle, q = R[g.k] || R.rifle, { vg, P } = C.st(), s = vg.s, e0 = clamp(a, 0, 1), m = clamp(rc / Math.max(.001, g.rec), .6, 1.1) * (g.quiet ? .85 : 1), J = () => rnd(.9, 1.1), up = q.up * (1 - e0 * (1 - q.ad)); side = Math.random() < .6 ? -side : side;
  g_.z.rc = q.rc; g_.y.rc = q.rc * 1.05; g_.p.rc = q.rc * .95; g_.w.rc = g_.r.rc = q.rc * 1.1;
  g_.z.hit(q.z * (1 - e0 * .3) * m * J()); g_.p.hit(up * m * J()); g_.y.hit((s.pistol ? .004 : .0015) * (1 - e0) * m); g_.w.hit((side * q.yw * .8 + rnd(-.3, .3) * q.yw) * (1 - e0 * .7) * m); g_.r.hit(side * q.rl * (1 - e0 * .55) * m * J());
  if (q.jt) { const j = q.jt * (1 - e0 * .72); g_.sx.hit(rnd(-1, 1) * j); g_.sy.hit(rnd(-1, 1) * j); }
  if (!OFF) { const e = Math.min(.05, rc * q.cam) * J(); c_.p.rc = Math.max(8, q.rc * .8); c_.p.hit(e); c_.w.hit(side * e * .16); c_.r.hit(-side * Math.min(.011, e * .32)); if (!g.auto && rc > .03) c_.f.hit(Math.min(1.1, rc * 18)); } rq = q; upA = up * m;
  since = 0; bt = 1; heat = Math.min(14, heat + (g.pel ? 4 : 1)); lastG = g; for (const h of hits) trail(mz, h);
  const dir = V(0, 0, -1).applyQuaternion(C.cam.quaternion); if (!g.quiet) { fT = .055; const z = k.fl * .84 * (1 - a * .5) * rnd(.8, 1.2); fm.position.set(...s.muz).applyMatrix4(vg.o.matrixWorld); fm.quaternion.copy(vg.o.quaternion); fm.children.forEach((q, i) => { const U = q.material.uniforms; U.s.value = Math.random() * 50; U.n.value = 4 + Math.floor(Math.random() * 3); q.scale.setScalar(z); if (i) { q.rotation.z = i * 1.57 + rnd(-.3, .3); q.scale.z = z * 1.5; } else q.rotation.z = rnd(0, 6.28); }); }
  C.puff(mz, g.quiet ? 1 : 2, [.6, .58, .55], { n: dir, v: .55, l: .55, s: g.pel ? .075 : .045, a: a > .6 ? .07 : .13, gr: 4 });
  if (k.cs[3]) late.push({ t: k.cs[3], cs: k.cs }); else eject(k.cs);
}
// 每格：回傳槍要偏多少；槍機往後跑
export function gunFeel(dt, a) {
  for (const n in g_) g_[n].tick(dt); since += dt; const { vg } = C.st(); fT -= dt; fm.visible = fT > 0 && !!vg?.o.visible; if (fm.visible) for (const q of fm.children) q.material.uniforms.a.value = clamp(fT / .04, .25, 1) * (1 - a * .72);
  // 大後座的槍：頂上去、收回來之後槍口會往下沉一點，再慢慢擺正
  let dp = 0; if (rq.dip) { const t0 = 1.9 / rq.rc, t1 = 3.6 / rq.rc, t = (since - t0) / t1; if (t > 0 && t < 1) dp = -upA * rq.dip * Math.sin(Math.PI * t) ** 2; }
  let pz = 0; if (C.st().vg?.s.pump && since > .2 && since < .6) pz = Math.sin((since - .2) / .4 * Math.PI) ** 2; // 霰彈槍上膛時槍身跟著晃一下
  return { x: g_.sx.x, y: g_.y.x + g_.sy.x, z: g_.z.x, rx: g_.p.x + dp + pz * .035, ry: g_.w.x + g_.sx.x * 1.5, rz: g_.r.x + pz * .07 };
}
export function boltFeel(vg, g, empty) { // 往後 25 毫秒、往前 45 毫秒；手槍打完最後一發滑套停在後面
  if (!vg.bolt || vg.s.bolt || vg.s.pump) return; const k = (K[g.k] || K.rifle).bt, t = since, u = t < .025 ? t / .025 : clamp(1 - (t - .025) / .045, 0, 1); vg.bolt.position.z = k * (empty && vg.s.pistol && t > .02 ? .9 : u);
}
// 鏡頭：回傳加在視角上的震動；停火後視角會回到開槍前的位置（自己壓了多少槍，就少回多少）
export function camFeel(dt, P, firing) {
  for (const n in c_) c_[n].tick(dt); if (pp !== null) { const by = P.pitch - pp; if (by < 0) climb = Math.max(0, climb + by); } if (py !== null) { const by = P.yaw - py; if (by * climbY < 0) climbY = Math.abs(by) >= Math.abs(climbY) ? 0 : climbY + by; }
  if (!firing && since > .09) { const k = 1 - Math.exp(-8.5 * dt); let b = climb * k; climb -= b; P.pitch -= b; b = climbY * k; climbY -= b; P.yaw -= b; } pp = P.pitch; py = P.yaw; return { p: c_.p.x, w: c_.w.x, r: c_.r.x, f: c_.f.x };
}
export const climbed = (d, w = 0) => { climb = Math.min(.3, climb + d); pp += d; climbY += w; if (py !== null) py += w; }, sinceShot = () => since;
export function tickFeel(dt) {
  shells(dt); for (const q of TR) if (q.t > 0) { q.t -= dt; const U = q.m.material.uniforms; U.a.value = .6 * clamp(q.t / .2, 0, 1) ** 1.6; U.h.value = 0; if (q.t <= 0) q.m.visible = false; }
  for (let i = late.length - 1; i >= 0; i--) if ((late[i].t -= dt) <= 0) { eject(late[i].cs); late.splice(i, 1); }
  heat = Math.max(0, heat - dt * 3.2); if (heat > 4 && since > .12 && since < 1.6 && (wisp -= dt) < 0) { wisp = .05; const { vg, P } = C.st(); if (vg?.o.visible && !vg.s.knife && P.ads < .9) C.puff(C.world(V(...vg.s.muz)), 1, [.62, .61, .59], { v: .07, l: 1, s: .02, a: .13 * (1 - since / 1.7), g: -.55, gr: 5 }); }
}
export function resetFeel() { for (const o of [g_, c_]) for (const n in o) o[n].zero(); climb = climbY = heat = si_ = 0; pp = py = null; since = 9; late.length = 0; fT = 0; if (fm) fm.visible = false; for (const q of TR) { q.t = 0; q.m.visible = false; } O.scale.setScalar(0); O.updateMatrix(); if (im) { for (let i = 0; i < N; i++) { im.setMatrixAt(i, O.matrix); if (sh[i]) sh[i].on = 0; } im.instanceMatrix.needsUpdate = true; } }
export const feelDebug = () => ({ g_, c_, sh, TR, fm, climb, heat, since });
