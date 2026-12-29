// 素材と光。画像を使わず、瓦、漆喰、下見板、石、茅、土の質感を計算で描く。
import * as THREE from 'three';
export const TX = { plain: 0, plaster: 1, tile: 2, wood: 3, board: 4, stone: 5, thatch: 6, rafter: 7, leaf: 8, metal: 9, earth: 10 };
export const clock = { value: 0 }, snow = { value: 0 };
export const NOISE = `float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08; }`;
const FN = `vec2 skin(int t, vec2 u, vec3 w){
  if(t==1){ float n=fb(u*1.3+w.xz*.2); return vec2(.9+.1*n+.03*vn(u*30.)-.07*smoothstep(.55,.8,fb(vec2(u.x*2.4,u.y*.35)+4.)),vn(u*24.)*.12); }
  if(t==2){ float x=u.x/.145,c=abs(fract(x)-.5)*2.; float r=smoothstep(.62,.3,c),row=fract(u.y/.16); return vec2(.66+.5*r-.12*smoothstep(.86,1.,row)+.12*(hh(vec2(floor(x),floor(u.y/.16)))-.5)-.1*fb(w.xz*.6),r*1.5+row*.35); }
  if(t==3){ float g=vn(vec2(u.x*2.,u.y*34.)); return vec2(.78+.3*g*fb(u*1.7+3.)+.1*fb(u*.7),g*.3); }
  if(t==4){ float r=u.y/.155,f=fract(r); return vec2(.72+.34*f-.35*smoothstep(.9,1.,f)+.12*vn(vec2(u.x*2.+floor(r)*9.,u.y*40.)),f*1.2); }
  if(t==5){ float n=fb(u*2.6+w.xz*1.7),k=fb(w.xz*.45+w.y*.8+9.); return vec2(.66+.5*n-.16*k,n*2.2+vn(u*14.)*.5); }
  if(t==6){ float g=vn(vec2(u.x*26.,u.y*2.6)); return vec2(.7+.42*g-.12*fract(u.y/.26),g*1.1); }
  if(t==7){ float c=fract(u.x/.2); return vec2(mix(.42,1.,smoothstep(.36,.44,abs(c-.5)*2.)),0.); }
  if(t==8){ float n=vn(u*9.); return vec2(.62+.62*n*fb(u*2.3+w.xz),n*1.8); }
  if(t==10){ float n=fb(u*1.9); return vec2(.78+.34*n,n*1.6+vn(u*11.)*.5); }
  return vec2(.95+.08*vn(u*8.),0.);
}`;
export function skin(m, o = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uT = clock; s.uniforms.uSnow = snow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tx; varying float vT; varying vec3 vO,vON,vW,vUpN; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vT=tx; vO=position; vON=normal; vec4 wq=vec4(transformed,1.); vec3 wn=normal;
      #ifdef USE_INSTANCING
        ${o.sway ? 'float sw=max(0.,position.y-.4); transformed.x+=sin(uT*1.2+instanceMatrix[3].x*.35)*.018*sw*sw; ' : ''}wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
      #endif
      vec4 ww=modelMatrix*wq; vW=ww.xyz; vUpN=mat3(modelMatrix)*wn;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vT; varying vec3 vO,vON,vW,vUpN; uniform float uSnow;\n${NOISE}\n${FN}`).replace('#include <color_fragment>', `#include <color_fragment>
      int tt=int(vT+.5); vec3 an=abs(vON); vec2 su=an.y>.7?vO.xz:(an.x>an.z?vO.zy:vO.xy); if(tt==2||tt==6||tt==7) su=an.x>an.z?vec2(vO.z,vO.x):vec2(vO.x,vO.z); ${o.stone ? 'su=an.z>.6?vO.xy*1.1:vO.zy; su+=vW.xz;' : ''}
      float pw=length(fwidth(su)),sk=1.-smoothstep(tt==2?.03:.02,tt==2?.12:.09,pw); vec2 sp=skin(tt,su,vW); float mean=tt==2?.82:tt==5?.86:tt==8?.8:tt==7?.72:tt==4?.88:.93; diffuseColor.rgb*=mix(mean,sp.x,sk);
      ${o.stone ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.34,.2),.42*smoothstep(.52,.72,fb(vW.xz*.7+vW.y*1.3)));' : ''}
      float up=normalize(vUpN).y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.93,.97),smoothstep(.3,.62,up+(fb(vW.xz*1.3)-.5)*.5)*uSnow*${(o.snow ?? .97).toFixed(2)});`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=tt==2?.42:tt==9?.3:tt==3||tt==4?.72:tt==0?roughnessFactor:.93;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if(tt==9) metalnessFactor=.85; else if(tt==2) metalnessFactor=.08;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(tt>0&&sk>.02){ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); vec2 dh=clamp(vec2(dFdx(sp.y),dFdy(sp.y)),-.5,.5)*.02*sk*(1.-uSnow*.6); vec3 r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); vec3 g=sign(dt)*(dh.x*r1+dh.y*r2),nn=abs(dt)*normal-g; if(dot(nn,nn)>1e-14) normal=normalize(nn); }`);
  }; m.customProgramCacheKey = () => 'skin' + JSON.stringify(o); return m;
}
/** 地面。gr は草の量、1で草、0で土。雪、水ぎわ、道のゆらぎも描く */
export function land(m, far) {
  m.onBeforeCompile = s => { s.uniforms.uSnow = snow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gr; varying float vG; varying vec3 vW; varying vec3 vUpN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vG=gr; vW=(modelMatrix*vec4(position,1.)).xyz; vUpN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vG; varying vec3 vW,vUpN; uniform float uSnow;\n${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vW.xz; float ds=length(vW-cameraPosition),nr=1.-smoothstep(28.,110.,ds),a=fb(p*.09),b=vn(p*.9),c=vn(p*5.),d=vn(vec2(p.x*19.,p.y*8.)+b*5.),up=normalize(vUpN).y; float g=smoothstep(.38,.62,vG+(b-.5)*.36+(c-.5)*.2*nr);
      vec3 gc=diffuseColor.rgb*(.72+.5*a)*mix(1.,.72+.42*d+.16*c,nr); gc=mix(gc,gc*vec3(1.16,1.02,.72),smoothstep(.5,.75,fb(p*.21+5.))*.6); vec3 dc=${far ? 'gc' : 'vec3(.36,.285,.19)*(.78+.32*a+.16*c*nr)+vec3(.05,.045,.035)*smoothstep(.72,.8,vn(p*9.))*nr'};
      diffuseColor.rgb=mix(dc,gc,g); float st=smoothstep(.86,.62,up); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.205,.13)*(.7+.5*fb(vec2(p.x+p.y,vW.y*3.))),st*${far ? '.0' : '.85'}); diffuseColor.rgb*=mix(1.,.55,smoothstep(-.35,-.9,vW.y)); float hb=mix(c*.4+vn(p*13.)*.3,d*.8+c*.4,g);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.93,.97)*(.93+.1*b),smoothstep(.45,.75,up+(b-.5)*.2)*uSnow*(1.-.35*(1.-g)*smoothstep(.3,.7,c)));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(nr>.02){ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); vec2 dh=vec2(dFdx(hb),dFdy(hb))*.045*nr*(1.-smoothstep(14.,50.,ds)); vec3 r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); vec3 q=sign(dt)*(dh.x*r1+dh.y*r2),nn=abs(dt)*normal-q; if(dot(nn,nn)>1e-14) normal=normalize(nn); }`);
  }; m.customProgramCacheKey = () => 'land' + (far ? 1 : 0); return m;
}
/** 空の映りこみ */
export function envmap(r) { const sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 d=normalize(p); vec3 c=d.y>0.?mix(vec3(1.05,1.05,1.02),vec3(.33,.52,.86),pow(d.y,.5)):mix(vec3(.6,.58,.48),vec3(.22,.21,.15),min(1.,-d.y*2.)); float s=max(0.,dot(d,normalize(vec3(-.35,.7,.5)))); c+=vec3(1.,.9,.74)*(pow(s,70.)*12.+pow(s,7.)*.5); gl_FragColor=vec4(c,1.); }' }); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m)); const g = new THREE.PMREMGenerator(r), t = g.fromScene(sc, .02).texture; g.dispose(); return t; }
export function skyDome(u) { const m = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 top,bot,sunC; uniform float t,cl; varying vec3 p; ${NOISE}
  void main(){ vec3 d=normalize(p); float h=max(0.,d.y); vec3 c=mix(bot,top,pow(clamp(h*1.7,0.,1.),.62)); float s=max(0.,dot(d,normalize(vec3(-.35,.5,-.6)))); c+=sunC*(pow(s,24.)*.2+pow(s,5.)*.09); vec2 q=d.xz/(h+.16)*1.15+vec2(t*.006,0.); float n=fb(q)*.65+fb(q*2.7+4.)*.35; float k=smoothstep(.5,.78,n+cl)*smoothstep(.015,.2,h); c=mix(c,mix(bot*1.03,vec3(1.,.99,.97)*max(max(bot.r,bot.g),bot.b),smoothstep(.45,.9,n+.1)),k*.8); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -5; return m; }
/** 水面。さざ波と空の映りこみ */
export const waterMat = u => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `uniform float t,day; uniform vec3 c1,c2,hor,top; varying vec3 w; ${NOISE}
  void main(){ float d=length(w-cameraPosition),nr=smoothstep(130.,12.,d); vec3 v=(cameraPosition-w)/d; vec2 q=w.xz*.8+vec2(t*.13,t*.22),r=w.xz*2.3-vec2(t*.21,-t*.17); float h=vn(q)+vn(r)*.4; vec2 g=vec2(vn(q+vec2(.15,0.))+vn(r+vec2(.3,0.))*.4-h,vn(q+vec2(0.,.15))+vn(r+vec2(0.,.3))*.4-h)*(.1+.5*nr); vec3 n=normalize(vec3(g.x,1.,g.y)); float f=.05+.95*pow(1.-max(0.,dot(n,v)),4.); vec3 rf=reflect(-v,n); vec3 sk=mix(hor,top,pow(clamp(rf.y*1.4,0.,1.),.6)); vec3 c=mix(c1,c2,fb(w.xz*.12)*.7); c=mix(c,sk,clamp(f*1.15+.12,0.,1.)); vec3 sd=normalize(vec3(-.35,.72,.5)); c+=vec3(1.,.93,.8)*min(.8,pow(max(0.,dot(n,normalize(sd+v))),240.))*.5*nr*day; c=mix(c,hor,smoothstep(150.,430.,d)); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
/** 観賞カメラのぼけと、映像らしい色づけ */
export class Lens {
  constructor() { this.u = { c: { value: null }, d: { value: null }, nf: { value: new THREE.Vector2() }, foc: { value: 10 }, px: { value: new THREE.Vector2() }, R: { value: 8 } }; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D c,d; uniform vec2 nf,px; uniform float foc,R; float zz(vec2 u){ float q=texture2D(d,u).r; return nf.x*nf.y/(nf.y-q*(nf.y-nf.x)); } float co(float z){ return clamp((abs(z-foc)/z-.2)*1.05,0.,1.)*R*(z<foc?.7:1.); }
    void main(){ float z0=zz(v),c0=co(z0); vec4 s=vec4(texture2D(c,v).rgb,1.); float rr=max(c0,R*.5); for(int i=1;i<23;i++){ float f=float(i),r=sqrt(f/22.)*rr,a=f*2.39996; vec2 u=v+vec2(cos(a),sin(a))*r*px; float z=zz(u),k=co(z); if(z>z0) k=min(k,c0); vec3 t=min(texture2D(c,u).rgb,vec3(5.)); float w=smoothstep(r-1.,r+1.,k); s+=vec4(t*w,w); } vec3 o=s.rgb/s.a; vec2 q=v-.5; o*=1.-dot(q,q)*.4; gl_FragColor=vec4(o,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
    }` })); q.frustumCulled = false; this.scene.add(q); }
  render(r, scene, cam, foc) { const s = r.getDrawingBufferSize(new THREE.Vector2()); if (!this.rt || this.rt.width !== s.x || this.rt.height !== s.y) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType) }); } const u = this.u; u.c.value = this.rt.texture; u.d.value = this.rt.depthTexture; u.nf.value.set(cam.near, cam.far); u.foc.value = foc; u.px.value.set(1 / s.x, 1 / s.y); u.R.value = Math.max(s.x, s.y) * .0062; r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); r.render(this.scene, this.cam); }
}
