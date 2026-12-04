// Photoreal desert dressing: instanced Blender prop GLBs with chunked culling.
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {Z,PADH,terrain,roadX,trackX,rnd} from "./core.js";
const seed0=Math.random()*1e9|0;let sd=seed0;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
const F=Z.fac;
const clear=(x,z,r)=>{if(Math.abs(x)>1280||z<-2560||z>330)return false;
 if(Math.abs(x-roadX(z))<14)return false;
 if(Math.abs(x)<125&&Math.abs(z-F)<135)return false;
 if(z>-70&&z<150&&Math.abs(x)<95)return false;
 if(z<-180&&z>-2320&&Math.abs(x-trackX(z))<18)return false;
 return true};
function near(x,z,lo,hi,r=16){const o=(R()<.5?-1:1)*rnd(lo,hi);return clear(x+o,z,r)?{x:x+o,z:z}:null}
const wrap=(fn,dt,c)=>{if(!c.visible){c.visible=true}return c};
function load(THREE,base,url){return new Promise((res,rej)=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;rej(new Error("timeout "+url))}},1e4);try{new GLTFLoader().load(base+url,g=>{if(done)return;done=true;clearTimeout(to);try{res(g.scene)}catch(e){rej(e)}},undefined,e=>{if(done)return;done=true;clearTimeout(to);rej(e||new Error("load fail "+url))})}catch(e){if(!done){done=true;clearTimeout(to);rej(e)}}})}
function partsOf(THREE,root){root.updateMatrixWorld(true);const by=new Map();
 root.traverse(m=>{if(!m.isMesh||m.isSkinnedMesh||!m.geometry||!m.material)return;const Mt=Array.isArray(m.material)?m.material[0]:m.material;
  let g=m.geometry.clone();g.applyMatrix4(m.matrixWorld);
  for(const n of Object.keys(g.attributes))if(n!=="position"&&n!=="normal"&&n!=="uv")g.deleteAttribute(n);
  for(const n of["position","normal","uv"]){const a=g.attributes[n];if(a&&a.isInterleavedBufferAttribute){const c=a.count,k=a.itemSize,arr=new Float32Array(c*k);for(let i=0;i<c;i++)for(let j=0;j<k;j++)arr[i*k+j]=a.getComponent(i,j);g.setAttribute(n,new THREE.BufferAttribute(arr,k))}}
  if(!g.attributes.normal)g.computeVertexNormals();
  if(!g.attributes.uv)g.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  if(!g.index){const n=g.attributes.position.count,idx=n>65535?new Uint32Array(n):new Uint16Array(n);for(let i=0;i<n;i++)idx[i]=i;g.setIndex(new THREE.BufferAttribute(idx,1))}
  g.clearGroups();const key=Mt.uuid,e=by.get(key);if(e)e.g.push(g);else by.set(key,{mat:Mt,g:[g]})});
 const out=[];for(const{mat,g}of by.values()){let geo=null;try{geo=mergeGeometries(g,false)}catch(e){}if(geo)out.push({geo,mat})}return out}
function place(THREE,scene,name,parts,list,o={}){if(!list.length||!parts.length)return 0;const bands=new Map();
 for(const t of list){const b=Math.floor((t.z+2700)/400);if(!bands.has(b))bands.set(b,[]);bands.get(b).push(t)}
 const q=new THREE.Quaternion(),v=new THREE.Vector3(),sc=new THREE.Vector3(),m4=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0),A=THREE;
 for(const[b,ts]of bands)for(const p of parts){const im=new A.InstancedMesh(p.geo,p.mat,ts.length);
  for(let i=0;i<ts.length;i++){const t=ts[i];q.setFromAxisAngle(UP,t.ry||0);sc.setScalar(t.s||1);v.set(t.x,t.y||0,t.z);m4.compose(v,q,sc);im.setMatrixAt(i,m4)}
  im.instanceMatrix.needsUpdate=true;im.castShadow=o.cast!==false;im.receiveShadow=true;im.name=name;im.computeBoundingSphere();scene.add(im)}
 return list.length}
