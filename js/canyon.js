import {tryLoad} from "./models.js";
// Loads the hand-built Blender ravine. The heightfield already cuts the slot;
// this mesh supplies the stratified walls, rim teeth and dark abyss visually.
export async function loadCanyon(ctx,loader){
  const r=await tryLoad(loader,["./assets/models/world/ravine_canyon.glb"]);
  if(!r.gltf){console.warn("Canyon GLB missing:",r.tried);return null}
  const g=r.gltf.scene;g.name="Ravine Canyon";
  g.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=false;o.receiveShadow=true;o.frustumCulled=true;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    for(const m of mats){
      if(!m)continue;
      m.vertexColors=!!o.geometry?.attributes?.color;
      m.roughness=Math.max(.88,m.roughness??1);m.metalness=0;
      m.envMapIntensity=1.05;m.needsUpdate=true;
    }
  });
  ctx.scene.add(g);ctx.W.canyon=g;ctx.canyon=g;
  return g;
}
