(()=>{
  const G=globalThis.__g,K=G.keys;
  if(globalThis.__AP&&globalThis.__AP.on)return "already";
  const AP={on:true,log:[],state:"boot",fps:0};let last=0,lastLog=0,spaceT=0,failT=0,stuck=0,revUntil=0,dodgeCd=0,lastPhase="",frm=0,revN=0;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const tap=c=>{dispatchEvent(new KeyboardEvent("keydown",{code:c}));K[c]=false;K.Space=false};
  const off=()=>{K.KeyW=K.KeyS=K.KeyA=K.KeyD=K.KeyF=K.Space=false};
  function enemyNear(r){let best=null,bd=r;for(const e of G.En.E){if(e.dead)continue;const t=e.sim.body.translation(),d=Math.hypot(t.x-G.p.x,t.z-G.p.z);if(d<bd){bd=d;best={e,d,x:t.x,z:t.z,rammer:e.type==="rammer"}}}return best}
  function avoid(){const p=G.p,yaw=G.PL.yaw,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);let s=0,slow=0;for(const o of G.W.obs){const cx=(o.x0+o.x1)/2,cz=(o.z0+o.z1)/2,hx=(o.x1-o.x0)/2;const dx=cx-p.x,dz=cz-p.z,f=dx*fx+dz*fz,l=dx*rx+dz*rz;if(f>2&&f<50&&Math.abs(l)<hx+5){const k=1-f/50;s+=(l>0?-1:1)*k;slow=Math.max(slow,k)}}return{s:clamp(s,-.9,.9),slow}}
  function loop(now){
    requestAnimationFrame(loop);if(!AP.on)return;frm++;const dt=Math.min(.05,(now-last)/1000||0);last=now;
    const S=G.S,p=G.p,ph=S.phase,sp=G.PL.speed;
    if(ph!==lastPhase){lastPhase=ph;AP.state=ph;stuck=0;revUntil=0}
    if(ph==="INTRO"||ph==="BRIEF"){off();if(now-spaceT>1200){spaceT=now;tap("Space")}return}
    if(ph==="READY"){off();K.KeyS=true;return}
    if(ph==="FAIL"){off();if(now-failT>1600){failT=now;tap("KeyR")}return}
    if(ph==="WIN"){off();AP.state="WIN";return}
    if(ph!=="DRIVE"&&ph!=="INFIL"&&ph!=="ESCAPE"){off();return}
    let tx=0,tz=0,stop=0,fire=false,chase=false,kind="road";
    if(ph==="DRIVE"){
      if(!S.codes&&G.T.armed){tx=G.T.cx;tz=G.T.cz;chase=G.T.state==="run";kind="train"}
      else if(S.codes&&p.z<G.Z.fac+420){tx=0;tz=G.Z.fac+120;kind="fac"}
      else{const z=p.z-48;tx=G.roadX(z);tz=z}
    }else{
      const o=G.H.objective(p);
      if(o){tx=o.x;tz=o.z;kind="obj";
        if(ph==="INFIL"&&G.H.step>=1&&p.z>G.Z.fac+80){if(Math.abs(p.x)>7){tx=0;tz=G.Z.fac+120}else{tx=0;tz=G.Z.fac+40}kind="gate";stop=0;fire=false}
        else if(ph==="INFIL"){if(G.H.step===0){stop=58;fire=true}else if(G.H.step===1){stop=2}else if(G.H.step===2){stop=50;fire=true}}
        if(ph==="INFIL"&&G.H.step===3&&p.z>-1505){tx=0;tz=-1505;stop=0;kind="vault";fire=false}
        if(ph==="ESCAPE"){tx=0;tz=G.Z.cliff-2;kind="escape"}
      }
    }
    const en=enemyNear(120),dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz);
    let err=0;if(dist>2.5)err=wrap(Math.atan2(-dx,-dz)-G.PL.yaw);
    const av=avoid();
    let steer=clamp(err*1.6+av.s,-1,1);
    let ts=(29-Math.min(17,Math.abs(err)*36))*(1-av.slow*.55);
    if(ph==="ESCAPE")ts=31;
    if(chase&&dist<50)ts=Math.min(ts,G.T.v+6);
    if(kind==="train"&&Math.abs(G.T.along)<16&&Math.abs(G.T.lat)<4.5)ts=Math.min(ts,G.T.v+9);
    if(stop>0&&dist<stop+85)ts=Math.min(ts,clamp((dist-stop)*.5,0,ts));
    if(dist<stop+1.5&&stop>0)ts=0;
    if(Math.abs(err)>0.25&&sp<3)ts=Math.max(ts,5);
    if(ph==="INFIL"&&G.H.step===1&&dist<6)ts=0;
    if(en&&en.d<22&&!chase&&stop===0){const side=(en.x-p.x)*(Math.cos(G.PL.yaw))+(en.z-p.z)*(-Math.sin(G.PL.yaw));steer=clamp(steer-Math.sign(side||1)*.5,-1,1);ts=Math.min(ts,18)}
    K.KeyW=sp<ts-0.8;K.KeyS=sp>ts+2.2;K.KeyA=steer>0.06;K.KeyD=steer<-0.06;
    K.Space=stop>0&&dist<stop+3&&sp<2.5;
    const aim=G.En.pickTarget?G.En.pickTarget(p,{x:-Math.sin(G.PL.yaw),y:0,z:-Math.cos(G.PL.yaw)},120,.5):null;
    K.KeyF=!!(aim||(fire&&dist<75));
    if(now>dodgeCd&&((en&&en.rammer&&en.d<16)||G.En.warn>0||(S.hp<55&&en&&en.d<80))){dodgeCd=now+2000;tap(en&&en.x>p.x?"KeyQ":"KeyE")}
    if(sp<1.2&&now>revUntil&&stop===0)stuck+=dt;else stuck=Math.max(0,stuck-dt*.5);
    if(stuck>2.4){stuck=0;revN++;revUntil=now+(revN%3===2?900:1500);AP.state="unstick"+revN}
    if(now<revUntil){K.KeyW=false;K.KeyS=true;K.KeyA=steer<0;K.KeyD=steer>0;K.KeyF=false}
    if(now-lastLog>500){AP.fps=Math.round(frm*2);frm=0;lastLog=now;const T=G.T;if(AP.state.startsWith("unstick")&&now>revUntil)AP.state=ph;
      AP.log.push([+S.t.toFixed(1),ph,+S.hp.toFixed(0),+p.x.toFixed(1),+p.z.toFixed(1),+(sp*3.6).toFixed(0),+steer.toFixed(2),+tx.toFixed(0),+tz.toFixed(0),+(T.along||0).toFixed(0),+(T.link||0).toFixed(2),S.codes?1:0,S.lives,AP.state,T.state+"|"+T.v.toFixed(1)]);if(AP.log.length>500)AP.log.shift()}
  }
  AP.stop=()=>{AP.on=false;off()};
  globalThis.__AP=AP;requestAnimationFrame(loop);return "started"
})()