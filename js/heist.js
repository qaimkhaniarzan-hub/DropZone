import {terrain,clamp,lerp} from "./core.js";
export function createHeist(ctx,W){
  const {THREE,RAPIER,world,scene,FX,A}=ctx,F=W.F,B=W.B,H={step:0,targets:[],gens:[],hack:0,ev:[],hackStarted:false,t:0};
  const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:.25},o));
  const emis=(c,i=2)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:.5});
  const box=(w,h,d,c,x,y,z,par=scene)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==="object"?c:mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par.add(m);return m};
  const cyl=(r,h,c,x,y,z,par=scene)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,14),typeof c==="object"?c:mat(c));m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  const col=(hx,hy,hz,x,y,z)=>world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(.5));
  const hazard=new THREE.MeshStandardMaterial({color:0xe6b400,roughness:.7});
  const doors=[];
  function door(w,h,d,c,x,y,z){
    const m=box(w,h,d,c,x,y,z),o={m,baseY:y,h,open:0,want:0,cd:null};
    o.mk=()=>{if(!o.cd)o.cd=col(w/2,h/2,d/2,x,o.baseY,z)};
    o.rm=()=>{if(o.cd){world.removeCollider(o.cd,true);o.cd=null}};
    o.set=(v,quiet)=>{
      if(o.want!==v&&!quiet&&v===1)A.door();
      o.want=v;
      if(quiet){o.open=v;m.position.y=o.baseY+o.h*v*.97;if(v)o.rm();else o.mk()}};
    o.mk();doors.push(o);return o}
  const metal=mat(0x2f3338,{metalness:.55});
  const gateS=door(30,6,1.4,metal,0,B+3,F+90),gateN=door(30,6,1.4,metal,0,B+3,F-90);
  for(const g of[gateS,gateN]){box(30,.5,1.6,hazard,0,-2.6,0,g.m);box(30,.5,1.6,hazard,0,2.6,0,g.m)}
