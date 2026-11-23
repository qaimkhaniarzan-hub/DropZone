export const Z={fac:-1500,cliff:-2300,plateau:-2120},PADH=6;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
export const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const angLerp=(a,b,t)=>{const d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t};
export const $=id=>document.getElementById(id);
// winding desert road from the landing pad to the facility, then dead straight to the cliff
export function roadX(z){return 70*Math.sin(z*.0042)*sm(-80,-380,z)*(1-sm(Z.fac+380,Z.fac+140,z))*(1-sm(Z.fac-60,Z.fac-260,z))}
export function terrain(x,z){
  const rm=1-sm(8,22,Math.abs(x-roadX(z))),a=1-.85*rm;
  let h=5.5+(3*Math.sin(z*.045+x*.02)+1.4*Math.sin(z*.11-x*.03)+1*Math.sin(x*.05+z*.017))*a;
  const f=Math.max(1-sm(110,200,Math.max(Math.abs(x),Math.abs(z-Z.fac))),sm(Z.plateau+70,Z.plateau,z));
  h=lerp(h,8,f);h=lerp(h,PADH,1-sm(70,140,Math.max(Math.abs(x)*.6,Math.abs(z-45))));
  h+=3.5*Math.pow(clamp((-2230-z)/70,0,1),1.6);
  return h+(-150-h)*sm(Z.cliff,Z.cliff-8,z)}
const CONC={mu:1.05,crr:.02},ROAD={mu:.92,crr:.035},SAND={mu:.8,crr:.055},PAN={mu:.9,crr:.03};
export function surface(x,z){
  if(Math.max(Math.abs(x),Math.abs(z-Z.fac))<100)return CONC;
  if(Math.hypot(x*.6,z-45)<75)return CONC;
  if(z<Z.plateau+70&&z>Z.cliff)return PAN;
  if(Math.abs(x-roadX(z))<7)return ROAD;
  return SAND}
