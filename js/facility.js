import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {terrain} from "./core.js";

// Dress the Meridian compound with the high-detail facility pack.
// Models are merged per material so the whole set costs a few dozen draw calls.
const DIR = "assets/models/props/";

function prepMaterial(mat){
  if(!mat) return mat;
  // Transmission forces an extra full-scene render pass; fake the glass instead.
  if(mat.transmission > 0){
    mat.transmission = 0;
    mat.transparent = true;
    mat.opacity = .4;
    mat.depthWrite = false;
    mat.roughness = Math.min(mat.roughness === undefined ? .4 : mat.roughness, .22);
    mat.metalness = Math.max(mat.metalness || 0, .35);
    mat.needsUpdate = true;
  }
  return mat;
}

function mergeModel(root){
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), loose = [];
  root.traverse(o => {
    if(!o.isMesh || !o.geometry) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const mat = prepMaterial(Array.isArray(o.material) ? o.material[0] : o.material);
    if(!mat) return;
    if(Array.isArray(o.material)){
      const mesh = new THREE.Mesh(o.geometry.clone().applyMatrix4(m), o.material);
      loose.push(mesh); return;
    }
    const g = o.geometry.clone();
    for(const k of Object.keys(g.attributes)) if(k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if(!g.attributes.normal) g.computeVertexNormals();
    if(!g.attributes.uv){
      const n = g.attributes.position.count;
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    if(!g.index){
      const n = g.attributes.position.count;
      const idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
      for(let i = 0; i < n; i++) idx[i] = i;
      g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    g.applyMatrix4(m);
    g.clearGroups();
    let list = buckets.get(mat);
    if(!list){ list = []; buckets.set(mat, list); }
    list.push(g);
  });
  const out = new THREE.Group();
  for(const [mat, geos] of buckets){
    const merged = mergeGeometries(geos, false);
    if(merged){
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !mat.transparent;
      mesh.receiveShadow = true;
      out.add(mesh);
    } else {
      for(const g of geos){
        const mesh = new THREE.Mesh(g, mat);
        mesh.castShadow = !mat.transparent;
        mesh.receiveShadow = true;
        out.add(mesh);
      }
    }
  }
  for(const mesh of loose){ mesh.castShadow = true; mesh.receiveShadow = true; out.add(mesh); }
  out.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(out);
  out.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return out;
}

export async function dressFacility(ctx, W){
  if(ctx.headless) return;
  const {scene, world, RAPIER} = ctx;
  const F = W.F, B = W.B;
  const loader = new GLTFLoader();
  const padMat = new THREE.MeshStandardMaterial({color: 0x94908a, roughness: .95, metalness: .05});
  const ground = (x, z) => Math.max(Math.abs(x), Math.abs(z - F)) < 109 ? B + .06 : terrain(x, z) + .03;
  const pad = (x, z, w, d, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d), padMat);
    m.position.set(x, y - .25, z); m.receiveShadow = true; scene.add(m);
  };
  const put = (model, x, z, ry = 0, scale = 1, y) => {
    const g = new THREE.Group();
    g.position.set(x, y === undefined ? ground(x, z) : y, z);
    g.rotation.y = ry; g.scale.setScalar(scale);
    g.add(model.clone(true)); scene.add(g);
    return g;
  };
  // Bake several copies of one model into a single mesh per material.
  const spread = (model, items) => {
    const buckets = new Map();
    for(const it of items){
      const c = new THREE.Group();
      c.position.set(it.x, it.y === undefined ? ground(it.x, it.z) : it.y, it.z);
      c.rotation.y = it.ry || 0; c.scale.setScalar(it.s || 1);
      c.add(model.clone(true));
      c.updateMatrixWorld(true);
      c.traverse(o => {
        if(!o.isMesh || !o.geometry) return;
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
        let list = buckets.get(o.material);
        if(!list){ list = []; buckets.set(o.material, list); }
        list.push(g);
      });
    }
    const root = new THREE.Group();
    for(const [mat, geos] of buckets){
      const merged = mergeGeometries(geos, false);
      if(merged){
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = !mat.transparent; mesh.receiveShadow = true; root.add(mesh);
      } else {
        for(const g of geos){
          const mesh = new THREE.Mesh(g, mat);
          mesh.castShadow = !mat.transparent; mesh.receiveShadow = true; root.add(mesh);
        }
      }
    }
    scene.add(root); return root;
  };
  const solid = (hx, hy, hz, x, y, z, ry = 0) => world.createCollider(
    RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z)
      .setRotation({x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2)})
      .setFriction(.6));
  const obs = (x, z, hx, hz) => W.obs.push({x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz});
  // A few silhouette props sit beyond the sun-shadow camera; skip their shadow pass.
  const noCast = g => { g.traverse(o => { if(o.isMesh) o.castShadow = false; }); return g };

  const names = ["guard_booth","control_tower","radar_dish","silo_cluster","water_tower",
    "hangar","warehouse","container_rust","fence_10m","floodlight_mast","jersey_barrier",
    "windsock","generator_enclosed","generator_open","crate","pallet","oil_drum","tyre_stack","traffic_cone"];
  const M = {};
  for(const name of names){
    try{
      const root = await new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error("timeout")), 15000);
        loader.load(DIR + name + ".glb",
          g => { clearTimeout(t); res(g.scene); },
          undefined,
          e => { clearTimeout(t); rej(e); });
      });
      M[name] = mergeModel(root);
      await new Promise(r => setTimeout(r, 24));
    }catch(e){
      console.warn("[facility] could not load " + name, e);
    }
  }

  // Guard booth outside the rebuilt south wall, beside the approach road.
  if(M.guard_booth){
    put(M.guard_booth, 20, F + 99, Math.PI / 2);
    solid(2.95, 2.65, 1.95, 20, B + 2.65, F + 99);
    obs(20, F + 99, 2.95, 1.95);
  }

  // Watchtowers use the tall commissioned control tower, not the old procedural
  // four-leg cabins. Four inward-facing copies replace the perimeter watch posts
  // and carry the detailed sentry turrets on their roof decks.
  if(M.control_tower){
    const towers=[[-84,F+84],[84,F+84],[-84,F-84],[84,F-84]];
    for(const [tx,tz] of towers){
      const ry=Math.atan2(-tx,F-tz);
      put(M.control_tower,tx,tz,ry,.86,8);
      solid(3.0,7.5,3.0,tx,15.5,tz);obs(tx,tz,3.0,3.0);
    }
  }
  if(M.radar_dish){
    // Roof-mounted inside the compound, clear of the apron and the wall.
    put(M.radar_dish,-62,F+30,Math.PI,.8,16.15);
  }
  if(M.silo_cluster){
    noCast(put(M.silo_cluster, 112, F - 42, .22, 1, 8));
    solid(9.2, 6.5, 7.6, 112, 14.5, F - 42); obs(112, F - 42, 9.2, 7.6);
  }
  if(M.water_tower){
    // Moved inside the west wall; the outside desert silhouette stays empty.
    put(M.water_tower,-88,F-25,.35,.9,8);
    solid(4.2,8.6,4.2,-88,16.6,F-25);obs(-88,F-25,4.2,4.2);
  }
  if(M.hangar){
    pad(142, F + 12, 30, 48, 8.05);
    put(M.hangar, 142, F + 12, Math.PI / 2, 1, 8.06);
    solid(13.3, 8.05, 22.75, 142, 16.1, F + 12); obs(142, F + 12, 13.3, 22.75);
  }

  // The old west storehouse becomes the detailed warehouse.
  if(M.warehouse){
    pad(-62, F + 30, 24, 18, 8.04);
    put(M.warehouse, -62, F + 30, Math.PI, 1, 8.05);
    solid(10.15, 4, 7.3, -62, 12.04, F + 30); obs(-62, F + 30, 10.15, 7.3);
  }

  // The two gate generators from the mission get their detailed shells here;
  // the hit volumes stay in heist.js so the objective is unchanged.
  if(M.generator_enclosed) put(M.generator_enclosed, -40, F + 112, Math.PI);
  if(M.generator_open) put(M.generator_open, 40, F + 112, Math.PI);

  // Yard details inside the compound.
  if(M.container_rust){
    put(M.container_rust, 78, F + 50, 0);
    solid(1.27, 1.3, 3.16, 78, B + 1.3, F + 50); obs(78, F + 50, 1.27, 3.16);
  }
  if(M.fence_10m){
    const items = [];
    for(const sx of [-1, 1]) for(let i = 0; i < 5; i++) items.push({x: sx * 21, z: F + 104 + i * 10, ry: Math.PI / 2});
    noCast(spread(M.fence_10m, items));
    for(const it of items) solid(.18, 1.65, 5, it.x, ground(it.x, it.z) + 1.65, it.z);
  }
  if(M.floodlight_mast){
    const items = [[-28, F + 70], [28, F + 70], [-28, F - 70], [28, F - 70]]
      .map(([x, z]) => ({x, z, ry: x < 0 ? .25 : -.25}));
    spread(M.floodlight_mast, items);
    for(const it of items) solid(.32, 6, .32, it.x, B + 6, it.z);
  }
  if(M.jersey_barrier){
    const items = [[25, F + 80], [25, F + 74], [-25, F + 80], [-25, F + 74]]
      .map(([x, z]) => ({x, z, ry: Math.PI / 2}));
    spread(M.jersey_barrier, items);
    for(const it of items) solid(.75, .45, 1.5, it.x, B + .45, it.z);
  }
  if(M.windsock){
    put(M.windsock, 30, F + 100, .4);
    solid(.14, 3, .14, 30, ground(30, F + 100) + 3, F + 100);
  }

  // Small yard clutter, batched per material across every copy (no colliders: it is meant to be driven over).
  const clutter = {
    crate: [[31, F + 81, .4], [75.5, F + 52, -.3], [-70, F + 62, .8]],
    pallet: [[32.4, F + 80.3, .2], [74, F + 50, -.15], [-72.5, F + 59.5, 1.1]],
    oil_drum: [[33.3, F + 82.2, 0], [72.5, F + 48.5, 0], [-71, F + 57, 0]],
    tyre_stack: [[29, F + 78.5, 0], [76.5, F + 55, 0]]
  };
  for(const name of Object.keys(clutter))
    if(M[name]) spread(M[name], clutter[name].map(([x, z, ry]) => ({x, z, ry})));
  if(M.traffic_cone) spread(M.traffic_cone, [[13, F + 96], [15.2, F + 99], [-17, F + 99], [-13, F + 96]]
    .map(([x, z]) => ({x, z})));
}
