// audio.js - optional samples from ./audio/, with synth fallbacks. Engine is driven by the real rpm/throttle from the vehicle sim.
export function createAudio(ui){
  let AC,mus,sfx,nb,mood=null,synthOn=true,step=0,nextT=0,cur=null,eng={},loops={};const A={SB:{}};
  const WANT=["engine_loop","dirt_loop","ramp_hydraulic","explosion_large","explosion_small","cannon","machinegun","impact_metal","land_thud","alarm_loop","radio_click","checkpoint","jet_interior","plane_flyby","music_intro","music_drive","music_infil","music_escape","music_final"];
  const MOODS={intro:{bpm:72,roots:[0,-4,-2,-5],bass:"x.......x.......",kick:"",snare:"",hat:"",lead:0},drive:{bpm:118,roots:[0,-4,-2,-5],bass:"x.x.xx.xx.x.xx.x",kick:"x...x...x...x...",snare:"....x.......x...",hat:"..x...x...x...x.",lead:1},
    infil:{bpm:84,roots:[0,0,-2,-1],bass:"x...x...x.x.....",kick:"x.......x.......",snare:"",hat:"x.x.x.x.x.x.x.x.",lead:0},escape:{bpm:152,roots:[0,-2,-4,-5],bass:"xxxxxxxxxxxxxxxx",kick:"x...x...x...x...",snare:"....x.......x..x",hat:"xxxxxxxxxxxxxxxx",lead:2},
    final:{bpm:92,roots:[0,-4,-2,-5],bass:"x.......x.......",kick:"x.......x.......",snare:"",hat:"",lead:1}};
  const hz=s=>55*2**(s/12);
  A.init=async()=>{if(AC)return;AC=new(window.AudioContext||window.webkitAudioContext)();const m=AC.createGain();m.gain.value=.75;m.connect(AC.destination);
    mus=AC.createGain();mus.gain.value=.5;mus.connect(m);sfx=AC.createGain();sfx.gain.value=.9;sfx.connect(m);A.master=m;
    nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    // synth engine: saw + square sub through a lowpass, firing frequency follows rpm
    const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=500;const g=AC.createGain();g.gain.value=0;
    const o1=AC.createOscillator(),o2=AC.createOscillator(),o3=AC.createOscillator();o1.type="sawtooth";o2.type="square";o3.type="triangle";[o1,o2,o3].forEach(o=>{o.connect(lp);o.start()});lp.connect(g);g.connect(sfx);eng={o1,o2,o3,lp,g};
    const rs=AC.createBufferSource();rs.buffer=nb;rs.loop=true;const wl=AC.createBiquadFilter();wl.frequency.value=900;const wg=AC.createGain();wg.gain.value=0;rs.connect(wl);wl.connect(wg);wg.connect(sfx);rs.start();loops.wind={g:wg,f:wl};
    const rs2=AC.createBufferSource();rs2.buffer=nb;rs2.loop=true;const rl=AC.createBiquadFilter();rl.frequency.value=170;const rg=AC.createGain();rg.gain.value=0;rs2.connect(rl);rl.connect(rg);rg.connect(sfx);rs2.start();loops.rumble={g:rg};
    nextT=AC.currentTime+.1;setInterval(sched,40);
    A.loading=(async()=>{let n=0;await Promise.all(WANT.map(async nm=>{for(const ext of["mp3","ogg","wav"]){try{const r=await fetch(`./audio/${nm}.${ext}`);if(!r.ok)continue;A.SB[nm]=await AC.decodeAudioData(await r.arrayBuffer());n++;return}catch(e){}}}));
    ui.status(`audio samples found: ${n}/${WANT.length} (missing ones use built-in synth)`);
    for(const k of["engine_loop","dirt_loop","jet_interior"])if(A.SB[k])loops[k]=play(k,0,1,true);
    const m2=mood;mood=null;A.setMood(m2)})()};   // samples load in the background; the game starts immediately
  function play(nm,vol=1,rate=1,loop=false,dest){const b=A.SB[nm];if(!b||!AC)return null;const s=AC.createBufferSource();s.buffer=b;s.loop=loop;s.playbackRate.value=rate;const g=AC.createGain();g.gain.value=vol;s.connect(g);g.connect(dest||sfx);s.start();return{s,g}}
  function tone(f,t,d,type,vol,dest,cut=4000){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type=type;o.frequency.value=f;fl.frequency.value=cut;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(fl);fl.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.05)}
  function noise(t,d,vol,hp,dest){const s=AC.createBufferSource();s.buffer=nb;const f=AC.createBiquadFilter();f.type=hp?"highpass":"lowpass";f.frequency.value=hp||500;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+d)}
  function kick(t,dest=mus,vol=.9){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(38,t+.2);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(dest);o.start(t);o.stop(t+.35)}
  function sched(){if(!mood||!AC||!synthOn)return;const M=MOODS[mood];while(nextT<AC.currentTime+.15){const sd=60/M.bpm/4,t=nextT,i=step%16,b=Math.floor(step/16)%4,r=M.roots[b];
    if(M.bass[i]==="x")tone(hz(r),t,sd*1.8,"sawtooth",.28,mus,400+M.lead*400);if(M.kick[i]==="x")kick(t);if(M.snare[i]==="x")noise(t,.18,.35,1200,mus);if(M.hat[i]==="x")noise(t,.04,.12,7000,mus);
    if(i===0)[0,3,7].forEach(n=>tone(hz(r+n+24),t,sd*15,"sawtooth",.05,mus,900));if(M.lead&&(M.lead===2||i%2===0)){const sc=[0,3,7,10,12,15];tone(hz(r+sc[(step*3+b)%6]+36),t,sd*1.5,"triangle",.07,mus,3000)}step++;nextT+=sd}}
  A.setMood=m=>{if(!m||mood===m)return;mood=m;if(!AC)return;const old=cur;cur=null;if(old){old.g.gain.linearRampToValueAtTime(0,AC.currentTime+2);old.s.stop(AC.currentTime+2.1)}
    if(A.SB["music_"+m]){synthOn=false;const t=play("music_"+m,0,1,true,mus);if(t){t.g.gain.linearRampToValueAtTime(1,AC.currentTime+2);cur=t}}else synthOn=true};
  A.boom=(k=1)=>{if(!AC||play(k>1?"explosion_large":"explosion_small",.9))return;const t=AC.currentTime;noise(t,1.1*k,.9,0,sfx);kick(t,sfx,1)};
  A.shot=big=>{if(!AC||play(big?"cannon":"machinegun",.5,.95+Math.random()*.1))return;noise(AC.currentTime,big?.35:.08,big?.5:.18,big?900:2400,sfx)};
  A.hit=(v=1)=>{if(!AC||play("impact_metal",.6*v,.9+Math.random()*.2))return;noise(AC.currentTime,.18,.5*v,0,sfx)};
  A.land=()=>{if(!AC||play("land_thud",.7))return;kick(AC.currentTime,sfx,.6)};
  A.radio=()=>{if(!AC||play("radio_click",.5))return;noise(AC.currentTime,.06,.15,3000,sfx)};
  A.beep=f=>{if(AC)tone(f,AC.currentTime,.14,"square",.1,sfx)};
  A.door=()=>{if(!AC||play("ramp_hydraulic",.8))return;noise(AC.currentTime,4,.16,0,sfx);tone(60,AC.currentTime,4,"sawtooth",.05,sfx,200)};
  A.cp=()=>{if(AC&&!play("checkpoint",.6))A.beep(660)};A.flyby=()=>{if(AC&&!play("plane_flyby",.8)){noise(AC.currentTime,5,.35,0,sfx)}};
  A.suspend=()=>AC&&(AC.state==="running"?AC.suspend():AC.resume());
  // per-frame: rpm 1000..7000, throttle 0..1, speed m/s, grounded, slip 0..1, bay (inside C-17)
  A.engine=(rpm,thr,speed,gnd,slip,bay,drive)=>{if(!AC)return;const t=AC.currentTime,f=rpm/60*2;
    if(A.SB.engine_loop&&loops.engine_loop){loops.engine_loop.g.gain.setTargetAtTime(drive?.3+thr*.35:0,t,.05);loops.engine_loop.s.playbackRate.setTargetAtTime(.5+rpm/4200,t,.05);eng.g.gain.setTargetAtTime(0,t,.05)}
    else{eng.o1.frequency.setTargetAtTime(f,t,.03);eng.o2.frequency.setTargetAtTime(f*.5,t,.03);eng.o3.frequency.setTargetAtTime(f*2,t,.03);eng.lp.frequency.setTargetAtTime(350+rpm*.35+thr*900,t,.04);eng.g.gain.setTargetAtTime(drive?.06+thr*.07:0,t,.05)}
    if(loops.dirt_loop)loops.dirt_loop.g.gain.setTargetAtTime(gnd?Math.min(speed,40)/40*.5+slip*.3:0,t,.08);
    loops.wind.g.gain.setTargetAtTime(Math.min(speed/60,1)*.22,t,.1);loops.wind.f.frequency.setTargetAtTime(400+speed*20,t,.1);
    if(loops.jet_interior)loops.jet_interior.g.gain.setTargetAtTime(bay?.5:0,t,.2);loops.rumble.g.gain.setTargetAtTime((!loops.jet_interior&&bay)?.22:0,t,.2)};
  return A}
