// DROP ZONE - main: boot, model loading, cinematic director, game flow, camera, HUD, fixed-step physics loop.
import {Z,PADH,terrain,roadX,surface,clamp,lerp,rnd,sm,angLerp,$} from "./core.js";
import {VehicleSim} from "./vehicle.js";
import {buildWorld} from "./world.js";
import {initFX} from "./fx.js";
import {createAudio} from "./audio.js";
import {createEnemies} from "./enemies.js";

const BUILD="2026-11-22 lighting+steering+electron";
function banner(t){const d=document.createElement("pre");d.style.cssText="position:fixed;left:0;right:0;top:0;z-index:99;background:#400;color:#fff;padding:12px;margin:0;white-space:pre-wrap;font:13px monospace";d.textContent=t;document.body.appendChild(d)}
addEventListener("error",e=>banner("Script error: "+e.message+" ("+(e.filename||"").split("/").pop()+":"+e.lineno+")"));addEventListener("unhandledrejection",e=>banner("Error: "+(e.reason&&e.reason.stack||e.reason)));
$("build").textContent="build "+BUILD;document.title="DROP ZONE – "+BUILD;
const status=t=>{$("st").textContent+="\n"+t};
let THREE,GLTFLoader,Sky,RAPIER;
try{THREE=await import("three");({GLTFLoader}=await import("three/addons/loaders/GLTFLoader.js"));({Sky}=await import("three/addons/objects/Sky.js"));RAPIER=(await import("rapier")).default;await RAPIER.init()}
catch(e){banner("Could not load libraries (internet needed for the CDN):\n"+e);throw e}
const HEADLESS=!!globalThis.__HEADLESS,FIX=1/120,V3=THREE.Vector3;
const CFG={flip:true,mass:1150};
let NAME="Raptor";try{NAME=localStorage.getItem("dz_name")||NAME}catch(e){}

// ======================= renderer / scene / physics =======================
const renderer=new THREE.WebGLRenderer({canvas:$("gl"),antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;const EXPO=.66;renderer.toneMappingExposure=EXPO;   // Sky shader is very bright: low exposure + brighter sun/hemi light
const scene=new THREE.Scene(),FOGC=0xd8c4a8;scene.fog=new THREE.FogExp2(FOGC,.00055);scene.background=new THREE.Color(FOGC);
const cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,5000);
addEventListener("resize",()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
const sky=new Sky();sky.scale.setScalar(4500);scene.add(sky);{const u=sky.material.uniforms;u.turbidity.value=4;u.rayleigh.value=1.2;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.8}
const sunDir=new V3().setFromSphericalCoords(1,Math.PI/2-.72,.7);sky.material.uniforms.sunPosition.value.copy(sunDir);
const hemi=new THREE.HemisphereLight(0xcfd8ff,0xa88a5e,1.1),sun=new THREE.DirectionalLight(0xffe0b8,4.8);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:500});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
scene.add(hemi,sun,sun.target);
if(!HEADLESS){try{const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene(),sk=new Sky();sk.scale.setScalar(4500);for(const k of["turbidity","rayleigh","mieCoefficient","mieDirectionalG"])sk.material.uniforms[k].value=sky.material.uniforms[k].value;sk.material.uniforms.sunPosition.value.copy(sunDir);es.add(sk);scene.environment=pm.fromScene(es).texture;scene.environmentIntensity=.6}catch(e){console.warn("env map:",e)}}
const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=FIX;try{world.integrationParameters.numSolverIterations=8}catch(e){}
const ctx={THREE,RAPIER,world,scene,renderer,cam,headless:HEADLESS,sunLight:sun};
const A=createAudio({status});ctx.A=A;
const FX=await initFX(ctx);ctx.FX=FX;
const W=buildWorld(ctx);ctx.W=W;
const {B:BH,F}=W;const PA=W.makePlane(0,PADH+3.6,40),PB=W.makePlane(0,-800,0);PB.visible=false;const padY=PA.position.y;

