import {$} from "./core.js";
const NS="http://www.w3.org/2000/svg",MAXK=240,A0=-225,SW=270;
const pt=(r,v)=>{const a=(A0+v/MAXK*SW)*Math.PI/180;return[100+Math.cos(a)*r,100+Math.sin(a)*r]};
const cache={};
const el=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
export const HUD={
  init(){
    const g=$("ticks");g.innerHTML="";
    for(let v=0;v<=MAXK;v+=10){
      const major=v%20===0,[x1,y1]=pt(major?62:70,v),[x2,y2]=pt(78,v);
      g.appendChild(el("line",{x1,y1,x2,y2,stroke:major?"#fff":"#fff8","stroke-width":major?2.4:1.2}));
      if(major){const[tx,ty]=pt(50,v),t=el("text",{x:tx,y:ty+3.5,"text-anchor":"middle",fill:"#fffc","font-size":10,"font-weight":700});t.textContent=v;g.appendChild(t)}}
    const[sx,sy]=pt(90,0),[ex,ey]=pt(90,MAXK),d=`M ${sx} ${sy} A 90 90 0 1 1 ${ex} ${ey}`;
    $("rpmBg").setAttribute("d",d);$("rpmArc").setAttribute("d",d)},
  update(kmh,rpm01,gear){
    $("needle").setAttribute("transform",`rotate(${A0+Math.min(kmh,MAXK)/MAXK*SW} 100 100)`);
    const a=$("rpmArc");a.style.strokeDashoffset=100*(1-rpm01);a.setAttribute("stroke",rpm01>.86?"#ff3a2a":"#e6b83a");
    $("spd").textContent=Math.round(kmh);$("gear").textContent=gear},
  setLives(n,max){
    const k=n+"/"+max;if(cache.lives===k)return;cache.lives=k;
    $("lives").innerHTML=Array.from({length:max},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")},
  setKills(n){if(cache.kills!==n){cache.kills=n;$("kills").textContent=n}},
  setClock(s){const t=Math.floor(s);if(cache.clock!==t){cache.clock=t;$("clock").textContent=Math.floor(t/60)+":"+String(t%60).padStart(2,"0")}}};
