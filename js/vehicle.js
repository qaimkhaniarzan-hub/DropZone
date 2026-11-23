// vehicle.js - physically based vehicle. Rapier's raycast controller supplies suspension + ground contact only;
// tyres (combined-slip Pacejka), wheel spin dynamics, engine torque curve, gearbox, anti-roll bars, aero are modelled here.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const qrot=(q,v)=>{const{x,y,z,w}=q,ix=w*v.x+y*v.z-z*v.y,iy=w*v.y+z*v.x-x*v.z,iz=w*v.z+x*v.y-y*v.x,iw=-x*v.x-y*v.y-z*v.z;
  return{x:ix*w+iw*-x+iy*-z-iz*-y,y:iy*w+iw*-y+iz*-x-ix*-z,z:iz*w+iw*-z+ix*-y-iy*-x}};
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const norm=a=>{const l=Math.hypot(a.x,a.y,a.z)||1;return{x:a.x/l,y:a.y/l,z:a.z/l}};
const TQ=[[0,.0],[1000,.55],[2000,.75],[3000,.9],[4200,1],[5200,.97],[6200,.88],[7000,.6],[7600,0]];   // normalised torque curve
const torque=r=>{for(let i=1;i<TQ.length;i++)if(r<=TQ[i][0]){const a=TQ[i-1],b=TQ[i];return a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0])}return 0};

export const DEFAULTS={mass:1100,half:{x:1,y:.4,z:2.1},colY:0,pos:{x:0,y:2,z:0},yaw:0,
  wheels:[{x:-1.1,y:-.4,z:-1.4,front:true},{x:1.1,y:-.4,z:-1.4,front:true},{x:-1.1,y:-.4,z:1.4,front:false},{x:1.1,y:-.4,z:1.4,front:false}],
  R:.45,Iw:1.6,rest:.5,travel:.32,stiff:21,comp:3.0,relax:4.0,arbF:6500,arbR:4000,
  Tpeak:260,gears:[3.3,2.2,1.6,1.2,.95,.78],rev:3.1,final:4.1,eta:.9,idle:1000,redline:6800,driveF:.4,
  brakeT:2200,bias:.6,cdA:1.3,clA:.5,mu:.85,crr:.05,pB:6.5,pC:1.75,pE:.5,steerMax:.5,steerV:14,steerRate:1.5,abs:true,
  assist:0,tc:0,rearGrip:1,   // assist = yaw-rate stability control strength (player only), tc = traction control
  surface:null};