// ======================= player buggy (GLB, wheel rig matched to YOUR model) =======================
// ---- on-screen toast so a model problem can't go unnoticed ----
function toast(t){const d=document.createElement("div");d.style.cssText="position:fixed;left:50%;bottom:60px;transform:translateX(-50%);z-index:50;background:#3a2600e8;border:2px solid #ffd27a;color:#fff;padding:10px 16px;max-width:80vw;font:14px/1.45 'Segoe UI',Arial,sans-serif;white-space:pre-wrap;pointer-events:none;transition:opacity 1s";d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.style.opacity=0,14000);setTimeout(()=>d.remove(),15500)}
async function loadBuggy(){
  const vis=new THREE.Group(),wheels=[];let dims,model=null,H0=.65;
  try{
    const loader=new GLTFLoader();
    try{const {DRACOLoader}=await import("three/addons/loaders/DRACOLoader.js"),dl=new DRACOLoader();dl.setDecoderPath(import.meta.resolve("three/addons/libs/draco/gltf/"));loader.setDRACOLoader(dl)}catch(e){}
    try{const {MeshoptDecoder}=await import("three/addons/libs/meshopt_decoder.module.js");loader.setMeshoptDecoder(MeshoptDecoder)}catch(e){}
    let gl=null;const tried=[];
    for(const u of ["./buggy.glb","./assets/buggy.glb","./models/buggy.glb","./buggy.gltf"]){
      try{gl=await loader.loadAsync(u);status("buggy: loaded "+u);break}catch(e){tried.push(u+"  ->  "+(e&&e.message||e))}}
    if(!gl)throw new Error("could not load the file. Put buggy.glb in the game/ folder next to index.html.\n"+tried.join("\n"));
    model=gl.scene;model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});model.updateMatrixWorld(true);
    const names=[];model.traverse(o=>{if(o.name)names.push(o.name)});
    const boxOf=a=>{const b=new THREE.Box3();for(const n of a)b.expandByObject(n);return b};
    // ---- 1. find the wheel nodes (by name; if the names tell us nothing, by shape) ----
    let cand=[];model.traverse(o=>{if(o!==model&&o.name&&/wheel|tire|tyre/i.test(o.name)&&!/arch|well|fender|guard|cover|mount|brake/i.test(o.name))cand.push(o)});
    const topmost=c=>c.filter(o=>{for(let p=o.parent;p;p=p.parent)if(c.includes(p))return false;return true});
    let top=topmost(cand);
    if(top.length<4){const holder=top.find(o=>o.children.length>=4);if(holder)top=[...top.filter(o=>o!==holder),...holder.children]}
    if(top.length<4){                                       // shape heuristic: low, roundish, narrow-ish meshes
      const mb=new THREE.Box3().setFromObject(model),ms=mb.getSize(new V3()),Lm=Math.max(ms.x,ms.z),sh=[];
      model.traverse(o=>{if(!o.isMesh)return;const b=new THREE.Box3().setFromObject(o),s=b.getSize(new V3()),c=b.getCenter(new V3()),dia=Math.max(s.y,Math.min(s.x,s.z));
        const ax=Math.min(s.x,s.z)<Math.max(s.x,s.z)?"x":"z";const d1=s.y,d2=ax==="x"?s.z:s.x;
        if(d1>.12*Lm&&d1<.36*Lm&&Math.abs(d1-d2)<.25*d1&&c.y<mb.min.y+ms.y*.4)sh.push(o)});
      if(sh.length>=4)top=sh}
    const quad=t=>{const cs=t.map(n=>boxOf([n]).getCenter(new V3())),mx0=cs.reduce((a,c)=>a+c.x,0)/cs.length,mz0=cs.reduce((a,c)=>a+c.z,0)/cs.length,q=[[],[],[],[]];
      t.forEach((n,i)=>q[(cs[i].x>mx0?1:0)+(cs[i].z>mz0?2:0)].push(n));return q.every(a=>a.length)?q:null};
    let groups=top.length>=4?quad(top):null,rigged=false;
    if(groups){
      const spread=()=>{const cs=groups.map(g=>boxOf(g).getCenter(new V3()));return{cs,sx:Math.max(...cs.map(c=>c.x))-Math.min(...cs.map(c=>c.x)),sz:Math.max(...cs.map(c=>c.z))-Math.min(...cs.map(c=>c.z))}};
      let sp=spread();
      if(sp.sx>sp.sz*1.15){model.rotation.y+=Math.PI/2;model.updateMatrixWorld(true);groups=quad(top)||groups;sp=spread()}   // car modelled sideways
      // which end is the front? trust the node names (FL/FR/front vs RL/RR/rear); otherwise fall back to CFG.flip
      const has=(g,re)=>{let r=false;for(const n of g)n.traverse(o=>{if(re.test(o.name))r=true});return r};
      const mz=sp.cs.reduce((a,c)=>a+c.z,0)/4;let vote=0;
      groups.forEach((g,i)=>{const f=has(g,/front|(^|[^a-z])f[lr]([^a-z]|$)|f[lr]$/i),r=has(g,/rear|back|(^|[^a-z])r[lr]([^a-z]|$)|r[lr]$/i);
        vote+=(f&&!r?1:r&&!f?-1:0)*Math.sign(boxOf(g).getCenter(new V3()).z-mz)});
      const flip=vote>0?true:vote<0?false:CFG.flip;status(`buggy.glb: front detected by ${vote!==0?"wheel names":"CFG.flip fallback"} (${flip?"rotated 180°":"as is"})`);
      if(flip)model.rotation.y+=Math.PI;model.updateMatrixWorld(true);
      let box=new THREE.Box3().setFromObject(model),size=box.getSize(new V3());const L=Math.max(size.x,size.z);
      if(L<3||L>7){model.scale.multiplyScalar(4.4/L);model.updateMatrixWorld(true);box.setFromObject(model)}
      const info=groups.map(g=>{const b=boxOf(g),c=b.getCenter(new V3()),s=b.getSize(new V3());return{nodes:g,c,r:s.y/2,w:s.x}}).sort((a,b)=>a.c.z-b.c.z);   // front wheels = lowest z
      const mx=info.reduce((a,i)=>a+i.c.x,0)/4,mz2=info.reduce((a,i)=>a+i.c.z,0)/4,bot=Math.min(...info.map(i=>i.c.y-i.r));
      model.position.set(-mx,-bot,-mz2);model.updateMatrixWorld(true);
      const R=info.reduce((a,i)=>a+i.r,0)/4;H0=R+.2;const mq=model.getWorldQuaternion(new THREE.Quaternion()).invert(),axle=new V3(1,0,0).applyQuaternion(mq),up=new V3(0,1,0).applyQuaternion(mq);
      for(const [k,i] of info.entries()){const c=i.c.clone();c.x-=mx;c.z-=mz2;c.y+=-bot;const pv=new THREE.Group();pv.position.copy(model.worldToLocal(c.clone()));model.add(pv);for(const n of i.nodes)pv.attach(n);
        wheels.push({pv,front:k<2,y0:pv.position.y,pos:c,axle,up,q0:pv.quaternion.clone()})}
      const bb=new THREE.Box3().setFromObject(model),sz=bb.getSize(new V3()),wx=Math.abs(wheels[0].pos.x),ww=info[0].w,bottom=.42,top2=Math.min(bb.max.y,1.7);
      dims={R,H0,half:{x:Math.max(.5,Math.min(sz.x/2*.92,wx-ww/2-.04)),y:(top2-bottom)/2,z:sz.z/2*.96},colY:(bottom+top2)/2-H0,
        wheels:wheels.map(w=>({x:w.pos.x,y:w.pos.y-H0,z:w.pos.z,front:w.front})),len:sz.z};rigged=true;
      status(`buggy.glb loaded: ${sz.z.toFixed(1)} m long, wheel radius ${R.toFixed(2)} m, 4/4 wheels rigged`)}
    if(!rigged){                                            // model is fine but its wheels couldn't be identified: use it as a rigid body
      const why="buggy.glb loaded, but I couldn't identify 4 separate wheel objects, so it is used as a rigid body (wheels won't spin).\nNode names found: "+names.slice(0,30).join(", ")+"\nName your wheel nodes e.g. wheel_FL, wheel_FR, wheel_RL, wheel_RR to get spinning wheels.";
      status(why);toast(why);
      let box=new THREE.Box3().setFromObject(model),size=box.getSize(new V3());if(size.x>size.z*1.15){model.rotation.y+=Math.PI/2}if(CFG.flip)model.rotation.y+=Math.PI;model.updateMatrixWorld(true);
      box.setFromObject(model);size=box.getSize(new V3());const L=Math.max(size.x,size.z);if(L<3||L>7){model.scale.multiplyScalar(4.4/L);model.updateMatrixWorld(true);box.setFromObject(model)}
      const c=box.getCenter(new V3());model.position.set(-c.x,-box.min.y,-c.z);model.updateMatrixWorld(true);
      const sz=new THREE.Box3().setFromObject(model).getSize(new V3()),R=.42;H0=R+.2;const wx=Math.max(.6,sz.x/2-.15),wz=sz.z*.3;
      dims={R,H0,half:{x:Math.max(.5,sz.x/2*.9),y:(Math.min(sz.y,1.7)-.42)/2,z:sz.z/2*.96},colY:(Math.min(sz.y,1.7)+.42)/2-H0,
        wheels:[[-wx,-wz,1],[wx,-wz,1],[-wx,wz,0],[wx,wz,0]].map(([x,z,f])=>({x,y:R-H0,z,front:!!f})),len:sz.z}}
  }catch(e){const why="buggy.glb problem: "+(e.message||e)+"\n-> using the built-in placeholder buggy.";status(why);toast(why);console.warn(why);model=null;wheels.length=0;
    const R=.46;H0=R+.2;model=new THREE.Group();const mt=c=>new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.4});
    const bx=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt(c));m.position.set(x,y,z);m.castShadow=true;model.add(m)};
    bx(1.9,.5,4,0xc0392b,0,.75,0);bx(1.5,.3,1.4,0x222,0,1.05,.3);for(const x of[-.8,.8]){bx(.08,1,.08,0x222,x,1.3,-.5);bx(.08,1,.08,0x222,x,1.3,.9);bx(.08,.08,1.6,0x222,x,1.8,.2)}
    for(const[sx,sz,f]of[[-1.15,-1.4,1],[1.15,-1.4,1],[-1.15,1.4,0],[1.15,1.4,0]]){const pv=new THREE.Group(),w=new THREE.Mesh(new THREE.CylinderGeometry(R,R,.45,18),mt(0x151515));w.rotation.z=Math.PI/2;w.castShadow=true;pv.add(w);pv.position.set(sx,R,sz);model.add(pv);
      wheels.push({pv,front:!!f,y0:R,pos:new V3(sx,R,sz),axle:new V3(1,0,0),up:new V3(0,1,0),q0:new THREE.Quaternion()})}
    dims={R,H0,half:{x:.95,y:.35,z:2},colY:.95-H0,wheels:wheels.map(w=>({x:w.pos.x,y:w.pos.y-H0,z:w.pos.z,front:w.front})),len:4.4}}
  model.position.y+=-H0;vis.add(model);vis.userData={wheels,dims,sc:model.scale.y||1};scene.add(vis);return vis}
