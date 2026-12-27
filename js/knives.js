// 刀皮的花紋：開遊戲時現畫，不用圖檔。橫向＝刀根到刀尖，縱向＝刀刃（下）到刀背（上）
import * as THREE from 'three';
import { KSKINS } from './data.js';
const W = 512, H = 96, cl = (x) => Math.max(0, Math.min(1, x)), hx = (c) => [c >> 16 & 255, c >> 8 & 255, c & 255], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const ha = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const no = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (ha(i, j, s) * (1 - u) + ha(i + 1, j, s) * u) * (1 - v) + (ha(i, j + 1, s) * (1 - u) + ha(i + 1, j + 1, s) * u) * v; };
const fb = (x, y, s = 0) => no(x, y, s) * .5 + no(x * 2.1, y * 2.1, s + 1) * .28 + no(x * 4.3, y * 4.3, s + 2) * .15 + no(x * 9, y * 9, s + 3) * .07;
const ramp = (l, t) => { t = cl(t) * (l.length - 1); const i = Math.min(l.length - 2, Math.floor(t)); return mix(hx(l[i]), hx(l[i + 1]), t - i); };
// 每個函式吃 (x 0..5.33, y 0..1) 回傳顏色
const P = {
  barnacle: (x, y) => { const n = fb(x * 3, y * 3, 4), c = ramp([0x2c1a12, 0x6b3318, 0xb0592a, 0x7c8a86], n * 1.5 - .25); return mix(c, [150, 160, 155], sm(.62, .7, fb(x * 7, y * 7, 9)) * .7); },
  navy: (x, y) => { const c = mix([24, 52, 88], [38, 78, 122], fb(x * .8, y * 26, 2)); return Math.abs(y - .62) < .045 ? [226, 230, 224] : c; },
  marsh: (x, y) => { const a = fb(x * 2.2, y * 1.7, 1), b = fb(x * 2.6 + 5, y * 2, 7); return a > .56 ? [38, 44, 30] : b > .53 ? [112, 104, 66] : a < .4 ? [146, 138, 100] : [70, 84, 48]; },
  weave: (x, y) => { const s = 16, i = Math.floor(x * s), j = Math.floor(y * s), f = x * s - i, g = y * s - j, h = (i + j) % 4 < 2, k = h ? Math.sin(f * Math.PI) : Math.sin(g * Math.PI); return mix([14, 16, 19], h ? [86, 94, 102] : [48, 53, 60], k); },
  tiger: (x, y) => { const w = x * 2.3 + (y - .5) * .9 + (fb(x * 2, y * 2, 3) - .5) * 1.5, k = Math.abs((w % 1 + 1) % 1 - .5) * 2, t = .34 + .3 * Math.abs(y - .5) * 2; return k < t ? [18, 14, 12] : mix([214, 104, 22], [246, 176, 66], y); },
  net: (x, y) => { const a = x * 3.4 + y * .9 + no(x * 3, y * 2, 5) * .3, b = x * 3.4 - y * .9 + no(x * 3, y * 2, 8) * .3, d = Math.min(Math.abs(a % 1 - .5), Math.abs((b % 1 + 1) % 1 - .5)); return mix([232, 238, 232], mix([12, 74, 80], [20, 112, 112], y), sm(.03, .075, d)); },
  fold: (x, y) => { const q = fb(x * 1.3, y * 1.5, 2), k = Math.sin((y * 5 + q * 11 + Math.sin(x * 2.2) * .7) * 6.283); return mix([58, 62, 68], [206, 210, 212], sm(-.5, .5, k)); },
  temper: (x, y) => { const t = x / 5.33 + (fb(x * 1.6, y * 1.6, 6) - .5) * .5 + (y - .5) * .16; return ramp([0xd8b04a, 0xc8743a, 0x8a3a86, 0x3b46b8, 0x2f86d8, 0x8fc6de], t); },
  aurora: (x, y) => { const v = fb(x * 1.1, y * .8, 11), c = ramp([0x0b1440, 0x12307a, 0x16b08c, 0x7cf0b0, 0x7a48d0, 0x2a1460], v * 1.7 - .35 + Math.sin(x * 1.4) * .1), s = ha(Math.floor(x * 60), Math.floor(y * 60), 3) > .994; return s ? [250, 255, 250] : c; },
  wave: (x, y) => { const s = 3.4, cx = x * s, r0 = Math.floor(y * 4.2); let c = [255, 206, 92]; for (let r = r0 - 1; r <= r0 + 1; r++) { const o = (r & 1) * .5, u = (cx + o) % 1 - .5, v = (y * 4.2 - r) * .55, d = Math.hypot(u, v); if (v >= 0 && d < .5) c = Math.sin(d * 38) > .1 ? [255, 214, 104] : [120, 22, 24]; } return mix(c, [255, 246, 200], sm(.62, .8, fb(x * 1.5, y * 2, 4)) * .4); },
};
const cvs = {}, tex = {}, mats = new Map(), url = {};
function paint(k) { if (cvs[k]) return cvs[k]; const c = cvs[k] = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const im = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = P[k](i / H, 1 - j / H), o = (j * W + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); return c; }
export const knifeTile = (k) => url[k] ||= paint(k).toDataURL('image/webp', .85);
// 刀身貼花紋（刀刃留一條原本的鋼），刀柄染上搭配的顏色
export function skinTexOf(k) { if (!tex[k]) { const t = tex[k] = new THREE.CanvasTexture(paint(k)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return tex[k]; }
export function knifeMat(m, k) {
  const id = m.uuid + k; let q = mats.get(id); if (q) return q; q = m.clone(); mats.set(id, q); const d = KSKINS[k]; 
  const u = { tKn: { value: skinTexOf(k) }, cKn: { value: new THREE.Color(d.h) }, mKn: { value: new THREE.Vector2(d.m ? .62 : .12, d.m ? .3 : .46) } };
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tKn; uniform vec3 cKn; uniform vec2 mKn; varying vec3 vKn;').replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    { float b = smoothstep(-.036, -.04, vKn.z); vec2 w = vec2((-.036 - vKn.z) / .1875, (vKn.y + .0155) / .029); float e = smoothstep(.1, .15, w.y), l = dot(diffuseColor.rgb, vec3(.333)); vec3 p = texture2D(tKn, clamp(w, .005, .995)).rgb; diffuseColor.rgb = mix(mix(diffuseColor.rgb, cKn * clamp(.55 + l * 4., .5, 1.3), .85), mix(diffuseColor.rgb, p, e), b); metalnessFactor = mix(metalnessFactor * .5, mix(metalnessFactor, mKn.x, e), b); roughnessFactor = mix(roughnessFactor, mix(roughnessFactor, mKn.y, e), b); }`); }; q.customProgramCacheKey = () => 'knifeskin'; return q;
}
