import {clamp,lerp,rnd} from './core.js';
export async function initFX(ctx){
  const {THREE,scene,renderer,cam}=ctx,FX={};
  const tex=(fn,s=64)=>{const c=document.createElement("canvas");c.width=c.height=s;fn(c.getContext("2d"),s);const t=new THREE.CanvasTexture(c);return t};
  const soft=tex((g,s)=>{const gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.4,"rgba(255,255,255,.55)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,s,s)});
  class Particles{
    constructor(N,additive){this.N=N;this.i=0;const g=this.geo=new THREE.BufferGeometry();
      this.pos=new Float32Array(N*3);this.col=new Float32Array(N*3);this.siz=new Float32Array(N);this.alp=new Float32Array(N);
      this.vel=new Float32Array(N*3);this.life=new Float32Array(N);this.max=new Float32Array(N).fill(1);this.grow=new Float32Array(N);this.drag=new Float32Array(N);this.grav=new Float32Array(N);this.a0=new Float32Array(N);this.s0=new Float32Array(N);
      g.setAttribute("position",new THREE.BufferAttribute(this.pos,3));g.setAttribute("color",new THREE.BufferAttribute(this.col,3));g.setAttribute("size",new THREE.BufferAttribute(this.siz,1));g.setAttribute("alpha",new THREE.BufferAttribute(this.alp,1));
      const m=new THREE.ShaderMaterial({uniforms:{map:{value:soft},scale:{value:600}},transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
        vertexShader:"attribute float size;attribute float alpha;attribute vec3 color;varying float vA;varying vec3 vC;uniform float scale;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);vA=alpha*smoothstep(1.,5.,-mv.z);gl_PointSize=min(size*scale/-mv.z,200.);gl_Position=projectionMatrix*mv;}",
        fragmentShader:"uniform sampler2D map;varying float vA;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC,t.a*vA);if(gl_FragColor.a<.004)discard;}"});
      this.pts=new THREE.Points(g,m);this.pts.frustumCulled=false;scene.add(this.pts)}
    emit(x,y,z,vx,vy,vz,size,life,o={}){const k=this.i++%this.N,p=k*3;this.pos[p]=x;this.pos[p+1]=y;this.pos[p+2]=z;this.vel[p]=vx;this.vel[p+1]=vy;this.vel[p+2]=vz;
      this.col[p]=o.r??1;this.col[p+1]=o.g??1;this.col[p+2]=o.b??1;this.s0[k]=size;this.siz[k]=size;this.life[k]=0;this.max[k]=life;this.grow[k]=o.grow??1.5;this.drag[k]=o.drag??1.2;this.grav[k]=o.grav??0;this.a0[k]=o.alpha??.5}
    update(dt){for(let k=0;k<this.N;k++){if(this.life[k]>=this.max[k]){this.alp[k]=0;continue}const p=k*3;this.life[k]+=dt;const t=this.life[k]/this.max[k],dr=Math.exp(-this.drag[k]*dt);
      this.vel[p]*=dr;this.vel[p+1]=this.vel[p+1]*dr-this.grav[k]*dt;this.vel[p+2]*=dr;this.pos[p]+=this.vel[p]*dt;this.pos[p+1]+=this.vel[p+1]*dt;this.pos[p+2]+=this.vel[p+2]*dt;
      this.siz[k]=this.s0[k]*(1+this.grow[k]*t);this.alp[k]=this.a0[k]*(t<.1?t*10:1-(t-.1)/.9)}
      const a=this.geo.attributes;a.position.needsUpdate=a.color.needsUpdate=a.size.needsUpdate=a.alpha.needsUpdate=true}}
  FX.dust=new Particles(900,false);FX.fire=new Particles(500,true);
  FX.resize=()=>{const h=renderer.getSize(new THREE.Vector2()).y;FX.dust.pts.material.uniforms.scale.value=FX.fire.pts.material.uniforms.scale.value=h*.9};FX.resize();
  FX.wheelDust=(sim,dt)=>{for(let i=0;i<sim.n;i++){if(!sim.contact[i])continue;const sp=sim.speed,sl=sim.slip[i];const amt=Math.min(1,(sp/70)*.45+Math.max(0,sl-.1)*.9);if(amt<.14||Math.random()>amt*dt*24)continue;
    const c=sim.cp[i],f=sim.frame().f,j=Math.random();FX.dust.emit(c.x+rnd(-.2,.2),c.y+.15,c.z+rnd(-.2,.2),-f.x*sp*.12+rnd(-1,1),rnd(.8,2.6)+sl*2,-f.z*sp*.12+rnd(-1,1),rnd(.35,.8)*(1+sl*.6),rnd(.6,1.1),{r:.82,g:.7,b:.52,grow:2.2,drag:1.8,grav:-.4,alpha:.06+amt*.1})}};
  FX.explode=(x,y,z,s=8)=>{for(let i=0;i<s*5;i++){const a=rnd(0,6.28),e=rnd(-.2,1),sp=rnd(.4,1)*s*1.6;FX.fire.emit(x,y,z,Math.cos(a)*sp*(1-e*.4),e*sp+s*.3,Math.sin(a)*sp*(1-e*.4),rnd(.5,1.2)*s*.35,rnd(.5,1.1),{r:1,g:rnd(.35,.7),b:.12,grow:1.2,drag:2.2,grav:2,alpha:.9})}
    for(let i=0;i<s*4;i++){const a=rnd(0,6.28),sp=rnd(.2,.8)*s*.8;FX.dust.emit(x+rnd(-1,1),y+rnd(0,2),z+rnd(-1,1),Math.cos(a)*sp,rnd(.5,1.2)*s*.5,Math.sin(a)*sp,rnd(.7,1.4)*s*.4,rnd(2.5,5),{r:.12,g:.11,b:.1,grow:3.5,drag:.7,grav:-.8,alpha:.55})}
    for(let i=0;i<s*3;i++){const a=rnd(0,6.28),sp=rnd(.8,1.6)*s*3;FX.fire.emit(x,y,z,Math.cos(a)*sp,rnd(.2,1)*sp,Math.sin(a)*sp,.25,rnd(.4,.9),{r:1,g:.8,b:.4,grow:0,drag:.6,grav:14,alpha:1})}
    FX.flash.position.set(x,y+2,z);FX.flash.intensity=s*260;FX.flashDecay=1;
    const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,32),new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(x,y-.5,z);scene.add(ring);FX.rings.push({m:ring,t:0,s})};
  FX.rings=[];FX.flash=new THREE.PointLight(0xffa860,0,120,1.6);scene.add(FX.flash);FX.flashDecay=0;
  FX.smoke=(x,y,z,s=3)=>FX.dust.emit(x+rnd(-1,1),y,z+rnd(-1,1),rnd(-1,1),rnd(3,6),rnd(-1,1),s*rnd(.7,1.3),rnd(3,6),{r:.1,g:.1,b:.1,grow:4,drag:.3,grav:-.5,alpha:.5});
  FX.flame=(x,y,z,s=2)=>FX.fire.emit(x+rnd(-1,1),y,z+rnd(-1,1),rnd(-1,1),rnd(3,7),rnd(-1,1),s*rnd(.6,1.2),rnd(.5,1),{r:1,g:rnd(.3,.6),b:.1,grow:1,drag:1,grav:-1,alpha:.8});
  FX.update=dt=>{FX.dust.update(dt);FX.fire.update(dt);FX.flash.intensity*=Math.exp(-7*dt);FX.tick&&FX.tick(dt);
    for(let i=FX.rings.length-1;i>=0;i--){const r=FX.rings[i];r.t+=dt;const k=r.t/.7;r.m.scale.setScalar(1+k*r.s*7);r.m.material.opacity=Math.max(0,.7*(1-k));if(k>=1){scene.remove(r.m);FX.rings.splice(i,1)}}};
  try{const {Lensflare,LensflareElement}=await import("three/addons/objects/Lensflare.js");const lf=new Lensflare(),t1=tex((g,s)=>{const gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,"rgba(255,245,220,1)");gr.addColorStop(.2,"rgba(255,200,120,.6)");gr.addColorStop(1,"rgba(255,160,60,0)");g.fillStyle=gr;g.fillRect(0,0,s,s)},256),
    t2=tex((g,s)=>{g.strokeStyle="rgba(255,190,110,.6)";g.lineWidth=3;g.beginPath();g.arc(s/2,s/2,s*.4,0,6.28);g.stroke()},128);
    lf.addElement(new LensflareElement(t1,420,0,new THREE.Color(1,.85,.6)));lf.addElement(new LensflareElement(t2,90,.45));lf.addElement(new LensflareElement(t2,160,.7,new THREE.Color(.6,.8,1)));lf.addElement(new LensflareElement(t1,50,1));ctx.sunLight.add(lf)}catch(e){}
  FX.post=null;FX.u={blur:0,fade:0,flash:0,vig:.34,grain:.02,ca:.0006,sat:1.25,dof:0,focus:24};
FX.tier=1;FX.fps=60;
  if(!ctx.headless){try{
    const [{EffectComposer},{RenderPass},{UnrealBloomPass},{ShaderPass},{OutputPass},{GTAOPass},{BokehPass}]=await Promise.all(["three/addons/postprocessing/EffectComposer.js","three/addons/postprocessing/RenderPass.js","three/addons/postprocessing/UnrealBloomPass.js","three/addons/postprocessing/ShaderPass.js","three/addons/postprocessing/OutputPass.js","three/addons/postprocessing/GTAOPass.js","three/addons/postprocessing/BokehPass.js"].map(u=>import(u)));
    const size=renderer.getSize(new THREE.Vector2()),DPR=Math.min(devicePixelRatio,1.0);
const rt=new THREE.WebGLRenderTarget(Math.max(2,Math.round(size.x*DPR)),Math.max(2,Math.round(size.y*DPR)),{type:THREE.HalfFloatType,samples:0});
const comp=new EffectComposer(renderer,rt);comp.addPass(new RenderPass(scene,cam));
const gtao=new GTAOPass(scene,cam,rt.width,rt.height);gtao.output=GTAOPass.OUTPUT.Default;gtao.blendIntensity=.95;gtao.enabled=false;comp.addPass(gtao);
    const bloom=new UnrealBloomPass(new THREE.Vector2(size.x*.5,size.y*.5),.32,.55,1.02);comp.addPass(bloom);
const bokeh=new BokehPass(scene,cam,{focus:24,aperture:.0009,maxblur:.0075});bokeh.enabled=false;
    const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},blur:{value:0},fade:{value:0},flash:{value:0},vig:{value:.42},grain:{value:.045},ca:{value:.0016},sat:{value:1.08},heat:{value:0},boost:{value:0}},
      vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`uniform sampler2D tDiffuse;uniform float time,blur,fade,flash,vig,grain,ca,sat,heat,boost;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
      void main(){vec2 c=vUv-.5;float d=length(c);vec3 col=vec3(0.);
        vec2 warp=vec2(sin(vUv.y*95.+time*2.0),cos(vUv.x*73.-time*1.6))*heat*smoothstep(.05,.8,d);
        vec2 uv0=vUv+warp;
        float b=blur*.07;for(int i=0;i<10;i++){float k=1.-b*float(i)/10.*(0.28+smoothstep(.10,.58,d)*2.3);vec2 uv=c*k+.5;vec2 o=c*ca*(1.+d*4.);col+=vec3(texture2D(tDiffuse,uv0+o).r,texture2D(tDiffuse,uv0).g,texture2D(tDiffuse,uv0-o).b);}col/=10.;
        float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,sat);
        col=mix(col*vec3(.97,1.0,1.03),col*vec3(1.05,1.0,.93),smoothstep(.1,.9,l));
        if(boost>.01){
          vec3 halo=texture2D(tDiffuse,uv0+vec2(.004,0.)).rgb+texture2D(tDiffuse,uv0-vec2(.004,0.)).rgb;
          col+=halo*.045*boost;
          vec3 edge=col*4.-texture2D(tDiffuse,uv0+vec2(.002,0.)).rgb-texture2D(tDiffuse,uv0-vec2(.002,0.)).rgb-texture2D(tDiffuse,uv0+vec2(0.,.002)).rgb-texture2D(tDiffuse,uv0-vec2(0.,.002)).rgb;
          col+=edge*.055*boost;
          col=pow(max(col,0.),vec3(.955,1.01,1.075));
        }
        col=clamp(col,0.,1.);col=col*col*(3.-2.*col)*.25+col*.75;
        col*=1.-vig*smoothstep(.25,.85,d*1.25);col+=(h(vUv*1000.)-.5)*grain;
        col=mix(col,vec3(1.),flash);col*=1.-fade;gl_FragColor=vec4(col,1.);}`});
