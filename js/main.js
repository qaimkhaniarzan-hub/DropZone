import {Z,PADH,terrain,roadX,surface,clamp,lerp,rnd,sm,angLerp,$} from "./core.js";
import {VehicleSim} from "./vehicle.js";
import {buildWorld} from "./world.js";
import {initFX} from "./fx.js";
import {createAudio} from "./audio.js";
import {createEnemies} from "./enemies.js";
import {createHeist} from "./heist.js";import {createTrain} from "./train.js";
import {HUD} from "./hud.js";
import {rigVehicle,makeLoader,tryLoad} from "./models.js";
import {createEditor} from "./editor.js";
import {playBriefing} from "./briefing.js?v=20261204c";
import {loadCanyon} from "./canyon.js";
const BUILD="2026-12-04 intro-flow+quality+hud";
function banner(t){const d=document.createElement("pre");d.style.cssText="position:fixed;left:0;right:0;top:0;z-index:99;background:#400;color:#fff;padding:12px;margin:0;white-space:pre-wrap;font:13px monospace";d.textContent=t;document.body.appendChild(d)}
addEventListener("error",e=>banner("Script error: "+e.message+" ("+(e.filename||"").split("/").pop()+":"+e.lineno+")"));addEventListener("unhandledrejection",e=>banner("Error: "+(e.reason&&e.reason.stack||e.reason)));
document.title="DROP ZONE – "+BUILD;
const status=t=>{window.__dzProg=Date.now();try{console.info("[dropzone] "+t)}catch(e){}};
let FATALED=false;function FATAL(e){try{const s=(e&&e.stack)||(e&&e.message)||String(e);console.error("DZ FATAL:",e);if(FATALED)return;FATALED=true;const d=document.createElement("div");d.id="fatal";d.style.cssText="position:fixed;left:8px;bottom:8px;right:8px;max-height:46vh;overflow:auto;z-index:99999;background:rgba(40,2,0,.94);color:#ffc0b0;border:2px solid #ff5a3a;padding:10px 12px;font:12px/1.4 ui-monospace,Consolas,monospace;white-space:pre-wrap;border-radius:6px";d.textContent="DROP ZONE ERROR (send me this text)\n"+String(s).slice(0,1800);document.body.appendChild(d)}catch(_){}}globalThis.__dzFatal=FATAL;
addEventListener("error",ev=>FATAL(ev.error||ev.message||ev));
addEventListener("unhandledrejection",ev=>FATAL(ev.reason||"promise rejected"));
let THREE,GLTFLoader,Sky,RAPIER,cloneModel;
try{THREE=await import("three");({GLTFLoader}=await import("three/addons/loaders/GLTFLoader.js"));({Sky}=await import("three/addons/objects/Sky.js"));({clone:cloneModel}=await import("three/addons/utils/SkeletonUtils.js"));RAPIER=(await import("rapier")).default;await RAPIER.init(new URL("./vendor/rapier/rapier_wasm3d_bg.wasm",location.href))}
catch(e){banner("Could not load local game libraries:\n"+e);throw e}
const HEADLESS=!!globalThis.__HEADLESS,FIX=1/120,V3=THREE.Vector3;
const MESH_ONLY=location.search.includes("noshaders")||location.search.includes("meshes");
if(MESH_ONLY)document.body.classList.add("mesh-only");
const meshMatCache=new Map();
function applyMeshOnly(){if(!MESH_ONLY)return;
  scene.traverse(o=>{
    if(o.isPoints||o.isLine||o.isSprite){o.visible=false;return}
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=false;
    const src=Array.isArray(o.material)?o.material:[o.material];
    const out=src.map(m=>{
      if(!m)return new THREE.MeshBasicMaterial({color:0x8a8a8a});
      if(m.isMeshBasicMaterial)return m;
      if(meshMatCache.has(m.uuid))return meshMatCache.get(m.uuid);
      const color=m.color?m.color.clone():new THREE.Color(0x8a8a8a);
      const b=new THREE.MeshBasicMaterial({color,map:m.map||null,side:m.side,transparent:false,opacity:1,depthWrite:true,fog:true});
      b.vertexColors=!!o.geometry?.attributes?.color;
      b.name="MESH_ONLY_"+m.name;meshMatCache.set(m.uuid,b);return b;
    });
    o.material=Array.isArray(o.material)?out:out[0];
  });
  sky.visible=false;scene.background=new THREE.Color(0x7d8b99);scene.fog=new THREE.Fog(0x7d8b99,900,3800);
  renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=false;
  try{FX.dust.pts.visible=false;FX.fire.pts.visible=false;FX.locked=true;FX.tier=0;FX.applyTier?.(0)}catch(e){}
}
const CFG={flip:true,mass:1200};
let NAME="Raptor";try{NAME=localStorage.getItem("dz_name")||NAME}catch(e){}
const renderer=new THREE.WebGLRenderer({canvas:$("gl"),antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.0));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const SOFT=(()=>{try{const gl=renderer.getContext(),ex=gl.getExtension("WEBGL_debug_renderer_info"),n=ex?String(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)):"";return /swiftshader|llvmpipe|software|basic render|microsoft basic/i.test(n)}catch(e){return false}})();
if(SOFT){renderer.shadowMap.enabled=false;renderer.setPixelRatio(Math.min(devicePixelRatio,.6))}
renderer.domElement.addEventListener("webglcontextlost",e=>{e.preventDefault();FATAL("WebGL context lost \u2014 the GPU driver reset. Close other GPU-heavy tabs/apps and press F5.")});
renderer.toneMapping=THREE.ACESFilmicToneMapping;const EXPO=.58;renderer.toneMappingExposure=EXPO;
const vig=document.createElement("div");vig.id="vig";vig.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at 50% 44%,rgba(0,0,0,0) 40%,rgba(46,22,8,.14) 70%,rgba(10,5,2,.5) 100%)";document.body.appendChild(vig);
const grade=document.createElement("div");grade.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:3;mix-blend-mode:overlay;background:linear-gradient(180deg,rgba(255,176,92,.16) 0%,rgba(255,150,80,.05) 32%,rgba(0,0,0,0) 52%,rgba(38,86,180,.10) 100%)";document.body.appendChild(grade);

const scene=new THREE.Scene(),FOGC=0xe7a77a;scene.fog=new THREE.FogExp2(FOGC,.00036);scene.background=new THREE.Color(FOGC);
const cam=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.1,5000);
addEventListener("resize",()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
const sky=new Sky();sky.scale.setScalar(4500);scene.add(sky);{const u=sky.material.uniforms;u.turbidity.value=8;u.rayleigh.value=1.2;u.mieCoefficient.value=.003;u.mieDirectionalG.value=.8}
const sunDir=new V3().setFromSphericalCoords(1,Math.PI/2-.5,.7);sky.material.uniforms.sunPosition.value.copy(sunDir);
const hemi=new THREE.HemisphereLight(0x9fb6ff,0x9a6440,.68),sun=new THREE.DirectionalLight(0xffc98a,2.55);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:500});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
scene.add(hemi,sun,sun.target);
if(!HEADLESS){try{const {RGBELoader}=await import("three/addons/loaders/RGBELoader.js");new RGBELoader().load("assets/hdr/desert_sunset.hdr",h=>{h.mapping=THREE.EquirectangularReflectionMapping;scene.background=h;scene.environment=h;scene.environmentIntensity=.62;scene.backgroundIntensity=.66;sky.visible=false},undefined,e=>console.warn("hdr:",e))}catch(e){console.warn("env map:",e)}}
const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=FIX;try{world.integrationParameters.numSolverIterations=8}catch(e){}
const ctx={THREE,RAPIER,world,scene,renderer,cam,headless:HEADLESS,sunLight:sun,sunDir};
const A=createAudio({status});ctx.A=A;
const FX=await initFX(ctx);ctx.FX=FX;
if(SOFT||location.search.includes("nofx")){FX.locked=true;FX.applyTier(0)}
const Q_NAMES=["lowest","low","normal","high","max"],Q_LABEL=["LOWEST","LOW","NORMAL","HIGH","MAX"];
let qualityName=(()=>{try{const s=localStorage.getItem("dz_quality");return Q_NAMES.includes(s)?s:"normal"}catch(e){return "normal"}})();
function applyQuality(name,save=true){
  const i=Math.max(0,Q_NAMES.indexOf(name));qualityName=Q_NAMES[i]||"normal";
  if(save){try{localStorage.setItem("dz_quality",qualityName)}catch(e){}}
  document.querySelectorAll("[data-q]").forEach(b=>b.classList.toggle("sel",b.dataset.q===qualityName));
  const hints={lowest:"No post-processing. Lowest resolution. Best for old laptops.",low:"Light post grade, no shadows. A quick desert run.",normal:"Full colour grade, soft shadows and native resolution.",high:"Bloom, 3K shadows and a richer cinematic grade.",max:"Heat-haze shaders, halation, 4K shadows, GTAO, full bloom and supersampling."};
  const hint=$("qualityHint");if(hint)hint.textContent=hints[qualityName];
  if(FX&&FX.setQuality)FX.setQuality(i);
  if(globalThis.__g&&globalThis.__g.FX)globalThis.__g.FX.qualityName=qualityName;
}
applyQuality(qualityName,false);
document.querySelectorAll("[data-q]").forEach(b=>b.addEventListener("click",()=>applyQuality(b.dataset.q)));
let STATS=location.search.includes("stats"),revealPending=false;if(STATS)document.body.classList.add("stats");
addEventListener("keydown",e=>{if(e.code==="F3"){STATS=!STATS;document.body.classList.toggle("stats",STATS);renderer.info.autoReset=!STATS}});
const ST={a:0,n:0,t:0};renderer.info.autoReset=!STATS;
const W=buildWorld(ctx);ctx.W=W;ctx.cloneModel=cloneModel;const H=createHeist(ctx,W),T=createTrain(ctx,W);
const {B:BH,F}=W;const PA=W.makePlane(0,PADH+3.6,40),PB=W.makePlane(0,-800,0);PA.name="Extraction C-17";PB.name="Finale extraction plane";PA.userData.editorExclude=PB.userData.editorExclude=true;PB.visible=false;
new GLTFLoader().load("assets/models/plane_runtime.glb",gl=>{window.PLANE=gl.scene});
new GLTFLoader().load("assets/models/train_crate.glb",gl=>{for(const d of[[19,Z.fac-44,.45],[-21,Z.fac-56,-.7]]){const o=gl.scene.clone(true);o.name="Vault crate prop";o.position.set(d[0],BH,d[1]);o.rotation.y=d[2];o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});scene.add(o)}});const padY=PA.position.y,PA_V=3.5,PAD0=terrain(0,40);
function toast(t){const d=document.createElement("div");d.style.cssText="position:fixed;left:50%;bottom:60px;transform:translateX(-50%);z-index:50;background:#3a2600e8;border:2px solid #ffd27a;color:#fff;padding:10px 16px;max-width:80vw;font:14px/1.45 'Segoe UI',Arial,sans-serif;white-space:pre-wrap;pointer-events:none;transition:opacity 1s";d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.style.opacity=0,14000);setTimeout(()=>d.remove(),15500)}
const loader=await makeLoader(THREE,GLTFLoader);
loadCanyon(ctx,loader).then(g=>{if(g){status("Ravine canyon loaded");if(MESH_ONLY)applyMeshOnly()}}).catch(e=>console.warn("canyon:",e));
async function loadBuggy(){
  const vis=new THREE.Group();let r=null;
  try{
    const res=await tryLoad(loader,["./assets/models/player/buggy.glb","./buggy.glb","./assets/buggy.glb","./models/buggy.glb"]);
    if(!res.gltf)throw new Error("could not load buggy.glb. Put it in assets/models/player/\n"+res.tried.join("\n"));
    status("buggy: loaded "+res.url);
    r=rigVehicle(THREE,res.gltf.scene,{flip:CFG.flip,targetLen:4.75,notify:status});
    if(!r.rigged){const why="buggy.glb loaded, but 4 separate wheel objects were not found, so it is used as a rigid body.\nNode names found: "+r.names.slice(0,30).join(", ")+"\nName the wheel nodes wheel_FL, wheel_FR, wheel_RL, wheel_RR.";status(why);toast(why)}
  }catch(e){
    const why="buggy.glb problem: "+(e.message||e)+"\n-> using the built-in placeholder buggy.";status(why);toast(why);console.warn(why);
    const R=.46,H0=R+.2,model=new THREE.Group(),wheels=[],mt=c=>new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.4});
    const bx=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt(c));m.position.set(x,y,z);m.castShadow=true;model.add(m)};
    bx(1.9,.5,4,0xc0392b,0,.75,0);bx(1.5,.3,1.4,0x222222,0,1.05,.3);
    for(const x of[-.8,.8]){bx(.08,1,.08,0x222222,x,1.3,-.5);bx(.08,1,.08,0x222222,x,1.3,.9);bx(.08,.08,1.6,0x222222,x,1.8,.2)}
    for(const[sx,sz,f]of[[-1.15,-1.4,1],[1.15,-1.4,1],[-1.15,1.4,0],[1.15,1.4,0]]){
      const pv=new THREE.Group(),w=new THREE.Mesh(new THREE.CylinderGeometry(R,R,.45,18),mt(0x151515));w.rotation.z=Math.PI/2;w.castShadow=true;pv.add(w);pv.position.set(sx,R,sz);model.add(pv);
      wheels.push({pv,front:!!f,y0:R,p0:pv.position.clone(),pos:new V3(sx,R,sz),axle:new V3(1,0,0),up:new V3(0,1,0),q0:new THREE.Quaternion()})}
    r={model,wheels,H0,turret:null,muzzles:[],dims:{R,H0,half:{x:.95,y:.35,z:2},colY:.95-H0,wheels:wheels.map(w=>({x:w.pos.x,y:w.pos.y-H0,z:w.pos.z,front:w.front})),len:4.4}}}
  const model=r.model;model.position.y+=-r.H0;vis.add(model);
  vis.userData={wheels:r.wheels,dims:r.dims,sc:model.scale.y||1,turret:r.turret,muzzles:r.muzzles};scene.add(vis);return vis}
