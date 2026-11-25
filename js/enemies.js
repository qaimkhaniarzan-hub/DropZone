import {VehicleSim} from './vehicle.js';
import {rigVehicle} from './models.js';
import {Z,terrain,roadX,surface,clamp,lerp,rnd,angLerp} from './core.js';
export function createEnemies(ctx){
  const {THREE,RAPIER,world,scene,FX,A}=ctx,En={E:[],T:[],BUL:[],SH:[],lasers:[],models:{},X:[],clone:o=>ctx.cloneModel?ctx.cloneModel(o):o.clone(true)};
  const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.2},o));
  const box=(w,h,d,c,x,y,z,par)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  const glow=(c,i=2)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i});
  const TY={
    rammer:{mass:800,half:{x:.85,y:.3,z:1.6},wx:.95,wz:1.15,R:.36,Tp:230,hp:38,role:"rammer",steerMax:.55},
    buggy:{mass:850,half:{x:.85,y:.3,z:1.6},wx:.95,wz:1.15,R:.36,Tp:210,hp:34,role:"gunner",gun:{burst:3,gap:.11,cd:3.4,dmg:1.5,spread:.075,range:70,vel:150}},
    technical:{mass:1700,half:{x:1,y:.45,z:2.2},wx:1.05,wz:1.5,R:.45,Tp:380,hp:80,role:"gunner",gun:{burst:5,gap:.09,cd:3.8,dmg:2.1,spread:.06,range:90,vel:160}},
    truck:{mass:9000,half:{x:1.3,y:.8,z:4.3},wx:1.25,wz:2.9,R:.65,Tp:1300,hp:200,role:"convoy",steerMax:.35},
    tank:{mass:16000,half:{x:1.6,y:.65,z:3},wx:1.45,wz:2,R:.55,Tp:1200,hp:150,role:"tank",steerMax:.3}};
  function modelMesh(t){
    const proto=En.models[t];if(!proto)return null;
    const c=TY[t],g=new THREE.Group(),m=En.clone(proto),Hc=c.R+.18;g.userData.wheels=[];
    const r=rigVehicle(THREE,m,{targetLen:c.half.z*2*1.18,flip:true});
    m.position.y+=-Hc;g.add(m);g.updateMatrixWorld(true);
    for(let k=0;k<4;k++){const w=r.wheels[k];
      if(w){g.attach(w.pv);w.pv.rotation.order="YXZ";g.userData.wheels.push({pv:w.pv,front:w.front,y0:w.pv.position.y})}
      else g.userData.wheels.push({pv:new THREE.Group(),front:k<2,y0:0})}
    let tu=r.turret;
    if(t==="tank"&&!tu){tu=new THREE.Group();tu.position.set(0,.95,.3);g.add(tu)}
    if(tu)g.userData.turret=tu;
    if(t==="tank"){let mz=r.muzzles[0];if(!mz){mz=new THREE.Object3D();mz.position.set(0,.35,-5.3);tu.add(mz)}g.userData.muzzle=mz}
    if(r.ramp)g.userData.ramp=r.ramp;
    scene.add(g);return g}
  function mesh(t){return modelMesh(t)||procMesh(t)}
  function procMesh(t){const g=new THREE.Group(),c=TY[t];g.userData.wheels=[];
    if(t==="rammer"||t==="buggy"){const col=t==="rammer"?0x7a2a1c:0x30363d;box(1.7,.5,3.2,col,0,.15,0,g);box(1.4,.25,1.2,0x1a1c1e,0,.5,.2,g);for(const x of[-.7,.7]){box(.07,.9,.07,0x222,x,.8,-.6,g);box(.07,.9,.07,0x222,x,.8,.8,g);box(.07,.07,1.5,0x222,x,1.25,.1,g)}
      if(t==="rammer"){box(1.9,.5,.3,0x222,0,.1,-1.75,g);for(const x of[-.7,0,.7])box(.12,.12,.8,0x888,x,.2,-2.1,g)}
      else{const tu=new THREE.Group();tu.position.set(0,1.1,.9);g.add(tu);box(.5,.4,.5,0x222,0,0,0,tu);box(.1,.1,1.2,0x111,0,.05,-.8,tu);g.userData.turret=tu;box(.9,.1,.12,glow(0xff3a1a,1.2),0,.45,1.65,g)}}
    else if(t==="technical"){box(2,.7,4.4,0x8a8a78,0,.1,0,g);box(1.9,.9,1.5,0x6e6e5c,0,.85,-.6,g);box(1.6,.35,1.1,0x1c2a30,0,1,-1.1,g);box(.1,.1,2.2,0x222,.0,1.5,1,g);const tu=new THREE.Group();tu.position.set(0,1.3,1.1);g.add(tu);box(.6,.4,.6,0x222,0,0,0,tu);box(.12,.12,1.6,0x111,0,.1,-1,tu);g.userData.turret=tu}
    else if(t==="truck"){box(2.6,2.6,2.4,0x8a2a22,0,1.1,-3.6,g);box(2.4,1,.2,0x1c2a30,0,1.8,-4.8,g);box(2.7,2.9,6.2,0x4a4f55,0,1.3,1.4,g);box(2.7,.35,6.3,0x222,0,-.2,1.4,g);const ramp=box(2.5,.15,2.4,0x333,0,-.1,5.5,g);ramp.position.set(0,2.2,4.55);ramp.geometry.translate(0,0,1.2);ramp.rotation.x=-1.5;ramp.position.set(0,-.1,4.6);g.userData.ramp=ramp;ramp.rotation.x=-1.55}
    else{box(3.1,.9,5.8,0x58633f,0,0,0,g);box(2.8,.5,.2,0x58633f,0,-.1,-3,g).rotation.x=.5;const tu=new THREE.Group();tu.position.set(0,.95,.3);g.add(tu);box(2.2,.8,2.6,0x4b5535,0,.3,0,tu);box(.3,.3,4.2,0x2b2e30,0,.35,-3.2,tu);g.userData.turret=tu;g.userData.muzzle=new THREE.Object3D();g.userData.muzzle.position.set(0,.35,-5.3);tu.add(g.userData.muzzle)}
    const R=c.R;for(const[sx,sz,front]of[[-1,-1,1],[1,-1,1],[-1,1,0],[1,1,0]]){const pv=new THREE.Group();pv.rotation.order="YXZ";pv.position.set(sx*c.wx,R-(R+.18),sz*c.wz);const w=new THREE.Mesh(new THREE.CylinderGeometry(R,R,R*.8,16),mat(0x151515,{roughness:.95}));w.rotation.z=Math.PI/2;w.castShadow=true;pv.add(w);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(R*.45,R*.45,R*.85,8),mat(0x888888));hub.rotation.z=Math.PI/2;pv.add(hub);g.add(pv);g.userData.wheels.push({pv,front:!!front,y0:pv.position.y})}
    scene.add(g);return g}
  En.spawn=(type,x,z,yaw=0,role)=>{const c=TY[type],y=terrain(x,z)+.9,Hc=c.R+.18;
    const sim=new VehicleSim(RAPIER,world,{mass:c.mass,half:c.half,colY:.05,pos:{x,y,z},yaw,
      wheels:[{x:-c.wx,y:c.R-Hc,z:-c.wz,front:true},{x:c.wx,y:c.R-Hc,z:-c.wz,front:true},{x:-c.wx,y:c.R-Hc,z:c.wz,front:false},{x:c.wx,y:c.R-Hc,z:c.wz,front:false}],
      R:c.R,Iw:1.6*(c.mass/1100)**.8,arbF:6500*c.mass/1100,arbR:4000*c.mass/1100,brakeT:2200*c.mass/1100,Tpeak:c.Tp,steerMax:c.steerMax||.5,mu:.85,surface});
    const e={type,c,sim,m:mesh(type),hp:c.hp,role:role||c.role,cd:rnd(.8,2),burst:0,bt:0,age:0,inp:{thr:0,brk:0,steer:0,hand:0},pv:{x:0,z:0,y:0},stuck:0,rev:0,flip:0,dead:false,deadT:0,tu:yaw,aim:0,tele:0,locked:null,side:Math.random()<.5?-1:1,deployed:false,t:0,hold:false};
    En.E.push(e);return e};
  const TUR=[[-84,Z.fac+84,23],[84,Z.fac+84,23],[-28,Z.fac+24,10],[28,Z.fac+24,10]];
  En.sentries=on=>{for(const s of En.T){scene.remove(s.m)}En.T.length=0;if(!on)return;for(const[x,z,h]of TUR){const g=new THREE.Group();g.position.set(x,h,z);scene.add(g);let tu;
      if(En.models.sentry){const m=En.clone(En.models.sentry);m.rotation.y=Math.PI;m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m),sz=bb.getSize(new THREE.Vector3());m.scale.multiplyScalar(2.4/Math.max(sz.x,sz.z,.01));m.updateMatrixWorld(true);bb.setFromObject(m);m.position.y-=bb.min.y;m.traverse(o=>{if(o.isMesh)o.castShadow=true});
        const w=new THREE.Group();w.add(m);g.add(w);let n=null;m.traverse(o=>{if(!n&&/turret/i.test(o.name))n=o});tu=n||w}
      else{box(1.6,1,1.6,0x333,0,.5,0,g);tu=new THREE.Group();tu.position.y=1.2;g.add(tu);box(.9,.6,.9,0x444,0,0,0,tu);box(.14,.14,1.8,0x111,0,.05,-1.2,tu)}
      En.T.push({m:g,tu,x,y:h+1.3,z,hp:50,cd:rnd(1,3),state:0,t:0,yaw:0,burst:0,bt:0,alive:true})}};
  const tracerG=new THREE.BoxGeometry(.07,.07,2.6),tracerM=new THREE.MeshBasicMaterial({color:0xffd070,blending:THREE.AdditiveBlending,transparent:true,opacity:.95,depthWrite:false});
  function fire(from,target,tv,vel,dmg,spread){const d=Math.hypot(target.x-from.x,target.z-from.z),tt=d/vel;const tx=target.x+tv.x*tt+rnd(-spread,spread)*d,ty=target.y+rnd(-spread,spread)*d*.5+.5*9.81*tt*tt*0,tz=target.z+tv.z*tt+rnd(-spread,spread)*d;
    const dir=new THREE.Vector3(tx-from.x,ty-from.y,tz-from.z).normalize(),m=new THREE.Mesh(tracerG,tracerM);m.position.copy(from);m.lookAt(from.clone().add(dir));scene.add(m);En.BUL.push({m,p:from.clone(),v:dir.multiplyScalar(vel),life:1.6,dmg});A.shot(false);FX.fire.emit(from.x,from.y,from.z,0,0,0,1.1,.08,{r:1,g:.8,b:.4,grow:1,drag:5,alpha:.9})}
  const shG=new THREE.SphereGeometry(.35,10,8),shM=new THREE.MeshStandardMaterial({color:0x222,emissive:0xff6a1a,emissiveIntensity:1.2});
  function shell(from,target,tv){const d=Math.hypot(target.x-from.x,target.z-from.z),vel=115,tt=d/vel;const tx=target.x+tv.x*tt*.9,tz=target.z+tv.z*tt*.9,ty=target.y+.5*9.81*tt*tt;
    const dir=new THREE.Vector3(tx-from.x,ty-from.y,tz-from.z).normalize(),m=new THREE.Mesh(shG,shM);m.position.copy(from);scene.add(m);En.SH.push({m,p:from.clone(),v:dir.multiplyScalar(vel),life:5});A.shot(true);FX.fire.emit(from.x,from.y,from.z,0,1,0,5,.25,{r:1,g:.7,b:.3,grow:2,drag:3,alpha:.9});ctx.shake(.6)}
  const laserG=new THREE.BoxGeometry(.05,.05,1);
  function laser(i){if(!En.lasers[i]){const m=new THREE.Mesh(laserG,new THREE.MeshBasicMaterial({color:0xff2a1a,blending:THREE.AdditiveBlending,transparent:true,opacity:.8,depthWrite:false}));m.visible=false;scene.add(m);En.lasers[i]=m}return En.lasers[i]}
  function aimLaser(m,from,to,on,pulse){if(!on){m.visible=false;return}m.visible=true;const d=from.distanceTo(to);m.position.copy(from).lerp(to,.5);m.scale.set(1,1,d);m.lookAt(to);m.material.opacity=.45+.4*Math.sin(pulse*30)}
  const _p=new THREE.Vector3(),_q=new THREE.Vector3(),_r=new THREE.Vector3();
  function think(e,P,dt){const s=e.sim,F=s.frame(),t=s.body.translation(),fs=s.fwdSpeed,dx=P.x-t.x,dz=P.z-t.z,dist=Math.hypot(dx,dz);let tx=P.x,tz=P.z,vd=40,hand=0;
    const pf={x:-Math.sin(P.yaw),z:-Math.cos(P.yaw)},pr={x:pf.z*-1,z:pf.x};
    if(e.role==="rammer"){const lead=clamp(dist/(P.speed+20),0,1.2);tx=P.x+P.vx*lead;tz=P.z+P.vz*lead;vd=clamp(P.speed+14,20,46);if(dist<9&&P.speed<6)vd=30}
    else if(e.role==="gunner"){const D=e.type==="technical"?34:26;e.t+=dt;tx=P.x+pr.x*e.side*20-pf.x*D;tz=P.z+pr.z*e.side*20-pf.z*D;if(dist>140)vd=48;else vd=clamp(P.speed*1.05+(dist-D)*.4,10,44);if(Math.sin(e.t*.6)>.7)e.side*=-1}
    else if(e.role==="convoy"){tx=roadX(t.z-60);tz=t.z-60;if(e.type==="truck"){tx=P.z<t.z?roadX(t.z+60):roadX(t.z-60);tz=P.z<t.z?t.z+60:t.z-60;}vd=21;if(e.type==="technical"){tx=P.x;tz=P.z;vd=clamp(P.speed+6,18,40)}}
    else if(e.role==="chase")vd=clamp(P.speed+10,20,44);
    else if(e.role==="block"||e.role==="tank"){e.hold=true;vd=0}
    else if(e.role==="retreat"){tx=t.x+(t.x-P.x);tz=t.z+(t.z-P.z);vd=30}
    if((e.role==="rammer"||e.role==="gunner"||e.role==="chase")&&dist>70)vd=Math.max(vd,clamp(P.speed+10+(dist-70)*.12,24,52));
    let avoid=0;for(const a of[-.45,0,.45]){const ca=Math.cos(a),sa=Math.sin(a),f=F.f,l=F.l,dir={x:f.x*ca+l.x*sa,y:0,z:f.z*ca+l.z*sa},len=8+Math.abs(fs)*.8;
      const hit=world.castRay(new RAPIER.Ray({x:t.x,y:t.y+.3,z:t.z},dir),len,true,undefined,undefined,s.col,s.body);
      if(hit&&hit.timeOfImpact<len){const w=1-hit.timeOfImpact/len;avoid+=(a===0?(e.side):-Math.sign(a))*w*1.6;if(a===0)vd*=1-.5*w}}
    const lf=dx*F.f.x+dz*F.f.z,ll=dx*F.l.x+dz*F.l.z;let tdx=tx-t.x,tdz=tz-t.z;const tf=tdx*F.f.x+tdz*F.f.z,tl=tdx*F.l.x+tdz*F.l.z;
    const err=Math.atan2(tl,tf);let steer=clamp(err*2.2+avoid,-1,1);
    const ev=vd-fs;let thr=clamp(ev*.22,0,1),brk=ev<-2.5?clamp(-ev*.18,0,1):0;if(e.hold){thr=0;brk=1;hand=1}
    if(!e.hold&&Math.abs(fs)<.9&&thr>.4)e.stuck+=dt;else if(Math.abs(fs)>2)e.stuck=0;
    if(e.stuck>1.6){e.rev=1.3;e.stuck=0}
    if(e.rev>0){e.rev-=dt;thr=0;brk=1;steer=-steer}
    e.inp={thr,brk,steer,hand}}
  let tick=0;
  En.step=(dt,P)=>{tick++;for(const e of En.E){e.pv.x=e.sim.body.linvel().x;e.pv.z=e.sim.body.linvel().z;e.pv.y=e.sim.body.linvel().y;
      if(e.dead){e.sim.step(dt,{thr:0,brk:.4,steer:0,hand:1});continue}
      if(tick%6===(e.age|0)%6)think(e,P,dt*6);e.sim.step(dt,e.inp);e.age+=dt}}
  En.post=(dt)=>{for(const e of En.E){if(e.dead)continue;const v=e.sim.body.linvel(),dv=Math.hypot(v.x-e.pv.x,v.z-e.pv.z);
      if(dv>3.2){const J=(dv-2.5)*e.c.mass;e.hp-=J/230;e.hitFlash=.2;if(dv>6)A.hit(.5)}
      if(e.pv.y<-9&&v.y>-3){e.hp-=(-e.pv.y-9)*5}}}
  const tp=new THREE.Vector3();
  En.update=(dt,P,active)=>{const E=En.E;En.warn=0;
    playerBullets(dt);
    for(let i=E.length-1;i>=0;i--){const e=E[i],s=e.sim,t=s.body.translation(),F=s.frame(),v=s.body.linvel();e.m.position.set(t.x,t.y,t.z);const q=F.q;e.m.quaternion.set(q.x,q.y,q.z,q.w);
      for(let k=0;k<4;k++){const w=e.m.userData.wheels[k];w.pv.rotation.x=-s.spinAngle[k];if(w.front)w.pv.rotation.y=s.steerAng[k];w.pv.position.y=w.y0+(s.L0-s.len[k])}
      FX.wheelDust(s,dt);
      const dist=Math.hypot(P.x-t.x,P.z-t.z);
      if(F.u.y<.3&&!e.dead){e.flip+=dt;if(e.flip>1.6)e.hp=0}else e.flip=0;
      if(e.hp<=0&&!e.dead){e.dead=true;e.deadT=0;FX.explode(t.x,t.y+1,t.z,e.type==="truck"||e.type==="tank"?10:6);A.boom(e.type==="tank"?1.5:1);ctx.shake(clamp(14/Math.max(dist,8),0,1));
        s.body.applyImpulse({x:rnd(-1,1)*e.c.mass*1.5,y:e.c.mass*(e.type==="truck"?2.5:4),z:rnd(-1,1)*e.c.mass*1.5},true);ctx.onKill&&ctx.onKill(e);
        if(e.m.userData.turret)e.m.userData.turret.rotation.z=.5}
      if(e.dead){e.deadT+=dt;if(Math.random()<dt*14)FX.flame(t.x,t.y+.6,t.z,1.6);if(Math.random()<dt*10)FX.smoke(t.x,t.y+1,t.z,2.4);if(e.deadT>7){s.remove();scene.remove(e.m);E.splice(i,1)}continue}
      if(dist>520&&P.z<t.z){s.remove();scene.remove(e.m);E.splice(i,1);continue}
      const pos=_p.set(t.x,t.y,t.z);
      if(e.c.gun&&active&&dist<e.c.gun.range&&F.u.y>.6){const g=e.c.gun;e.cd-=dt;
        if(e.burst>0){e.bt-=dt;if(e.bt<=0){e.bt=g.gap;e.burst--;tp.set(t.x+F.f.x*1.2,t.y+1.4,t.z+F.f.z*1.2);fire(tp,{x:P.x,y:P.y+.5,z:P.z},{x:P.vx,z:P.vz},g.vel,g.dmg,g.spread*(e.type==="technical"?.9:1.1))}}
        else if(e.cd<=0){e.burst=g.burst;e.cd=g.cd+rnd(0,1.2)}
        const tu=e.m.userData.turret;if(tu){const lx=P.x-t.x,lz=P.z-t.z,ang=Math.atan2(-lx,-lz),body=Math.atan2(-F.f.x,-F.f.z);tu.rotation.y=angLerp(tu.rotation.y,angLerp(0,ang-body,1),.15)}}
      if(e.role==="tank"&&active&&dist<260){const tu=e.m.userData.turret,mz=e.m.userData.muzzle;e.cd-=dt;
        const want=Math.atan2(-(P.x-t.x),-(P.z-t.z)),body=Math.atan2(-F.f.x,-F.f.z);
        if(e.tele<=0){e.tu=angLerp(e.tu,want,Math.min(1,dt*.7));if(e.cd<=0){e.tele=1.5;e.cd=4+rnd(0,1.5)}}
        tu.rotation.y=e.tu-body;mz.getWorldPosition(tp);
        if(e.tele>0){e.tele-=dt;En.warn=Math.max(En.warn,e.tele<.35?2:1);const lead=dist/115;if(e.tele>.35||!e.locked)e.locked=new THREE.Vector3(P.x+P.vx*lead*.9,P.y,P.z+P.vz*lead*.9);aimLaser(laser(i),tp,e.locked,true,e.tele);if(e.tele<=0){aimLaser(laser(i),tp,e.locked,false,0);shell(tp.clone(),e.locked,{x:0,z:0});}}
        else aimLaser(laser(i),tp,tp,false,0)}
      if(e.role==="convoy"&&e.type==="truck"&&!e.deployed&&dist<130){e.deployed=true;e.deployT=0}
      if(e.deployed&&e.deployT!==undefined){e.deployT+=dt;const r=e.m.userData.ramp;if(r)r.rotation.x=lerp(r.rotation.x,.25,dt*2);
        if(!e.spawned&&e.deployT>1.4){e.spawned=true;const yaw=Math.atan2(-F.f.x,-F.f.z);for(let k=0;k<2;k++){const bx=t.x+F.f.x*-6+F.l.x*(k?1.2:-1.2),bz=t.z+F.f.z*-6+F.l.z*(k?1.2:-1.2);const b=En.spawn("buggy",bx,bz,yaw+Math.PI,"gunner");b.sim.body.setLinvel({x:v.x,y:0,z:v.z},true)}ctx.say&&ctx.say("HANDLER: The truck's deploying buggies behind you!")}}
      if(e.hitFlash>0)e.hitFlash-=dt}
    for(let i=En.T.length-1;i>=0;i--){const s=En.T[i];if(!s.alive)continue;const dx=P.x-s.x,dz=P.z-s.z,d=Math.hypot(dx,dz);const lk=laser(20+i);
      if(!active||d>170){aimLaser(lk,tp,tp,false,0);s.state=0;continue}
      const mz=_p.set(s.x-Math.sin(s.yaw)*1.8,s.y,s.z-Math.cos(s.yaw)*1.8);
      const tx=s.state>=1&&s.locked?s.lock.x:P.x,tz=s.state>=1&&s.locked?s.lock.z:P.z;
      s.yaw=angLerp(s.yaw,Math.atan2(-(tx-s.x),-(tz-s.z)),Math.min(1,dt*(s.locked?3:s.state===1?1.2:1.6)));s.tu.rotation.y=s.yaw;tp.copy(mz);
      _r.set(P.x-tp.x,P.y+.6-tp.y,P.z-tp.z);const L=_r.length();_r.divideScalar(L||1);
      const rh=world.castRay(new RAPIER.Ray({x:tp.x,y:tp.y,z:tp.z},{x:_r.x,y:_r.y,z:_r.z}),L,true,undefined,undefined,undefined,ctx.playerBody);
      const los=!(rh&&rh.timeOfImpact>2&&rh.timeOfImpact<L-3);
      if(s.state===0){s.cd-=dt;aimLaser(lk,tp,tp,false,0);if(s.cd<=0&&los){s.state=1;s.t=1.3;s.locked=false}}
      else if(s.state===1){
        if(!los&&!s.locked){s.state=0;s.cd=.9;aimLaser(lk,tp,tp,false,0);continue}
        s.t-=dt;En.warn=Math.max(En.warn,s.locked?2:1);
        if(!s.locked&&s.t<=.55){s.locked=true;const tt=L/190;s.lock=new THREE.Vector3(P.x+P.vx*tt,P.y+.6,P.z+P.vz*tt)}
        _q.copy(s.locked?s.lock:_q.set(P.x,P.y+.6,P.z));aimLaser(lk,tp,_q,true,s.locked?s.t*3:s.t);
        if(s.t<=0){s.state=2;s.burst=9;s.bt=0;aimLaser(lk,tp,_q,false,0)}}
      else if(s.state===2){En.warn=Math.max(En.warn,2);s.bt-=dt;if(s.bt<=0){s.bt=.08;s.burst--;fire(tp,s.lock,{x:0,z:0},190,3.5,.022);if(s.burst<=0){s.state=0;s.locked=false;s.cd=2.4+rnd(0,1.6)}}}}
    for(let i=En.BUL.length-1;i>=0;i--){const b=En.BUL[i];const o=b.p.clone();b.p.addScaledVector(b.v,dt);b.m.position.copy(b.p);b.life-=dt;
      let hit=b.life<=0||b.p.y<terrain(b.p.x,b.p.z)+.1;
      if(!hit&&P.alive){const ab=_q.copy(b.p).sub(o),ap=_r.set(P.x-o.x,P.y+.3-o.y,P.z-o.z),k=clamp(ap.dot(ab)/Math.max(ab.lengthSq(),1e-6),0,1),dx=o.x+ab.x*k-P.x,dy=o.y+ab.y*k-P.y-.3,dz=o.z+ab.z*k-P.z;
        if(dx*dx+dy*dy+dz*dz<2.6){ctx.hurt(b.dmg);A.hit(.6);for(let j=0;j<3;j++)FX.fire.emit(b.p.x,b.p.y,b.p.z,rnd(-4,4),rnd(1,5),rnd(-4,4),.25,.4,{r:1,g:.8,b:.4,grow:0,grav:12,alpha:1});hit=true}}
      if(hit){scene.remove(b.m);En.BUL.splice(i,1)}}
    for(let i=En.SH.length-1;i>=0;i--){const s=En.SH[i];s.v.y-=9.81*dt;s.p.addScaledVector(s.v,dt);s.m.position.copy(s.p);s.life-=dt;FX.dust.emit(s.p.x,s.p.y,s.p.z,0,0,0,.9,.6,{r:.5,g:.5,b:.5,grow:2,alpha:.3});
      const dP=Math.hypot(s.p.x-P.x,s.p.y-P.y,s.p.z-P.z);
      if(s.life<=0||s.p.y<terrain(s.p.x,s.p.z)+.2||(P.alive&&dP<3)){const r=11;FX.explode(s.p.x,s.p.y,s.p.z,8);A.boom(1.3);ctx.shake(clamp(30/Math.max(dP,6),0,1.2));
        if(P.alive&&dP<r){const k=1-dP/r;ctx.hurt(48*k);const n=ctx.playerBody;if(n){const dx=P.x-s.p.x,dz=P.z-s.p.z,l=Math.hypot(dx,dz)||1;n.applyImpulse({x:dx/l*P.mass*7*k,y:P.mass*5*k,z:dz/l*P.mass*7*k},true)}}
        scene.remove(s.m);En.SH.splice(i,1)}}
    for(const m of En.lasers)if(m&&m.visible&&!En.E.length&&!En.T.length)m.visible=false}
  En.clearAll=()=>{for(const e of En.E){e.sim.remove();scene.remove(e.m)}En.E.length=0;for(const b of En.BUL)scene.remove(b.m);En.BUL.length=0;for(const s of En.SH)scene.remove(s.m);En.SH.length=0;for(const l of En.lasers)if(l)l.visible=false;En.sentries(false)};
  En.cullBehind=(pz,gap)=>{for(const e of En.E)if(!e.dead&&e.sim.body.translation().z>pz+gap)e.hp=-1e9,e.silent=true};
  const ENC=[
    {z:-250,run:P=>{for(const s of[-1,1]){const z=P.z-95-(s>0?18:0),e=En.spawn("rammer",roadX(z)+s*30,z,Math.PI);e.sim.body.setLinvel({x:-s*3,y:0,z:24},true)}ctx.say("HANDLER: Two fast movers closing from the flanks – they'll try to ram you. Shoot them or sidestep!")}},
    {z:-520,run:P=>{const z=P.z-250,s=Math.random()<.5?-1:1;En.spawn("tank",roadX(z)+s*55,z,s*1.2,"tank");ctx.say("HANDLER: Armour on the ridge. Watch for the red laser – that's your warning. Move!")}},
    {z:-790,run:P=>{const z=P.z-300;const t=En.spawn("truck",roadX(z),z,0,"convoy");t.sim.setPose(roadX(z),terrain(roadX(z),z)+1.1,z,Math.PI);En.spawn("technical",roadX(z+25)+5,z+25,Math.PI,"convoy").sim.setPose(roadX(z+25)+5,terrain(roadX(z+25),z+25)+1,z+25,Math.PI);ctx.say("HANDLER: Enemy convoy on the road. That truck is carrying more than cargo.")}},
    {z:-1040,run:P=>{for(let k=0;k<3;k++){const e=En.spawn("buggy",P.x+(k-1)*34,P.z-120-k*22,Math.PI);e.sim.body.setLinvel({x:0,y:0,z:22},true)}const z=P.z-260;En.spawn("tank",roadX(z)-50,z,-1.2,"tank")}},
    {z:-1260,run:P=>{const z=Z.fac+150;En.spawn("technical",-30,z,0,"gunner");En.spawn("tank",roadX(z)+45,z-10,.9,"tank");ctx.say("HANDLER: Gate guards. Punch through – the perimeter's just ahead.")}}];
  En.script=P=>{for(const e of ENC)if(!e.done&&P.z<e.z){e.done=true;e.run(P)}};
  En.resetScript=()=>{for(const e of ENC)e.done=false};
  En.skipScript=z=>{for(const e of ENC)if(e.z>z)e.done=true};
  En.reinforce=P=>{const z=Z.fac+60;for(let k=0;k<2;k++)En.spawn("buggy",(k-.5)*20,z+k*14,Math.PI,"chase");
    const bz=Z.fac-150;for(const x of[-12,12]){const b=En.spawn("technical",x,bz,Math.PI*.5,"block");b.sim.setPose(x*1.5,terrain(x,bz)+1,bz,Math.PI*.5)}};
  En.PB=[];
  const pbG=new THREE.BoxGeometry(.07,.07,2.4),pbM=new THREE.MeshBasicMaterial({color:0xa8f4ff,blending:THREE.AdditiveBlending,transparent:true,opacity:.95,depthWrite:false});
  En.shoot=(from,dir)=>{const m=new THREE.Mesh(pbG,pbM);m.position.copy(from);m.lookAt(from.clone().add(dir));scene.add(m);En.PB.push({m,p:from.clone(),v:dir.clone().multiplyScalar(300),life:.85,dmg:3.6})};
  En.pickTarget=(P,f,maxD=230,cone=.42)=>{let best=null,bs=1e9;const fl=Math.hypot(f.x,f.z)||1,fx=f.x/fl,fz=f.z/fl;
    const test=(x,y,z,vx,vz)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<4||d>maxD)return;const a=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1));if(a>cone)return;const sc=a*3+d/maxD;if(sc<bs){bs=sc;best={x,y,z,vx,vz,d}}};
    for(const e of En.E)if(!e.dead){const t=e.sim.body.translation(),v=e.sim.body.linvel();test(t.x,t.y+.6,t.z,v.x,v.z)}
    for(const s of En.T)if(s.alive)test(s.x,s.y,s.z,0,0);for(const t of En.X)if(t.alive&&t.active)test(t.x,t.y,t.z,0,0);return best};
  function killSentry(s,i){s.alive=false;scene.remove(s.m);FX.explode(s.x,s.y,s.z,4);A.boom(1);ctx.shake(.35);ctx.onKill&&ctx.onKill({type:"sentry"});if(En.lasers[20+i])En.lasers[20+i].visible=false}
  function playerBullets(dt){
    for(let i=En.PB.length-1;i>=0;i--){const b=En.PB[i],o=b.p.clone();b.p.addScaledVector(b.v,dt);b.m.position.copy(b.p);b.life-=dt;
      let hit=b.life<=0;if(!hit&&b.p.y<terrain(b.p.x,b.p.z)+.1){hit=true;FX.dust.emit(b.p.x,b.p.y+.2,b.p.z,rnd(-1,1),rnd(1,3),rnd(-1,1),.6,.5,{r:.8,g:.68,b:.5,grow:2,alpha:.2})}
      if(!hit){const ab=_q.copy(b.p).sub(o),L2=Math.max(ab.lengthSq(),1e-6);
        const seg=(cx,cy,cz,r)=>{const k=clamp(((cx-o.x)*ab.x+(cy-o.y)*ab.y+(cz-o.z)*ab.z)/L2,0,1),dx=o.x+ab.x*k-cx,dy=o.y+ab.y*k-cy,dz=o.z+ab.z*k-cz;return dx*dx+dy*dy+dz*dz<r*r};
        const spark=()=>{for(let j=0;j<3;j++)FX.fire.emit(b.p.x,b.p.y,b.p.z,rnd(-5,5),rnd(1,5),rnd(-5,5),.22,.35,{r:1,g:.85,b:.5,grow:0,grav:12,alpha:1})};
        for(const e of En.E){if(e.dead)continue;const t=e.sim.body.translation(),r=e.type==="truck"?3.4:e.type==="tank"?3.2:e.type==="technical"?2.3:1.9;
          if(seg(t.x,t.y+.6,t.z,r)){e.hp-=b.dmg;e.hitFlash=.15;spark();A.hit(.25);hit=true;break}}
        if(!hit)for(let k=0;k<En.T.length;k++){const s=En.T[k];if(!s.alive)continue;if(seg(s.x,s.y,s.z,2)){s.hp-=b.dmg;spark();A.hit(.3);hit=true;if(s.hp<=0)killSentry(s,k);break}}
        if(!hit)for(const t of En.X){if(!t.alive||!t.active)continue;if(seg(t.x,t.y,t.z,t.r)){t.hp-=b.dmg;spark();A.hit(.3);hit=true;if(t.hp<=0)t.kill();break}}}
      if(hit){scene.remove(b.m);En.PB.splice(i,1)}}}
  const _clr=En.clearAll;En.clearAll=()=>{for(const b of En.PB)scene.remove(b.m);En.PB.length=0;_clr()};
  return En}
