// 煙霧彈的煙（2026-12-31 改成實心）：整顆球都是煙，走進去四面都看不到。用畫面的深度算每條視線穿過多厚的煙
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const MAX = 6;
export class SmokePass extends Pass {
  // ao：前面有沒有陰影那一道。有的話場景深度在另一張圖上，直接疊上去；沒有就要整張複製
  constructor(cam, list, sun, ao, n = 14) {
    super(); this.cam = cam; this.list = list; this.ao = ao; this.needsSwap = !ao; this.t = 0; this.enabled = false;
    const U = this.U = { tD: { value: null }, tC: { value: null }, ip: { value: cam.projectionMatrixInverse }, cw: { value: cam.matrixWorld }, s: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, dn: { value: new Float32Array(MAX) }, cnt: { value: 0 }, t: { value: 0 }, sun: { value: sun.clone().normalize() } };
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, transparent: ao, blending: ao ? THREE.CustomBlending : THREE.NoBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 u; uniform sampler2D tD,tC; uniform mat4 ip,cw; uniform vec4 s[${MAX}]; uniform float dn[${MAX}],t; uniform int cnt; uniform vec3 sun;
      float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec4 e=ip*vec4(u*2.-1.,1.,1.); vec3 v=e.xyz/e.w,d=normalize(mat3(cw)*v),o=cw[3].xyz; float z=textureLod(tD,u,0.).r; vec4 g=ip*vec4(u*2.-1.,z*2.-1.,1.); float D=z>=.99999?1e4:length(g.xyz/g.w);
        float T=1.; vec3 c=vec3(0.); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        for(int k=0;k<${MAX};k++){ if(k>=cnt) break; vec3 m=o-s[k].xyz; float R=s[k].w*1.12,b=dot(m,d),q=b*b-dot(m,m)+R*R; if(q<=0.) continue; q=sqrt(q); float a0=max(0.,-b-q),a1=min(D,-b+q); if(a1<=a0) continue; float st=(a1-a0)/${n}.;
          for(int i=0;i<${n};i++){ vec3 p=o+d*(a0+(float(i)+j)*st),l=(p-s[k].xyz)/s[k].w; float r=length(l); vec3 w=p*.85+vec3(t*.12,-t*.2,t*.07); float f=n3(w)*.62+n3(w*2.7+4.)*.38; float ds=smoothstep(1.08,.86,r+(f-.5)*.5)*dn[k]; if(ds<=.003) continue;
            float A=1.-exp(-ds*1.7*st); float li=.5+.5*dot(l,sun); vec3 q2=vec3(.60,.65,.70)*(.50+.42*li+.20*l.y)*(.3+.6*f+.75*n3(p*.75+vec3(t*.09,t*.05,9.)))*.84+vec3(1.,.72,.45)*max(0.,dot(l,sun))*.13; c+=T*A*q2; T*=1.-A; if(T<.006) break; } if(T<.006) break; }
        if(T<.006){ c/=(1.-T); T=0.; } ${ao ? 'if(T>=.999) discard; gl_FragColor=vec4(c,1.-T);' : 'vec4 B=texture2D(tC,u); gl_FragColor=vec4(B.rgb*T+c,B.a);'} }` }));
  }
  tick(dt) { this.t += dt; const L = this.list; let n = 0; for (const q of L) { if (n >= MAX) break; this.U.s.value[n].set(q.p.x, q.p.y, q.p.z, Math.max(.05, q.r)); this.U.dn.value[n++] = q.k; } this.U.cnt.value = n; this.U.t.value = this.t; this.enabled = n > 0; }
  render(R, out, inp) { const old = R.autoClear; R.autoClear = false; this.U.tD.value = this.ao ? out.depthTexture : inp.depthTexture; this.U.tC.value = this.ao ? null : inp.texture; R.setRenderTarget(this.ao ? inp : out); this.q.render(R); R.autoClear = old; }
}
