// Mission briefing: audio-first handler sequence. Put the six voice tracks in
// assets/audio/handler/ as brief_01.mp3 ... brief_06.mp3. If a track is missing,
// the same line is held on screen for the fallback duration so the flow never stalls.
export const BRIEF_LINES=[
  {file:"brief_01.mp3",hold:5.2,text:"Meridian has the Helios core. We are going to take it before sunrise.",sub:"HANDLER · OPERATION DROP ZONE"},
  {file:"brief_02.mp3",hold:6.4,text:"You insert from a C-17 at the landing zone. Reverse out of the bay, follow the road north, and stay off the skyline.",sub:"HANDLER · INSERTION"},
  {file:"brief_03.mp3",hold:6.0,text:"The facility door codes are on a Meridian supply train. Pull up behind the glowing crate car and ram it off the back.",sub:"HANDLER · DOOR CODES"},
  {file:"brief_04.mp3",hold:7.2,text:"At Meridian, shoot the gate generators, hack the yard terminal, then crack the vault. The core is caged behind a red lock.",sub:"HANDLER · THE HEIST"},
  {file:"brief_05.mp3",hold:6.2,text:"Once you have the core, the facility goes critical. Blow the north wall and get out through the breach.",sub:"HANDLER · ESCAPE"},
  {file:"brief_06.mp3",hold:7.0,text:"Extraction comes in low over the ravine. If you are not flat out when she passes, she will not wait. Floor it.",sub:"HANDLER · EXTRACTION"}
];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let activeBriefing=null;
export function playBriefing({name="Raptor",onDone=()=>{},onSkip=onDone}={}){
  // A repeated click must never layer a second handler transmission over the first.
  if(activeBriefing)return activeBriefing;
  const root=document.getElementById("briefingScreen"),vid=document.getElementById("briefVid"),
    text=document.getElementById("briefText"),sub=document.getElementById("briefSub"),
    step=document.getElementById("briefStep"),progress=document.getElementById("briefProgress"),
    skip=document.getElementById("skipBrief");
  if(!root){onDone();return {cancel(){} } }
  let cancelled=false,cur=null,timer=0;
  const clearTimer=()=>{if(timer){clearTimeout(timer);timer=0}};
  const stop=()=>{cancelled=true;clearTimer();try{cur&&cur.pause()}catch(e){}cur=null;try{vid.pause()}catch(e){}};
  const finish=()=>{if(cancelled)return;stop();activeBriefing=null;root.classList.add("hide");onDone()};
  const skipNow=()=>{if(cancelled)return;stop();activeBriefing=null;root.classList.add("hide");onSkip()};
  skip.onclick=skipNow;
  const key=e=>{if(e.key==="Escape"){skipNow();removeEventListener("keydown",key)}};
  addEventListener("keydown",key);
  const playLine=async(line,i)=>{
    if(cancelled)return false;
    text.innerHTML=line.text.replace(/\bMeridian\b/g,"<em>Meridian</em>");
    sub.textContent=line.sub;
    step.textContent=String(i+1).padStart(2,"0")+" / "+String(BRIEF_LINES.length).padStart(2,"0");
    progress.textContent="TRANSMISSION "+(i+1)+" OF "+BRIEF_LINES.length+"  ·  SECURE CHANNEL";
    const source="./assets/audio/handler/"+line.file;
    const a=new Audio(source);a.preload="auto";a.volume=.9;cur=a;
    let ready=false;
    await new Promise(res=>{
      let settled=false;const ok=()=>{if(settled)return;settled=true;ready=true;res()};
      a.addEventListener("canplaythrough",ok,{once:true});a.addEventListener("loadeddata",ok,{once:true});
      a.addEventListener("error",()=>{if(settled)return;settled=true;res()},{once:true});
      timer=setTimeout(()=>{if(settled)return;settled=true;res()},1800);
    });
    if(cancelled)return false;
    if(ready){
      try{
        await a.play();
        const dur=Number.isFinite(a.duration)&&a.duration>1?a.duration:line.hold;
        await new Promise(res=>{
          let done=false;const end=()=>{if(done)return;done=true;clearTimer();res()};
          a.addEventListener("ended",end,{once:true});
          timer=setTimeout(end,Math.max(2.4,dur+1.2));
        });
        if(cancelled)return false;
        await wait(280);
        return true;
      }catch(e){/* autoplay or decode failure: fall through to subtitle hold */}
    }
    await wait(line.hold*1000);
    return !cancelled;
  };
  (async()=>{
    // The briefing video is optional. Never await its play() promise: a missing or
    // not-yet-decodable source can leave it pending forever and stall the handler lines.
    try{vid.play()?.catch?.(()=>{})}catch(e){}
    for(let i=0;i<BRIEF_LINES.length;i++){const ok=await playLine(BRIEF_LINES[i],i);if(!ok)return}
    if(!cancelled){await wait(450);finish()}
  })();
  const api={cancel(){stop();activeBriefing=null;removeEventListener("keydown",key);root.classList.add("hide")},skip:skipNow};
  activeBriefing=api;
  return api;
}