const car=await loadBuggy();car.name="Player buggy";
let TUR=null,MUZ=[];
try{
  const gunAsset=await tryLoad(loader,["./assets/models/player/minigun_turret.glb"]);
  if(gunAsset.gltf){
    const gun=cloneModel(gunAsset.gltf.scene);gun.name="Player minigun turret";gun.rotation.set(0,Math.PI,0);gun.scale.setScalar(.58);
    const stray=gun.getObjectByName("Icosphere");if(stray)stray.visible=false;
    // The supplied turret is authored around its own centre. Seat its base on the
    // rear rack instead of leaving the old pivot hanging above the cage.
    const pivot=new THREE.Group();pivot.name="Minigun traverse";pivot.position.set(0,1.0,.12);car.add(pivot);pivot.add(gun);TUR=pivot;
    for(const side of[-1,1]){const muzzle=new THREE.Object3D();muzzle.name=`Minigun muzzle ${side}`;muzzle.position.set(side*.06,.82,-.56);pivot.add(muzzle);MUZ.push(muzzle)}
    gun.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});status("player minigun turret mounted")
  }
}catch(e){console.warn("Player minigun turret:",e)}
const DM=car.userData.dims,CW=car.userData.wheels,CSC=car.userData.sc;
const BAY_FLOOR_Y=W.PLANE_FLOOR_Y??0;
const BAY_RIDE_Y=BAY_FLOOR_Y+DM.H0+.05;
const PA_CAR_Y=padY+BAY_RIDE_Y;
const SIMOPTS={mass:CFG.mass,half:DM.half,colY:DM.colY,wheels:DM.wheels,R:DM.R,pos:{x:0,y:PA_CAR_Y,z:48},yaw:0,
  arbF:6500*CFG.mass/1100,arbR:4000*CFG.mass/1100,brakeT:2200*CFG.mass/1100,surface,abs:true,
  mu:.92,rearGrip:1.13,driveF:.15,Tpeak:280,pB:7.5,pC:1.55,pE:.5,steerMax:.5,steerRate:3.2,steerV:19,assist:2.1,tc:1,antiFlip:1.2,clA:.9};const sim=new VehicleSim(RAPIER,world,SIMOPTS);
const body=sim.body,En=createEnemies(ctx);ctx.playerBody=body;En.X=H.targets;
const CAL=(()=>{
  const out={ts:[0],ds:[0],vs:[0],vTop:0};
  try{
    const w2=new RAPIER.World({x:0,y:-9.81,z:0});
    w2.createCollider(RAPIER.ColliderDesc.cuboid(4000,1,4000).setTranslation(0,-1,0).setFriction(1));
    const s2=new VehicleSim(RAPIER,w2,{...SIMOPTS,pos:{x:0,y:DM.H0+.5,z:0},yaw:0,surface:()=>({mu:.92,crr:.035})}),h=1/120,i0={thr:1,brk:0,steer:0,hand:0,fire:0};
    for(let i=0;i<3600;i++){
      s2.step(h,i0);w2.timestep=h;w2.step();
      if(i%12===11){const tr=s2.body.translation(),l=s2.body.linvel();out.ts.push((i+1)*h);out.ds.push(-tr.z);out.vs.push(Math.hypot(l.x,l.z))}}
    out.vTop=Math.max(...out.vs)}
  catch(e){out.vTop=0}
  if(!(out.vTop>12)){out.ts=[];out.ds=[];out.vs=[];for(let t=0;t<=30;t+=.1){out.ts.push(t);out.ds.push(42*(t-6*(1-Math.exp(-t/6))));out.vs.push(42*(1-Math.exp(-t/6)))}out.vTop=42}
  return out})();
T.vt=CAL.vTop*.8;
await Promise.all([["rammer","enemies/rammer"],["buggy","enemies/buggy"],["technical","enemies/technical"],["tank","enemies/tank"],["truck","enemies/truck"],["sentry","turret_sentry"]].map(async([k,f])=>{
  const r=await tryLoad(loader,[`./assets/models/${f}/model.glb`]);if(r.gltf){En.models[k]=r.gltf.scene;status(`enemy model loaded: ${k}`)}}));
const S={phase:"TITLE",mode:"easy",t:0,phaseT:0,hp:100,ts:1,cp:null,timer:0,timerOn:false,q:[],qt:0,cb:null,subOn:false,shake:0,lastHit:-9,rampOpen:false,spawnT:0,fin:false,finT:0,failT:0,
  camYaw:0,camMode:0,obj:null,time:0,glued:false,gx:0,gy:0,gz:0,gvz:0,gq:null,closing:false,stopT:0,inBay:0,paFly:false,paT:0,flipT:0,prevH:0,prevVy:0,slow:0,line:0,exit:0,blendK:1,coll:-1,fires:[],rearOpen:false,intro:0,kills:0,alert:0,heat:0,over:false,fireT:0,gunSide:1,dashCd:0,iUntil:0,lives:3,paused:false,objKey:"",objDetail:"",codes:false,paHover:false,paHT:0,paGlued:false,crashT:0};
const p=new V3(),v=new V3(),PL={x:0,y:0,z:0,vx:0,vz:0,speed:0,yaw:0,alive:true,mass:CFG.mass};
const keys={};
let CTRL={mode:null};try{CTRL.mode=localStorage.getItem("dz_control")||null}catch(e){}
addEventListener("keydown",e=>{if(e.target.id==="nm")return;if(globalThis.__dzEditorActive&&e.code!=="F2"&&e.code!=="Escape")return;if(globalThis.__dzEditorActive&&e.code==="Escape")return;if(e.code==="Escape"||e.code==="KeyP"){if(!e.repeat)togglePause();return}if(S.paused)return;keys[e.code]=true;if(e.code==="Space"){e.preventDefault();space()}if(e.code==="KeyR")restartKey();if(e.code==="KeyM")A.mute();if(e.code==="KeyC")S.camMode=(S.camMode+1)%3;if(!e.repeat){if(e.code==="KeyQ")dodge(1);if(e.code==="KeyE")dodge(-1)}});addEventListener("keyup",e=>keys[e.code]=false);
const uiOpen=()=>!!(document.querySelector(".flow:not(.hide)")||S.paused);
const canDrive=()=>playing()||S.phase==="READY";
function lockMouse(){if(CTRL.mode!=="mouse"||!canDrive()||uiOpen())return;try{if(document.pointerLockElement!==renderer.domElement){const p=renderer.domElement.requestPointerLock?.();if(p&&p.catch)p.catch(()=>{})}}catch(e){}}
addEventListener("mousedown",e=>{if(globalThis.__dzEditorActive)return;if(e.target.closest&&e.target.closest(".flow,#pause"))return;if(e.button===0)keys.Mouse0=true;if(e.button===2)keys.Mouse2=true;if(CTRL.mode==="mouse"&&canDrive())lockMouse()});
addEventListener("mouseup",e=>{if(e.button===0)keys.Mouse0=false;if(e.button===2)keys.Mouse2=false});
addEventListener("contextmenu",e=>{if(CTRL.mode==="mouse"&&canDrive()&&!e.target.closest(".flow,#pause"))e.preventDefault()});
let mouseSteer=0,mouseLast=null;
addEventListener("mousemove",e=>{if(CTRL.mode!=="mouse"||!canDrive()||uiOpen())return;
  if(document.pointerLockElement===renderer.domElement)mouseSteer=clamp(mouseSteer+e.movementX*.009,-1,1);
  else mouseSteer=clamp((e.clientX/innerWidth-.5)*2.2,-1,1)});
addEventListener("blur",()=>{for(const k in keys)keys[k]=false;mouseSteer=0});
document.addEventListener("pointerlockchange",()=>{if(document.pointerLockElement!==renderer.domElement)mouseSteer=0});
const inp={thr:0,brk:0,steer:0,hand:0,fire:0};
ctx.say=t=>say([[t,3.4]],null,true);ctx.shake=k=>{S.shake=Math.max(S.shake,k)};ctx.hurt=n=>hurt(n);
ctx.onKill=e=>{S.kills++};
const playing=()=>S.phase==="DRIVE"||S.phase==="INFIL"||S.phase==="ESCAPE";
function msg(t,sub,cls,ms=2500){const m=$("msg");m.className="on "+cls;m.innerHTML=t+(sub?`<small>${sub}</small>`:"");clearTimeout(msg.t);if(ms)msg.t=setTimeout(()=>m.className="",ms)}
function prompt_(t){const e=$("prompt");e.style.display=t?"block":"none";if(t)e.textContent=t}
function lower(t,sub){const e=$("lower");e.innerHTML=`<b>${t}</b><span>${sub||""}</span>`;e.className="on";clearTimeout(lower.t);lower.t=setTimeout(()=>e.className="",4200)}
function say(lines,cb,queue){if(queue&&S.q.length){S.q.push(...lines);return}S.q=lines.slice();S.qt=0;S.cb=cb||null}
function dialogue(dt){S.qt-=dt;if(S.qt>0)return;
  if(S.q.length){const[t,d,fn]=S.q.shift();$("sub").textContent=t;S.qt=d;S.subOn=true;A.radio();fn&&fn()}
  else{if(S.subOn){$("sub").textContent="";S.subOn=false}if(S.cb){const c=S.cb;S.cb=null;c()}}}