comp.addPass(new OutputPass());comp.addPass(grade);FX.post={comp,grade,bloom,gtao,bokeh};
FX.quality=1;
 FX.applyTier=t=>{if(FX.locked)t=0;t=Math.max(0,Math.min(4,t|0));if(t===FX.tier&&FX._applied)return;FX.tier=t;FX._applied=true;
 const d=[.55,.72,1,1.25,1.5][t];
 renderer.setPixelRatio(Math.min(d,2));
 if(FX.post){FX.post.comp.setSize(Math.round(innerWidth*Math.min(d,2)),Math.round(innerHeight*Math.min(d,2)));FX.post.bloom.enabled=t>=3;FX.post.gtao.enabled=t>=4;
   FX.post.bloom.strength=t>=4?.58:t>=3?.5:.34;FX.post.bloom.radius=t>=4?.72:t>=3?.62:.55;FX.post.bloom.threshold=t>=4?1.05:t>=3?.92:1.02}
 renderer.shadowMap.enabled=t>=2;
 const sun=ctx.sunLight;if(sun){const sm=[512,1024,2048,3072,4096][t];if(sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 FX.u.vig=[.3,.34,.4,.46,.54][t];FX.u.grain=[.015,.02,.03,.04,.05][t];FX.u.sat=[1.05,1.12,1.2,1.28,1.36][t];FX.u.caBoost=[0,0,.0002,.0007,.0013][t];
 if(FX.onTier)FX.onTier(t)};
 FX.setQuality=q=>{q=Math.max(0,Math.min(4,q|0));FX.quality=q;FX.qualityLocked=true;FX.applyTier(q)};
 FX.applyTier(FX.tier);
 FX.resize2=()=>{const d=[.55,.72,1,1.25,1.5][FX.tier]||1;renderer.setPixelRatio(Math.min(d,2));if(FX.post)FX.post.comp.setSize(Math.round(innerWidth*Math.min(d,2)),Math.round(innerHeight*Math.min(d,2)));FX.resize()};addEventListener("resize",FX.resize2)}catch(e){console.warn("post-processing disabled:",e)}}