const car=await loadBuggy(),DM=car.userData.dims,CW=car.userData.wheels,CSC=car.userData.sc;
const sim=new VehicleSim(RAPIER,world,{mass:CFG.mass,half:DM.half,colY:DM.colY,wheels:DM.wheels,R:DM.R,pos:{x:0,y:padY+1,z:48},yaw:0,
  arbF:6500*CFG.mass/1100,arbR:4000*CFG.mass/1100,brakeT:2200*CFG.mass/1100,surface,abs:true,
  // --- handling: loose and slidey. Lower grip, rear lets go first, bigger power, tyres keep ~75% grip once sliding, handbrake kicks the tail out ---
  mu:.78,rearGrip:.95,driveF:.15,Tpeak:270,pB:6.2,pC:1.6,pE:.5,steerMax:.38,steerRate:1.2,steerV:11,assist:1,tc:1});   // grippy-but-playful; lower mu/rearGrip/assist for more slide
const body=sim.body,En=createEnemies(ctx);ctx.playerBody=body;

// ======================= state =======================
const S={phase:"TITLE",mode:"easy",t:0,phaseT:0,hp:100,ts:1,cp:null,timer:0,timerOn:false,q:[],qt:0,cb:null,subOn:false,shake:0,lastHit:-9,rampOpen:false,spawnT:0,fin:false,finT:0,failT:0,
  camYaw:0,camMode:0,obj:null,time:0,glued:false,gx:0,gy:0,gz:0,gvz:0,gq:null,closing:false,stopT:0,inBay:0,paFly:false,paT:0,flipT:0,prevH:0,prevVy:0,slow:0,line:0,exit:0,blendK:1,coll:-1,fires:[],rearOpen:false,intro:0,kills:0,alert:0,heat:0,over:false,fireT:0,gunSide:1,dashCd:0,iUntil:0};
const p=new V3(),v=new V3(),PL={x:0,y:0,z:0,vx:0,vz:0,speed:0,yaw:0,alive:true,mass:CFG.mass};
const keys={};addEventListener("keydown",e=>{if(e.target.id==="nm")return;keys[e.code]=true;if(e.code==="Space"){e.preventDefault();space()}if(e.code==="KeyR")restartKey();if(e.code==="KeyM")A.suspend();if(e.code==="KeyC")S.camMode=(S.camMode+1)%3;if(!e.repeat){if(e.code==="KeyQ")dodge(1);if(e.code==="KeyE")dodge(-1)}});addEventListener("keyup",e=>keys[e.code]=false);
addEventListener("mousedown",e=>{if(e.button===0&&!(e.target.closest&&e.target.closest("#title")))keys.Mouse0=true});addEventListener("mouseup",e=>{if(e.button===0)keys.Mouse0=false});addEventListener("blur",()=>{for(const k in keys)keys[k]=false});
const inp={thr:0,brk:0,steer:0,hand:0,fire:0};
ctx.say=t=>say([[t,3.4]],null,true);ctx.shake=k=>{S.shake=Math.max(S.shake,k)};ctx.hurt=n=>hurt(n);
ctx.onKill=e=>{S.kills++};
const playing=()=>S.phase==="DRIVE"||S.phase==="INFIL"||S.phase==="ESCAPE";

// ---------- UI helpers ----------
function msg(t,sub,cls,ms=2500){const m=$("msg");m.className="on "+cls;m.innerHTML=t+(sub?`<small>${sub}</small>`:"");clearTimeout(msg.t);if(ms)msg.t=setTimeout(()=>m.className="",ms)}
function prompt_(t){const e=$("prompt");e.style.display=t?"block":"none";if(t)e.textContent=t}
function lower(t,sub){const e=$("lower");e.innerHTML=`<b>${t}</b><span>${sub||""}</span>`;e.className="on";clearTimeout(lower.t);lower.t=setTimeout(()=>e.className="",4200)}
function say(lines,cb,queue){if(queue&&S.q.length){S.q.push(...lines);return}S.q=lines.slice();S.qt=0;S.cb=cb||null}
function dialogue(dt){S.qt-=dt;if(S.qt>0)return;
  if(S.q.length){const[t,d,fn]=S.q.shift();$("sub").textContent=t;S.qt=d;S.subOn=true;A.radio();fn&&fn()}
  else{if(S.subOn){$("sub").textContent="";S.subOn=false}if(S.cb){const c=S.cb;S.cb=null;c()}}}
function setObj(x,z,text){S.obj=x===null?null:{x,z,text};$("objt").textContent=text||""}
function checkpoint(label,phase){S.cp={x:p.x,z:p.z,yaw:PL.yaw,phase,timer:S.timer,label};if(S.mode==="easy"){msg("CHECKPOINT",label,"good",1800);A.cp()}}
function hurt(n){if(!playing()||S.t<S.iUntil)return;S.hp-=n*(S.mode==="easy"?.7:1);S.lastHit=S.t;$("hit").style.opacity=1;S.shake=Math.max(S.shake,.25);if(S.hp<=0)fail("Your vehicle was destroyed.")}

// ---------- glue: after landing on the extraction plane the car rides it in as a kinematic passenger ----------
const _gq=new THREE.Quaternion(),_cq=new THREE.Quaternion(),_id=new THREE.Quaternion(),_v=new V3(),_q=new THREE.Quaternion();
function syncPlane(P){
  if(!P.visible){P.pb.setNextKinematicTranslation({x:0,y:-800,z:0});P.rb.setNextKinematicTranslation({x:0,y:-800,z:0});return}
  P.updateMatrixWorld(true);P.pb.setNextKinematicTranslation(P.position);P.pb.setNextKinematicRotation(P.quaternion);
  P.ramp.getWorldPosition(_v);P.ramp.getWorldQuaternion(_q);P.rb.setNextKinematicTranslation(_v);P.rb.setNextKinematicRotation(_q)}
function glue(){const q=body.rotation();PB.updateMatrixWorld(true);PB.worldToLocal(_v.copy(p));S.gx=_v.x;S.gy=_v.y;S.gz=_v.z;_cq.set(q.x,q.y,q.z,q.w);S.gq=PB.quaternion.clone().invert().multiply(_cq);
  FB.sp=FB.vp||VP_HOLD;S.gvz=clamp(v.z+FB.sp,-15,15);body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);S.glued=true}
function gluedStep(dt){S.gvz*=Math.exp(-1.2*dt);S.gz+=S.gvz*dt;if(FB.sp<5)S.gz+=clamp((8-S.gz)*.8,-6,6)*dt;S.gx=lerp(S.gx,0,1-Math.exp(-.8*dt));S.gy=lerp(S.gy,.85,1-Math.exp(-3*dt));S.gq.slerp(_id,1-Math.exp(-2*dt));
  PB.updateMatrixWorld(true);_v.set(S.gx,S.gy,S.gz).applyMatrix4(PB.matrixWorld);_gq.copy(PB.quaternion).multiply(S.gq);body.setNextKinematicTranslation(_v);body.setNextKinematicRotation(_gq)}
function unglue(){if(S.glued){body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);S.glued=false}}