export async function decorate(ctx){const {THREE,scene,W,status}=ctx,base="assets/models/desert_opt/";
 const say=t=>{try{status(t)}catch(e){}};
 const defs=[
  {k:"mesaL",u:"desert/mesa_large.glb",cast:false,n:12,s:[.9,1.9],far:true},
  {k:"mesaS",u:"desert/mesa_small.glb",cast:false,n:12,s:[.9,1.7],far:true},
  {k:"butte",u:"desert/butte.glb",cast:false,n:6,s:[.8,1.6],far:true},
  {k:"cliff",u:"desert/cliff_wall.glb",cast:false,n:6,s:[.9,1.5],edge:true},
  {k:"saguaro",u:"desert/cactus_saguaro.glb",n:0,s:[.9,1.35]},
  {k:"barrel",u:"desert/cactus_barrel.glb",n:26,s:[.8,1.4]},
  {k:"creosote",u:"desert/shrub_creosote.glb",n:40,s:[.7,1.3]},
  {k:"dry",u:"desert/shrub_dry.glb",n:30,s:[.7,1.3]},
  {k:"rock2",u:"desert/rock_02.glb",n:26,s:[.6,1.6]},
  {k:"rock4",u:"desert/rock_04.glb",n:20,s:[.6,1.5]},
  {k:"rock5",u:"desert/rock_05.glb",n:14,s:[.6,1.4]},
  {k:"drum",u:"desert/oil_drum_rust.glb",n:0,s:[.92,1.1]},
  {k:"wreckC",u:"desert/wreck_car.glb",n:0,s:[.96,1.05]},
  {k:"wreckT",u:"desert/wreck_truck.glb",n:0,s:[.96,1.05]},
  {k:"pole",u:"desert/power_pole.glb",n:0,s:[1,1]},
  {k:"signStop",u:"desert/sign_stop.glb",n:0,s:[1,1]},
  {k:"signSpeed",u:"desert/sign_speed_55.glb",n:0,s:[1,1]},
  {k:"signMer",u:"desert/sign_meridian.glb",n:0,s:[1,1]},
  {k:"dead",u:"desert/dead_tree_01.glb",n:18,s:[.8,1.3]},
  {k:"pump",u:"desert/wind_pump.glb",n:2,s:[1,1]}];
 const P={};
 for(const d of defs){
  let list=[];const yAt=(x,z)=>{let y=terrain(x,z);return y<-24?null:y};
  if(d.k==="saguaro"){const poses=(W.plantPoses||[]).filter(p=>Math.abs(p.x-roadX(p.z))<75);
   for(let i=0;i<poses.length&&list.length<60;i+=Math.max(1,Math.round(poses.length/60))){const p=poses[i],y=yAt(p.x,p.z);if(y==null)continue;list.push({x:p.x,y:y-.05,z:p.z,ry:R()*6.28,s:(p.s||1)*1.05})}}
  else if(d.k==="drum"){for(const p of W.drumPoses||[]){const y=yAt(p.x,p.z);if(y==null)continue;list.push({x:p.x,y:y+.02,z:p.z,ry:R()*6.28,s:1})}}
  else if(d.k==="wreckC"||d.k==="wreckT"){const arr=W.wreckPoses||[];for(let i=0;i<arr.length;i++){const p=arr[i];if((i%2===0)!==(d.k==="wreckC"))continue;const y=yAt(p.x,p.z);if(y==null)continue;list.push({x:p.x,y:y+.02,z:p.z,ry:p.rot,s:1})}}
  else if(d.k==="pole"){for(let z=-260;z>-2300;z-=82){const x=roadX(z)+14.2;if(!clear(x,z,12))continue;const y=yAt(x,z);if(y==null)continue;list.push({x,y,z,ry:R()*6.28,s:1})}}
  else if(d.k==="signStop"||d.k==="signSpeed"||d.k==="signMer"){const spots=[[-120,"signStop"],[-480,"signSpeed"],[-820,"signMer"],[-1210,"signSpeed"],[-1660,"signMer"],[-2050,"signStop"]];
   for(const[z,k]of spots)if(k===d.k){const x=roadX(z)+10.5;const y=yAt(x,z);if(y!=null)list.push({x,y,z,ry:-.5,s:1})}}
  else if(d.k==="pump"){for(const[px,pz]of[[-286,-1650],[248,-830]]){const y=yAt(px,pz);if(y!=null&&clear(px,pz,30))list.push({x:px,y,z:pz,ry:R()*6.28,s:1})}}
  else if(d.far){for(let t=0;t<900&&list.length<d.n;t++){const a=R()*6.283,r=rnd(760,1220),x=Math.cos(a)*r*1.18,z=-1050+Math.sin(a)*r;
    if(Math.abs(x-roadX(z))<210||Math.abs(x)>1290||z<-2570||z>300||(Math.abs(x)<660&&z>-2280&&z<180))continue;const y=yAt(x,z);if(y==null||y<-5)continue;
    list.push({x,y:y-1.2,z,ry:R()*6.28,s:rnd(d.s[0],d.s[1])})}}
  else if(d.edge){for(let i=0;i<d.n;i++){const z=-2400+i*380+R()*120,x=(i%2?1:-1)*rnd(980,1240);const y=yAt(x,z);if(y==null)continue;list.push({x,y:y-3,z,ry:(i%2?-1:1)*Math.PI/2,s:rnd(d.s[0],d.s[1])})}}
  else if(d.n){for(let t=0;t<400&&list.length<d.n;t++){const z=rnd(-2300,60),p=near(roadX(z),z,20,120,18);if(!p)continue;const y=yAt(p.x,p.z);if(y==null)continue;
    list.push({x:p.x,y:y-.05,z:p.z,ry:R()*6.28,s:rnd(d.s[0],d.s[1])})}}
  if(!list.length)continue;
  try{say("Loading "+d.u.split("/")[1]);const root=await load(THREE,base,d.u);const parts=partsOf(THREE,root);
   const n=place(THREE,scene,"Desert "+d.k,parts,list,{cast:d.cast});if(n){P[d.k]=n}}catch(e){console.warn("prop "+d.k+":",e)}
 }
 if(P.saguaro&&W.instPlants)for(const m of W.instPlants)m.visible=false;
 if(P.mesaL||P.mesaS||P.butte){if(W.instMesas)W.instMesas.visible=false}
 if(P.drum&&W.instDrums)W.instDrums.visible=false;
 if(P.pole&&W.instPoles)for(const m of W.instPoles)m.visible=false;
 if(P.wreckC||P.wreckT)for(const g of W.procWrecks||[])g.visible=false;
 console.log("desert dressing:",JSON.stringify(P));return P}