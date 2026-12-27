// 後製：縫隙和貼地處的陰影（AO）、最後的調色與底片顆粒
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
// 取樣點一定要對準像素中心：半解析度的中心剛好落在兩個像素的交界，不對準的話大螢幕會一排對一排錯，變成橫紋
export class AoPass extends Pass { // 半解析度取樣，合成時依深度模糊
  constructor(cam, n = 12) {
    super(); this.cam = cam; this.needsSwap = true; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); const U = { tD: { value: null }, ip: { value: cam.projectionMatrixInverse }, pj: { value: cam.projectionMatrix }, px: { value: new THREE.Vector2() } };
    this.a = new FullScreenQuad(mat(U, `varying vec2 u; \n#define u_ vec2(gl_FragCoord.xy*2.-1.)*px\n uniform sampler2D tD; uniform mat4 ip,pj; uniform vec2 px;
      vec3 vp(vec2 q){ q=(floor(q/px)+.5)*px; vec4 p=ip*vec4(q*2.-1.,textureLod(tD,q,0.).r*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec2 u=(floor(u_/px+.01)+.5)*px; float d=textureLod(tD,u,0.).r; if(d>=.99999){ gl_FragColor=vec4(1.); return; } vec3 p=vp(u); float z=-p.z;
        vec3 l=p-vp(u-vec2(px.x,0.)),r=vp(u+vec2(px.x,0.))-p,b=p-vp(u-vec2(0.,px.y)),t=vp(u+vec2(0.,px.y))-p; vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,R=.85,s=0.; vec2 k=vec2(pj[0][0],pj[1][1])*.5*R/max(z,.6); k*=min(1.,.22/max(k.x,k.y));
        for(int i=0;i<${n};i++){ float f=(float(i)+.5)/${n}.; float q=a+float(i)*2.39996; vec3 v=vp(clamp(u+vec2(cos(q),sin(q))*k*f,.001,.999))-p; float vv=dot(v,v); s+=max(0.,dot(v,n)-.012-z*.0016)/(vv+.03)*pow(max(0.,1.-vv/(R*R*1.6)),2.); }
        gl_FragColor=vec4(vec3(clamp(1.-s*${(1.15 / n).toFixed(4)},0.,1.)),1.); }`));
    this.b = new FullScreenQuad(mat({ tA: { value: this.rt.texture }, tC: { value: null }, tD: U.tD, px: U.px, nf: { value: new THREE.Vector2(cam.near, cam.far) } }, `varying vec2 u; uniform sampler2D tA,tC,tD; uniform vec2 px,nf; float lz(vec2 q){ float d=textureLod(tD,q,0.).r; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }
      void main(){ vec4 c=texture2D(tC,u); float z=lz(u),s=0.,w=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 q=u+(vec2(float(x),float(y))-1.5)*px*2.; float k=1./(.02+abs(lz(q)-z)/z*8.); s+=textureLod(tA,q,0.).r*k; w+=k; } float a=mix(s/w,1.,smoothstep(35.,90.,z)); float L=dot(c.rgb,vec3(.3,.6,.1)); a=mix(a,1.,smoothstep(1.2,4.,L)*.6); gl_FragColor=vec4(c.rgb*mix(vec3(a*a*.35+a*.65),vec3(1.),0.),c.a); }`));
  }
  setSize(w, h) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.a.material.uniforms.px.value.set(1 / w, 1 / h); }
  render(R, out, inp) { const T = inp.depthTexture; this.a.material.uniforms.tD.value = T; R.setRenderTarget(this.rt); this.a.render(R); this.b.material.uniforms.tC.value = inp.texture; R.setRenderTarget(this.renderToScreen ? null : out); this.b.render(R); }
}
// 保險：平地上如果還是有橫紋就不開 AO。開場先畫一塊平地試：回傳 AO 最暗的值（正常 250 以上）
export function aoTest(R, cam, w, h, samples, type) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h, type) }), c = cam.clone(), sc = new THREE.Scene(), g = new THREE.PlaneGeometry(300, 300), m = new THREE.MeshBasicMaterial(), f = new THREE.Mesh(g, m); f.rotation.x = -Math.PI / 2; sc.add(f); c.position.set(0, 1.6, 0); c.rotation.set(-.45, 0, 0); c.aspect = w / h; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const ao = new AoPass(c, 12), old = R.getRenderTarget(); ao.setSize(w, h); R.setRenderTarget(rt); R.clear(); R.render(sc, c); ao.a.material.uniforms.tD.value = rt.depthTexture; R.setRenderTarget(ao.rt); ao.a.render(R); const H = ao.rt.height, n = H >> 1, px = new Uint8Array(4 * 4 * n); R.readRenderTargetPixels(ao.rt, ao.rt.width >> 1, 4, 4, n, px); let lo = 255; for (let i = 0; i < px.length; i += 4) lo = Math.min(lo, px[i]);
  R.setRenderTarget(old); ao.rt.dispose(); ao.a.dispose(); ao.b.dispose(); ao.a.material.dispose(); ao.b.material.dispose(); rt.depthTexture.dispose(); rt.dispose(); g.dispose(); m.dispose(); return lo;
}
export class GradePass extends Pass { // 輸入已經是螢幕顏色：銳利、對比、去飽和、冷暗部暖亮部、暗角、顆粒
  constructor(sharp = 1) {
    super(); this.needsSwap = true; this.q = new FullScreenQuad(mat({ t: { value: null }, px: { value: new THREE.Vector2() }, s: { value: 0 }, sat: { value: .88 }, con: { value: 1 } }, `varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float s,sat,con; float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*13.7); }
      void main(){ vec3 c=texture2D(t,u).rgb; ${sharp ? 'vec3 b=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25; c=max(c+clamp((c-b)*.4,-.045,.045),0.);' : ''}
        float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,sat); c=mix(c,c*c*(3.-2.*c),.42*con); c=mix(c*vec3(.95,1.,1.035),c*vec3(1.015,1.,.975),smoothstep(.12,.75,g)); vec2 q=u-.5; c*=1.-dot(q,q)*.5; c+=(h(gl_FragCoord.xy+s*91.7)-.5)*.026*(1.-g*.6); gl_FragColor=vec4(c,1.); }`));
  }
  setSize(w, h) { this.q.material.uniforms.px.value.set(1 / w, 1 / h); }
  render(R, out, inp) { const U = this.q.material.uniforms; U.t.value = inp.texture; U.s.value = Math.floor(performance.now() / 42) % 97; R.setRenderTarget(this.renderToScreen ? null : out); this.q.render(R); }
}