// ---------- extraction plane: copies your speed, wobbles, then lines its open ramp up with your jump ----------
const G=9.81,FB={x:0,y:0,z:0,roll:0,pitch:0,t:0,ramp:-1.5,free:false,fly:0,sp:undefined};
const tipOff=pt=>-1.9*Math.cos(pt)-37*Math.sin(pt);
// The plane flies its OWN schedule and never looks at your speed: it cruises in fast, then slows for the pick-up pass at the cliff.
// Arrive early and you wait for it; arrive late and it is gone. The HUD shows how far its tail is ahead of / behind you.
const VP_CRUISE=42,VP_HOLD=27,PZT=Z.cliff-41;           // PZT = where the plane's centre must be when you jump
const vpAt=z=>lerp(VP_HOLD,VP_CRUISE,sm(0,340,z-PZT));
function followPlane(c,cv,dt){FB.t+=dt;const win=S.phase==="WIN";
  if(FB.free){FB.fly+=3*dt;FB.y+=FB.fly*dt;FB.z-=FB.fly*3*dt;FB.ramp=lerp(FB.ramp,-1.5,1-Math.exp(-1.2*dt));return}
  if(win){if(FB.sp===undefined)FB.sp=FB.vp||VP_HOLD;FB.sp=Math.max(0,FB.sp-8*dt);FB.z-=FB.sp*dt;if(FB.sp<.5){FB.pitch=lerp(FB.pitch,0,1-Math.exp(-.4*dt));FB.roll=lerp(FB.roll,0,1-Math.exp(-.4*dt))}FB.ramp=lerp(FB.ramp,S.closing?-1.5:.21,1-Math.exp(-1.2*dt));return}
  const dz=FB.z-PZT,wy=sm(420,40,dz),wp=sm(220,10,dz),calm=1-wy;FB.vp=vpAt(FB.z);
  FB.pitch=lerp(FB.pitch,-.1*wp+Math.sin(FB.t*.37)*.02*calm,1-Math.exp(-3*dt));FB.roll=Math.sin(FB.t*.45)*.08*calm+Math.sin(FB.t*.8)*.02*calm;
  const yc=Math.max(terrain(FB.x,FB.z),8)+22+Math.sin(FB.t*.6)*1.2*calm,ty=lerp(yc,11-tipOff(FB.pitch),wy);
  FB.z-=FB.vp*dt;FB.x+=clamp((c.x-FB.x)*1.6,-18,18)*dt;FB.y+=clamp((ty-FB.y)*lerp(1,5,wy),-15,15)*dt;
  FB.ramp=lerp(FB.ramp,dz<300?.21:-1.5,1-Math.exp(-1.2*dt))}
function spawnPlane(){PB.visible=true;FB.free=false;FB.fly=0;FB.t=0;FB.ramp=-1.5;FB.roll=0;FB.pitch=0;FB.sp=undefined;
  // work out (backwards from the jump point) where the plane must start so that a decent run arrives at the cliff just as it does
  const bt=body.translation(),bl=body.linvel(),d=Math.max(80,bt.z-Z.cliff),T=d/30+clamp((30-Math.hypot(bl.x,bl.z))/30,0,1)*3.5;
  let z=PZT;for(let t=0;t<T;t+=.05)z+=vpAt(z)*.05;
  FB.z=z;FB.x=bt.x;FB.vp=vpAt(z);FB.y=Math.max(terrain(bt.x,bt.z),8)+45;A.flyby();S.shake=.6;FX.u.flash=.25}

// ======================= core pickup, collapse, flow =======================
const core=new THREE.Mesh(new THREE.OctahedronGeometry(1.5),new THREE.MeshStandardMaterial({color:0x55ddff,emissive:0x22aaff,emissiveIntensity:3}));core.position.set(12,BH+3.5,F-30);scene.add(core);
const coreRing=new THREE.Mesh(new THREE.TorusGeometry(2.4,.06,8,40),new THREE.MeshBasicMaterial({color:0x88eeff}));coreRing.position.copy(core.position);scene.add(coreRing);
const COLL=[[.1,0,F-30,16],[.9,-62,F+30,11],[1.6,-62,F-46,14],[2.4,62,F-40,10],[3.3,0,F-12,12],[4.6,-84,F+84,9],[6,84,F-84,9],[8,50,F+32,10],[10,-30,F-5,12]];let collIdx=0;
function setAlarm(on){for(const l of W.lamps){l.material.color.setHex(on?0xff2a10:0xfff0c0);l.material.emissive.setHex(on?0xff2a10:0xfff0c0)}W.coreLight.color.setHex(on?0xff3a1a:0x55ccff)}
function rearCol(on){if(on&&!W.doors.rearCol){W.doors.rearCol=world.createCollider(RAPIER.ColliderDesc.cuboid(15,W.doors.rear.userData.h/2,.8).setTranslation(W.doors.rear.position.x,W.doors.rear.userData.baseY,W.doors.rear.position.z))}
  else if(!on&&W.doors.rearCol){world.removeCollider(W.doors.rearCol,true);W.doors.rearCol=null}}
function collapseEvents(dt){if(S.coll<0)return;S.coll+=dt;
  while(collIdx<COLL.length&&S.coll>=COLL[collIdx][0]){const[,x,z,s]=COLL[collIdx++];const y=BH+4;FX.explode(x,y,z,s);A.boom(s>11?1.5:1);S.shake=Math.max(S.shake,.9);FX.u.flash=Math.max(FX.u.flash,.25);S.fires.push([x,z]);
    const d=Math.hypot(p.x-x,p.z-z);if(playing()&&d<48){const k=1-d/48,dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)||1;body.applyImpulse({x:dx/l*CFG.mass*3.5*k,y:CFG.mass*2*k,z:dz/l*CFG.mass*3.5*k},true);if(d<14)hurt(20*(1-d/14))}}
  for(const[x,z]of S.fires){if(Math.random()<dt*9)FX.flame(x+rnd(-5,5),BH+rnd(0,4),z+rnd(-5,5),2.4);if(Math.random()<dt*6)FX.smoke(x+rnd(-5,5),BH+4,z+rnd(-5,5),4)}}
function openRear(){if(S.rearOpen)return;S.rearOpen=true;rearCol(false);A.door()}
function placeInBay(){sim.setPose(0,padY+.95,PA.position.z+8,0)}
function newGame(){En.clearAll();En.resetScript();unglue();collIdx=0;
  Object.assign(S,{phase:"INTRO",phaseT:0,hp:100,ts:1,cp:null,timer:0,timerOn:false,fin:false,finT:0,failT:0,rampOpen:false,time:0,closing:false,stopT:0,inBay:0,paFly:false,paT:0,flipT:0,slow:0,line:0,lineT:0,exit:0,blendK:1,coll:-1,fires:[],rearOpen:false,kills:0,spawnT:0,coreT:0,heat:0,over:false,dashCd:0,iUntil:0});
  PA.visible=true;PA.position.set(0,padY,40);PA.ramp.rotation.x=-1.5;PB.visible=false;FB.free=false;core.visible=coreRing.visible=true;rearCol(true);W.doors.rear.position.y=W.doors.rear.userData.baseY;setAlarm(false);
  placeInBay();setObj(null);$("msg").className="";$("brief").style.opacity=0;prompt_("");$("sub").textContent="";S.q=[];S.cb=null;S.subOn=false;FX.u.fade=1;A.setMood("intro");
  msg("DROP ZONE",S.mode==="hard"?"HARD MODE – no checkpoints":"Bounce Back","good",5200)}
function openDoor(){if(S.rampOpen)return;S.rampOpen=true;A.door()}
function toBrief(){S.phase="BRIEF";S.line=0;S.lineT=0;$("brief").style.opacity=1;const L=n=>()=>{S.line=n;S.lineT=0};
  say([[`HANDLER: Listen up, ${NAME}. The Meridian facility holds the Helios core.`,3.6,L(0)],["HANDLER: We can't land. We hover low, you drive out, reach the facility, take the core and burn the place down.",4.8,L(1)],
    ["HANDLER: Expect armour, convoys and fast movers. Learn your tyres – ram or outrun them.",3.8,L(2)],["HANDLER: With the core, extraction will find you – but it won't wait. Be at that cliff when it arrives.",4.2,L(3)],
    ["HANDLER: Ramp's opening. Reverse out when you're ready. Good luck.",4.8,()=>{L(4)();openDoor()}]],toReady)}
function toReady(){S.phase="READY";$("brief").style.opacity=0;$("sub").textContent="";S.q=[];S.subOn=false;S.cb=null;openDoor()}
function space(){if(S.phase==="INTRO"||S.phase==="BRIEF"){toReady();S.line=4}}
function startDrive(){S.phase="DRIVE";S.hp=100;prompt_("");S.blendK=0;setObj(0,Z.fac+95,"Reach the Meridian facility");checkpoint("Landing zone","DRIVE");S.time=0;S.paFly=true;S.paT=0;A.setMood("drive");
  lower("OPERATION DROP ZONE","Meridian facility · 1.5 km north");say([[`HANDLER: Clean exit. Head north on the road, ${NAME}.`,3.4]])}