FX.render=(dt)=>{try{if(FX.post&&FX.tier>0){const u=FX.u,g=FX.post.grade.uniforms,t=FX.tier;g.time.value=(g.time.value+dt)%100;g.blur.value=u.blur;g.fade.value=u.fade;g.flash.value=u.flash;g.vig.value=u.vig;g.grain.value=u.grain;g.ca.value=u.ca+(u.caBoost||0);g.sat.value=u.sat;g.heat.value=t>=4?.00055:0;g.boost.value=t>=4?1:0;FX.post.bloom.enabled=t>=3;FX.post.gtao.enabled=t>=4;FX.post.comp.render(dt)}else renderer.render(scene,cam)}catch(e){FX.locked=true;FX.tier=0;try{renderer.render(scene,cam)}catch(_){}}};
FX.setFocus=pt=>{if(pt)FX.u.focus=Math.max(1,cam.position.distanceTo(pt))};
FX.tick=(dt)=>{if(!(dt>0))return;FX._a=(FX._a||0)+dt;FX._n=(FX._n||0)+1;FX._cd=Math.max(0,(FX._cd||0)-dt);if(FX._a<1)return;const ms=1000*FX._a/FX._n;FX.fps=1000/ms;FX._a=0;FX._n=0;if(FX._cd>0||FX.locked||FX.qualityLocked)return;let t=FX.tier;if(ms>72)t=0;else if(ms>36)t=Math.min(t,1);else if(ms<19)t=Math.min(2,t+1);else if(ms<26&&t===0)t=1;if(t!==FX.tier){FX.applyTier(t);FX._cd=4}if(FX.tier===0&&ms>110&&!FX._panic){FX._panic=true;const d=Math.min(devicePixelRatio,.45);renderer.setPixelRatio(d);if(FX.post)FX.post.comp.setSize(Math.round(innerWidth*d),Math.round(innerHeight*d))}};
  return FX}
