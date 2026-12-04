export const Z={fac:-1500,cliff:-2300,plateau:-2120},PADH=6;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
export const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const angLerp=(a,b,t)=>{const d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t};
export const $=id=>document.getElementById(id);
export function roadX(z){return 70*Math.sin(z*.0042)*sm(-80,-380,z)*(1-sm(Z.fac+380,Z.fac+140,z))*(1-sm(Z.fac-60,Z.fac-260,z))}
export const trackX=z=>roadX(z)-34;
// The end-of-run ravine is a real canyon cut into the plateau, not a world-wide
// height step. Keep these in sync with the raycast/mesh asset in js/canyon.js.
export const canyonX=z=>22*Math.sin((z-Z.cliff)*.0065)+8*Math.sin((z-Z.cliff)*.017);
export const canyonHalf=z=>86+18*sm(Z.cliff,Z.cliff-300,z)+8*Math.sin((z-Z.cliff)*.004)+4*Math.sin((z-Z.cliff)*.031)+2*Math.sin((z-Z.cliff)*.077);
const DA=.52,DB=.74,DCA=Math.cos(DA),DSA=Math.sin(DA),DCB=Math.cos(DB),DSB=Math.sin(DB);
const duneProfile=t=>t<.7?Math.pow(t/.7,1.25):Math.pow(1-(t-.7)/.3,1.7);
function dunes(x,z){
  const w1=26*Math.sin(x*.0057+z*.0021)+14*Math.sin(x*.012-z*.0049),u1=(x*DCA+z*DSA+w1)/210,f1=u1-Math.floor(u1),
    w2=11*Math.sin(x*.019+z*.008),u2=(x*DCB+z*DSB+w2)/105,f2=u2-Math.floor(u2),
    m=.62+.38*Math.sin(x*.0023-z*.0031+1.3),
    r=.45*Math.sin((x*.9-z*.4)*.52)+.3*Math.sin((x*.3+z*.8)*.77);
  return 10*m*duneProfile(f1)+2.6*duneProfile(f2)+r*.2}
export function terrain(x,z){
  const rm=1-sm(8,22,Math.abs(x-roadX(z))),tz=sm(-240,-300,z)*(1-sm(-1280,-1340,z)),tm=(1-sm(7,17,Math.abs(x-trackX(z))))*tz,a=1-.85*Math.max(rm,tm);
  let h=5.5+dunes(x,z)*a;
  const f=Math.max(1-sm(110,200,Math.max(Math.abs(x),Math.abs(z-Z.fac))),sm(Z.plateau+70,Z.plateau,z));
  h=lerp(h,8,f);h=lerp(h,PADH,1-sm(70,140,Math.max(Math.abs(x)*.6,Math.abs(z-45))));
  h+=3.5*Math.pow(clamp((-2230-z)/70,0,1),1.6);
  if(z<Z.cliff){
    const rim=h,edge=Math.abs(x-canyonX(z));
    const inside=1-sm(canyonHalf(z)-18,canyonHalf(z)+4,edge);
    h=lerp(rim,-150+2.5*Math.sin(x*.06-z*.04),inside);
  }
  return h}
const CONC={mu:1.05,crr:.02},ROAD={mu:.92,crr:.035},SAND={mu:.8,crr:.055},PAN={mu:.9,crr:.03};
export function surface(x,z){
  if(Math.max(Math.abs(x),Math.abs(z-Z.fac))<100)return CONC;
  if(Math.hypot(x*.6,z-45)<75)return CONC;
  if(z<Z.plateau+70&&z>Z.cliff)return PAN;
  if(Math.abs(x-roadX(z))<7)return ROAD;
  return SAND}
