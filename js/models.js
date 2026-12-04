export async function makeLoader(THREE,GLTFLoader){
  const loader=new GLTFLoader();
  try{const {DRACOLoader}=await import("three/addons/loaders/DRACOLoader.js"),d=new DRACOLoader();d.setDecoderPath(import.meta.resolve("three/addons/libs/draco/gltf/"));loader.setDRACOLoader(d)}catch(e){}
  try{const {MeshoptDecoder}=await import("three/addons/libs/meshopt_decoder.module.js");loader.setMeshoptDecoder(MeshoptDecoder)}catch(e){}
  return loader}
export async function tryLoad(loader,urls){
  const tried=[];
  for(const u of urls){try{return{gltf:await loader.loadAsync(u),url:u,tried}}catch(e){tried.push(u+"  ->  "+(e&&e.message||e))}}
  return{gltf:null,tried}}
export function rigVehicle(THREE,model,opt={}){
  const V3=THREE.Vector3,wheels=[],names=[],notify=opt.notify||(()=>{}),flipDefault=opt.flip!==false;
  model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}if(o.name)names.push(o.name)});
  model.updateMatrixWorld(true);
  const boxOf=a=>{const b=new THREE.Box3();for(const n of a)b.expandByObject(n);return b};
  const findAll=re=>{const r=[];model.traverse(o=>{if(o!==model&&o.name&&re.test(o.name))r.push(o)});return r};
  const fit=()=>{
    const size=new THREE.Box3().setFromObject(model).getSize(new V3()),L=Math.max(size.x,size.z,size.y);
    const s=opt.targetLen?opt.targetLen/L:(L<3||L>7?4.4/L:1);
    if(Math.abs(s-1)>.001){model.scale.multiplyScalar(s);model.updateMatrixWorld(true)}};
  const cand=findAll(/wheel|tire|tyre/i).filter(o=>!/arch|well|fender|guard|cover|mount|brake/i.test(o.name));
  const topmost=c=>c.filter(o=>{for(let p=o.parent;p;p=p.parent)if(c.includes(p))return false;return true});
  let top=topmost(cand);
  if(top.length<4){const holder=top.find(o=>o.children.length>=4);if(holder)top=[...top.filter(o=>o!==holder),...holder.children]}
  if(top.length<4){
    const mb=new THREE.Box3().setFromObject(model),ms=mb.getSize(new V3()),Lm=Math.max(ms.x,ms.z),sh=[];
    model.traverse(o=>{if(!o.isMesh)return;const b=new THREE.Box3().setFromObject(o),s=b.getSize(new V3()),c=b.getCenter(new V3()),d2=s.x<s.z?s.z:s.x;
      if(s.y>.12*Lm&&s.y<.36*Lm&&Math.abs(s.y-d2)<.25*s.y&&c.y<mb.min.y+ms.y*.4)sh.push(o)});
    if(sh.length>=4)top=sh}
  const quad=t=>{
    const cs=t.map(n=>boxOf([n]).getCenter(new V3())),mx0=cs.reduce((a,c)=>a+c.x,0)/cs.length,mz0=cs.reduce((a,c)=>a+c.z,0)/cs.length,q=[[],[],[],[]];
    t.forEach((n,i)=>q[(cs[i].x>mx0?1:0)+(cs[i].z>mz0?2:0)].push(n));
    return q.every(a=>a.length)?q:null};
  let groups=top.length>=4?quad(top):null,rigged=false,dims,H0=.65,R=.45,len=4.4;
  if(groups){
    const spread=()=>{const cs=groups.map(g=>boxOf(g).getCenter(new V3()));return{cs,sx:Math.max(...cs.map(c=>c.x))-Math.min(...cs.map(c=>c.x)),sz:Math.max(...cs.map(c=>c.z))-Math.min(...cs.map(c=>c.z))}};
    let sp=spread();
    if(sp.sx>sp.sz*1.15){model.rotation.y+=Math.PI/2;model.updateMatrixWorld(true);groups=quad(top)||groups;sp=spread()}
    const has=(g,re)=>{let r=false;for(const n of g)n.traverse(o=>{if(re.test(o.name))r=true});return r};
    const mz=sp.cs.reduce((a,c)=>a+c.z,0)/4;let vote=0;
    groups.forEach((g,i)=>{
      const f=has(g,/front|(^|[^a-z])f[lr]([^a-z]|$)|f[lr]$/i),r=has(g,/rear|back|(^|[^a-z])r[lr]([^a-z]|$)|r[lr]$/i);
      vote+=(f&&!r?1:r&&!f?-1:0)*Math.sign(boxOf(g).getCenter(new V3()).z-mz)});
    const flip=vote>0?true:vote<0?false:flipDefault;
    notify(`front detected by ${vote!==0?"wheel names":"default flip"} (${flip?"rotated 180°":"as is"})`);
    if(flip)model.rotation.y+=Math.PI;
    model.updateMatrixWorld(true);
    fit();
    const info=groups.map(g=>{const b=boxOf(g),c=b.getCenter(new V3()),s=b.getSize(new V3());return{nodes:g,c,r:s.y/2,w:s.x}}).sort((a,b)=>a.c.z-b.c.z);
    const mx=info.reduce((a,i)=>a+i.c.x,0)/4,mz2=info.reduce((a,i)=>a+i.c.z,0)/4,bot=Math.min(...info.map(i=>i.c.y-i.r));
    model.position.set(-mx,-bot,-mz2);model.updateMatrixWorld(true);
    R=info.reduce((a,i)=>a+i.r,0)/4;H0=R+.2;
    const mq=model.getWorldQuaternion(new THREE.Quaternion()).invert(),axle=new V3(1,0,0).applyQuaternion(mq),up=new V3(0,1,0).applyQuaternion(mq);
    for(const [k,i] of info.entries()){
      const c=i.c.clone();c.x-=mx;c.z-=mz2;c.y+=-bot;
      const pv=new THREE.Group();pv.position.copy(model.worldToLocal(c.clone()));model.add(pv);
      for(const n of i.nodes)pv.attach(n);
      wheels.push({pv,front:k<2,y0:pv.position.y,p0:pv.position.clone(),pos:c,axle,up,q0:pv.quaternion.clone()})}
    const bb=new THREE.Box3().setFromObject(model),sz=bb.getSize(new V3()),wx=Math.abs(wheels[0].pos.x),ww=info[0].w,bottom=.42,top2=Math.min(bb.max.y,1.7);
    len=sz.z;
    dims={R,H0,half:{x:Math.max(.5,Math.min(sz.x/2*.92,wx-ww/2-.04)),y:(top2-bottom)/2,z:sz.z/2*.96},colY:(bottom+top2)/2-H0,
      wheels:wheels.map(w=>({x:w.pos.x,y:w.pos.y-H0,z:w.pos.z,front:w.front})),len};
    rigged=true;
    notify(`${sz.z.toFixed(1)} m long, wheel radius ${R.toFixed(2)} m, 4/4 wheels rigged`)}
  else{
    let box=new THREE.Box3().setFromObject(model),size=box.getSize(new V3());
    if(size.x>size.z*1.15)model.rotation.y+=Math.PI/2;
    if(flipDefault)model.rotation.y+=Math.PI;
    model.updateMatrixWorld(true);fit();
    box.setFromObject(model);size=box.getSize(new V3());
    const c=box.getCenter(new V3());model.position.set(-c.x,-box.min.y,-c.z);model.updateMatrixWorld(true);
    const sz=new THREE.Box3().setFromObject(model).getSize(new V3());
    R=.42;H0=R+.2;len=sz.z;
    const wx=Math.max(.6,sz.x/2-.15),wz=sz.z*.3;
    dims={R,H0,half:{x:Math.max(.5,sz.x/2*.9),y:(Math.min(sz.y,1.7)-.42)/2,z:sz.z/2*.96},colY:(Math.min(sz.y,1.7)+.42)/2-H0,
      wheels:[[-wx,-wz,1],[wx,-wz,1],[-wx,wz,0],[wx,wz,0]].map(([x,z,f])=>({x,y:R-H0,z,front:!!f})),len}}
  const turret=findAll(/turret/i)[0]||null,muzzles=findAll(/muzzle/i),ramp=findAll(/ramp/i)[0]||null;
  return{rigged,model,wheels,dims,H0,R,len,names,turret,muzzles,ramp}}