function setObj(x,z,text){S.obj=x===null?null:{x,z,text};$("objt").textContent=text||""}
function togglePause(){if(S.phase==="TITLE")return;S.paused=!S.paused;document.body.classList.toggle("paused",S.paused);A.pause(S.paused);for(const k in keys)keys[k]=false;
  if(S.paused){try{document.exitPointerLock?.()}catch(e){}syncPauseControls()}
  else if(CTRL.mode==="mouse")setTimeout(()=>{try{lockMouse()}catch(e){}},120)}
function checkpoint(label,phase){S.cp={x:p.x,z:p.z,yaw:PL.yaw,phase,timer:S.timer,label,heist:H.step};if(S.mode==="easy"){msg("CHECKPOINT",label,"good",1800);A.cp()}}
function hurt(n){if(!playing()||S.t<S.iUntil)return;S.hp-=n*(S.mode==="easy"?.7:1);S.lastHit=S.t;$("hit").style.opacity=1;S.shake=Math.max(S.shake,.25);if(S.hp<=0)fail("Your vehicle was destroyed.")}
const _gq=new THREE.Quaternion(),_cq=new THREE.Quaternion(),_id=new THREE.Quaternion(),_v=new V3(),_q=new THREE.Quaternion();
function syncPlane(P){
  if(!P.visible){P.pb.setNextKinematicTranslation({x:0,y:-800,z:0});P.rb.setNextKinematicTranslation({x:0,y:-800,z:0});return}
  P.updateMatrixWorld(true);P.pb.setNextKinematicTranslation(P.position);P.pb.setNextKinematicRotation(P.quaternion);
  P.ramp.getWorldPosition(_v);_q.setFromAxisAngle(new V3(1,0,0),P.ramp.rotation.x+1.5).premultiply(P.quaternion);P.rb.setNextKinematicTranslation(_v);P.rb.setNextKinematicRotation(_q)}
function glue(){const q=body.rotation();PB.updateMatrixWorld(true);PB.worldToLocal(_v.copy(p));S.gx=_v.x;S.gy=BAY_RIDE_Y;S.gz=_v.z;_cq.set(q.x,q.y,q.z,q.w);S.gq=PB.quaternion.clone().invert().multiply(_cq);
  FB.sp=FB.vp||PLANE_V;S.gvz=0;body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);S.glued=true}
function gluedStep(dt){S.gx+=(0-S.gx)*(1-Math.exp(-2.4*dt));S.gz+=(8-S.gz)*(1-Math.exp(-2.0*dt));S.gy+=(BAY_RIDE_Y-S.gy)*(1-Math.exp(-8*dt));S.gq.slerp(_id,1-Math.exp(-3*dt));
  PB.updateMatrixWorld(true);_v.set(S.gx,S.gy,S.gz).applyMatrix4(PB.matrixWorld);_gq.copy(PB.quaternion).multiply(S.gq);body.setNextKinematicTranslation(_v);body.setNextKinematicRotation(_gq)}
function unglue(){if(S.glued){body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);S.glued=false}}
function paStep(){PA.updateMatrixWorld(true);_v.set(0,BAY_RIDE_Y,8).applyMatrix4(PA.matrixWorld);body.setNextKinematicTranslation(_v);const q=PA.quaternion;body.setNextKinematicRotation({x:q.x,y:q.y,z:q.z,w:q.w})}
function paGlue(){body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);S.paGlued=true}
function paRelease(){if(S.paGlued){body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);body.setLinvel({x:0,y:0,z:-PA_V},true);S.paGlued=false}}
const G=9.81,FB={x:0,y:0,z:0,roll:0,pitch:0,yaw:0,t:0,ramp:-1.5,free:false,fly:0,sp:undefined,mode:"cruise",catchT:0};
const tipOff=pt=>-1.9*Math.cos(pt)-37*Math.sin(pt);
const PZT=Z.cliff-41,PLANE_CRUISE=30,CATCH_SPEED=34;
// A C-17 ramp swings 90 degrees from its stowed vertical pose to the open lip.
const RAMP_CLOSED=-1.5,RAMP_OPEN_90=RAMP_CLOSED+Math.PI/2;
let PLANE_V=42;
function followPlane(c,cv,dt){FB.t+=dt;const win=S.phase==="WIN";
  if(FB.free){FB.fly+=3*dt;FB.y+=FB.fly*dt;FB.z-=FB.fly*3*dt;FB.ramp=lerp(FB.ramp,RAMP_CLOSED,1-Math.exp(-1.2*dt));FB.yaw=lerp(FB.yaw||0,0,1-Math.exp(-dt));return}
  if(win){if(FB.sp===undefined)FB.sp=FB.vp||PLANE_V;FB.sp=Math.max(0,FB.sp-8*dt);FB.z-=FB.sp*dt;FB.yaw=lerp(FB.yaw||0,0,1-Math.exp(-.8*dt));if(FB.sp<.5){FB.pitch=lerp(FB.pitch,0,1-Math.exp(-.4*dt));FB.roll=lerp(FB.roll,0,1-Math.exp(-.4*dt))}FB.ramp=lerp(FB.ramp,S.closing?RAMP_CLOSED:RAMP_OPEN_90,1-Math.exp(-1.2*dt));return}
  // The C-17 does not hover, park or steer toward the player. It flies a fixed
  // extraction line at cruise speed; the player has to stay flat out to catch it.
  const dz=FB.z-PZT,ground=Math.max(terrain(FB.x,FB.z),8);
  const want=PLANE_CRUISE;
  FB.vp+=(want-(FB.vp||want))*Math.min(1,dt*1.3);
  // fixed line: no lateral follow, no last-second parking
  FB.x+=clamp((0-FB.x)*1.4,-3,3)*dt;
  FB.yaw=lerp(FB.yaw||0,Math.sin(FB.t*.22)*.012,1-Math.exp(-1.4*dt));
  // profile: high ridge crossing -> nose-down descent -> low run over the ravine
  const descent=sm(560,190,dz),noseDown=sm(560,430,dz)*(1-sm(260,120,dz));
  const pitchT=-.22*noseDown-.05*sm(420,80,dz)+Math.sin(FB.t*.4)*.012*(1-descent);
  FB.pitch=lerp(FB.pitch,pitchT,1-Math.exp(-2.2*dt));
  FB.roll=lerp(FB.roll,Math.sin(FB.t*.5)*.05*(1-descent),1-Math.exp(-3*dt));
  const bayY=11-tipOff(FB.pitch);
  const lowY=Math.max(bayY,ground+11*sm(0,110,dz));
  const targetY=lerp(ground+40,lowY,descent)+Math.sin(FB.t*.55)*1.4*(1-descent);
  FB.z-=FB.vp*dt;FB.y+=clamp((targetY-FB.y)*(1.6+2.2*descent),-28,20)*dt;
  FB.ramp=lerp(FB.ramp,dz<520?RAMP_OPEN_90:RAMP_CLOSED,1-Math.exp(-1.4*dt));
  FB.mode=descent<.35?"high_cruise":descent<.9?"descending":dz>0?"low_cruise":"catching"}
function spawnPlane(){PB.visible=true;FB.free=false;FB.fly=0;FB.t=0;FB.ramp=RAMP_CLOSED;FB.roll=0;FB.pitch=0;FB.yaw=0;FB.sp=undefined;FB.mode="high_cruise";FB.catchT=0;
  const bt=body.translation();
  PLANE_V=Math.max(38,CAL.vTop*.95);
  // Put her ahead, descending toward the rim. She never circles back, waits or
  // slides across to the player's line: keep the throttle pinned or lose her.
  FB.z=bt.z-100;FB.x=0;FB.vp=PLANE_CRUISE;FB.y=Math.max(terrain(FB.x,FB.z),8)+38;
  A.flyby();S.shake=.6;FX.u.flash=.25}
const core=new THREE.Mesh(new THREE.OctahedronGeometry(1.5),new THREE.MeshStandardMaterial({color:0x55ddff,emissive:0x22aaff,emissiveIntensity:3}));core.position.set(12,BH+3.5,F-30);scene.add(core);
const coreRing=new THREE.Mesh(new THREE.TorusGeometry(2.4,.06,8,40),new THREE.MeshBasicMaterial({color:0x88eeff}));coreRing.position.copy(core.position);scene.add(coreRing);
const COLL=[[.1,0,F-30,16],[.9,-62,F+30,11],[1.6,-62,F-46,14],[2.4,62,F-40,10],[3.3,0,F-12,12],[4.6,-84,F+84,9],[6,84,F-84,9],[8,50,F+32,10],[10,-30,F-5,12]];let collIdx=0;
function setAlarm(on){A.alarm(on);for(const l of W.lamps){const m=l.material;if(!m)continue;m.color?.setHex(on?0xff2a10:0xfff0c0);m.emissive?.setHex(on?0xff2a10:0xfff0c0)}W.coreLight?.color?.setHex(on?0xff3a1a:0x55ccff)}
function rearCol(on){if(on&&!W.doors.rearCol){W.doors.rearCol=world.createCollider(RAPIER.ColliderDesc.cuboid(15,W.doors.rear.userData.h/2,.8).setTranslation(W.doors.rear.position.x,W.doors.rear.userData.baseY,W.doors.rear.position.z))}
  else if(!on&&W.doors.rearCol){world.removeCollider(W.doors.rearCol,true);W.doors.rearCol=null}}
function collapseEvents(dt){if(S.coll<0)return;S.coll+=dt;
  while(collIdx<COLL.length&&S.coll>=COLL[collIdx][0]){const[,x,z,s]=COLL[collIdx++];const y=BH+4;FX.explode(x,y,z,s);A.boom(s>11?1.5:1);S.shake=Math.max(S.shake,.9);FX.u.flash=Math.max(FX.u.flash,.25);S.fires.push([x,z]);
    const d=Math.hypot(p.x-x,p.z-z);if(playing()&&d<48){const k=1-d/48,dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)||1;body.applyImpulse({x:dx/l*CFG.mass*3.5*k,y:CFG.mass*2*k,z:dz/l*CFG.mass*3.5*k},true);if(d<14)hurt(20*(1-d/14))}}
  for(const[x,z]of S.fires){if(Math.random()<dt*9)FX.flame(x+rnd(-5,5),BH+rnd(0,4),z+rnd(-5,5),2.4);if(Math.random()<dt*6)FX.smoke(x+rnd(-5,5),BH+4,z+rnd(-5,5),4)}}
function openRear(){if(S.rearOpen)return;S.rearOpen=true;rearCol(false);A.door()}
function placeInBay(){sim.setPose(0,PA.position.y+PA_CAR_Y-padY,PA.position.z+8,0)}
function syncCar(){const t=body.translation(),q=body.rotation();p.set(t.x,t.y,t.z);car.position.set(t.x,t.y,t.z);car.quaternion.set(q.x,q.y,q.z,q.w)}
function newGame(){En.clearAll();En.resetScript();unglue();paRelease();collIdx=0;S.lives=S.mode==="hard"?1:3;H.setStep(0);S.objKey="";S.objDetail="";
  Object.assign(S,{phase:"INTRO",phaseT:0,hp:100,ts:1,cp:null,timer:0,timerOn:false,fin:false,finT:0,failT:0,rampOpen:false,time:0,closing:false,stopT:0,inBay:0,paFly:false,paT:0,flipT:0,slow:0,line:0,lineT:0,exit:0,blendK:1,coll:-1,fires:[],rearOpen:false,kills:0,spawnT:0,coreT:0,codes:false,paHover:true,paHT:0,heat:0,over:false,dashCd:0,iUntil:0,crashT:0});
  PA.visible=true;PA.position.set(0,padY,40);PA.rotation.set(0,0,0);PA.ramp.rotation.x=RAMP_CLOSED;PB.visible=false;FB.free=false;core.visible=coreRing.visible=true;rearCol(true);W.doors.rear.position.y=W.doors.rear.userData.baseY;setAlarm(false);
  placeInBay();paGlue();T.reset();setObj(null);$("msg").className="";$("brief").style.opacity=0;prompt_("");$("sub").textContent="";S.q=[];S.cb=null;S.subOn=false;FX.u.fade=1;A.setMood("intro");
  msg("DROP ZONE",S.mode==="hard"?"HARD MODE – no checkpoints":"Bounce Back","good",5200)}