function fail(why){if(S.phase==="FAIL"||S.phase==="WIN")return;S.phase="FAIL";S.failT=0;S.slow=0;msg("MISSION FAILED",why,"bad",0)}
function respawn(){En.clearAll();const c=S.cp;S.hp=100;S.fin=false;S.slow=0;S.timer=c.timer;S.lastHit=S.t;S.phase=c.phase;S.flipT=0;S.inBay=0;unglue();
  sim.setPose(c.x,terrain(c.x,c.z)+1.3,c.z,c.yaw);PB.visible=false;FB.free=false;$("msg").className="";msg("CHECKPOINT",c.label,"good",1500);En.resetScript();En.skipScript(c.z);
  if(c.phase!=="DRIVE"&&c.z>F-300)En.sentries(true);if(c.phase==="ESCAPE"&&c.z<F-100)spawnPlane();A.setMood(c.phase==="DRIVE"?"drive":c.phase==="INFIL"?"infil":"escape")}
function restartKey(){if(S.phase==="WIN"||(S.phase==="FAIL"&&S.mode==="hard"))newGame();else if(S.mode==="easy"&&S.cp&&(playing()||S.phase==="FAIL"))respawn()}
function win(){S.phase="WIN";S.finT=0;S.timerOn=false;A.setMood("final");setObj(null);S.slow=0;
  msg("MISSION COMPLETE",`${NAME} – time ${Math.floor(S.time/60)}:${String(Math.floor(S.time%60)).padStart(2,"0")} · ${S.kills} kills – press R to play again`,"good",0);
  say([[`HANDLER: ...You actually stuck that jump. Welcome aboard, ${NAME}.`,5]])}

// ======================= fixed-step physics (120 Hz) =======================
let acc=0;const park={thr:0,brk:0,steer:0,hand:1},coast={thr:0,brk:0,steer:0,hand:0};
function postStep(dt){const vv=body.linvel(),h=Math.hypot(vv.x,vv.z);
  if(!S.glued){const dv=Math.hypot(vv.x-S.pvx,vv.z-S.pvz);
    if(playing()&&dv>4.5){hurt((dv-3.5)*3.2);A.hit();FX.explode(p.x,p.y,p.z,1.6)}
    if(S.pvy<-6&&sim.gnd>0&&vv.y>-4){A.land();S.shake=Math.max(S.shake,clamp((-S.pvy-6)/14,.15,.8));for(let i=0;i<4;i++)FX.dust.emit(p.x+rnd(-1,1),p.y-.5,p.z+rnd(-1,1),rnd(-4,4),rnd(1,3),rnd(-4,4),1,1,{r:.8,g:.68,b:.5,grow:2.5,alpha:.18});
      if(playing()&&S.pvy<-12)hurt((-S.pvy-12)*2.2)}}
  S.pvx=vv.x;S.pvz=vv.z;S.pvy=vv.y;
  const F2=sim.frame();S.flipT=(F2.u.y<.2&&h<4&&!S.glued)?S.flipT+dt:0;if(S.flipT>4){S.flipT=0;const t=body.translation();sim.setPose(t.x,t.y+1.5,t.z,PL.yaw)}}
function tickFix(h){
  if(S.paFly){S.paT+=h;PA.position.y+=S.paT*3*h;PA.position.z-=S.paT*12*h;if(S.paT>14){PA.visible=false;S.paFly=false}}
  if(PB.visible){followPlane(body.translation(),body.linvel(),h);PB.position.set(FB.x,FB.y,FB.z);PB.rotation.set(FB.pitch,0,FB.roll);PB.ramp.rotation.x=FB.ramp}
  syncPlane(PA);syncPlane(PB);
  if(S.glued)gluedStep(h);else sim.step(h,S.ctl);
  En.step(h,PL);world.timestep=h;world.step();postStep(h);En.post(h)}
S.pvx=S.pvz=S.pvy=0;S.ctl=park;
function stepPhysics(dt){acc+=dt;let n=0;while(acc>=FIX&&n<16){acc-=FIX;n++;tickFix(FIX)}if(n>=16)acc=0;
  const t=body.translation(),l=body.linvel(),q=body.rotation(),F2=sim.frame();
  p.set(t.x,t.y,t.z);v.set(l.x,l.y,l.z);PL.yaw=Math.atan2(-F2.f.x,-F2.f.z);PL.x=t.x;PL.y=t.y;PL.z=t.z;PL.vx=l.x;PL.vz=l.z;PL.speed=Math.hypot(l.x,l.z);PL.alive=playing()&&!S.glued;
  car.position.copy(p);car.quaternion.set(q.x,q.y,q.z,q.w);
  for(let i=0;i<CW.length;i++){const w=CW[i];_gq.setFromAxisAngle(w.up,sim.steerAng[i]||0);_cq.setFromAxisAngle(w.axle,-sim.spinAngle[i]);w.pv.quaternion.copy(_gq).multiply(_cq);w.pv.position.y=w.y0+(sim.L0-sim.len[i])/CSC}}

// ======================= per-frame update =======================
let steerS=0,padPrev=[false,false];
// ---------- dodge: side-hop with a moment of invulnerability (Q / E, or LB / RB) ----------
function dodge(dir){if(!playing()||S.glued||S.dashCd>0||sim.gnd<2)return;const F2=sim.frame(),m=CFG.mass;
  body.applyImpulse({x:F2.l.x*dir*m*9,y:m*1.1,z:F2.l.z*dir*m*9},true);S.iUntil=S.t+.55;S.dashCd=1.8;S.shake=Math.max(S.shake,.25);A.land();
  for(let i=0;i<6;i++)FX.dust.emit(p.x-F2.l.x*dir*1.2,p.y-.4,p.z-F2.l.z*dir*1.2,-F2.l.x*dir*rnd(2,5),rnd(.5,2),-F2.l.z*dir*rnd(2,5),.8,.7,{r:.8,g:.68,b:.5,grow:2,alpha:.2})}
// ---------- machine gun: twin barrels, auto-aim inside a cone, overheats ----------
function gun(dt,fire){S.fireT=Math.max(S.fireT-dt,-.07);S.heat=Math.max(0,S.heat-(fire&&!S.over?0:.5)*dt);if(S.over&&S.heat<.3)S.over=false;
  if(!fire||S.over||!playing()||S.glued)return;
  for(let n=0;n<2&&S.fireT<=0;n++){S.fireT+=1/15;S.heat+=.04;if(S.heat>=1){S.over=true;break}shoot()}}
function shoot(){const F2=sim.frame(),side=(S.gunSide*=-1),from=new V3(p.x+F2.f.x*2.1-F2.l.x*.5*side+F2.u.x*.75,p.y+F2.f.y*2.1-F2.l.y*.5*side+F2.u.y*.75,p.z+F2.f.z*2.1-F2.l.z*.5*side+F2.u.z*.75);
  const t=En.pickTarget(PL,F2.f);let dir;
  if(t){const tt=Math.hypot(t.x-from.x,t.z-from.z)/300;dir=new V3(t.x+t.vx*tt-from.x,t.y-from.y,t.z+t.vz*tt-from.z).normalize()}else dir=new V3(F2.f.x,F2.f.y+.01,F2.f.z).normalize();
  dir.x+=rnd(-.006,.006);dir.y+=rnd(-.006,.006);dir.z+=rnd(-.006,.006);dir.normalize();
  En.shoot(from,dir);S.shotN=(S.shotN||0)+1;if(S.shotN%2===0)A.shot(false);FX.fire.emit(from.x,from.y,from.z,0,0,0,.9,.06,{r:1,g:.9,b:.5,grow:1,drag:5,alpha:.9})}