for(const g of[gateS,gateN])for(const sx of[-1,1]){const bz=g===gateS?F+90:F-90;box(3.0,1.6,3.0,metal,sx*16.6,B+.8,bz);box(1.5,12,1.5,metal,sx*16.6,B+6.8,bz);for(const t of[.3,.5,.7])box(1.66,.34,1.66,hazard,sx*16.6,B+12*t,bz)}
  const shutter=door(50,14,1.4,mat(0x3b4046,{metalness:.55}),0,B+7,F+18);
  for(let i=0;i<5;i++)box(50,.4,1.6,hazard,0,-6+i*3,0,shutter.m);
  const vault=door(11,5,.8,new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff2a2a,emissiveIntensity:1.2,transparent:true,opacity:.55}),12,B+2.5,F-24);
  for(let i=-4;i<=4;i++)box(.12,5,.12,emis(0xff6a6a,2),i*1.2,0,0,vault.m);
  for(const sx of[-1,1]){box(10,14,1.6,0x6e7479,sx*20,B+7,F-42);col(5,7,.8,sx*20,B+7,F-42)}
  const dark=0x2f353b;
  box(1,5,12,dark,6.5,B+2.5,F-30);col(.5,2.5,6,6.5,B+2.5,F-30);
  box(1,5,12,dark,17.5,B+2.5,F-30);col(.5,2.5,6,17.5,B+2.5,F-30);
  box(12,5,1,dark,12,B+2.5,F-36);col(6,2.5,.5,12,B+2.5,F-36);
  box(12,.3,.3,emis(0xff4040,2),12,B+5.1,F-24.4);
  {const sh=new THREE.Shape();sh.moveTo(-26,0);sh.absellipse(0,0,26,7,Math.PI,0,true);sh.lineTo(-26,0);
   const gm=new THREE.Mesh(new THREE.ShapeGeometry(sh,24),mat(0x3d4348,{side:THREE.DoubleSide}));gm.position.set(0,B+13.8,F+18.1);scene.add(gm)}
  const setWreck=(t,on)=>{t.m.material.emissiveIntensity=on?0:t.glow;t.m.material.color.setHex(on?0x331111:t.color)};
  const addGen=gx=>{
    const gz=F+112,gy=terrain(gx,gz),g=new THREE.Group();g.position.set(gx,gy,gz);scene.add(g);
    box(3.6,2.6,2.6,0x4d5a66,0,1.3,0,g);box(4,.3,3,hazard,0,.15,0,g);cyl(.35,1.6,0x333333,1.2,3.2,0,g);cyl(.35,1.6,0x333333,-1.2,3.2,0,g);
    const pn=box(2,1,.1,emis(0x66ccff,1.8),0,1.5,1.35,g);
    const t={x:gx,y:gy+1.6,z:gz,r:2.6,hp:30,max:30,alive:true,active:true,type:"gen",m:pn,glow:1.8,color:0x66ccff,g};
    t.kill=()=>{t.alive=false;t.active=false;setWreck(t,true);FX.explode(t.x,t.y,t.z,5);A.boom(1);ctx.shake(.4)};
    H.gens.push(t);H.targets.push(t)};
  addGen(-40);addGen(40);
  const lkm=box(1.8,1.1,.5,emis(0xff3030,2),12,B+4.6,F-24.9);
  const lk={x:12,y:B+4.6,z:F-24.9,r:1.6,hp:36,max:36,alive:true,active:false,type:"lock",m:lkm,glow:2,color:0xff3030};
  lk.kill=()=>{lk.alive=false;lk.active=false;setWreck(lk,true);FX.explode(lk.x,lk.y,lk.z,3);A.boom(1);ctx.shake(.3)};
  H.lock=lk;H.targets.push(lk);
  const term={x:-34,z:F+55};H.term=term;
  const tg=new THREE.Group();tg.position.set(term.x,B,term.z);scene.add(tg);
  box(1.2,3.2,1.2,0x3a3f46,0,1.6,0,tg);box(2.4,1.5,.25,emis(0x44e0ff,1.8),0,3.3,.75,tg);box(3.6,.3,3.6,hazard,0,.15,0,tg);
  const ring=new THREE.Mesh(new THREE.RingGeometry(8,9,56),new THREE.MeshBasicMaterial({color:0x44e0ff,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.set(term.x,B+.2,term.z);scene.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(7.6,7.6,14,40,1,true),new THREE.MeshBasicMaterial({color:0x44e0ff,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  beam.position.set(term.x,B+7,term.z);scene.add(beam);
  H.setStep=n=>{
    H.step=n;H.hack=n>=2?1:0;H.hackStarted=n>=2;H.ev.length=0;
    for(const t of H.gens){t.alive=n<1;t.hp=t.max;t.active=n<1;setWreck(t,n>=1)}
    lk.alive=n<3;lk.hp=lk.max;lk.active=n===2;setWreck(lk,n>=3);
    gateS.set(n>=1?1:0,true);shutter.set(n>=2?1:0,true);vault.set(n>=3?1:0,true);gateN.set(n>=4?1:0,true);
    ring.visible=beam.visible=n<2};
  H.escape=()=>{H.step=4;gateN.set(1)};
  H.pop=()=>H.ev.splice(0);
  H.update=(dt,P,active)=>{
    H.t+=dt;
    if(active){
      if(H.step===0&&!H.gens.some(g=>g.alive)){H.step=1;gateS.set(1);H.ev.push(1)}
      else if(H.step===1){
        const inn=Math.hypot(P.x-term.x,P.z-term.z)<9;
        if(inn&&!H.hackStarted){H.hackStarted=true;H.ev.push("hackStart")}
        H.hack=clamp(H.hack+(inn?dt/6.5:-dt/16),0,1);
        if(H.hack>=1){H.step=2;shutter.set(1);lk.active=true;ring.visible=beam.visible=false;H.ev.push(2)}}
      else if(H.step===2&&!lk.alive){H.step=3;vault.set(1);H.ev.push(3)}}
    for(const d of doors){
      d.open=lerp(d.open,d.want,1-Math.exp(-1.5*dt));
      if(Math.abs(d.open-d.want)<.003)d.open=d.want;
      d.m.position.y=d.baseY+d.h*d.open*.97;
      if(d.want===1&&d.open>.2)d.rm();else if(d.want===0)d.mk()}
    beam.scale.y=Math.max(.001,H.hack);beam.position.y=B+7*H.hack;
    ring.material.opacity=.4+.2*Math.sin(H.t*4);
    ring.material.color.setHex(H.hack>0?0x66ff99:0x44e0ff);
    if(lk.alive)lkm.material.emissiveIntensity=lk.active?1.4+1.4*Math.sin(H.t*8):.8;
    for(const g of H.gens)if(!g.alive&&Math.random()<dt*3)FX.smoke(g.x,g.y+1,g.z,2.4)};
  H.objective=P=>{
    if(H.step===0){
      let best=null,bd=1e9;
      for(const g of H.gens)if(g.alive){const d=Math.hypot(P.x-g.x,P.z-g.z);if(d<bd){bd=d;best=g}}
      if(best)return{key:"g"+H.gens.indexOf(best),x:best.x,z:best.z,text:"Destroy the gate generators",detail:`${H.gens.filter(g=>!g.alive).length}/2 destroyed`}}
    if(H.step<=1)return{key:"t",x:term.x,z:term.z,text:"Hack the terminal – stay inside the ring",detail:`hack ${Math.round(H.hack*100)}%`};
    if(H.step===2)return{key:"l",x:lk.x,z:lk.z,text:"Shoot the vault lock",detail:""};
    return{key:"c",x:12,z:F-30,text:"Steal the Helios core",detail:""}};
  H.setStep(0);
  return H}