function openDoor(){if(S.rampOpen)return;S.rampOpen=true;A.door()}
function toReady(){S.phase="READY";$("brief").style.opacity=0;$("sub").textContent="";S.q=[];S.subOn=false;S.cb=null;openDoor()}
function space(){if(S.phase==="INTRO"||S.phase==="BRIEF"){toReady();S.line=4}}
function startDrive(){sim.d.rev=3.1;S.phase="DRIVE";S.hp=100;prompt_("");S.blendK=0;setObj(0,Z.fac+95,"Reach the Meridian facility");checkpoint("Landing zone","DRIVE");S.time=0;S.paFly=true;S.paT=0;S.paHover=false;A.setMood("drive");
  lower("OPERATION DROP ZONE","Meridian facility · 1.5 km north");say([[`HANDLER: Clean exit. Head north on the road, ${NAME}.`,3.4]])}
function fail(why){if(S.phase==="FAIL"||S.phase==="WIN")return;S.phase="FAIL";S.failT=0;S.slow=0;S.lives=Math.max(0,S.lives-1);msg("MISSION FAILED",why+(S.lives>0?` · ${S.lives} ${S.lives===1?"life":"lives"} left`:" · out of lives"),"bad",0)}
function respawn(){En.clearAll();const c=S.cp;if(S.codes)T.hide();else T.reset();S.hp=100;S.fin=false;S.slow=0;S.timer=c.timer;S.lastHit=S.t;S.phase=c.phase;S.flipT=0;S.inBay=0;unglue();H.setStep(c.phase==="ESCAPE"?4:c.phase==="INFIL"?(c.heist||0):0);
  sim.setPose(c.x,terrain(c.x,c.z)+1.3,c.z,c.yaw);PB.visible=false;FB.free=false;$("msg").className="";msg("CHECKPOINT",c.label,"good",1500);En.resetScript();En.skipScript(c.z);
  if(c.phase!=="DRIVE"&&c.z>F-300)En.sentries(true);if(c.phase==="ESCAPE"&&c.z<Z.cliff+430)spawnPlane();A.setMood(c.phase==="DRIVE"?"drive":c.phase==="INFIL"?"infil":"escape")}
function restartKey(){if(S.phase==="WIN"||(S.phase==="FAIL"&&S.mode==="hard"))newGame();else if(S.mode==="easy"&&S.cp&&(playing()||S.phase==="FAIL"))respawn()}
function win(){S.phase="WIN";S.finT=0;S.timerOn=false;A.setMood("final");setObj(null);S.slow=0;
  msg("MISSION COMPLETE",`${NAME} – time ${Math.floor(S.time/60)}:${String(Math.floor(S.time%60)).padStart(2,"0")} · ${S.kills} kills – press R to play again`,"good",0);
  say([[`HANDLER: You caught her. Barely. Welcome aboard, ${NAME}.`,5]])}
let acc=0;const park={thr:0,brk:0,steer:0,hand:1},coast={thr:0,brk:0,steer:0,hand:0};
let guardT=0;
function guardBodies(dt){guardT-=dt;if(guardT>0)return;guardT=.5;
  try{world.bodies.forEach(b=>{if(!b.isDynamic||!b.isDynamic())return;const t=b.translation(),l=b.linvel();
    if(Math.abs(t.x)>1e4||Math.abs(t.y)>1e4||Math.abs(t.z)>1e4||Math.abs(l.x)>300||Math.abs(l.y)>300||Math.abs(l.z)>300){
      if(b.handle===body.handle){const gx=clamp(t.x,-400,400),gz=clamp(t.z,-1800,200);sim.setPose(gx,terrain(gx,gz)+1.5,gz,PL.yaw)}
      else{b.setTranslation({x:0,y:-900,z:0},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);b.setRotation({x:0,y:0,z:0,w:1},true);
        for(const e of En.E)if(e.sim.body.handle===b.handle&&!e.dead)e.hp=0}}})}catch(e){}}
function postStep(dt){guardBodies(dt);const vv=body.linvel(),h=Math.hypot(vv.x,vv.z);
  if(!S.glued){const dv=Math.hypot(vv.x-S.pvx,vv.z-S.pvz);
    const slamming=T.armed&&!S.codes&&Math.abs(T.along)<18&&Math.abs(T.lat)<5;
    if(playing()&&dv>5.5&&S.crashT<=0&&!slamming){S.crashT=.4;hurt(Math.min(30,(dv-4)*2.6));A.hit();FX.explode(p.x,p.y,p.z,1.6)}
    if(S.pvy<-6&&sim.gnd>0&&vv.y>-4){A.land();S.shake=Math.max(S.shake,clamp((-S.pvy-6)/14,.15,.8));for(let i=0;i<4;i++)FX.dust.emit(p.x+rnd(-1,1),p.y-.5,p.z+rnd(-1,1),rnd(-4,4),rnd(1,3),rnd(-4,4),1,1,{r:.8,g:.68,b:.5,grow:2.5,alpha:.18});
      if(playing()&&S.pvy<-12)hurt(Math.min(30,(-S.pvy-12)*2.2))}}
  S.pvx=vv.x;S.pvz=vv.z;S.pvy=vv.y;
  const F2=sim.frame();S.flipT=(F2.u.y<.2&&h<4&&!S.glued)?S.flipT+dt:0;if(S.flipT>4){S.flipT=0;const t=body.translation();sim.setPose(t.x,t.y+1.5,t.z,PL.yaw)}}
function tickFix(h){
  if(S.paHover){S.paHT+=h;if(S.phase!=="READY"){PA.position.z-=PA_V*h;const ty=padY+terrain(0,PA.position.z)-PAD0;PA.position.y+=(ty-PA.position.y)*Math.min(1,h*2.5)}PA.rotation.set(Math.sin(S.paHT*.7)*.012,Math.sin(S.paHT*.43)*.035,Math.sin(S.paHT*.55)*.045)}
  if(S.paFly){S.paT+=h;PA.position.y+=S.paT*3*h;PA.position.z-=(PA_V+S.paT*12)*h;PA.rotation.x=lerp(PA.rotation.x,.12,h*.8);PA.rotation.z=lerp(PA.rotation.z,0,h);if(S.paT>14){PA.visible=false;S.paFly=false}}
  if(PB.visible){followPlane(body.translation(),body.linvel(),h);PB.position.set(FB.x,FB.y,FB.z);PB.rotation.set(FB.pitch,FB.yaw||0,FB.roll);PB.ramp.rotation.x=FB.ramp}
  T.step(h);syncPlane(PA);syncPlane(PB);
  if(S.glued)gluedStep(h);else if(S.paGlued)paStep();else sim.step(h,S.ctl);
  En.step(h,PL);world.timestep=h;world.step();postStep(h);En.post(h)}
S.pvx=S.pvz=S.pvy=0;S.ctl=park;
function stepPhysics(dt){acc+=dt;let n=0;while(acc>=FIX&&n<16){acc-=FIX;n++;tickFix(FIX)}if(n>=16)acc=0;
  const t=body.translation(),l=body.linvel(),q=body.rotation(),F2=sim.frame();
  p.set(t.x,t.y,t.z);v.set(l.x,l.y,l.z);PL.yaw=Math.atan2(-F2.f.x,-F2.f.z);PL.x=t.x;PL.y=t.y;PL.z=t.z;PL.vx=l.x;PL.vz=l.z;PL.speed=Math.hypot(l.x,l.z);PL.alive=playing()&&!S.glued;
if(T.crate&&T.crate.parent)T.crate.material.emissiveIntensity=1.6+.6*Math.sin(S.t*3.2);
if(globalThis.PLANE&&PA&&!W.planeSeated){W.planeSeated=1;const fit=P=>{const m=PLANE.clone(true);m.name="C-17 detailed model";m.rotation.y=0;m.scale.setScalar(W.PLANE_SCALE);m.position.set(0,W.PLANE_ROOT_Y,W.PLANE_ROOT_Z);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});P.traverse(o=>{if(o.isMesh)o.visible=false});P.add(m);return m.getObjectByName("ramp")};W.planeDoor=fit(PA);if(PB)W.pbDoor=fit(PB)}
if(W.planeDoor&&PA.ramp)W.planeDoor.rotation.x=PA.ramp.rotation.x+1.5;
if(W.pbDoor&&PB&&PB.ramp)W.pbDoor.rotation.x=PB.ramp.rotation.x+1.5;
if(playing()&&PL.speed>11&&sim.gnd>0&&Math.random()<dt*26)FX.dust.emit(p.x+Math.sin(PL.yaw)*2.2+rnd(-1.3,1.3),p.y-.25,p.z+Math.cos(PL.yaw)*2.2+rnd(-1.3,1.3),rnd(-1,1),rnd(.2,1.4),rnd(-1,1),.6,1.1,{r:.8,g:.7,b:.52,grow:2.2,alpha:.13});
  car.position.copy(p);car.quaternion.set(q.x,q.y,q.z,q.w);
  const inBay=S.glued||S.paGlued;
  for(let i=0;i<CW.length;i++){const w=CW[i];
    if(inBay){w.pv.quaternion.copy(w.q0);w.pv.position.copy(w.p0)}
    else{_gq.setFromAxisAngle(w.up,sim.steerAng[i]||0);_cq.setFromAxisAngle(w.axle,-sim.spinAngle[i]);w.pv.quaternion.copy(_gq).multiply(_cq);w.pv.position.y=w.y0+(sim.L0-sim.len[i])/CSC}}}
let steerS=0,padPrev=[false,false];
function dodge(dir){if(!playing()||S.glued||S.dashCd>0||sim.gnd<2)return;const F2=sim.frame(),m=CFG.mass;
  body.applyImpulse({x:F2.l.x*dir*m*9,y:m*1.1,z:F2.l.z*dir*m*9},true);S.iUntil=S.t+.55;S.dashCd=1.8;S.shake=Math.max(S.shake,.25);A.land();
  for(let i=0;i<6;i++)FX.dust.emit(p.x-F2.l.x*dir*1.2,p.y-.4,p.z-F2.l.z*dir*1.2,-F2.l.x*dir*rnd(2,5),rnd(.5,2),-F2.l.z*dir*rnd(2,5),.8,.7,{r:.8,g:.68,b:.5,grow:2,alpha:.2})}