function readInput(dt){
  inp.thr=(keys.KeyW||keys.ArrowUp)?1:0;inp.brk=(keys.KeyS||keys.ArrowDown)?1:0;inp.hand=keys.Space&&playing()?1:0;inp.fire=(keys.KeyF||keys.Mouse0)?1:0;
  let target=((keys.KeyA||keys.ArrowLeft)?1:0)-((keys.KeyD||keys.ArrowRight)?1:0),analog=false;
  // only real "standard" gamepads, with a proper dead-zone (a drifting/virtual pad used to inject random steering)
  const pads=(typeof navigator!=="undefined"&&navigator.getGamepads)?[...navigator.getGamepads()].filter(g=>g&&g.connected&&g.mapping==="standard"):[],gp=pads[0];
  if(gp){const raw=gp.axes[0]||0,dz=.18,ax=Math.abs(raw)<dz?0:Math.sign(raw)*(Math.abs(raw)-dz)/(1-dz),th=gp.buttons[7]?gp.buttons[7].value:0,br=gp.buttons[6]?gp.buttons[6].value:0;
    if(ax){target=-ax;analog=true}if(th>.05)inp.thr=th;if(br>.05)inp.brk=br;if(gp.buttons[0]&&gp.buttons[0].pressed&&playing())inp.hand=1;if(gp.buttons[2]&&gp.buttons[2].pressed)inp.fire=1;
    const pl=!!(gp.buttons[4]&&gp.buttons[4].pressed),pr=!!(gp.buttons[5]&&gp.buttons[5].pressed);if(pl&&!padPrev[0])dodge(1);if(pr&&!padPrev[1])dodge(-1);padPrev=[pl,pr]}
  // keyboard is on/off: ramp the steering in smoothly, release quicker
  const rate=analog?10:(Math.abs(target)>Math.abs(steerS)?2.2:5);steerS+=clamp(target-steerS,-rate*dt,rate*dt);inp.steer=steerS}
function update(dt,rdt){
  S.phaseT+=rdt;S.lineT+=rdt;S.t+=rdt;dialogue(rdt);readInput(rdt);
  PA.ramp.rotation.x=lerp(PA.ramp.rotation.x,S.rampOpen?.21:-1.5,1-Math.exp(-.55*rdt));
  const doorOpen=PA.ramp.rotation.x>.1,ph=S.phase;
  // controls per phase
  if(ph==="INTRO"){S.ctl=park;if(S.phaseT>9)toBrief()}else if(ph==="BRIEF")S.ctl=park;
  else if(ph==="READY"){S.ctl=doorOpen?inp:park;prompt_(doorOpen&&S.exit<2?"HOLD  S  TO REVERSE OUT":"");const lz=p.z-PA.position.z;
    if(doorOpen&&lz>26&&!S.exit){S.exit=1;S.slow=1.9}
    if(doorOpen&&lz>42&&sim.gnd>=3&&p.y<PADH+2.6){S.exit=2;startDrive()}}
  else if(ph==="WIN"){S.ctl=park;S.stopT=(FB.sp!==undefined&&FB.sp<.5&&Math.abs(S.gz-8)<2)?S.stopT+rdt:0;if(!S.glued)glue();if(S.stopT>1.5&&!S.closing){S.closing=true;FB.free=true}}
  else if(ph==="FAIL")S.ctl=coast;else if(playing())S.ctl=inp;else S.ctl=park;
  S.slow=Math.max(0,S.slow-rdt);
  stepPhysics(dt);S.dashCd=Math.max(0,S.dashCd-rdt);gun(dt,!!inp.fire&&playing());
  // gameplay
  if(playing()){S.time+=rdt;if(S.t-S.lastHit>5)S.hp=Math.min(100,S.hp+3*dt);
    if(p.y<-30)fail(ph==="ESCAPE"?"You missed the extraction plane.":"You fell.");
    if(ph==="DRIVE"){En.script(PL);if(p.z<Z.fac+85&&Math.abs(p.x)<30){S.phase="INFIL";setObj(12,F-30,"Steal the Helios core");A.setMood("infil");checkpoint("Facility perimeter","INFIL");En.sentries(true);
      lower("MERIDIAN RESEARCH FACILITY","Restricted · lethal force authorised");say([["HANDLER: You're in. The core is on the east side of the main hangar – drive in and grab it.",3.4]])}}
    if(S.phase==="INFIL"&&Math.hypot(p.x-12,p.z-(F-30))<8.5&&p.y<BH+4){
      S.phase="ESCAPE";core.visible=coreRing.visible=false;S.timer=100;S.timerOn=true;S.coll=0;S.slow=2.6;S.coreT=0;S.alert=1;FX.u.flash=.8;A.setMood("escape");setAlarm(true);openRear();
      setObj(0,Z.cliff-5,"Escape – then hit the cliff ramp");checkpoint("Core secured","ESCAPE");S.cp.timer=100;En.reinforce(PL);
      say([["HANDLER: Core secured – the facility is going critical! Out the back, GO!",3.4],["HANDLER: Reinforcements behind you. Stay on the gas – extraction will find you.",3.4]])}
    if(S.phase==="ESCAPE"){
      if(S.timerOn){S.timer-=dt;if(Math.floor(S.timer)!==Math.floor(S.timer+dt)&&S.timer<20)A.beep(880);
        if(S.timer<=0){S.timerOn=false;if(Math.hypot(p.x,p.z-F)<260)fail("Caught in the blast.");else{FX.explode(0,BH+8,F,24);A.boom(2);S.shake=1.2}}}
      collapseEvents(dt);
      if(!PB.visible&&p.z<F-100){spawnPlane();say([["HANDLER: I've got you. Extraction is inbound on its own clock – it won't slow down for you.",3.6],["HANDLER: Hit the dune ramp at the cliff edge and jump. Don't lift!",3.4]])}
      if(PB.visible&&p.z<Z.plateau+120)En.cullBehind(p.z,60);
      if(PB.visible&&!S.glued&&!S.fin&&FB.z<PZT-420)fail("The extraction plane left without you.");
      if(S.cp.label!=="Extraction approach"&&p.z<Z.plateau+300){const t=S.timer;checkpoint("Extraction approach","ESCAPE");S.cp.timer=t}
      if(!S.fin&&PB.visible&&p.z<Z.cliff+10&&sim.gnd===0&&p.y>-5){S.fin=true;S.finT=0}
      if(S.fin)S.finT+=rdt;
      if(PB.visible){PB.worldToLocal(_v.copy(p));const inBay=Math.abs(_v.x)<5&&_v.z>-26&&_v.z<36&&_v.y>-.5&&_v.y<4&&sim.gnd>0;S.inBay=inBay?S.inBay+1:0;if(S.inBay>15)win()}}}
  if(ph==="FAIL"){S.failT+=rdt;if(S.failT>2.8){if(S.mode==="easy"&&S.cp)respawn();else newGame()}}
  if(ph==="WIN")S.finT+=rdt;if(S.phase==="ESCAPE"&&S.slow>0)S.coreT+=rdt;
  // world animation
  if(S.fires.length&&S.phase!=="ESCAPE")collapseEvents(dt);
  const rd=W.doors.rear;if(S.rearOpen)rd.position.y=lerp(rd.position.y,rd.userData.baseY+rd.userData.h+.5,1-Math.exp(-1.1*rdt));
  core.rotation.y+=rdt*1.2;core.position.y=BH+3.5+Math.sin(S.t*2)*.25;coreRing.rotation.x=S.t*1.4;coreRing.rotation.y=S.t*.9;
  for(const s of W.spin)s.o.rotation.y+=s.s*rdt;
  W.blink.forEach((b,i)=>{b.visible=Math.sin(S.t*(S.alert?9:3)+i*1.7)>.2});
  if(S.alert)for(const l of W.lamps)l.material.emissiveIntensity=1.2+1.4*Math.max(0,Math.sin(S.t*8));
  PA.beacon.intensity=(ph==="INTRO"||ph==="BRIEF"||ph==="READY")?Math.max(0,Math.sin(S.t*5))*26:0;
  if(PA.visible&&(ph==="INTRO"||ph==="BRIEF"||ph==="READY"||S.paFly))for(let i=0;i<1;i++){const a=rnd(0,6.28),r=rnd(7,15),gy=terrain(Math.cos(a)*r,PA.position.z+Math.sin(a)*r);
    FX.dust.emit(Math.cos(a)*r,gy+.3,PA.position.z+Math.sin(a)*r,Math.cos(a)*rnd(5,10),rnd(.2,1.2),Math.sin(a)*rnd(5,10),rnd(1.6,3),rnd(1.2,2),{r:.84,g:.72,b:.54,grow:2.5,drag:.9,alpha:.1})}
  FX.wheelDust(sim,dt);FX.update(dt);
  PL.alive=playing();En.update(dt,PL,playing()||ph==="WIN"&&false);
  sun.position.set(p.x+sunDir.x*220,p.y+sunDir.y*220,p.z+sunDir.z*220);sun.target.position.set(p.x,p.y,p.z);sky.position.set(p.x,0,p.z);
  const target=ph==="FAIL"?.4:ph==="WIN"?.5:S.fin?.28:(S.slow>0?(S.phase==="ESCAPE"?.25:.3):1);S.ts=lerp(S.ts,target,Math.min(1,rdt*6));
  renderer.toneMappingExposure=lerp(renderer.toneMappingExposure,(S.rampOpen&&ph!=="DRIVE")?EXPO*1.12:EXPO,rdt*.8)}