export class VehicleSim{
  constructor(R,world,o){this.R=R;this.world=world;const d=this.d=Object.assign({},DEFAULTS,o||{});
    const h=Math.sin(d.yaw/2),c=Math.cos(d.yaw/2);
    this.body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(d.pos.x,d.pos.y,d.pos.z).setRotation({x:0,y:h,z:0,w:c}).setCanSleep(false).setLinearDamping(0).setAngularDamping(0));
    this.col=world.createCollider(R.ColliderDesc.cuboid(d.half.x,d.half.y,d.half.z).setTranslation(0,d.colY,0).setMassProperties(d.mass,{x:0,y:0,z:0},(()=>{const w=d.half.x*2.3,h=1.2,l=d.half.z*2,m=d.mass/12;return{x:m*(h*h+l*l),y:m*(w*w+l*l),z:m*(w*w+h*h)}})(),{x:0,y:0,z:0,w:1}).setFriction(.35).setRestitution(.1),this.body);
    this.vc=world.createVehicleController(this.body);
    const n=this.n=d.wheels.length;this.L0=d.rest-9.81/(4*d.stiff);              // static suspension length
    d.wheels.forEach(w=>this.vc.addWheel({x:w.x,y:w.y+this.L0,z:w.z},{x:0,y:-1,z:0},{x:1,y:0,z:0},d.rest,d.R));
    for(let i=0;i<n;i++){this.vc.setWheelSuspensionStiffness(i,d.stiff);this.vc.setWheelSuspensionCompression(i,d.comp);this.vc.setWheelSuspensionRelaxation(i,d.relax);
      this.vc.setWheelMaxSuspensionTravel(i,d.travel);this.vc.setWheelMaxSuspensionForce(i,1e8);this.vc.setWheelFrictionSlip(i,0);this.vc.setWheelSideFrictionStiffness(i,0)}
    this.steerAng=new Array(n).fill(0);this.omega=new Array(n).fill(0);this.spinAngle=new Array(n).fill(0);this.steer=0;this.thr=0;this.gear=1;this.shiftT=0;this.rpm=d.idle;
    this.slip=new Array(n).fill(0);this.load=new Array(n).fill(0);this.contact=new Array(n).fill(false);this.len=new Array(n).fill(this.L0);this.cp=new Array(n).fill(null);
    this.Iz=d.mass/12*((d.half.x*2.3)**2+(d.half.z*2)**2);this.fwdSpeed=0;this.speed=0;this.gnd=0;this.surfMu=d.mu;this.revMode=false;
    this.front=d.wheels.map((w,i)=>w.front?i:-1).filter(i=>i>=0);this.rear=d.wheels.map((w,i)=>w.front?-1:i).filter(i=>i>=0);
    this.wb=Math.abs(d.wheels[0].z-d.wheels[this.rear[0]].z);this.track=Math.abs(d.wheels[0].x-d.wheels[1].x)}
  setPose(x,y,z,yaw){const b=this.body;b.setTranslation({x,y,z},true);b.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);
    this.omega.fill(0);this.steer=0;this.thr=0;this.gear=1;this.revMode=false}
  remove(){this.world.removeVehicleController(this.vc);this.world.removeRigidBody(this.body)}
  frame(){const q=this.body.rotation();return{f:qrot(q,{x:0,y:0,z:-1}),u:qrot(q,{x:0,y:1,z:0}),l:qrot(q,{x:-1,y:0,z:0}),q}}
  // inp: {thr 0..1, brk 0..1, steer -1..1 (+left), hand 0..1}
  step(dt,inp){
    const d=this.d,b=this.body,vc=this.vc,n=this.n,F=this.frame(),v=b.linvel(),w=b.angvel(),com=b.worldCom(),R=d.R;
    this.fwdSpeed=dot(v,F.f);this.speed=Math.hypot(v.x,v.y,v.z);const hs=Math.hypot(v.x,v.z);
    // --- steering (speed sensitive + rate limited, Ackermann split) ---
    const tgt=inp.steer*d.steerMax/(1+(hs/d.steerV)**2);this.steer+=clamp(tgt-this.steer,-d.steerRate*dt,d.steerRate*dt);
    const dl=this.steer,tn=Math.tan(Math.abs(dl)),ack=x=>{if(Math.abs(dl)<1e-4)return 0;const Rr=this.wb/tn,inner=Math.atan(this.wb/(Rr-this.track/2)),outer=Math.atan(this.wb/(Rr+this.track/2));
      return Math.sign(dl)*(((dl>0&&x<0)||(dl<0&&x>0))?inner:outer)};
    this.steerAng=d.wheels.map((wh,i)=>wh.front?ack(wh.x):0);
    for(let i=0;i<n;i++){vc.setWheelSteering(i,this.steerAng[i]);vc.setWheelEngineForce(i,0);vc.setWheelBrake(i,0)}
    vc.updateVehicle(dt);
    b.resetForces(true);b.resetTorques(true);
    // --- aero ---
    const kd=.5*1.2*d.cdA;b.addForce({x:-kd*this.speed*v.x,y:-kd*this.speed*v.y,z:-kd*this.speed*v.z},true);
    b.addForce({x:0,y:-.5*1.2*d.clA*this.speed*this.speed,z:0},true);
    // --- contact + surface ---
    let g=0;const surf=d.surface?d.surface(com.x,com.z):null;this.surfMu=surf?surf.mu*d.mu/.85:d.mu;const crr=surf?surf.crr:d.crr;
    for(let i=0;i<n;i++){const on=vc.wheelIsInContact(i);this.contact[i]=on;this.len[i]=vc.wheelSuspensionLength(i);this.load[i]=on?vc.wheelSuspensionForce(i):0;if(on){g++;this.cp[i]=vc.wheelContactPoint(i)}}this.gnd=g;
    // --- anti-roll bars ---
    for(const[pair,k]of[[this.front,d.arbF],[this.rear,d.arbR]]){const[a,c]=pair;if(a!==undefined&&c!==undefined&&this.contact[a]&&this.contact[c]){const dl2=(this.len[a]-this.len[c])*k;
      b.addForceAtPoint({x:F.u.x*-dl2,y:F.u.y*-dl2,z:F.u.z*-dl2},this.cp[a],true);b.addForceAtPoint({x:F.u.x*dl2,y:F.u.y*dl2,z:F.u.z*dl2},this.cp[c],true)}}
    // --- yaw-rate stability control (ESC-like): the car follows what the steering wheel asks for and stops wandering / fishtailing ---
    if(d.assist>0&&g>=3&&!inp.hand){const hs2=Math.hypot(v.x,v.z),slipA=Math.atan2(Math.abs(dot(v,F.l)),Math.max(Math.abs(this.fwdSpeed),1)),
        free=clamp(1-(slipA-.2)/.25,0,1)*(1-clamp(Math.abs(inp.steer)*1.4,0,1)*.7),k=clamp((hs2-.8)/3.5,0,1)*free;
      if(k>0){const yawRate=dot(w,F.u),rdes=Math.abs(this.fwdSpeed)>.5?this.fwdSpeed*Math.tan(this.steer)/this.wb:0,rmax=this.surfMu*9.81*.9/Math.max(hs2,4);
        const err=yawRate-clamp(rdes,-rmax,rmax),tq=clamp(-this.Iz*d.assist*5*err*k,-this.Iz*6,this.Iz*6);
        b.addTorque({x:F.u.x*tq,y:F.u.y*tq,z:F.u.z*tq},true)}}
    // --- drivetrain ---
    const driven=[...this.rear,...(d.driveF>0?this.front:[])];
    let wsum=0,wc=0;for(const i of driven){if(this.contact[i]||g===0){wsum+=Math.abs(this.omega[i]);wc++}}const wavg=wc?wsum/wc:0;
    // gear selection: reverse when (nearly) stopped and brake held, or already reversing
    if(this.revMode){if(inp.thr>.1&&this.fwdSpeed>-1)this.revMode=false}else if(inp.brk>.1&&inp.thr<.1&&this.fwdSpeed<1.2)this.revMode=true;
    const ratio=this.revMode?d.rev:d.gears[this.gear-1],tot=ratio*d.final;
    let rpmW=wavg*tot*60/(2*Math.PI);const launch=d.idle+(3600-d.idle)*Math.min(1,(this.revMode?inp.brk:inp.thr)*1.2);this.rpm=clamp(Math.max(d.idle,rpmW,this.shiftT===0?launch:0),d.idle,d.redline+400);
    this.shiftT=Math.max(0,this.shiftT-dt);
    if(!this.revMode&&this.shiftT===0){if(this.rpm>d.redline*.9&&this.gear<d.gears.length&&inp.thr>.2){this.gear++;this.shiftT=.25}else if(rpmW<2300&&this.gear>1&&!(inp.thr>.8&&rpmW<1800)){this.gear--;this.shiftT=.2}}
    const wantThr=this.revMode?inp.brk:inp.thr;
    this.thr+=clamp(wantThr-this.thr,-8*dt,4*dt);
    let Te=0;if(this.shiftT===0)Te=torque(this.rpm)*d.Tpeak*this.thr;
    if(this.rpm>d.redline)Te=0;
    if(this.revMode)Te*=clamp(1-((-this.fwdSpeed)-7)/2,0,1);                                    // reverse gear tops out ~25 km/h
    if(this.thr<.02)Te=-.1*d.Tpeak*(this.rpm/d.redline)*(this.shiftT===0?1:0);                  // engine braking
    const Twheels=Te*tot*d.eta*(this.revMode?-1:1);                                           // total drive torque at the wheels
    const frontShare=d.driveF>0?d.driveF:0;
    // --- tyres + wheel dynamics ---
    const m4=d.mass/n;
    for(let i=0;i<n;i++){
      const isFront=d.wheels[i].front,on=this.contact[i];
      let Td=0;if(driven.includes(i))Td=Twheels*(isFront?frontShare/this.front.length:(1-frontShare)/this.rear.length);
      let Tb=0;if(!this.revMode&&inp.brk>0||this.revMode&&0)Tb=inp.brk*d.brakeT*(isFront?d.bias:1-d.bias)*2/n*2;
      if(this.revMode&&inp.thr>.1&&this.fwdSpeed<-.5)Tb=inp.thr*d.brakeT*(isFront?d.bias:1-d.bias)*2/n*2;
      if(inp.hand&&!isFront)Tb+=inp.hand*d.brakeT*1.4;
      let Fx=0,Fy=0,Ks=0,fdir=null,ldir=null;
      if(on){
        const nrm=vc.wheelContactNormal(i),cp=this.cp[i];
        let f=F.f;if(isFront){const a=this.steerAng[i],ca=Math.cos(a),sa=Math.sin(a);f={x:F.f.x*ca+F.l.x*sa,y:F.f.y*ca+F.l.y*sa,z:F.f.z*ca+F.l.z*sa}}
        f=norm({x:f.x-nrm.x*dot(f,nrm),y:f.y-nrm.y*dot(f,nrm),z:f.z-nrm.z*dot(f,nrm)});const l=cross(nrm,f);fdir=f;ldir=l;
        const r={x:cp.x-com.x,y:cp.y-com.y,z:cp.z-com.z},wxr=cross(w,r),vc2={x:v.x+wxr.x,y:v.y+wxr.y,z:v.z+wxr.z};
        const vlong=dot(vc2,f),vlat=dot(vc2,l),den=Math.max(Math.abs(vlong),4);
        const kap=(this.omega[i]*R-vlong)/den,ta=vlat/den,s=Math.hypot(kap,ta),N=this.load[i];
        if(d.tc>0){if(Td>0&&kap>.16)Td*=clamp(1-(kap-.16)*7,0,1);else if(Td<0&&kap<-.16)Td*=clamp(1-(-kap-.16)*7,0,1)}
        if(s>1e-6){const sMu=this.surfMu*(isFront?1:d.rearGrip),x=d.pB*s,mu=sMu*Math.sin(d.pC*Math.atan(x-d.pE*(x-Math.atan(x))));
          Fx=N*mu*kap/s;Fy=-N*mu*ta/s;Ks=N*sMu*d.pB*d.pC/den}
        // lateral force can't reverse the sideways velocity within one step
        const fmax=m4*Math.abs(vlat)/dt*.9;if(Math.abs(Fy)>fmax)Fy=Math.sign(Fy)*fmax;
        Fx-=crr*N*Math.tanh(vlong*2);                                                              // rolling resistance
        b.addForceAtPoint({x:f.x*Fx+l.x*Fy,y:f.y*Fx+l.y*Fy,z:f.z*Fx+l.z*Fy},cp,true);
        this.slip[i]=s}else this.slip[i]=0;
      // wheel spin: implicit in the tyre slope so it stays stable at 120 Hz
      const Iwe=d.Iw+dt*R*R*Ks;
      let wfree=this.omega[i]+dt*(Td-R*Fx-(on?0:.5*Math.sign(this.omega[i])))/Iwe;
      // ABS (driver aid): back off brake torque when the wheel is locking
      if(d.abs&&Tb>0&&on&&this.slip[i]>.22&&Math.abs(this.omega[i]*R)<Math.abs(this.fwdSpeed)*.8)Tb*=.35;
      const db=dt*Tb/Iwe;this.omega[i]=Math.abs(wfree)<=db?0:wfree-Math.sign(wfree)*db;
      this.spinAngle[i]+=this.omega[i]*dt}
    this.thrOut=this.thr;
  }
}