const tq0=TUR?TUR.quaternion.clone():null,tqy=new THREE.Quaternion(),UPV=new V3(0,1,0);let turAng=0;
const AIMV=new THREE.Vector3(),AIMPL=new THREE.Plane(new THREE.Vector3(0,1,0),0),AIMRAY=new THREE.Raycaster(),AIMPT=new THREE.Vector3();
const AIMLN=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3()]),new THREE.LineBasicMaterial({color:0x77f0ff,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}));AIMLN.frustumCulled=false;AIMLN.visible=false;scene.add(AIMLN);
function aimTurret(dt){
  if(!TUR)return;
  const F2=sim.frame(),t=playing()?En.pickTarget(PL,F2.f,230,1.35):null;let want=0;
  if(t){const dx=t.x-p.x,dz=t.z-p.z;want=Math.atan2(dx*F2.l.x+dz*F2.l.z,dx*F2.f.x+dz*F2.f.z)}
  want=clamp(want,-2.55,2.55);
  if(t&&MUZ.length){car.updateMatrixWorld(true);MUZ[0].getWorldPosition(AIMV);AIMLN.geometry.setFromPoints([AIMV,new V3(t.x,t.y,t.z)]);AIMLN.visible=true;AIMLN.material.opacity=.07}else AIMLN.visible=false;
  turAng=angLerp(turAng,want,1-Math.exp(-9*dt));tqy.setFromAxisAngle(UPV,turAng);TUR.quaternion.copy(tq0).premultiply(tqy)}
function gun(dt,fire){S.fireT=Math.max(S.fireT-dt,-.07);S.heat=Math.max(0,S.heat-(fire&&!S.over?0:.5)*dt);if(S.over&&S.heat<.3)S.over=false;
  if(!fire||S.over||!playing()||S.glued)return;
  for(let n=0;n<2&&S.fireT<=0;n++){S.fireT+=1/15;S.heat+=.04;if(S.heat>=1){S.over=true;break}shoot()}}
function shoot(){const F2=sim.frame(),side=(S.gunSide*=-1),from=new V3(p.x+F2.f.x*2.1-F2.l.x*.5*side+F2.u.x*.75,p.y+F2.f.y*2.1-F2.l.y*.5*side+F2.u.y*.75,p.z+F2.f.z*2.1-F2.l.z*.5*side+F2.u.z*.75);
  if(MUZ.length){car.updateMatrixWorld(true);MUZ[side>0?0:MUZ.length-1].getWorldPosition(from)}
  const t=En.pickTarget(PL,F2.f,230,1.35);let dir;
  if(t){const tt=Math.hypot(t.x-from.x,t.z-from.z)/300;dir=new V3(t.x+t.vx*tt-from.x,t.y-from.y,t.z+t.vz*tt-from.z).normalize()}else dir=new V3(F2.f.x,F2.f.y+.01,F2.f.z).normalize();
  dir.x+=rnd(-.006,.006);dir.y+=rnd(-.006,.006);dir.z+=rnd(-.006,.006);dir.normalize();
  En.shoot(from,dir);S.shotN=(S.shotN||0)+1;S.shake=Math.max(S.shake,.045);if(S.shotN%2===0)A.shot(false);FX.fire.emit(from.x,from.y,from.z,0,0,0,.9,.06,{r:1,g:.9,b:.5,grow:1,drag:5,alpha:.9})}
function readInput(dt){
  const mouseDrive=CTRL.mode==="mouse";
  inp.thr=mouseDrive?((keys.Mouse0&&canDrive())?1:0):((keys.KeyW||keys.ArrowUp)?1:0);
  inp.brk=mouseDrive?((keys.Mouse2&&canDrive())?1:0):((keys.KeyS||keys.ArrowDown)?1:0);
  inp.hand=keys.Space&&canDrive()?1:0;
  inp.fire=mouseDrive?((keys.KeyF&&canDrive())?1:0):((keys.KeyF||keys.Mouse0)?1:0);
  if(mouseDrive)mouseSteer=clamp(mouseSteer*Math.exp(-dt*2.2),-1,1);
  let target=mouseDrive?(canDrive()?mouseSteer:0):(((keys.KeyA||keys.ArrowLeft)?1:0)-((keys.KeyD||keys.ArrowRight)?1:0)),analog=false;
  const pads=(typeof navigator!=="undefined"&&navigator.getGamepads)?[...navigator.getGamepads()].filter(g=>g&&g.connected&&g.mapping==="standard"):[],gp=pads[0];
  if(gp){const raw=gp.axes[0]||0,dz=.18,ax=Math.abs(raw)<dz?0:Math.sign(raw)*(Math.abs(raw)-dz)/(1-dz),th=gp.buttons[7]?gp.buttons[7].value:0,br=gp.buttons[6]?gp.buttons[6].value:0;
    if(ax){target=-ax;analog=true}if(th>.05)inp.thr=th;if(br>.05)inp.brk=br;if(gp.buttons[0]&&gp.buttons[0].pressed&&playing())inp.hand=1;if(gp.buttons[2]&&gp.buttons[2].pressed)inp.fire=1;
    const pl=!!(gp.buttons[4]&&gp.buttons[4].pressed),pr=!!(gp.buttons[5]&&gp.buttons[5].pressed);if(pl&&!padPrev[0])dodge(1);if(pr&&!padPrev[1])dodge(-1);padPrev=[pl,pr]}
  const rate=analog?12:(Math.abs(target)>Math.abs(steerS)?4:9);steerS+=clamp(target-steerS,-rate*dt,rate*dt);inp.steer=steerS}
function onHeist(e){
  if(e==="hackStart"){say([["HANDLER: Terminal's linking – hold position, company inbound!",3.2]],null,true);En.spawn("buggy",-26,F+130,0,"chase");En.spawn("buggy",26,F+142,0,"chase");return}
  if(e===1){msg("GATE OPEN","Generators destroyed","good",2000);checkpoint("Gate breached","INFIL");say([["HANDLER: Gate's open. Drive to the terminal in the yard and stay in the ring – I need a few seconds.",4.2]],null,true)}
  else if(e===2){msg("HANGAR UNLOCKED","Terminal hacked","good",2000);checkpoint("Hangar unlocked","INFIL");say([["HANDLER: Hangar shutter's up. The core is caged in a vault – shoot the red lock on its door.",4.2]],null,true)}
  else if(e===3){msg("VAULT OPEN","Take the core","good",2000);checkpoint("Vault open","INFIL");say([["HANDLER: Vault's open! Grab the core and get out the back – it'll blow fast!",3.6]],null,true)}}
function heistTick(){
  for(const e of H.pop())onHeist(e);
  const o=H.objective(PL);
  if(S.objKey!==o.key){S.objKey=o.key;setObj(o.x,o.z,o.text)}
  S.objDetail=o.detail}
function trainTick(){
  if(S.phase==="DRIVE"&&!S.codes){
    if(!T.armed&&p.z<-260){T.arm();setObj(T.cx,T.cz,"Ram the supply train's glowing crate car from behind");S.objKey="train";checkpoint("Train siding","DRIVE");say([["HANDLER: The Meridian door codes are on that supply train. Pull up behind it and ram the glowing crate car off the back.",5]],null,true)}
    if(T.armed&&S.obj&&S.objKey==="train"){S.obj.x=T.cx;S.obj.z=T.cz}
    S.objDetail=T.armed?T.hud():""}
  for(const e of T.pop()){
    if(e==="codes"){S.codes=true;S.hp=Math.min(100,S.hp+30);S.objDetail="";msg("DOOR CODES SECURED","Armor repaired","good",2200);A.cp();setObj(0,Z.fac+95,"Reach the Meridian facility");S.objKey="";checkpoint("Codes secured","DRIVE");say([["HANDLER: Codes are in. Get to the facility – the gate generators are your way in.",4]],null,true)}
    else if(e==="lost"&&!S.codes&&playing())fail("The train got away.")}}
