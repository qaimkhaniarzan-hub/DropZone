import {terrain,trackX,clamp,lerp,rnd} from "./core.js";
const UL=16,GAP=1.5,PITCH=UL+GAP,TLEN=1100,S0=180,S_HIDE=1050,S_GONE=1062,S_PORTAL=1030,NU=7;
export function createTrain(ctx,W){
  const {THREE,RAPIER,world,scene,FX,A}=ctx;
  const shake=ctx.shake||(()=>{});
  const T={state:"idle",armed:false,link:0,hitN:0,done:false,v:0,vBase:18,vBoost:29,s:S0,ev:[],cx:0,cz:-440,cyaw:0,rel:0,impact:0,t:0};
  const TAB=[];
  {let z=-300;const sl=zz=>(trackX(zz+1)-trackX(zz-1))/2;
   for(let s=0;s<=TLEN;s++){const m=sl(z),n=Math.sqrt(1+m*m);TAB.push({x:trackX(z),z,yaw:Math.atan(m)});z-=1/n}}
  const at=s=>{s=clamp(s,0,TLEN-1.001);const i=Math.floor(s),f=s-i,a=TAB[i],b=TAB[i+1];return{x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),yaw:lerp(a.yaw,b.yaw,f)}};
  const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:.35},o));
  const emis=(c,i=2)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:.5});
  const box=(w,h,d,c,x,y,z,p)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==="object"?c:mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
  const strip=(o0,o1,dy,material,send)=>{
    const pos=[],idx=[];let n=0;
    for(let s=0;s<=send;s+=2,n++){const c=at(s),rx=Math.cos(c.yaw),rz=-Math.sin(c.yaw);
      for(const o of[o0,o1]){const x=c.x+rx*o,z=c.z+rz*o;pos.push(x,terrain(x,z)+dy,z)}}
    for(let i=0;i<n-1;i++){const a=i*2,b=a+1,c2=a+2,d=a+3;idx.push(a,b,c2,b,d,c2)}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.receiveShadow=true;scene.add(m)};
  const poly={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};
  strip(-2.3,2.3,.07,new THREE.MeshStandardMaterial({color:0x5a5248,roughness:1,...poly}),S_PORTAL+10);
  for(const o of[-.8,.62])strip(o,o+.18,.34,new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:.4,metalness:.8,...poly}),S_PORTAL+10);
  {const n=Math.floor((S_PORTAL+10)/2.2),sl=new THREE.InstancedMesh(new THREE.BoxGeometry(3.3,.16,.45),mat(0x3a2f26,{roughness:1,metalness:0}),n),d=new THREE.Object3D();
   for(let i=0;i<n;i++){const c=at(i*2.2);d.position.set(c.x,terrain(c.x,c.z)+.2,c.z);d.rotation.set(0,c.yaw,0);d.updateMatrix();sl.setMatrixAt(i,d.matrix)}
   scene.add(sl)}
  {const c=at(S_PORTAL),g=new THREE.Group();g.position.set(c.x,terrain(c.x,c.z),c.z);g.rotation.y=c.yaw;scene.add(g);
   for(const sx of[-1,1])box(3.2,9,6,0x8a8d90,sx*4.8,4.5,0,g);
   box(13,3.2,6,0x8a8d90,0,10.4,0,g);box(8,8.4,1,0x0b0b0c,0,4.2,3.2,g)}
  const kinds=["loco","tank","box","flat","box","flat","cargo"],units=[];
  const build=k=>{
    const g=new THREE.Group();g.rotation.order="YXZ";scene.add(g);
    box(3,.5,UL-.6,0x2a2d31,0,.9,0,g);
    for(const bz of[-5.5,5.5])for(const bx of[-1.05,1.05])box(.45,.7,2.6,0x15171a,bx,.42,bz,g);
    if(k==="loco"){
      box(3.4,3.6,UL-2,0xc04030,0,3,1,g);box(3.4,2.4,5,0xa82a20,0,5.4,4,g);box(3,.3,4.4,0x222222,0,6.8,4,g);
      box(1.4,1.1,.12,emis(0xfff2c0,2.5),0,3.5,-7.1,g);box(.8,2.6,.8,0x222222,0,5.6,-3,g);
      box(3.6,.1,4.4,emis(0xff5020,1.4),0,7.1,4,g)}
    else if(k==="box"){const hue=[0x4a5a3a,0x6a4a2a,0x3d4f63][Math.floor(Math.random()*3)];
      box(3.4,4.2,UL-1,hue,0,3.1,0,g);
      for(const sx of[-1,1])box(.05,4,UL-1.2,0x1a1d22,sx*1.72,3.1,0,g);
      box(3.4,.15,UL-1.2,0x1a1d22,0,5.25,0,g)}
    else if(k==="tank"){const m=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,UL-2.4,18),mat(0x4a505a));m.rotation.x=Math.PI/2;m.position.y=3;m.castShadow=true;g.add(m);
      box(1.4,.4,UL-2.4,0x2a2e34,0,4.05,0,g);
      for(const sx of[-1,1]){const cap=new THREE.Mesh(new THREE.SphereGeometry(.6,12,8),mat(0x777a80));cap.position.set(sx*1.5,3,0);cap.castShadow=true;g.add(cap)}}
    else if(k==="flat"){for(let i=0;i<3;i++)box(2.8,1.9,3.6,[0x7a6a3a,0x4a5a3a,0x6a3a2a][i],0,2.15,-5+i*5,g);
      box(3.2,.05,UL-1,0x1a1d22,0,3.3,0,g)}
    else if(k==="cargo"){
      box(3.2,.4,UL-1,0x7a2a22,0,1.5,0,g);
      box(3.3,1.4,UL-1.2,0x8a3a2a,0,2.4,0,g);
      box(3.4,1.2,UL-1.5,0xa04030,0,3.7,0,g);
      T.crate=box(3.6,2.8,3.8,emis(0x66f4ff,2),0,5.7,0,g);
for(const sx of[-1.85,1.85])for(const z of[-1.35,-.45,.45,1.35])box(.12,2.9,.14,0x2a2f36,sx,5.7,z,g);
for(const sx of[-1.9,1.9])box(.14,.34,3.7,0xd88a1a,sx,4.55,0,g);
box(3.7,.22,.3,0x2a2f36,0,7.05,-1.5,g);box(3.7,.22,.3,0x2a2f36,0,7.05,1.5,g);
      const core=new THREE.Mesh(new THREE.TorusGeometry(.5,.06,8,20),emis(0x88f8ff,2.5));core.rotation.x=Math.PI/2;core.position.y=5.5;g.add(core);T.crateCore=core;
      box(4,.2,4,0xe6b400,0,3,0,g);
      box(2.4,.08,4.2,emis(0xff5a1a,1.6),0,3.12,0,g)}
    const body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-900,0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.7,2.2,UL/2).setTranslation(0,2.4,0).setFriction(.4),body);
    if(k==="cargo")
      world.createCollider(RAPIER.ColliderDesc.cuboid(2.4,2.6,UL/2-1).setTranslation(0,5,0).setFriction(.4).setRestitution(.2),body);
    return{g,body,k}};
  for(const k of kinds)units.push(build(k));
  const beam=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),
    new THREE.LineBasicMaterial({color:0xff5a1a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
  beam.frustumCulled=false;beam.visible=false;scene.add(beam);
  const arrow=new THREE.ArrowHelper(new THREE.Vector3(0,0,-1),new THREE.Vector3(),2.5,0xffcc44,1,.6);
  arrow.visible=false;scene.add(arrow);
  const place=()=>{
    for(let i=0;i<NU;i++){
      const u=units[i],s=T.s+(NU-1-i)*PITCH;
      if(T.state==="gone"||s>S_HIDE){u.g.visible=false;u.body.setNextKinematicTranslation({x:0,y:-900,z:0});continue}
      u.g.visible=true;
      const c=at(s),fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),y1=terrain(c.x+fx*8,c.z+fz*8),y2=terrain(c.x-fx*8,c.z-fz*8);
      u.g.position.set(c.x,(y1+y2)/2+.3,c.z);u.g.rotation.set(Math.atan2(y1-y2,16),c.yaw,0);
      u.body.setNextKinematicTranslation(u.g.position);u.body.setNextKinematicRotation(u.g.quaternion);
      if(i===NU-1){T.cx=c.x;T.cz=c.z;T.cyaw=c.yaw;T.cy=u.g.position.y}
      if(i===0){T.lx=c.x;T.ly=u.g.position.y+6;T.lz=c.z}}};
  T.step=h=>{
    if(T.state==="run"){
      T.v=Math.min(T.v,T.vBase+8*h);T.s+=T.v*h;
      if(T.s>S_GONE){T.state="gone";if(!T.done)T.ev.push("lost")}}
    place()};
  T.update=(dt,P)=>{
    T.t+=dt;
    if(T.armed&&!T.done){
      const behind=P.z-T.cz,fwdv=P.vz;
      if(T.state==="idle"&&behind<160&&behind>-40&&P.alive){T.state="run";T.v=T.vBase;A.flyby()}
      if(T.state==="run"){
        const rel=fwdv-T.v;
        T.rel=rel;
        T.v=clamp(T.v+(rel<-2?-3.5*dt:rel>2?1.2*dt:0)*(P.alive?1:2),T.vBase*.55,T.vBoost);
      }}
    const yaw=T.cyaw,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),dx=P.x-T.cx,dz=P.z-T.cz;
    const along=dx*fx+dz*fz;
    const lat=dx*rx+dz*rz;
    T.along=along;T.lat=lat;
    const live=T.armed&&!T.done&&T.state==="run";
    const closeBack=live&&along>-12&&along<6&&Math.abs(lat)<3.5;
    if(closeBack&&P.alive){
      const closing=T.rel<-4?-T.rel:0;
      T.impact=Math.max(T.impact,closing);
      if(closing>3){T.hitN++;T.link=clamp(T.link+dt*1.6,0,1);shake(.15);A.boom(.4);
        for(let i=0;i<5;i++)FX.fire.emit(T.cx+rx*lat+fx*(along-3),T.cy+4,T.cz+rz*lat+fz*(along-3),fx*rnd(2,5)+rnd(-1,1),rnd(1,3),fz*rnd(2,5)+rnd(-1,1),.4,.4,{r:.9,g:.7,b:.4,grow:1.5,alpha:.9})}
      if(T.link>=1){T.done=true;T.ev.push("codes")}}
    else if(live){T.link=clamp(T.link-dt*.4,0,1)}
    if(T.crate)T.crate.material.emissiveIntensity=T.done?.15:1.6+1.2*Math.sin(T.t*4.5);
    if(T.crateCore){T.crateCore.rotation.z=T.t*1.4;T.crateCore.material.emissiveIntensity=1.6+1.4*Math.sin(T.t*5)}
    beam.visible=live&&closeBack&&!T.done;
    if(beam.visible){const a=beam.geometry.attributes.position;a.setXYZ(0,T.cx,T.cy+4.5,T.cz);a.setXYZ(1,P.x,P.y+.8,P.z);a.needsUpdate=true;beam.material.opacity=.35+.65*T.link}
    arrow.visible=live&&!closeBack&&!T.done;
    if(arrow.visible){arrow.position.set(T.cx,T.cy+4,T.cz);arrow.setDirection(new THREE.Vector3(fx,0,fz));arrow.setLength(3.5,.6);}
    if(T.state==="run"&&Math.random()<dt*8&&units[0].g.visible)FX.smoke(T.lx,T.ly,T.lz,2.3)};
  T.hud=()=>{
    if(!T.armed)return"";
    if(T.state==="idle")return"close the gap from behind";
    if(T.state==="gone")return"";
    const r=T.rel*3.6;
    if(T.armed&&!T.done)return`ram the glowing crate car from behind · gap ${(T.along|0).toFixed(0)} m · slam ${Math.round(T.link*100)}%`;
    return`holding ${r.toFixed(0)} km/h`};
  T.arm=()=>{T.armed=true};
  T.pop=()=>T.ev.splice(0);
  T.reset=()=>{T.state="idle";T.armed=false;T.link=0;T.hitN=0;T.done=false;T.v=0;T.s=S0;T.impact=0;T.ev.length=0;beam.visible=false;arrow.visible=false;place()};
  T.hide=()=>{T.state="gone";T.armed=false;T.ev.length=0;beam.visible=false;arrow.visible=false;place()};
  T.reset();
  return T}
