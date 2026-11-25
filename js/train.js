import {terrain,trackX,clamp,lerp} from "./core.js";
const UL=16,GAP=1.5,PITCH=UL+GAP,TLEN=1100,S0=260,S_HIDE=1050,S_GONE=1062,S_PORTAL=1030,NU=7;
export function createTrain(ctx,W){
  const {THREE,RAPIER,world,scene,FX,A}=ctx;
  const T={state:"idle",armed:false,link:0,done:false,v:0,vt:34,s:S0,ev:[],cx:0,cz:-560,cyaw:0,rel:0,inZone:false,along:0,lat:0,t:0};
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
  const kinds=["loco","box","tank","box","flat","box","cargo"],units=[];
  const build=k=>{
    const g=new THREE.Group();g.rotation.order="YXZ";scene.add(g);
    box(3,.5,UL-.6,0x2a2d31,0,.9,0,g);
    for(const bz of[-5.5,5.5])for(const bx of[-1.05,1.05])box(.45,.7,2.6,0x15171a,bx,.42,bz,g);
    if(k==="loco"){
      box(3.2,2.8,UL-2,0xb4382c,0,2.5,1,g);box(3.2,1.8,5,0xa03025,0,4.7,4,g);box(2.7,.25,4.4,0x222222,0,5.7,4,g);
      box(1.2,.9,.12,emis(0xfff2c0,2.5),0,3.2,-7.1,g);box(.6,2.2,.6,0x222222,0,4.8,-3,g)}
    else if(k==="box")box(3.2,3.6,UL-1,[0x4a5a3a,0x6a4a2a,0x3d4f63][Math.floor(Math.random()*3)],0,2.9,0,g);
    else if(k==="tank"){const m=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,UL-2,18),mat(0x3b3f45));m.rotation.x=Math.PI/2;m.position.y=2.7;m.castShadow=true;g.add(m)}
    else if(k==="flat"){for(let i=0;i<3;i++)box(2.6,1.7,3.6,[0x7a6a3a,0x4a5a3a,0x6a3a2a][i],0,1.95,-5+i*5,g)}
    else if(k==="cargo"){
      box(3.2,.35,UL-1,0x7a2a22,0,1.3,0,g);
      T.crate=box(2.6,2.4,3.4,emis(0x44e0ff,1.6),0,2.7,0,g);box(3,.3,3.8,0xe6b400,0,1.55,0,g)}
    const body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-900,0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.6,2,UL/2).setTranslation(0,2.2,0).setFriction(.4),body);
    return{g,body,k}};
  for(const k of kinds)units.push(build(k));
  const beam=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x66f0ff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));
  beam.frustumCulled=false;beam.visible=false;scene.add(beam);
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
      T.v=Math.min(T.vt,T.v+4*h);T.s+=T.v*h;
      if(T.s>S_GONE){T.state="gone";if(!T.done)T.ev.push("lost")}}
    place()};
  T.update=(dt,P)=>{
    T.t+=dt;
    if(T.armed&&T.state==="idle"&&P.z-T.cz<230){T.state="run";A.flyby()}
    const yaw=T.cyaw,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),dx=P.x-T.cx,dz=P.z-T.cz;
    T.along=dx*fx+dz*fz;T.lat=dx*rx+dz*rz;T.rel=(P.vx*fx+P.vz*fz)-T.v;
    const live=T.armed&&!T.done&&T.state==="run";
    T.inZone=live&&Math.abs(T.along)<10&&Math.abs(T.lat)>4.5&&Math.abs(T.lat)<18&&Math.abs(T.rel)<3.2;
    if(live){T.link=clamp(T.link+(T.inZone?dt/4:-dt/3),0,1);if(T.link>=1){T.done=true;T.ev.push("codes")}}
    if(T.crate)T.crate.material.emissiveIntensity=T.done?.25:1.2+.8*Math.sin(T.t*5);
    beam.visible=live&&T.inZone;
    if(beam.visible){const a=beam.geometry.attributes.position;a.setXYZ(0,T.cx,T.cy+3.9,T.cz);a.setXYZ(1,P.x,P.y+.8,P.z);a.needsUpdate=true;beam.material.opacity=.3+.7*T.link}
    if(T.state==="run"&&Math.random()<dt*10&&units[0].g.visible)FX.smoke(T.lx,T.ly,T.lz,2.2)};
  T.hud=()=>{
    if(T.state==="idle")return"waiting – drive up to it";
    if(T.state==="gone")return"";
    const r=T.rel*3.6;return`speed ${r>=0?"+":""}${r.toFixed(0)} km/h · link ${Math.round(T.link*100)}%`};
  T.arm=()=>{T.armed=true};
  T.pop=()=>T.ev.splice(0);
  T.reset=()=>{T.state="idle";T.armed=false;T.link=0;T.done=false;T.v=0;T.s=S0;T.ev.length=0;beam.visible=false;place()};
  T.hide=()=>{T.state="gone";T.armed=false;T.ev.length=0;beam.visible=false;place()};
  T.reset();
  return T}