function update(dt,rdt){
  S.phaseT+=rdt;S.lineT+=rdt;S.t+=rdt;dialogue(rdt);readInput(rdt);
  PA.ramp.rotation.x=lerp(PA.ramp.rotation.x,S.rampOpen?RAMP_OPEN_90:RAMP_CLOSED,1-Math.exp(-.55*rdt));
  const doorOpen=PA.ramp.rotation.x>RAMP_CLOSED+.12,ph=S.phase;
  if(ph==="INTRO"){S.ctl=park;if(S.phaseT>4.6)toReady()}else if(ph==="BRIEF")S.ctl=park;
  else if(ph==="READY"){S.ctl=doorOpen?inp:park;if(doorOpen&&S.paGlued&&(inp.brk>.2||inp.thr>.2))paRelease();prompt_(doorOpen&&S.exit<2?"HOLD  S  TO REVERSE OUT":"");const lz=p.z-PA.position.z;
    if(doorOpen&&lz>26&&!S.exit){S.exit=1;S.slow=1.9}
    sim.d.rev=5.6;if(doorOpen&&lz>34&&sim.gnd>=3&&p.y<PADH+2.6){S.exit=2;startDrive()}}
  else if(ph==="WIN"){S.ctl=park;S.stopT=(FB.sp!==undefined&&FB.sp<.5&&Math.abs(S.gz-8)<2)?S.stopT+rdt:0;if(!S.glued)glue();if(S.stopT>1.5&&!S.closing){S.closing=true;FB.free=true}}
  else if(ph==="FAIL")S.ctl=coast;else if(playing())S.ctl=inp;else S.ctl=park;
  S.slow=Math.max(0,S.slow-rdt);S.crashT=Math.max(0,(S.crashT||0)-rdt);
  stepPhysics(dt);S.dashCd=Math.max(0,S.dashCd-rdt);gun(dt,!!inp.fire&&playing());aimTurret(dt);H.update(dt,PL,S.phase==="INFIL"&&playing());T.update(dt,PL);trainTick();
  if(playing()){S.catchHint="";S.time+=rdt;if(S.t-S.lastHit>5)S.hp=Math.min(100,S.hp+3*dt);
    if(p.y<-30)fail(ph==="ESCAPE"?"You missed the extraction plane.":"You fell.");
    if(ph==="DRIVE"){if(!T.armed||S.codes)En.script(PL);if(p.z<Z.fac+185&&!S.codes)fail("You skipped the door codes – the facility is sealed.");else if(p.z<Z.fac+185){S.phase="INFIL";S.objKey="";A.setMood("infil");checkpoint("Facility perimeter","INFIL");En.sentries(true);
      lower("MERIDIAN RESEARCH FACILITY","Restricted · lethal force authorised");say([["HANDLER: The gate runs on its own power line. Shoot both generators outside the wall.",4]])}}
    if(S.phase==="INFIL")heistTick();
    if(S.phase==="INFIL"&&H.step===3&&Math.hypot(p.x-12,p.z-(F-30))<8.5&&p.y<BH+4){
      S.phase="ESCAPE";core.visible=coreRing.visible=false;S.timer=20;S.timerOn=true;S.coll=0;S.slow=2.6;S.coreT=0;S.alert=1;FX.u.flash=.8;A.setMood("escape");setAlarm(true);openRear();H.escape();
      S.objDetail="";setObj(0,Z.cliff-5,"Escape – then hit the cliff ramp");checkpoint("Core secured","ESCAPE");S.cp.timer=20;En.reinforce(PL);
      say([["HANDLER: Core secured – the facility is going critical! I blew the north wall. Out the back and through the breach – GO!",4.2],["HANDLER: Reinforcements behind you. Stay on the gas – extraction will find you.",3.4]])}
    if(S.phase==="ESCAPE"){
      if(S.timerOn){S.timer-=dt;if(Math.floor(S.timer)!==Math.floor(S.timer+dt)&&S.timer<20)A.beep(880);
        if(S.timer<=0){S.timerOn=false;if(Math.hypot(p.x,p.z-F)<200)fail("Caught in the blast.");else{FX.explode(0,BH+8,F,24);A.boom(2);S.shake=1.2}}}
      collapseEvents(dt);
      if(!PB.visible&&p.z<Z.cliff+430){spawnPlane();say([["HANDLER: Extraction is over the ridge, ahead of you, dropping fast. She will not circle back and she will not wait.",4.4],["HANDLER: Keep your foot buried. When her ramp comes level with the rim, hit the dune and jump. Do not lift!",4]])}
      if(PB.visible&&p.z<Z.plateau+120)En.cullBehind(p.z,60);
      if(PB.visible&&!S.glued&&!S.fin&&FB.z<PZT-420)fail("The extraction plane left without you.");
      if(S.cp&&S.cp.label!=="Extraction approach"&&p.z<Z.plateau+300){const t=S.timer;checkpoint("Extraction approach","ESCAPE");S.cp.timer=t}
      if(!S.fin&&PB.visible&&p.z<Z.cliff+10&&sim.gnd===0&&p.y>-5){S.fin=true;S.finT=0}
      if(S.fin)S.finT+=rdt;
      if(PB.visible){PB.worldToLocal(_v.copy(p));const bx=Math.abs(_v.x),by=_v.y,bz=_v.z;
        const inBay=bx<5&&bz>-26&&bz<36&&by>-.5&&by<4&&sim.gnd>0;
        const snag=bx<9&&bz>12&&bz<48&&by>-.8&&by<9&&(sim.gnd===0||S.fin)&&FB.y<32;
        S.inBay=inBay?S.inBay+1:0;
        if(p.z<Z.cliff+170&&p.z>Z.cliff-90)S.catchHint=PL.speed<CATCH_SPEED?"FLOOR IT — THE C-17 IS LEAVING":"CATCH THE RAMP";
        if((S.inBay>8||snag)&&PL.speed>=CATCH_SPEED)win();
        else if((S.inBay>8||snag)&&PL.speed<CATCH_SPEED)S.catchHint="TOO SLOW — FLOOR IT!"}}}
  if(ph==="FAIL"){S.failT+=rdt;if(S.failT>2.8){if(S.mode==="easy"&&S.cp&&S.lives>0)respawn();else newGame()}}
  if(ph==="WIN")S.finT+=rdt;if(S.phase==="ESCAPE"&&S.slow>0)S.coreT+=rdt;
  if(S.fires.length&&S.phase!=="ESCAPE")collapseEvents(dt);
  const rd=W.doors.rear;if(S.rearOpen)rd.position.y=lerp(rd.position.y,rd.userData.baseY+rd.userData.h+.5,1-Math.exp(-1.1*rdt));
  core.rotation.y+=rdt*1.2;core.position.y=BH+3.5+Math.sin(S.t*2)*.25;coreRing.rotation.x=S.t*1.4;coreRing.rotation.y=S.t*.9;
  for(const s of W.spin)s.o.rotation.y+=s.s*rdt;
  W.blink.forEach((b,i)=>{b.visible=Math.sin(S.t*(S.alert?9:3)+i*1.7)>.2});
  if(S.alert)for(const l of W.lamps)if(l.material.emissiveIntensity!==undefined)l.material.emissiveIntensity=1.2+1.4*Math.max(0,Math.sin(S.t*8));
  PA.beacon.intensity=(ph==="INTRO"||ph==="BRIEF"||ph==="READY")?Math.max(0,Math.sin(S.t*5))*26:0;
  if(PA.visible&&(ph==="INTRO"||ph==="BRIEF"||ph==="READY"||S.paFly))for(let i=0;i<1;i++){const a=rnd(0,6.28),r=rnd(7,15),gy=terrain(Math.cos(a)*r,PA.position.z+Math.sin(a)*r);
    FX.dust.emit(Math.cos(a)*r,gy+.3,PA.position.z+Math.sin(a)*r,Math.cos(a)*rnd(5,10),rnd(.2,1.2),Math.sin(a)*rnd(5,10),rnd(1.6,3),rnd(1.2,2),{r:.84,g:.72,b:.54,grow:2.5,drag:.9,alpha:.1})}
  if(PB.visible&&Math.random()<dt*60){PB.updateMatrixWorld(true);for(const ex of[-14,-27,14,27]){const e=PB.localToWorld(new V3(ex,7.8,-1.6)),b=PB.localToWorld(new V3(ex,7.8,6));FX.fire.emit(e.x,e.y,e.z,(b.x-e.x)*4+rnd(-.6,.6),rnd(-.4,.6),(b.z-e.z)*4+rnd(-.6,.6),rnd(.6,1.1),rnd(.25,.45),{r:1,g:.55,b:.2,grow:2.2,drag:2.5,alpha:.35})}}
  FX.wheelDust(sim,dt);FX.update(dt);
  PL.alive=playing();En.update(dt,PL,playing()||ph==="WIN"&&false);
  sun.position.set(p.x+sunDir.x*220,p.y+sunDir.y*220,p.z+sunDir.z*220);sun.target.position.set(p.x,p.y,p.z);sky.position.set(p.x,0,p.z);
  const target=ph==="FAIL"?.4:ph==="WIN"?.5:S.fin?.28:(S.slow>0?(S.phase==="ESCAPE"?.25:.3):1);S.ts=lerp(S.ts,target,Math.min(1,rdt*6));
  renderer.toneMappingExposure=lerp(renderer.toneMappingExposure,((S.rampOpen&&ph!=="DRIVE")?EXPO*1.12:EXPO)*(FX.tier>=4?1.12:1),rdt*.8)}
const shot={pos:new V3(),look:new V3(),fov:50,roll:0},camPos=new V3(),camLook=new V3(),tmp=new V3(),P0=PA.position;
const bayW=(x,y,z)=>tmp.set(P0.x+x,P0.y+y,P0.z+z).clone();
const ease=t=>t*t*(3-2*t);
function directorShot(){const ph=S.phase,t=S.phaseT,lt=S.lineT;
  if(ph==="INTRO"){S.ctl=park;
    if(t<5.5){const k=ease(clamp(t/5.5,0,1));shot.pos.set(p.x+lerp(-2.25,2.4,k),p.y+lerp(1.12,1.58,k),p.z+lerp(-3.2,-4.3,k));shot.look.set(p.x,p.y+.8,p.z);shot.fov=lerp(48,42,k);return true}
    const k=ease(clamp((t-5.5)/3.5,0,1));shot.pos.set(p.x+lerp(2.4,2.55,k),p.y+lerp(1.58,1.78,k),p.z+lerp(-4.3,-3.6,k));shot.look.set(p.x,p.y+.85,p.z);shot.fov=lerp(42,40,k);return true}
  if(ph==="BRIEF"||(ph==="READY"&&S.exit<1)){
    const n=ph==="READY"?4:S.line;
    if(n===0){shot.pos.set(p.x+2.35,p.y+1.38,p.z-4.25+Math.sin(S.t*.6)*.04);shot.look.set(p.x,p.y+.72,p.z);shot.fov=42}
    else if(n===1){shot.pos.set(p.x-2.4,p.y+1.42,p.z-3.55);shot.look.set(p.x,p.y+.75,p.z);shot.fov=42}
    else if(n===2){shot.pos.set(p.x+.95,p.y+.8,p.z-4.8);shot.look.set(p.x,p.y+.9,p.z);shot.fov=46}
    else if(n===3){shot.pos.set(p.x-2.45,p.y+1.55,p.z+3.45);shot.look.set(p.x,p.y+.8,p.z);shot.fov=42}
    else{const o=Math.sin(S.t*.42);shot.pos.set(p.x+2.5+o*.12,p.y+1.72,p.z-3.9+o*.14);shot.look.set(p.x,p.y+.8,p.z);shot.fov=43}
    return true}
  if(ph==="READY"&&S.exit===1){shot.pos.set(P0.x+8.5,PADH+.9,P0.z+39);tmp.set(0,padY-1.5,P0.z+36);shot.look.copy(tmp).lerp(p,.65);shot.fov=40;return true}
  if(ph==="ESCAPE"&&S.slow>0&&S.coll>=0&&S.coll<3){const a=1.1+S.coreT*1.1;shot.pos.set(p.x+Math.cos(a)*8.5,p.y+1.5+S.coreT*.5,p.z+Math.sin(a)*8.5);shot.look.set(p.x,p.y+1,p.z);shot.fov=36;return true}
  if(S.fin&&ph==="ESCAPE"){const F2=sim.frame(),fx=F2.f.x,fz=F2.f.z;shot.pos.set(p.x-fz*16+fx*(-8+S.finT*10),p.y+2.5,p.z+fx*16+fz*(-8+S.finT*10));shot.look.set(p.x+fx*3,p.y+1,p.z+fz*3);shot.fov=36;return true}
  if(ph==="WIN"){const a=S.finT*.35+.6;shot.pos.set(PB.position.x+Math.sin(a)*24,PB.position.y+6,PB.position.z+34+Math.cos(a)*10);shot.look.set(p.x,p.y+1,p.z);shot.fov=36;return true}
  return false}
const SPV=new V3(),SLV=new V3();
// Deliberately no random side-view cutaways. The chase camera is now continuous.
let shakeT=0;
const _camD=new V3();let _camRay=null;
function camBlocked(ax,ay,az,bx,by,bz){try{
  if(!RAPIER||!RAPIER.Ray)return 0;if(!_camRay)_camRay=new RAPIER.Ray({x:0,y:0,z:0},{x:0,y:0,z:1});
  _camD.set(bx-ax,by-ay,bz-az);const d=_camD.length();if(d<.1)return 0;_camD.multiplyScalar(1/d);
  _camRay.origin.x=ax;_camRay.origin.y=ay;_camRay.origin.z=az;_camRay.dir.x=_camD.x;_camRay.dir.y=_camD.y;_camRay.dir.z=_camD.z;
  const h=world.castRay(_camRay,d-.25,true,undefined,undefined,undefined,body);if(!h)return 0;
  const t=h.timeOfImpact!==undefined?h.timeOfImpact:h.toi;return t>0?t:0}catch(e){return 0}}