// ======================= CINEMATIC DIRECTOR + CAMERA =======================
const shot={pos:new V3(),look:new V3(),fov:50,roll:0},camPos=new V3(),camLook=new V3(),tmp=new V3(),P0=PA.position;
const bayW=(x,y,z)=>tmp.set(P0.x+x,P0.y+y,P0.z+z).clone();
const ease=t=>t*t*(3-2*t);
function directorShot(){const ph=S.phase,t=S.phaseT,lt=S.lineT;
  if(ph==="INTRO"){
    if(t<5.5){const k=t/5.5;shot.pos.set(P0.x-30+k*7+Math.sin(t*1.3)*.12,PADH+2.2+k*.9,P0.z+62-k*10);shot.look.set(P0.x,P0.y+4,P0.z+20);shot.fov=lerp(22,28,k);return true}
    const k=clamp((t-5.5)/3.5,0,1);shot.pos.copy(bayW(2.3-k*.6,1.05+Math.sin(t*2)*.01,-13+k*2.2));shot.look.copy(bayW(0,.95,6.5));shot.fov=lerp(33,27,k);return true}
  if(ph==="BRIEF"||(ph==="READY"&&S.exit<1)){
    const n=ph==="READY"?4:S.line;
    if(n===0){const k=clamp(lt/4,0,1);shot.pos.copy(bayW(-3.9+k*.8,1.5,-2+k*1.2));shot.look.copy(bayW(0,1,8));shot.fov=34-k*3}
    else if(n===1){shot.pos.copy(bayW(4.2,1.1,lt*2));shot.look.copy(bayW(0,.9,8));shot.fov=38}
    else if(n===2){shot.pos.copy(bayW(3.8-lt*.1,.9,19));shot.look.copy(bayW(0,.7,9.5));shot.fov=42}
    else if(n===3){shot.pos.copy(bayW(3.6,1.8,-3+lt*.4));shot.look.copy(bayW(0,1,8));shot.fov=32}
    else{shot.pos.copy(bayW(1.6+Math.sin(S.t*.4)*.2,1.0,-5));shot.look.copy(bayW(0,1.7+Math.min(lt,3)*.1,15));shot.fov=lerp(30,25,clamp(lt/6,0,1))}
    return true}
  if(ph==="READY"&&S.exit===1){shot.pos.set(P0.x+8.5,PADH+.9,P0.z+39);tmp.set(0,padY-1.5,P0.z+36);shot.look.copy(tmp).lerp(p,.65);shot.fov=30;return true}
  if(ph==="ESCAPE"&&S.slow>0&&S.coll>=0&&S.coll<3){const a=1.1+S.coreT*1.1;shot.pos.set(p.x+Math.cos(a)*8.5,p.y+1.5+S.coreT*.5,p.z+Math.sin(a)*8.5);shot.look.set(p.x,p.y+1,p.z);shot.fov=36;return true}
  if(S.fin&&ph==="ESCAPE"){const F2=sim.frame(),fx=F2.f.x,fz=F2.f.z;shot.pos.set(p.x-fz*16+fx*(-8+S.finT*10),p.y+2.5,p.z+fx*16+fz*(-8+S.finT*10));shot.look.set(p.x+fx*3,p.y+1,p.z+fz*3);shot.fov=36;return true}
  if(ph==="WIN"){const a=S.finT*.35+.6;shot.pos.set(PB.position.x+Math.sin(a)*24,PB.position.y+6,PB.position.z+34+Math.cos(a)*10);shot.look.set(p.x,p.y+1,p.z);shot.fov=36;return true}
  return false}
let shakeT=0;
function updateCam(dt){const ph=S.phase;let cine=false;
  if(ph==="TITLE"){const a=S.t*.12;shot.pos.set(Math.sin(a)*60,PADH+4+Math.sin(S.t*.2),P0.z+Math.cos(a)*60+10);shot.look.set(0,P0.y+3,P0.z);shot.fov=34;cine=true;camPos.copy(shot.pos);camLook.copy(shot.look)}
  else if(directorShot()){cine=true;camPos.copy(shot.pos);camLook.copy(shot.look);S.camYaw=PL.yaw;S.blendK=0}
  else{S.blendK=Math.min(1,S.blendK+dt*.55);const F2=sim.frame(),hs=PL.speed,fsp=sim.fwdSpeed;
    const vyaw=hs>6&&fsp>0?Math.atan2(-v.x,-v.z):PL.yaw;S.camYaw=angLerp(S.camYaw,angLerp(PL.yaw,vyaw,clamp((hs-8)/22,0,.4)),1-Math.exp(-3.4*dt));
    const m=S.camMode,fx=-Math.sin(S.camYaw),fz=-Math.cos(S.camYaw),dist=[6.3,9.6,0][m],ht=[2.15,3.3,0][m],pp=m===2?tmp.set(p.x+F2.f.x*.9+F2.u.x*.55,p.y+F2.f.y*.9+.55,p.z+F2.f.z*.9+F2.u.z*.55).clone():tmp.set(p.x-fx*dist,p.y+ht,p.z-fz*dist).clone();
    const gy=terrain(pp.x,pp.z)+1.25;if(m!==2&&pp.y<gy)pp.y=gy;
    if(m===2){camPos.copy(pp);camLook.set(p.x+F2.f.x*30,p.y+F2.f.y*30+.5,p.z+F2.f.z*30)}
    else{camPos.lerp(pp,1-Math.exp(-(lerp(2.2,10,S.blendK))*dt));const lk=tmp.set(p.x+fx*(m?8:5),p.y+.9+(m?.6:0),p.z+fz*(m?8:5));camLook.lerp(lk,1-Math.exp(-14*dt))}
    shot.fov=(m===2?58:50)+Math.min(hs,55)*.3;shot.roll=clamp(sim.steer*hs*.0045,-.07,.07)*(S.camMode===2?1.4:1)}
  cam.position.copy(camPos);
  shakeT+=dt*37;const k=S.shake+(PL.speed>10&&sim.gnd>0&&!cine?Math.min(PL.speed,50)*.0014:0)+(S.phase==="READY"||S.phase==="INTRO"||S.phase==="BRIEF"?.012:0);
  cam.position.x+=(Math.sin(shakeT*1.1)+Math.sin(shakeT*2.3))*.5*k;cam.position.y+=(Math.sin(shakeT*1.7)+Math.sin(shakeT*2.9))*.5*k;S.shake*=Math.exp(-4*dt);
  cam.lookAt(camLook);cam.rotateZ(cine?0:shot.roll);cam.fov=lerp(cam.fov,shot.fov,cine?1:Math.min(1,dt*4));cam.updateProjectionMatrix();
  document.body.classList.toggle("cine",cine||S.slow>0)}

