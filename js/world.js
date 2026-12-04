import {Z,PADH,terrain,roadX,trackX,clamp,lerp,rnd,sm} from './core.js';
import {dressFacility} from './facility.js';
import {dressPerimeter} from './perimeter.js';
export function buildWorld(ctx){
  const {THREE,RAPIER,world,scene}=ctx,W={obs:[],lamps:[],spin:[],blink:[],fires:[],towers:[],turretSpots:[],doors:{},plantPoses:[],drumPoses:[],wreckPoses:[],procWrecks:[]};
  W.PLANE_SCALE=1.3;W.PLANE_DOOR_LOCAL_Z=7.9986290932*W.PLANE_SCALE;W.PLANE_RAMP_HINGE_Z=28;W.PLANE_ROOT_Y=8.0767326355*W.PLANE_SCALE;W.PLANE_ROOT_Z=W.PLANE_RAMP_HINGE_Z-W.PLANE_DOOR_LOCAL_Z;
  const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:.05},o));
  const box=(w,h,d,c,x=0,y=0,z=0,par=scene,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==="object"?c:mat(c,o));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par.add(m);return m};
  const cyl=(r,h,c,x,y,z,par=scene,seg=16,o)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),typeof c==="object"?c:mat(c,o));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par.add(m);return m};
  const emis=(c,i=2)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i});
  const solid=(hx,hy,hz,x,y,z,fr=.5)=>world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(fr));
  const wall=(w,h,d,c,x,y,z,vis=true)=>{if(vis)box(w,h,d,c,x,y,z);W.obs.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});solid(w/2,h/2,d/2,x,y,z)};
  const canvasTex=(w,h,fn,rx=1,ry=1)=>{const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;return t};
  const aniso=Math.min(8,ctx.renderer?.capabilities?.getMaxAnisotropy?.()||1);
  const capTex=t=>{const im=t.image;if(im&&im.width>2048){const c=document.createElement("canvas");c.width=c.height=2048;c.getContext("2d").drawImage(im,0,0,2048,2048);t.image=c;t.needsUpdate=true}};
  {const X0=-1400,X1=1400,Z0=-2700,Z1=400,C=5,nx=(X1-X0)/C,nz=(Z1-Z0)/C,h=new Float32Array((nx+1)*(nz+1));
   for(let i=0;i<=nz;i++)for(let j=0;j<=nx;j++)h[i+j*(nz+1)]=terrain(X0+j*C,Z0+i*C);
   world.createCollider(RAPIER.ColliderDesc.heightfield(nz,nx,h,{x:X1-X0,y:1,z:Z1-Z0}).setTranslation((X0+X1)/2,0,(Z0+Z1)/2).setFriction(1));
   const b=(hx,hy,hz,x,y,z)=>world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z));
   b(5,300,1600,-700,0,-1150);b(5,300,1600,700,0,-1150);b(700,300,5,0,0,395);b(700,300,5,0,0,-2695)}
  {const geo=new THREE.PlaneGeometry(2800,3100,420,470);geo.rotateX(-Math.PI/2);geo.translate(0,0,-1150);
   const P=geo.attributes.position,C=new Float32Array(P.count*3);
   for(let i=0;i<P.count;i++)P.setY(i,terrain(P.getX(i),P.getZ(i)));
   geo.computeVertexNormals();
   const N=geo.attributes.normal,SD=ctx.sunDir,SX=SD.x,SY=SD.y,SZ=SD.z;
   for(let i=0;i<P.count;i++){
    const x=P.getX(i),z=P.getZ(i),h=P.getY(i),ndl=clamp(N.getX(i)*SX+N.getY(i)*SY+N.getZ(i)*SZ,0,1),k=sm(0,.6,ndl),
     n=.5+.5*Math.sin(x*.07+z*.05)*Math.sin(z*.031-x*.02),n2=.5+.5*Math.sin(x*.31+z*.23);
    let c=[lerp(.76,1,k)-.025*n+.015*n2,lerp(.66,.95,k)-.025*n+.01*n2,lerp(.58,.88,k)-.02*n];
   const slv=1-N.getY(i);if(slv>.16){const rk=sm(.16,.6,slv)*.7;c=[lerp(c[0],.52,rk),lerp(c[1],.49,rk),lerp(c[2],.45,rk)]}
    const rd=Math.abs(x-roadX(z));if(rd<9)c=c.map((v,j)=>lerp([.58,.54,.48][j],v,sm(6,9,rd)));
    if(h<-20)c=[.62,.48,.38];else if(Math.max(Math.abs(x),Math.abs(z-Z.fac))<100)c=[.8,.79,.76];else if(z<Z.plateau+60&&z>Z.cliff)c=c.map((v,j)=>lerp(v,[.9,.82,.72][j],.55));
    C.set(c.map(v=>clamp(v,0,1)),i*3)}
   geo.setAttribute("color",new THREE.BufferAttribute(C,3));
   const uv=new THREE.BufferAttribute(new Float32Array(P.count*2),2);for(let i=0;i<P.count;i++)uv.setXY(i,P.getX(i)/4,P.getZ(i)/4);geo.setAttribute("uv",uv);
   const gm=new THREE.MeshStandardMaterial({vertexColors:true,color:0xcbb087,roughness:.82,metalness:0,envMapIntensity:1.25});
   gm.normalScale.set(.9,.9);
   const g=new THREE.Mesh(geo,gm);g.receiveShadow=true;scene.add(g);W.ground=g;
   const tl=new THREE.TextureLoader();
   const pbr=(url,srgb,slot,slot2)=>{const t=tl.load(url,()=>{capTex(t);gm[slot]=t;if(slot2)gm[slot2]=t;if(slot==="map")gm.color.set(0xffffff);gm.needsUpdate=true},undefined,()=>console.warn("Terrain texture missing:",url));
     t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;return t};
   pbr("assets/textures/terrain/sand_albedo.jpg",true,"map");
   pbr("assets/textures/terrain/sand_normal.jpg",false,"normalMap");
   pbr("assets/textures/terrain/sand_orm.jpg",false,"roughnessMap","metalnessMap")}
  const ok=(x,z,m=14)=>Math.abs(x-roadX(z))>m&&Math.max(Math.abs(x),Math.abs(z-Z.fac))>115&&Math.hypot(x*.6,z-45)>85&&z>Z.cliff+20&&!(z<-240&&z>-1345&&Math.abs(x-trackX(z))<14);
  {const rg=new THREE.IcosahedronGeometry(1,1),pos=rg.attributes.position;for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i)*(1+.25*Math.sin(i*12.9)),pos.getY(i)*.7,pos.getZ(i)*(1+.2*Math.cos(i*7.1)));rg.computeVertexNormals();
   const N=520,im=new THREE.InstancedMesh(rg,mat(0x8a735a,{roughness:1}),N),d=new THREE.Object3D();let k=0,col=new THREE.Color();
   for(let t=0;t<4000&&k<N;t++){const x=rnd(-600,600),z=rnd(-2250,120);if(!ok(x,z,9))continue;const big=Math.random()<.1,s=big?rnd(2.2,5):rnd(.3,1.4),y=terrain(x,z);
    d.position.set(x,y+s*.25,z);d.rotation.set(rnd(0,3),rnd(0,6),rnd(0,3));d.scale.set(s*rnd(.9,1.5),s,s*rnd(.9,1.4));d.updateMatrix();im.setMatrixAt(k,d.matrix);im.setColorAt(k,col.setHSL(.04,.5,rnd(.28,.46)));k++;
    if(big)world.createCollider(RAPIER.ColliderDesc.ball(s*.85).setTranslation(x,y,z).setFriction(.6))}
   im.count=k;im.castShadow=im.receiveShadow=true;scene.add(im);
   const sg=new THREE.ConeGeometry(.6,1.1,5),sh=new THREE.InstancedMesh(sg,mat(0x6b6a3e,{roughness:1}),420);k=0;
   for(let t=0;t<4000&&k<420;t++){const x=rnd(-600,600),z=rnd(-2250,120);if(!ok(x,z,8))continue;const s=rnd(.6,1.8);d.position.set(x,terrain(x,z)+.4*s,z);d.rotation.set(0,rnd(0,6),0);d.scale.set(s*1.4,s,s*1.4);d.updateMatrix();sh.setMatrixAt(k++,d.matrix)}
   sh.count=k;sh.castShadow=true;scene.add(sh);
   const pg=new THREE.BoxGeometry(.35,9,.35),ag=new THREE.BoxGeometry(3,.25,.25),pm=mat(0x4a3b2a),pl=[],ar=[];
   for(const[z0,z1]of[[60,-1300],[-1720,-2200]])for(let z=z0;z>z1;z-=65){const x=roadX(z)+11,y=terrain(x,z);pl.push([x,y,z])}
   const pI=new THREE.InstancedMesh(pg,pm,pl.length),aI=new THREE.InstancedMesh(ag,pm,pl.length);pl.forEach((p,i)=>{d.position.set(p[0],p[1]+4.3,p[2]);d.rotation.set(0,0,0);d.scale.set(1,1,1);d.updateMatrix();pI.setMatrixAt(i,d.matrix);d.position.y+=4;d.updateMatrix();aI.setMatrixAt(i,d.matrix)});
   pI.castShadow=aI.castShadow=true;scene.add(pI,aI);W.instPoles=[pI,aI]}
  {const roadM=new THREE.MeshStandardMaterial({color:0x5c5a55,roughness:.86,metalness:0,envMapIntensity:.45,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   roadM.normalScale.set(.7,.7);
   const tl=new THREE.TextureLoader();
   const pbr=(url,srgb,slot)=>{const t=tl.load(url,()=>{capTex(t);roadM[slot]=t;if(slot==="map")roadM.color.set(0xffffff);roadM.needsUpdate=true},undefined,()=>console.warn("Road texture missing:",url));
     t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,2);t.anisotropy=aniso;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;return t};
   pbr("assets/textures/terrain/asphalt_road_albedo.jpg",true,"map");
   pbr("assets/textures/terrain/asphalt_road_normal.jpg",false,"normalMap");
   pbr("assets/textures/terrain/asphalt_road_orm.jpg",false,"roughnessMap");
   const ribbon=(z0,z1)=>{
     const st=3,n=Math.ceil((z0-z1)/st),lat=8,hw=7.5,pos=[],uv=[],idx=[];
     for(let i=0;i<=n;i++){const z=z0-i*st,cx=roadX(z);for(let j=0;j<=lat;j++){const x=cx-hw+2*hw*j/lat;pos.push(x,terrain(x,z)+.12,z);uv.push(j/lat,i*st/16)}}
     for(let i=0;i<n;i++)for(let j=0;j<lat;j++){const a=i*(lat+1)+j,b=a+1,c=a+lat+1,d=c+1;idx.push(a,b,c,b,d,c)}
     const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
     const m=new THREE.Mesh(g,roadM);m.receiveShadow=true;scene.add(m)};
   ribbon(60,Z.fac+104);ribbon(Z.fac-104,Z.cliff+30);
   const mk=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,1,.22),new THREE.MeshStandardMaterial({color:0xf4f4f0,emissive:0xff9a30,emissiveIntensity:.8,roughness:.6}),400),dm=new THREE.Object3D();let k=0;
   for(const[z0,z1]of[[60,Z.fac+104],[Z.fac-104,Z.cliff+30]])for(let z=z0;z>z1&&k<398;z-=20)for(const sd of[-1,1]){const x=roadX(z)+sd*8.6;dm.position.set(x,terrain(x,z)+.5,z);dm.updateMatrix();mk.setMatrixAt(k++,dm.matrix)}
   mk.count=k;mk.castShadow=true;scene.add(mk)}
  {const cmat=mat(0x4f7a3a,{roughness:.85}),NC=380,
     geos=[new THREE.CapsuleGeometry(.36,3.4,4,10),new THREE.CylinderGeometry(.22,.22,.95,8),new THREE.CapsuleGeometry(.21,1.2,4,8),new THREE.CylinderGeometry(.22,.22,.95,8),new THREE.CapsuleGeometry(.21,1.2,4,8)],
     ims=geos.map(g=>{const m=new THREE.InstancedMesh(g,cmat,NC);m.castShadow=true;scene.add(m);return m}),
     base=new THREE.Object3D(),loc=new THREE.Object3D(),mm=new THREE.Matrix4();let k=0;
   const put=(i,px,py,pz,rz,sc)=>{loc.position.set(px,py,pz);loc.rotation.set(0,0,rz);loc.scale.setScalar(sc);loc.updateMatrix();mm.multiplyMatrices(base.matrix,loc.matrix);ims[i].setMatrixAt(k,mm)};
   for(let t=0;t<8000&&k<NC;t++){
     const near=Math.random()<.45,z=rnd(-2250,100),x=near?roadX(z)+(Math.random()<.5?-1:1)*rnd(18,95):rnd(-600,600);
     if(!ok(x,z,18))continue;
     const s=rnd(.8,2),y=terrain(x,z),h1=rnd(0,.8),h2=rnd(0,.8),a=Math.random()>.2?1:.0001;
     base.position.set(x,y-.1,z);base.rotation.set(0,rnd(0,6.28),0);base.scale.setScalar(s);base.updateMatrix();
     put(0,0,2.1,0,0,1);
     put(1,-.65*a,1.5+h1,0,Math.PI/2,a);put(2,-1.1*a,2.2+h1,0,0,a);put(3,.65*a,2+h2,0,Math.PI/2,a);put(4,1.1*a,2.7+h2,0,0,a);
     if(Math.abs(x-roadX(z))<75)world.createCollider(RAPIER.ColliderDesc.cylinder(2.1*s,.42*s).setTranslation(x,y+2.1*s,z).setFriction(.4));
     W.plantPoses.push({x,z,s});k++}
   for(const m of ims)m.count=k;W.instPlants=ims}
  function shack(x,z,rot=0){const y=terrain(x,z)-.5,g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;scene.add(g);
    box(9,4,7,0xb8a283,0,2,0,g);box(10,.4,8,0x6b4f3a,0,4.2,0,g);box(1.6,2.6,.2,0x2a2018,2,1.3,3.52,g);box(2,1.4,.2,0x1c2a30,-2.4,2.4,3.52,g);
    const c=Math.cos(rot),s=Math.sin(rot);const hx=Math.abs(c)*4.6+Math.abs(s)*3.6,hz=Math.abs(s)*4.6+Math.abs(c)*3.6;W.obs.push({x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz});
    world.createCollider(RAPIER.ColliderDesc.cuboid(4.5,2.2,3.5).setTranslation(x,y+2.2,z).setRotation({x:0,y:Math.sin(rot/2),z:0,w:Math.cos(rot/2)}).setFriction(.5))}
  function tower(x,z){const y=terrain(x,z)-1,g=new THREE.Group();g.position.set(x,y,z);scene.add(g);for(const[a,b]of[[-2.5,-2.5],[2.5,-2.5],[-2.5,2.5],[2.5,2.5]])box(.5,12,.5,0x5a4a3a,a,6,b,g);cyl(4,5,0x7a6a5a,0,14.5,0,g,20);
    W.obs.push({x0:x-3.2,x1:x+3.2,z0:z-3.2,z1:z+3.2});solid(3,6,3,x,y+6,z)}
  let s0=11;const R=()=>(s0=(s0*16807)%2147483647)/2147483647;
  for(let i=0;i<16;i++){const z=-240-i*105-R()*40,side=R()<.5?-1:1,x=roadX(z)+side*(34+R()*70);if(Math.abs(z-Z.fac)<300)continue;(i%5===3)?tower(x,z):shack(x,z,R()*6.28)}
  const F=Z.fac,B=8,conc=mat(0x8d9096,{roughness:.9}),dark=mat(0x45494f,{roughness:.8}),hazard=new THREE.MeshStandardMaterial({map:canvasTex(64,64,(g,w,h)=>{g.fillStyle="#e6b400";g.fillRect(0,0,w,h);g.fillStyle="#111";for(let i=-2;i<6;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+8,0);g.lineTo(i*16+8-h,h);g.lineTo(i*16-h,h);g.fill()}},1,1),roughness:.7});
  const glow=emis(0x66ccff,1.6),redGlow=emis(0xff2200,2.5),winMat=emis(0xffd88a,1.3);
  const lamp=(x,z,h=9)=>{cyl(.22,h,0x2a2d31,x,B+h/2,z);const hd=box(2.2,.3,.8,emis(0xfff0c0,2.2),x,B+h,z);W.lamps.push(hd)};
  // The perimeter is the rebuilt Meridian wall/gate set in js/perimeter.js.
  // Guard booth is the detailed GLB installed by facility.js
  for(const[tx,tz]of[[-84,F+84],[84,F+84],[-84,F-84],[84,F-84]]){const g=new THREE.Group();g.position.set(tx,B,tz);scene.add(g);
    for(const[a,b]of[[-2,-2],[2,-2],[-2,2],[2,2]])box(.5,11,.5,dark,a,5.5,b,g);box(6.5,3,6.5,0x6c7178,0,12.5,0,g);box(6.6,1,6.6,0x3a3e44,0,14.5,0,g);box(5,1.1,.2,winMat,0,12.8,3.3,g);
    const bc=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),redGlow.clone());bc.position.y=15.4;g.add(bc);W.blink.push(bc);
    W.obs.push({x0:tx-3.3,x1:tx+3.3,z0:tz-3.3,z1:tz+3.3});solid(3.3,7,3.3,tx,B+7,tz);W.towers.push({g,x:tx,y:B+15,z:tz})}
  const asph=mat(0x2b2d31,{roughness:.95}),dash=mat(0xe8e0b0);
  box(14,.08,180,asph,0,B+.04,F);for(let z=F-86;z<F+88;z+=8)box(.4,.1,3.6,dash,0,B+.09,z);
  for(let z=F-80;z<=F+80;z+=32)for(const sx of[-9,9])lamp(sx,z);
  {const hx=26,hz=30,hy=14,hc=F-12,wm=mat(0x6e7479,{roughness:.7,metalness:.25,map:canvasTex(64,64,(g,w,h)=>{g.fillStyle="#fff";g.fillRect(0,0,w,h);g.fillStyle="#c8c8c8";for(let i=0;i<w;i+=8)g.fillRect(i,0,3,h)},12,3)});
   wall(2,hy,hz*2,wm,-hx,B+hy/2,hc);wall(2,hy,hz*2,wm,hx,B+hy/2,hc);
   {const sh=new THREE.Shape();sh.moveTo(-hx,0);sh.absellipse(0,0,hx,7,Math.PI,0,true);sh.lineTo(-hx,0);
    const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:hz*2,bevelEnabled:false,curveSegments:28}),mat(0x596066,{metalness:.35,roughness:.6,side:THREE.DoubleSide}));
    roof.position.set(0,B+hy-.2,hc-hz);roof.castShadow=true;scene.add(roof);W.hangarRoof=roof}
   box(2*hx,.15,hz*2,mat(0x5a5e63,{roughness:.6}),0,B+.08,hc);for(const x of[-5,5])box(.5,.1,hz*2,hazard,x,B+.14,hc);
   for(let z=hc-hz+6;z<hc+hz;z+=12)for(const x of[-14,14])box(5,.25,1.4,emis(0xdff4ff,2),x,B+hy-.4,z);
   const ped=cyl(3.2,1.2,mat(0x2e3238,{metalness:.5,roughness:.4}),12,B+.6,F-30,scene,24);world.createCollider(RAPIER.ColliderDesc.cylinder(.6,3.2).setTranslation(12,B+.6,F-30));cyl(2.2,.5,glow,12,B+1.35,F-30,scene,24);box(2.4,.15,2.4,hazard,12,B+.12,F-30);
   for(let a=0;a<4;a++){const r=a*Math.PI/2;box(.5,3.6,.5,dark,12+Math.cos(r)*3.6,B+1.8,F-30+Math.sin(r)*3.6)}
   const cl=new THREE.PointLight(0x55ccff,90,38,1.6);cl.position.set(12,B+5,F-30);scene.add(cl);W.coreLight=cl;
   const door=box(30,hy-1,1.6,mat(0x3b4046,{metalness:.5}),0,B+(hy-1)/2,hc-hz,scene);door.userData.open=0;door.userData.baseY=door.position.y;door.userData.h=hy-1;W.doors.rear=door;W.doors.rearCol=world.createCollider(RAPIER.ColliderDesc.cuboid(15,(hy-1)/2,.8).setTranslation(0,B+(hy-1)/2,hc-hz));
   for(let i=0;i<4;i++)box(30,.5,1.7,hazard,0,B+2+i*3,hc-hz);
   for(let i=0;i<7;i++){const x=(i%2?-1:1)*rnd(15,22);let z=hc+rnd(-24,24);if(x>0&&Math.abs(z-(F-30))<12)z=F+rnd(2,12);wall(rnd(3,5),rnd(2,3.4),rnd(3,5),[0x7a6a3a,0x4a5a3a,0x3d4f63][i%3],x,B+1.5,z)}
   for(const x of[-24,24])cyl(.35,hz*2,0x7a7f84,x,B+10,hc,scene).rotation.x=Math.PI/2;
   box(8,4,6,0x4a5258,-hx+6,B+2,hc+hz-8);box(7,1.4,.2,glow,-hx+6,B+3,hc+hz-4.9);W.obs.push({x0:-hx+2,x1:-hx+10,z0:hc+hz-11,z1:hc+hz-5})}
  // West storehouse is replaced by the detailed warehouse GLB in facility.js
  building(62,F-40,12,48,6,0x7b7062);
  function building(x,z,w,d,h,c){box(w,h,d,c,x,B+h/2,z);box(w+1,.5,d+1,0x55595e,x,B+h+.25,z);for(let i=-w/2+3;i<w/2-1;i+=5)box(2.2,1.3,.15,winMat,x+i,B+h*.62,z+d/2+.05);W.obs.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});solid(w/2,h/2,d/2,x,B+h/2,z)}
  for(let i=0;i<3;i++){const x=-62,z=F-30-i*16;cyl(6,10,0xb9bcc0,x,B+5,z,scene,28,{metalness:.3});cyl(6.2,.5,0x888,x,B+10,z,scene,28);world.createCollider(RAPIER.ColliderDesc.cylinder(5,6).setTranslation(x,B+5,z));W.obs.push({x0:x-6,x1:x+6,z0:z-6,z1:z+6})}
  cyl(.5,50,0x777,-55,B+6,F-46,scene).rotation.x=Math.PI/2;
  for(let r=0;r<3;r++)for(let c=0;c<2;c++){const cc=[0xb5371f,0x2f5d8a,0x3f7a3c,0xc9962b][(r+c)%4];wall(12,2.6,2.5,cc,50+c*0,B+1.3+(c%2)*2.7,F+32+r*3.2)}
  {const hp=new THREE.Mesh(new THREE.CircleGeometry(11,40),mat(0x3a3d42));hp.rotation.x=-Math.PI/2;hp.position.set(-55,B+.1,F-60);scene.add(hp);const ring=new THREE.Mesh(new THREE.RingGeometry(9,10,40),mat(0xe8e0b0));ring.rotation.x=-Math.PI/2;ring.position.set(-55,B+.14,F-60);scene.add(ring)}
  {const g=new THREE.Group();g.position.set(62,B+6,F+8);scene.add(g);cyl(1.2,6,0x777c82,0,3,0,g);const dish=new THREE.Group();dish.position.y=6.5;g.add(dish);
   const d=new THREE.Mesh(new THREE.SphereGeometry(7,24,12,0,Math.PI*2,0,.7),mat(0xdcdfe2,{side:THREE.DoubleSide,metalness:.4}));d.rotation.x=-1.0;d.castShadow=true;dish.add(d);box(.3,.3,7,0x555,0,3.4,-3,dish);W.spin.push({o:dish,s:.35})}
  {// distant mesas for horizon depth
   const MN=70,im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.6,1,1,9),mat(0xffffff,{roughness:1}),MN),d=new THREE.Object3D(),col=new THREE.Color();let k=0;
   for(let t=0;t<6000&&k<MN;t++){const a=rnd(0,6.283),r=rnd(780,1300),x=Math.cos(a)*r*1.25,z=-1000+Math.sin(a)*r;
     if(Math.abs(x)>1350||z<-2650||z>350||(Math.abs(x)<700&&z>-2300&&z<200))continue;
     const y=terrain(x,z);if(y<-5)continue;const h=rnd(25,90),s=rnd(30,70);
     d.position.set(x,y+h/2-4,z);d.rotation.set(0,0,0);d.scale.set(s,h,s);d.updateMatrix();im.setMatrixAt(k,d.matrix);im.setColorAt(k,col.setHSL(rnd(.02,.07),rnd(.4,.7),rnd(.45,.62)));k++}
   im.count=k;W.instMesas=im;scene.add(im)}
  {// burnt-out wrecks, oil drums and rolling tumbleweeds across the flats
   const bodyC=[0x8a4a2a,0x2f5d8a,0x5d5a52],wh=mat(0x161616,{roughness:1}),glass=mat(0x1d2a33,{roughness:.2,metalness:.5}),
     dr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.45,.45,1.1,10),mat(0xffffff,{roughness:.6,metalness:.3}),70),dd=new THREE.Object3D(),dc=new THREE.Color(),DC=[0xc0392b,0x2f6fb0,0xe0a020,0x3a8a4a];
   let nd=0,nw=0;
   for(let t=0;t<2000&&nd<70;t++){const z=rnd(-2150,60),x=roadX(z)+(Math.random()<.5?-1:1)*rnd(16,120);if(!ok(x,z,14))continue;
     dd.position.set(x,terrain(x,z)+.55,z);dd.rotation.set(0,0,0);dd.scale.set(1,1,1);dd.updateMatrix();dr.setMatrixAt(nd,dd.matrix);dr.setColorAt(nd,dc.setHex(DC[nd%4]));W.drumPoses.push({x,z});nd++}
   dr.count=nd;dr.castShadow=true;W.instDrums=dr;scene.add(dr);
   for(let t=0;t<1500&&nw<22;t++){const z=rnd(-2150,60),x=roadX(z)+(Math.random()<.5?-1:1)*rnd(24,130);if(!ok(x,z,20))continue;nw++;
     const y=terrain(x,z),rot=rnd(0,6.283),g=new THREE.Group();
     g.position.set(x,y-.05,z);g.rotation.set(0,rot,0);scene.add(g);W.wreckPoses.push({x,z,rot});W.procWrecks.push(g);
     box(2.1,.9,4.2,mat(bodyC[nw%3],{roughness:.7,metalness:.2}),0,1.05,0,g);box(1.9,.75,2.2,glass,0,1.85,-.2,g);
     for(const[sx,sz]of[[-1.1,-1.4],[1.1,-1.4],[-1.1,1.4],[1.1,1.4]])cyl(.45,.35,wh,sx,.45,sz,g,12).rotation.z=Math.PI/2;
     world.createCollider(RAPIER.ColliderDesc.cuboid(1.1,.9,2.3).setTranslation(x,y+1,z).setRotation({x:0,y:Math.sin(rot/2),z:0,w:Math.cos(rot/2)}).setFriction(.5));
     W.obs.push({x0:x-2.6,x1:x+2.6,z0:z-3,z1:z+3})}
   const tg=new THREE.IcosahedronGeometry(1.2,1),tm=mat(0xa57c48,{roughness:1,flatShading:true}),TW=[],wx=.75,wz=.66,ax=new THREE.Vector3(-wz,0,wx);
   for(let i=0;i<14;i++){const m=new THREE.Mesh(tg,tm),s=rnd(.7,1.4);m.scale.setScalar(s);m.castShadow=true;scene.add(m);TW.push({m,s,x:rnd(-550,550),z:rnd(-2100,0),sp:rnd(2,4.5)})}
   W.tick=dt=>{for(const t of TW){t.x+=wx*t.sp*dt;t.z+=wz*t.sp*dt;if(t.x>560||t.z>60){t.x=rnd(-560,-300);t.z=rnd(-2150,-900)}
     t.m.position.set(t.x,terrain(t.x,t.z)+1.2*t.s,t.z);t.m.rotateOnWorldAxis(ax,t.sp*dt/(1.2*t.s))}}}
  W.cull=[];W.buildCull=root=>{W.cull.length=0;root.updateMatrixWorld(true);
root.traverse(o=>{if(!(o.isMesh||o.isInstancedMesh)||o.userData.dzNoCull||o.visible===false)return;const g=o.geometry;if(!g)return;
if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingSphere)return;
const c=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld),sc=new THREE.Vector3().setFromMatrixScale(o.matrixWorld),r=g.boundingSphere.radius*Math.max(sc.x,sc.y,sc.z);
const d=r<2.5?220:r<8?420:r<25?1000:r<90?2200:1e9;W.cull.push({o,c,d2:d*d})})};
W.cullTick=p=>{const L=W.cull;for(let i=0;i<L.length;i++){const e=L[i];e.o.visible=p.distanceToSquared(e.c)<e.d2}};
W.ok=ok;W.B=B;W.F=F;
  W.fireSites=[[-62,F+30],[0,F-12],[-62,F-46],[62,F-40],[50,F+32],[-84,F+84],[84,F-84]];
  W.makePlane=(x,y,z)=>{const g=new THREE.Group(),m=0x707a85,d=0x474d55,sk=mat(0x7d8792,{metalness:.35,roughness:.5});g.name="C-17 plane";g.userData.editorExclude=true;
    box(11,.6,56,d,0,-.3,0,g);box(.6,9,56,m,-5.2,4.2,0,g);box(.6,9,56,m,5.2,4.2,0,g);box(11,.6,56,m,0,8.7,0,g);box(11,9,.6,m,0,4.2,-28,g);
    const shell=new THREE.Mesh(new THREE.CylinderGeometry(7.3,7.3,56,28,1,true),new THREE.MeshStandardMaterial({color:0x7d8792,metalness:.35,roughness:.5,side:THREE.DoubleSide}));shell.rotation.x=Math.PI/2;shell.position.set(0,4.2,0);shell.castShadow=true;g.add(shell);
    const nose=new THREE.Mesh(new THREE.ConeGeometry(7.3,16,28),sk);nose.rotation.x=-Math.PI/2;nose.position.set(0,4.2,-36);nose.castShadow=true;g.add(nose);
    box(84,.9,12,sk,0,9.8,-4,g);box(1,16,9,sk,0,17,26,g);box(24,.9,6,sk,0,25,28,g);
    for(const ex of[-14,-27,14,27]){const e=cyl(1.6,6.5,0x2f343a,ex,7.8,-5,g,16);e.rotation.x=Math.PI/2;const f=new THREE.Mesh(new THREE.CircleGeometry(1.35,16),emis(0xffa24a,1.2));f.position.set(ex,7.8,-8.3);f.rotation.y=Math.PI;g.add(f)}
    for(const sx of[-1,1]){const n=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),emis(sx<0?0xff2020:0x20ff40,3));n.position.set(sx*42,9.8,-4);g.add(n);W.blink.push(n)}
    const hazT=W.hazTex||(W.hazTex=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d");x.fillStyle="#e2a52a";x.fillRect(0,0,64,64);x.fillStyle="#1c1c1e";for(const o of[-64,0,64]){x.beginPath();x.moveTo(o,64);x.lineTo(o+32,64);x.lineTo(o+96,0);x.lineTo(o+64,0);x.closePath();x.fill()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})());
    const hinge=new THREE.Group();hinge.position.set(0,0,W.PLANE_RAMP_HINGE_Z);box(10,.4,9,new THREE.MeshStandardMaterial({map:hazT,roughness:.6,metalness:.2}),0,-.2,4.5,hinge);g.add(hinge);g.ramp=hinge;hinge.rotation.x=-1.5;
    const L=new THREE.PointLight(0xffa860,55,34);L.position.set(0,7,0);g.add(L);g.bayLight=L;
    const beacon=new THREE.PointLight(0xff2200,0,16);beacon.position.set(0,7.5,-20);g.add(beacon);g.beacon=beacon;
    for(let i=0;i<3;i++)box(2,1.6,2,0x7a6a3a,i%2?-3.4:3.4,.8,-18+i*5,g);
    // accent band down both flanks, glowing bay strip lights, intake rings and exhaust glow
    const band=mat(0xc0392b,{roughness:.45,metalness:.3});
    for(const a of[Math.PI/2,-Math.PI/2]){const b=new THREE.Mesh(new THREE.CylinderGeometry(7.36,7.36,40,28,1,true,a-.08,.16),band);b.rotation.x=Math.PI/2;b.position.set(0,4.2,-2);g.add(b)}
    for(const sx of[-1,1])box(.25,.25,48,emis(0xffe9b8,1.6),sx*3.2,8.2,0,g);
    for(const ex of[-14,-27,14,27]){const r=new THREE.Mesh(new THREE.TorusGeometry(1.62,.16,8,20),mat(0x3a3f46,{metalness:.6}));r.position.set(ex,7.8,-8.3);g.add(r);const x=new THREE.Mesh(new THREE.CircleGeometry(1.2,16),emis(0xff8a3a,2.4));x.position.set(ex,7.8,-1.6);g.add(x)}
    g.rotation.order="YXZ";g.position.set(x,y,z);scene.add(g);
    g.pb=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x,y,z));g.rb=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x,y,z+W.PLANE_RAMP_HINGE_Z));
    const col=(hx,hy,hz,cx,cy,cz,b)=>world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setTranslation(cx,cy,cz).setFriction(1.2),b);
    // Hitbox fitted to the Cube from hitboxplane.blend, transformed with the displayed GLB scale and door-hinge origin.
    const hit={x:4.425/2*W.PLANE_SCALE,y:3.982/2*W.PLANE_SCALE,z:39.744/2*W.PLANE_SCALE,
      cy:W.PLANE_ROOT_Y-5.4318795*W.PLANE_SCALE,cz:W.PLANE_ROOT_Z-4.892839*W.PLANE_SCALE},floor=hit.cy-hit.y,roof=hit.cy+hit.y,front=hit.cz-hit.z,
      bayDepth=W.PLANE_RAMP_HINGE_Z-front,bayCenter=(W.PLANE_RAMP_HINGE_Z+front)/2;
    W.PLANE_FLOOR_Y=floor;
    col(hit.x,.08,bayDepth/2,0,floor+.08,bayCenter,g.pb);
    col(.08,hit.y,bayDepth/2,-hit.x+.08,hit.cy,bayCenter,g.pb);col(.08,hit.y,bayDepth/2,hit.x-.08,hit.cy,bayCenter,g.pb);
    col(hit.x,.08,bayDepth/2,0,roof-.08,bayCenter,g.pb);col(hit.x,hit.y,.08,0,hit.cy,front+.08,g.pb);
    // Thin ramp slab starts at the GLB Door hinge and extends aft, rather than colliding at the placeholder's old offset.
    col(3.5,.14,5.96,0,.12,5.96,g.rb);return g};
  dressPerimeter(ctx,W).catch(e=>console.warn('perimeter',e));
  dressFacility(ctx,W).catch(e=>console.warn('facility',e));
  return W}