function updateCam(dt){const ph=S.phase;let cine=false,occSnap=false;
  // Start cards are pure DOM art; the old TITLE orbit was removed with the 3D start screen.
  if(directorShot()){cine=true;camPos.copy(shot.pos);camLook.copy(shot.look);S.camYaw=PL.yaw;S.blendK=0}
  else{S.blendK=Math.min(1,S.blendK+dt*.55);const F2=sim.frame(),hs=PL.speed,fsp=sim.fwdSpeed;
    const vyaw=hs>6&&fsp>0?Math.atan2(-v.x,-v.z):PL.yaw;S.camYaw=angLerp(S.camYaw,angLerp(PL.yaw,vyaw,clamp((hs-8)/22,0,.4)),1-Math.exp(-3.4*dt));
    const m=S.camMode,fx=-Math.sin(S.camYaw),fz=-Math.cos(S.camYaw),speedT=clamp(hs/55,0,1),dist=[4.15+Math.min(hs,55)*.028,5.7+speedT*2,0][m],ht=[1.82+Math.min(hs,55)*.012,2.42,0][m],camSide=clamp(sim.steer*.85+(v.x*F2.l.x+v.z*F2.l.z)*.018,-1.6,1.6),pp=m===2?tmp.set(p.x+F2.f.x*.9+F2.u.x*.55,p.y+F2.f.y*.9+.55,p.z+F2.f.z*.9+F2.u.z*.55).clone():tmp.set(p.x-fx*dist+Math.cos(S.camYaw)*camSide,p.y+ht,p.z-fz*dist-Math.sin(S.camYaw)*camSide).clone();
    const sw=0;
if(m!==2&&!(sw>0)&&!S.glued&&(playing()||S.phase==="READY")){const ty=p.y+1.2,b=camBlocked(p.x,ty,p.z,pp.x,pp.y,pp.z);if(b){let cx=0,cy=0,cz=0,ok=false;
if(b>2.8){const dx=pp.x-p.x,dy=pp.y-ty,dz=pp.z-p.z,L=Math.hypot(dx,dy,dz)||1,kk=Math.max(2.3,b-.55)/L;cx=p.x+dx*kk;cy=ty+dy*kk;cz=p.z+dz*kk;ok=!camBlocked(p.x,ty,p.z,cx,cy,cz)}
if(!ok)for(const[a2,dd,hh]of[[0,4.9,1.9],[.65,4.7,1.95],[-.65,4.7,1.95],[1.2,4.6,1.85],[-1.2,4.6,1.85],[2.7,4.4,2.1]]){const dx=fx*Math.cos(a2)+fz*Math.sin(a2),dz=-fx*Math.sin(a2)+fz*Math.cos(a2);cx=p.x+dx*dd;cy=p.y+hh;cz=p.z+dz*dd;if(!camBlocked(p.x,ty,p.z,cx,cy,cz)){ok=true;break}}
if(!ok){cx=p.x-fx*4.4;cy=p.y+2.2;cz=p.z-fz*4.4}
pp.set(cx,cy,cz);occSnap=true}}
    const gy=terrain(pp.x,pp.z)+1.25;if(m!==2&&pp.y<gy)pp.y=gy;
    if(m===2){camPos.copy(pp);camLook.set(p.x+F2.f.x*30,p.y+F2.f.y*30+.5,p.z+F2.f.z*30)}
    else{if(occSnap)camPos.copy(pp);else camPos.lerp(pp,1-Math.exp(-lerp(6.5,30,sw)*dt));const lk=tmp.set(p.x+fx*(m?8:3.7+hs*.035),p.y+1.15+(m?.6:0),p.z+fz*(m?8:3.7+hs*.035));if(sw>0){SLV.set(p.x+fx*26-fz*1.5,p.y+.9,p.z+fz*26+fx*1.5);lk.lerp(SLV,sw)}if(occSnap)lk.set(p.x,p.y+.95,p.z);camLook.lerp(lk,1-Math.exp(-lerp(occSnap?22:14,30,sw)*dt))}
    shot.fov=(m===2?58:46)+Math.min(hs,55)*.14-sw*7;shot.roll=clamp(sim.steer*hs*.0045,-.07,.07)*(S.camMode===2?1.4:1)*(1-sw)}
  cam.position.copy(camPos);
  shakeT+=dt*37;const k=cine?S.shake*.3:S.shake+(PL.speed>10&&sim.gnd>0?Math.min(PL.speed,50)*.0012:0);
  cam.position.x+=(Math.sin(shakeT*1.1)+Math.sin(shakeT*2.3))*.5*k;cam.position.y+=(Math.sin(shakeT*1.7)+Math.sin(shakeT*2.9))*.5*k;S.shake*=Math.exp(-4*dt);
  cam.lookAt(camLook);cam.rotateZ(cine?0:shot.roll);cam.fov=lerp(cam.fov,shot.fov,cine?1:Math.min(1,dt*4));cam.updateProjectionMatrix();
  document.body.classList.toggle("cine",cine||S.slow>0)}
const rc=$("radar").getContext("2d");
function radar(){rc.clearRect(0,0,150,150);rc.save();rc.beginPath();rc.arc(75,75,73,0,7);rc.clip();rc.fillStyle="rgba(24,32,36,.82)";rc.fillRect(0,0,150,150);
  rc.translate(75,75);rc.rotate(PL.yaw);const sc=.42;
  const dot=(x,z,c,r)=>{let dx=(x-p.x)*sc,dz=(z-p.z)*sc;const d=Math.hypot(dx,dz);if(d>66){dx*=66/d;dz*=66/d}rc.fillStyle=c;rc.beginPath();rc.arc(dx,dz,r,0,7);rc.fill()};
  rc.strokeStyle="#6b6048";rc.lineWidth=5;rc.beginPath();for(let z=p.z+170;z>p.z-170;z-=12){const x=roadX(z);const px=(x-p.x)*sc,pz=(z-p.z)*sc;z===p.z+170?rc.moveTo(px,pz):rc.lineTo(px,pz)}rc.stroke();
  rc.fillStyle="#555b60";for(const o of W.obs){const x=(o.x0+o.x1)/2-p.x,z=(o.z0+o.z1)/2-p.z;if(Math.abs(x)<190&&Math.abs(z)<190)rc.fillRect(o.x0*sc-p.x*sc,o.z0*sc-p.z*sc,(o.x1-o.x0)*sc,(o.z1-o.z0)*sc)}
  for(const e of En.E){if(e.dead)continue;const t=e.sim.body.translation();dot(t.x,t.z,"#e8493c",e.type==="truck"||e.type==="tank"?4.5:3)}for(const s of En.T)if(s.alive)dot(s.x,s.z,"#ff9a3a",3);if(T.state!=="gone")dot(T.cx,T.cz,"#4fe0ff",4);
  if(S.obj)dot(S.obj.x,S.obj.z,"#ffd24a",5);rc.restore();rc.fillStyle="#fff";rc.beginPath();rc.moveTo(75,66);rc.lineTo(81,82);rc.lineTo(69,82);rc.fill()}
const marker=new THREE.Mesh(new THREE.CylinderGeometry(3,3,300,16,1,true),new THREE.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));scene.add(marker);
function hud(rdt){const sp=PL.speed;$("hp").firstChild.style.width=clamp(S.hp,0,100)+"%";$("hit").style.opacity=Math.max(0,+$("hit").style.opacity-rdt*1.5);
  HUD.update(Math.abs(sim.fwdSpeed)*3.6,clamp((sim.rpm-1000)/6000,0,1),sim.revMode?"R":sim.gear);$("hpv").textContent=Math.max(0,Math.round(S.hp));HUD.setLives(S.lives,S.mode==="hard"?1:3);HUD.setKills(S.kills);HUD.setClock(S.time);
  if(S.obj){const d=Math.hypot(S.obj.x-p.x,S.obj.z-p.z),pg=p.z-(FB.z+37),pl=(PB.visible&&S.phase==="ESCAPE"&&!S.glued)?`  ·  plane tail ${Math.round(Math.abs(pg))} m ${pg>0?"ahead":"behind"}`:"";$("objd").textContent=Math.round(d)+" m"+(S.objDetail?"  ·  "+S.objDetail:"")+pl;marker.visible=true;marker.position.set(S.obj.x,terrain(S.obj.x,S.obj.z)+140,S.obj.z)}else{$("objd").textContent="";marker.visible=false}
  $("timer").innerHTML=S.timerOn?`<small>FACILITY DETONATION</small>${Math.floor(Math.max(0,S.timer)/60)}:${String(Math.floor(Math.max(0,S.timer)%60)).padStart(2,"0")}`:"";
  const sh=$("speedhud"),showing=PB.visible&&(S.phase==="ESCAPE"||S.phase==="WIN");
  sh.classList.toggle("on",!!showing);
  if(showing){
    const kmh=Math.max(0,PL.speed*3.6),target=Math.max(1,(FB.vp||PLANE_CRUISE)*3.6),catchK=CATCH_SPEED*3.6,scaleMax=Math.max(170,Math.ceil((catchK+40)/10)*10);
    const caught=kmh>=catchK+.5,delta=kmh-target,fill=$("shFill");
    $("shYou").textContent=Math.round(kmh);$("shPlane").textContent=Math.round(target);$("shCatch").textContent=Math.round(catchK);
    fill.style.width=Math.min(100,kmh/scaleMax*100)+"%";
    fill.className=caught?"catch":delta<-14?"bad":"";
    $("shPlaneMark").style.left=Math.min(100,target/scaleMax*100)+"%";
    $("shCatchMark").style.left=Math.min(100,catchK/scaleMax*100)+"%";
    const st=$("shState");st.textContent=caught?"CATCH WINDOW":delta<0?"TOO SLOW":"CLOSE THE GAP";st.className=caught?"":"bad";
    $("shDelta").textContent=(delta>=0?"+":"")+Math.round(delta)+" km/h vs plane";
  }
  $("timer").className=S.timerOn&&S.timer<8?"gm hot":"gm";const hb=$("hbar");if(S.phase==="INFIL"&&H.step===1){hb.style.display="block";hb.firstChild.style.width=H.hack*100+"%"}else if(S.phase==="DRIVE"&&T.armed&&!S.codes&&T.state!=="gone"){hb.style.display="block";hb.firstChild.style.width=T.link*100+"%"}else hb.style.display="none";
  let sl=0;for(let i=0;i<sim.n;i++)sl=Math.max(sl,sim.slip[i]);
  A.engine(sim.rpm,sim.thr,sp,sim.gnd>0,sl,S.phase==="INTRO"||S.phase==="BRIEF"||(S.phase==="READY"&&S.exit<2),playing()||S.phase==="READY"||S.phase==="DROP");
  if(S.phase==="ESCAPE"&&S.timerOn&&Math.floor(S.t*1.2)!==Math.floor((S.t-rdt)*1.2))A.beep(440);
  $("vig").style.boxShadow=(S.lastHit&&S.t-S.lastHit<.4)?"inset 0 0 150px rgba(255,34,10,.4)":(playing()&&S.hp<25)?"inset 0 0 120px rgba(255,18,6,.22)":"none";$("heat").firstChild.style.width=S.heat*100+"%";$("heat").firstChild.style.background=S.over?"#ff2a1a":"#ff9a3a";$("dgb").firstChild.style.width=(1-clamp(S.dashCd/1.8,0,1))*100+"%";
  if(playing())prompt_(En.warn?(En.warn>1?"⚠ LOCKED ON – DODGE!  (Q / E)":"⚠ TARGETED – break line of sight"):S.catchHint||"");
  const xh=$("xh");if(playing()&&!S.glued&&!document.body.classList.contains("cine")){const F2=sim.frame(),t=En.pickTarget(PL,F2.f),k=t?XV.set(t.x,t.y,t.z):XV.set(p.x+F2.f.x*70,p.y+F2.f.y*70+.5,p.z+F2.f.z*70);
    {cam.updateMatrixWorld(true);k.project(cam);if(k.z<1&&k.z>-1){xh.style.display="block";xh.style.left=(k.x*.5+.5)*innerWidth+"px";xh.style.top=(-k.y*.5+.5)*innerHeight+"px";xh.className=t?"t":""}else xh.style.display="none"}}else xh.style.display="none"}
const XV=new V3();
$("nm").value=NAME==="Raptor"?"":NAME;
const flowIds=["intro","title","themeScreen","controlsScreen","briefingScreen"],fadeEl=$("fade");
let titleTimer=0,briefing=null,briefingStarting=false,gameStarted=false,audioStarted=false,flowBusy=false,introSeen=false;
const hideFlow=()=>{for(const id of flowIds){const el=$(id);if(el){el.classList.add("hide");if(id==="intro"){try{$("introVid").pause()}catch(e){}}}}};
function transitionTo(id,after){if(flowBusy)return;flowBusy=true;fadeEl.classList.add("on");
  setTimeout(()=>{hideFlow();if(id){const el=$(id);if(el)el.classList.remove("hide")}try{after&&after()}catch(e){FATAL(e)}
    setTimeout(()=>{fadeEl.classList.remove("on");flowBusy=false},80)},650)}
function updateTitleButton(){const b=$("titleNext");if(!b)return;b.disabled=!globalThis.__dzReady;b.textContent=globalThis.__dzReady?"CONTINUE  \u25b8":"LOADING ASSETS\u2026"}
function showTitle(){hideFlow();$("title").classList.remove("hide");updateTitleButton();clearTimeout(titleTimer)}
function showTheme(){clearTimeout(titleTimer);transitionTo("themeScreen",()=>{try{$("themeNext").focus({preventScroll:true})}catch(e){}})}
function introDone(){if(introSeen)return;introSeen=true;try{$("introVid").pause()}catch(e){}
  transitionTo("title",showTitle)}