// ======================= HUD =======================
const rc=$("radar").getContext("2d");
function radar(){rc.clearRect(0,0,150,150);rc.save();rc.beginPath();rc.arc(75,75,73,0,7);rc.clip();rc.fillStyle="rgba(24,32,36,.82)";rc.fillRect(0,0,150,150);
  rc.translate(75,75);rc.rotate(PL.yaw);const sc=.42;
  const dot=(x,z,c,r)=>{let dx=(x-p.x)*sc,dz=(z-p.z)*sc;const d=Math.hypot(dx,dz);if(d>66){dx*=66/d;dz*=66/d}rc.fillStyle=c;rc.beginPath();rc.arc(dx,dz,r,0,7);rc.fill()};
  rc.strokeStyle="#6b6048";rc.lineWidth=5;rc.beginPath();for(let z=p.z+170;z>p.z-170;z-=12){const x=roadX(z);const px=(x-p.x)*sc,pz=(z-p.z)*sc;z===p.z+170?rc.moveTo(px,pz):rc.lineTo(px,pz)}rc.stroke();
  rc.fillStyle="#555b60";for(const o of W.obs){const x=(o.x0+o.x1)/2-p.x,z=(o.z0+o.z1)/2-p.z;if(Math.abs(x)<190&&Math.abs(z)<190)rc.fillRect(o.x0*sc-p.x*sc,o.z0*sc-p.z*sc,(o.x1-o.x0)*sc,(o.z1-o.z0)*sc)}
  for(const e of En.E){if(e.dead)continue;const t=e.sim.body.translation();dot(t.x,t.z,"#e8493c",e.type==="truck"||e.type==="tank"?4.5:3)}for(const s of En.T)if(s.alive)dot(s.x,s.z,"#ff9a3a",3);
  if(S.obj)dot(S.obj.x,S.obj.z,"#ffd24a",5);rc.restore();rc.fillStyle="#fff";rc.beginPath();rc.moveTo(75,66);rc.lineTo(81,82);rc.lineTo(69,82);rc.fill()}
const marker=new THREE.Mesh(new THREE.CylinderGeometry(3,3,300,16,1,true),new THREE.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));scene.add(marker);
function hud(rdt){const sp=PL.speed;$("hp").firstChild.style.width=clamp(S.hp,0,100)+"%";$("hit").style.opacity=Math.max(0,+$("hit").style.opacity-rdt*1.5);
  $("spd").textContent=Math.round(Math.abs(sim.fwdSpeed)*3.6);$("gear").textContent=sim.revMode?"R":sim.gear;$("rpm").firstChild.style.width=clamp((sim.rpm-1000)/6000,0,1)*100+"%";
  if(S.obj){const d=Math.hypot(S.obj.x-p.x,S.obj.z-p.z),pg=p.z-(FB.z+37),pl=(PB.visible&&S.phase==="ESCAPE"&&!S.glued)?`  ·  plane tail ${Math.round(Math.abs(pg))} m ${pg>0?"ahead":"behind"}`:"";$("objd").textContent=Math.round(d)+" m"+pl;marker.visible=true;marker.position.set(S.obj.x,terrain(S.obj.x,S.obj.z)+140,S.obj.z)}else{$("objd").textContent="";marker.visible=false}
  $("timer").innerHTML=S.timerOn?`<small>FACILITY DETONATION</small>${Math.floor(Math.max(0,S.timer)/60)}:${String(Math.floor(Math.max(0,S.timer)%60)).padStart(2,"0")}`:"";
  let sl=0;for(let i=0;i<sim.n;i++)sl=Math.max(sl,sim.slip[i]);
  A.engine(sim.rpm,sim.thr,sp,sim.gnd>0,sl,S.phase==="INTRO"||S.phase==="BRIEF"||(S.phase==="READY"&&S.exit<2),playing()||S.phase==="READY"||S.phase==="DROP");
  if(S.phase==="ESCAPE"&&S.timerOn&&Math.floor(S.t*1.2)!==Math.floor((S.t-rdt)*1.2))A.beep(440);
  $("heat").firstChild.style.width=S.heat*100+"%";$("heat").firstChild.style.background=S.over?"#ff2a1a":"#ff9a3a";$("dgb").firstChild.style.width=(1-clamp(S.dashCd/1.8,0,1))*100+"%";
  if(playing())prompt_(En.warn?(En.warn>1?"⚠ LOCKED ON – DODGE!  (Q / E)":"⚠ TARGETED – break line of sight"):"");
  const xh=$("xh");if(playing()&&!S.glued&&!document.body.classList.contains("cine")){const F2=sim.frame(),t=En.pickTarget(PL,F2.f),k=t?XV.set(t.x,t.y,t.z):XV.set(p.x+F2.f.x*70,p.y+F2.f.y*70+.5,p.z+F2.f.z*70);
    cam.updateMatrixWorld(true);k.project(cam);if(k.z<1&&k.z>-1){xh.style.display="block";xh.style.left=(k.x*.5+.5)*innerWidth+"px";xh.style.top=(-k.y*.5+.5)*innerHeight+"px";xh.className=t?"t":""}else xh.style.display="none"}else xh.style.display="none"}
const XV=new V3();

// ======================= BOOT + LOOP =======================
$("nm").value=NAME==="Raptor"?"":NAME;
$("bE").onclick=()=>{S.mode="easy";$("bE").className="sel";$("bH").className=""};$("bH").onclick=()=>{S.mode="hard";$("bH").className="sel";$("bE").className=""};
$("go").onclick=async()=>{NAME=$("nm").value.trim()||"Raptor";try{localStorage.setItem("dz_name",NAME)}catch(e){}
  try{await A.init();}catch(e){console.warn(e)}$("title").style.display="none";newGame()};
$("go").disabled=false;$("go").textContent="▶ START";
placeInBay();
globalThis.__g={S,sim,body,En,W,PA,PB,FB,PL,p,v,world,newGame,respawn,terrain,Z,keys,A,FX,cam,inp};
let last=null;
function frame(now){requestAnimationFrame(frame);if(last===null)last=now;const rdt=Math.min(.05,(now-last)/1000);last=now;
  if(S.phase!=="TITLE"){update(rdt*S.ts,rdt);FX.u.fade=Math.max(0,FX.u.fade-rdt*.5)}
  else{S.t+=rdt;FX.update(rdt)}
  const dtc=S.phase==="TITLE"?rdt:rdt;updateCam(dtc);
  if(S.phase!=="TITLE"){radar();hud(rdt)}
  const hs=PL.speed;FX.u.blur=lerp(FX.u.blur,(playing()&&S.camMode!==2?clamp((hs-24)/36,0,1):0)*.8,Math.min(1,rdt*4));FX.u.flash=Math.max(0,FX.u.flash-rdt*1.6);
  FX.u.ca=.0005+Math.min(hs,60)*.00001+S.shake*.001;FX.render(rdt)}
requestAnimationFrame(frame);