function skipIntro(){introDone()}
function goControls(){clearTimeout(titleTimer);
  transitionTo("controlsScreen",()=>{
    const picked=CTRL.mode;document.querySelectorAll("[data-control]").forEach(b=>b.classList.toggle("sel",b.dataset.control===picked));
    const next=$("ctrlNext");next.disabled=!picked;next.textContent=picked?"BEGIN BRIEFING  \u25b8":"SELECT A CONTROL SCHEME";
    $("nm").value=NAME==="Raptor"?"":NAME;
  })}
function chooseControl(mode){CTRL.mode=mode;try{localStorage.setItem("dz_control",mode)}catch(e){}
  if(mode!=="mouse"){try{document.exitPointerLock?.()}catch(e){}}
  document.querySelectorAll("[data-control]").forEach(b=>b.classList.toggle("sel",b.dataset.control===mode));
  const b=$("ctrlNext");b.disabled=false;b.textContent="BEGIN BRIEFING  \u25b8";syncPauseControls()}
function syncPauseControls(){const mouse=CTRL.mode==="mouse";$("pCtrlMouse")?.classList.toggle("sel",mouse);$("pCtrlKeys")?.classList.toggle("sel",!mouse);
  const k=document.querySelector("#pause .pkeys");if(k)k.innerHTML=mouse?"<b>LMB</b> accelerate · <b>RMB</b> brake / reverse · <b>MOVE MOUSE</b> steer<br><b>F</b> machine gun · <b>SPACE</b> handbrake · <b>Q / E</b> dodge-hop<br><b>C</b> camera · <b>R</b> checkpoint · <b>M</b> mute · <b>P / ESC</b> pause":"<b>W/S</b> gas / brake-reverse · <b>A/D</b> steer · <b>SPACE</b> handbrake<br><b>LMB / F</b> machine gun · <b>Q / E</b> dodge-hop · <b>C</b> camera<br><b>R</b> checkpoint · <b>M</b> mute · <b>P / ESC</b> pause"}
function bootAudio(){if(audioStarted)return;audioStarted=true;A.init().catch(e=>console.warn("audio init:",e))}
function beginBriefing(){if(briefing||briefingStarting)return;briefingStarting=true;NAME=$("nm").value.trim()||"Raptor";try{localStorage.setItem("dz_name",NAME)}catch(e){}
  bootAudio();setTimeout(()=>{briefingStarting=false},1400);transitionTo("briefingScreen",()=>{
    // playBriefing is also a singleton: a double-click or a repeated transition
    // returns the same live briefing instead of starting the handler twice.
    briefing=playBriefing({name:NAME,onDone:beginGame,onSkip:beginGame});briefingStarting=false;
  })}
function beginGame(){if(gameStarted)return;gameStarted=true;briefing=null;clearTimeout(titleTimer);
  transitionTo(null,()=>{try{newGame()}catch(e){FATAL(e)};revealPending=false;
    if(CTRL.mode==="mouse")setTimeout(()=>{try{const p=renderer.domElement.requestPointerLock?.();if(p&&p.catch)p.catch(()=>{})}catch(e){}},300)})}
$("nm").value=NAME==="Raptor"?"":NAME;
$("bE").onclick=()=>{S.mode="easy";$("bE").className="sel";$("bH").className=""};$("bH").onclick=()=>{S.mode="hard";$("bH").className="sel";$("bE").className=""};
document.querySelectorAll("[data-control]").forEach(b=>b.onclick=()=>chooseControl(b.dataset.control));
$("ctrlNext").onclick=beginBriefing;$("ctrlBack").onclick=()=>{clearTimeout(titleTimer);transitionTo("themeScreen",()=>{})};
$("titleNext").onclick=showTheme;$("themeBack").onclick=()=>{clearTimeout(titleTimer);transitionTo("title",showTitle)};$("themeNext").onclick=goControls;$("skipIntro").onclick=skipIntro;
try{const iv=$("introVid"),sound=$("introAudio");
  // Browsers block unmuted autoplay until a gesture. Try with sound first; if the
  // browser refuses, show a single explicit sound button instead of silently muting.
  const showSound=()=>{if(!introSeen)sound?.classList.add("on")};
  const playIntro=()=>{if(!iv||introSeen)return;iv.muted=false;iv.volume=1;
    try{const p=iv.play();if(p&&p.catch)p.catch(showSound)}catch(e){showSound()}};
  iv.addEventListener("ended",introDone);iv.addEventListener("error",introDone);
  sound?.addEventListener("click",()=>{sound.classList.remove("on");try{iv.currentTime=0}catch(e){}playIntro()});
  if(location.search.includes("skipintro")){introSeen=true;$("intro").classList.add("hide");showTitle()}
  else{iv.load();playIntro();setTimeout(()=>{if(!introSeen&&iv.readyState<1)introDone()},12000)}
}catch(e){introDone()}
if(!SOFT){try{Promise.race([renderer.compileAsync(scene,cam).catch(()=>{}),new Promise(r=>setTimeout(r,12000))]).then(()=>{}).catch(()=>{})}catch(e){}}
if(SOFT)msg("⚠ HARDWARE ACCELERATION OFF","enable GPU acceleration for a playable framerate","bad",9000);
globalThis.__dzReady=true;try{sessionStorage.removeItem("dzBootTries")}catch(e){}
updateTitleButton();
if(MESH_ONLY){applyMeshOnly();[600,2400,6000,12000].forEach(ms=>setTimeout(applyMeshOnly,ms));setInterval(applyMeshOnly,5000)}
if(location.search.includes("test")){setTimeout(()=>{try{gameStarted=true;clearTimeout(titleTimer);hideFlow();newGame();setTimeout(()=>{if(S.phase==="INTRO")toReady()},500)}catch(e){FATAL(e)}},250)}
try{$("pResume").onclick=togglePause;$("pRestart").onclick=()=>{togglePause();if(S.cp&&S.mode==="easy"&&playing())respawn();else newGame()};$("pMute").onclick=()=>A.mute();$("pQuit").onclick=()=>location.reload();
  $("pCtrlMouse").onclick=()=>chooseControl("mouse");$("pCtrlKeys").onclick=()=>chooseControl("keyboard");syncPauseControls();}catch(e){FATAL(e)}
try{placeInBay();syncCar()}catch(e){FATAL(e)}
try{if(car)car.traverse(o=>{o.userData.dzNoCull=true});[PA,PB].forEach(g=>g.traverse(o=>{o.userData.dzNoCull=true}));}catch(e){FATAL(e)}
(function dress(){try{status("Dressing the desert…");import("./props.js").then(P=>P.decorate({THREE,scene,W,status})).then(()=>{try{W.buildCull(scene)}catch(e){console.warn("cull:",e)}},e=>{console.warn("props:",e);try{W.buildCull(scene)}catch(e2){}})}catch(e){console.warn("props:",e);try{W.buildCull(scene)}catch(e2){}}})();
try{HUD.init();}catch(e){FATAL(e)}globalThis.__g={S,sim,body,En,W,PA,PB,FB,PL,p,v,world,newGame,respawn,terrain,Z,keys,A,FX,cam,inp,T,H,roadX,renderer,scene,toReady,update,spawnPlane,THREE};
let editor;try{editor=createEditor(THREE,{scene,cam,renderer,world,getPhase:()=>S.phase,getPaused:()=>S.paused,setPaused:on=>{if(S.paused!==on)togglePause()}});globalThis.__dzEditor=editor}catch(e){FATAL(e);editor={active:false,update(){}}}
if(location.search.includes("auto")||location.search.includes("perf")){setTimeout(async()=>{try{await A.init()}catch(e){}try{newGame();revealPending=true}catch(e){document.title="AUTOFAIL "+e.message}},500)}
let last=null;
const PERF=location.search.includes("perf")?{a:0,n:0,t:0}:null;
function frameStep(now){if(last===null)last=now;const rawMs=now-last,rdt=Math.min(.05,rawMs/1000);last=now;
if(STATS)renderer.info.reset();
if(PERF){PERF.a+=rawMs;PERF.n++;PERF.t+=rawMs;if(PERF.t>1000){const ri=renderer.info.render;document.title=`DZ ${(PERF.a/PERF.n)|0}ms ${(1000/(PERF.a/PERF.n))|0}fps calls ${ri.calls} tris ${(ri.triangles/1000)|0}k`;PERF.a=0;PERF.n=0;PERF.t=0}}
  if(S.paused){editor.update();FX.render(0);return}
  // Start cards are art, not a live 3D backdrop. Skip the scene render until the
  // player actually drops in; this also stops the title orbit from burning GPU.
  if(S.phase==="TITLE"){S.t+=rdt;FX.update(rdt);return}
  update(rdt*S.ts,rdt);FX.u.fade=Math.max(0,FX.u.fade-rdt*.5)
  W.tick(rdt);W.perimeterTick?.(rdt);try{W.cullTick(cam.position)}catch(e){}const dtc=S.phase==="TITLE"?rdt:rdt;if(editor.active)editor.update();else updateCam(dtc);
  if(S.phase!=="TITLE")FX.dust.emit(cam.position.x+rnd(-30,30),cam.position.y+rnd(-6,6),cam.position.z+rnd(-30,30),.5+rnd(-.2,.2),rnd(-.05,.05),rnd(-.2,.2),.18,5,{r:1,g:.86,b:.6,grow:.1,drag:.1,alpha:.14});
  if(S.phase!=="TITLE"){radar();hud(rdt)}
  const hs=PL.speed,spdK=clamp((hs-11)/30,0,1),airK=S.fin?clamp(S.finT*1.5,0,1):0;
  FX.u.blur=lerp(FX.u.blur,playing()&&S.camMode!==2?Math.min(1,spdK*.9+airK*.2):0,Math.min(1,rdt*4));FX.u.flash=Math.max(0,FX.u.flash-rdt*1.6);
  FX.u.ca=.0005+Math.min(hs,60)*.00001+S.shake*.001;FX.render(rdt);if(revealPending){const t=$("title");if(t)t.style.display="none";revealPending=false}
  if(!FX._pxTest&&S.phase==="TITLE"&&FX.tier>0&&S.t>1.2){FX._pxTest=1;try{const gl=renderer.getContext();renderer.setRenderTarget(null);const W0=renderer.domElement.width,H0=renderer.domElement.height,px=new Uint8Array(4);let lit=0;for(const f of[[.5,.55],[.3,.7],[.7,.4],[.5,.9]]){gl.readPixels((f[0]*W0)|0,(f[1]*H0)|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(px[0]+px[1]+px[2]>12)lit++}if(lit===0){console.warn("postFX produced a black frame -> tier 0");FX.locked=true;FX.applyTier(0)}}catch(e){}}
FX.tick(rdt);
if(STATS){ST.a+=rawMs;ST.n++;ST.t+=rawMs;if(ST.t>500){const ri=renderer.info,av=ST.a/ST.n;$("stats").textContent=(1000/av).toFixed(0)+" fps · "+av.toFixed(1)+" ms · tier "+FX.tier+"\n"+ri.render.calls+" calls · "+(ri.render.triangles/1e3).toFixed(0)+"k tris"+(SOFT?"\n⚠ SOFTWARE RENDERER":"");ST.a=0;ST.n=0;ST.t=0}}}
const frame=(now)=>{requestAnimationFrame(frame);try{frameStep(now)}catch(e){FATAL(e)}};
requestAnimationFrame(frame);
