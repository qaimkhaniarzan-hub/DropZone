import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// The rebuilt Meridian perimeter: 10 m wall modules, a GATE 01 portal, one
// sliding gate, and roof turrets on the four watchtowers. Colliders and the
// minimap outline are created synchronously so the compound is sealed even if
// the visual load is slow; the gate and the scripted north-wall breach are
// controlled by the heist.
const DIR = "assets/models/props/";
const TIMEOUT = 15000;

function load(loader, name){
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(name + " timed out")), TIMEOUT);
    loader.load(DIR + name + ".glb",
      gl => { clearTimeout(t); resolve(gl.scene); },
      undefined,
      e => { clearTimeout(t); reject(e); });
  });
}

function prepMaterial(mat){
  if(!mat) return mat;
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

// Bake a subtree into a small group of meshes, one per material, keeping the
// root's own origin (unlike the facility merge, the gate's origin matters).
function bake(root, keep){
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  root.traverse(o => {
    if(!o.isMesh || !o.geometry || !keep(o)) return;
    const mat = prepMaterial(Array.isArray(o.material) ? o.material[0] : o.material);
    if(!mat) return;
    const g = o.geometry.clone();
    for(const k of Object.keys(g.attributes)) if(k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if(!g.attributes.normal) g.computeVertexNormals();
    if(!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if(!g.index){
      const n = g.attributes.position.count;
      const idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
      for(let i = 0; i < n; i++) idx[i] = i;
      g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    g.clearGroups();
    let b = buckets.get(mat.uuid);
    if(!b){ b = {mat, list: []}; buckets.set(mat.uuid, b); }
    b.list.push(g);
  });
  const out = new THREE.Group();
  for(const b of buckets.values()){
    const merged = mergeGeometries(b.list, false);
    const geos = merged ? [merged] : b.list;
    for(const g of geos){
      const mesh = new THREE.Mesh(g, b.mat);
      mesh.castShadow = !b.mat.transparent;
      mesh.receiveShadow = true;
      out.add(mesh);
    }
  }
  return out;
}

// Clone a model to several world placements and merge the result per material.
function batch(model, items, scene){
  const buckets = new Map();
  for(const it of items){
    const c = new THREE.Group();
    c.position.set(it.x, it.y, it.z);
    c.rotation.y = it.ry || 0;
    c.scale.setScalar(it.s || 1);
    c.add(model.clone(true));
    c.updateMatrixWorld(true);
    c.traverse(o => {
      if(!o.isMesh || !o.geometry) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      let b = buckets.get(o.material);
      if(!b){ b = {mat: o.material, list: []}; buckets.set(o.material, b); }
      b.list.push(g);
    });
  }
  const root = new THREE.Group();
  for(const b of buckets.values()){
    const merged = mergeGeometries(b.list, false);
    const geos = merged ? [merged] : b.list;
    for(const g of geos){
      const mesh = new THREE.Mesh(g, b.mat);
      mesh.castShadow = !b.mat.transparent;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  scene.add(root);
  return root;
}

const obs = (W, x, z, hx, hz) => W.obs.push({x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz});

export async function dressPerimeter(ctx, W){
  const {scene, world, RAPIER, FX, A} = ctx;
  const F = W.F, B = W.B, FZ = F + 90, NZ = F - 90;
  const loader = new GLTFLoader();

  // Same module the Blender scene exported: 10.06 m long, 5.02 m high.
  const sideS = 180 / (18 * 10.06);
  const sideLen = 10.06 * sideS;
  const southS = 84.8 / (9 * 10.06);
  const southLen = 10.06 * southS;
  const wallItems = [], breachGroups = [], breachCols = [], breachObs = [];

  const wallAt = (x, z, ry, s) => {
    wallItems.push({x, z, y: B, ry, s});
    const hy = 2.51 * s;
    world.createCollider(RAPIER.ColliderDesc.cuboid(5.0 * s, hy, .56)
      .setTranslation(x, B + hy, z)
      .setRotation({x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2)})
      .setFriction(.6));
  };

  // South: 9 modules either side of the 10.4 m GATE 01 portal.
  for(let i = 0; i < 9; i++) wallAt(-90 + southLen * (i + .5), FZ, 0, southS);
  for(let i = 0; i < 9; i++) wallAt(90 - southLen * (i + .5), FZ, 0, southS);
  // East and west, full 180 m.
  for(let i = 0; i < 18; i++){
    const z = F - 90 + sideLen * (i + .5);
    wallAt(-90, z, -Math.PI / 2, sideS);
    wallAt(90, z, Math.PI / 2, sideS);
  }
  // North: 8 modules each side, with a 20 m centre pair that the escape blast
  // drops out of the wall. The rebuilt pack has one gate; the breach keeps the
  // one-way heist escape (the extraction is north of the facility) working.
  for(let i = 0; i < 8; i++) wallAt(-90 + 10 * (i + .5), NZ, Math.PI, sideS);
  for(let i = 0; i < 8; i++) wallAt(90 - 10 * (i + .5), NZ, Math.PI, sideS);

  // Minimap outline (thin strips rather than 70 rectangles).
  obs(W, -90, F, .7, 90); obs(W, 90, F, .7, 90);
  obs(W, -47.6, FZ, 42.4, .7); obs(W, 47.6, FZ, 42.4, .7);
  obs(W, -50, NZ, 40, .7); obs(W, 50, NZ, 40, .7);
  const bObs = {x0: -10, x1: 10, z0: NZ - .7, z1: NZ + .7};
  W.obs.push(bObs); breachObs.push(bObs);

  // Portal jambs (clear vehicle opening x = -4.2 .. 4.2).
  for(const sx of [-1, 1]) world.createCollider(RAPIER.ColliderDesc.cuboid(.45, 2.3, .7)
    .setTranslation(sx * 4.65, B + 2.3, FZ).setFriction(.6));

  const makeGateCol = () => world.createCollider(RAPIER.ColliderDesc.cuboid(4.2, 2.3, .6)
    .setTranslation(0, B + 2.3, FZ - .82).setFriction(.6));
  const gateCtl = {
    open: false, cur: 0, target: 0, leaf: null, col: makeGateCol(),
    set(open, instant){
      open = !!open;
      const was = this.open;
      this.open = open;
      this.target = open ? -8.4 : 0;
      if(instant){
        this.cur = this.target;
        if(this.leaf) this.leaf.position.x = this.cur;
      }
      if(open){
        if(this.col){ world.removeCollider(this.col, true); this.col = null; }
      } else if(!this.col){
        this.col = makeGateCol();
      }
      if(open && !was && !instant && A && A.door) A.door();
    },
    tick(dt){
      if(!this.leaf) return;
      this.cur += (this.target - this.cur) * (1 - Math.exp(-1.9 * dt));
      if(Math.abs(this.target - this.cur) < .002) this.cur = this.target;
      this.leaf.position.x = this.cur;
    }
  };
  W.gateCtl = gateCtl;

  // A plain slab shows while the detailed gate streams in (and if it fails).
  const fbMat = new THREE.MeshStandardMaterial({color: 0x33402f, roughness: .7, metalness: .35});
  const fb = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.1, .28), fbMat);
  fb.name = "Gate fallback leaf";
  fb.position.set(0, B + 1.55, FZ - .82);
  fb.castShadow = fb.receiveShadow = true;
  scene.add(fb);
  gateCtl.leaf = fb;

  const addBreachCol = bx => {
    const hy = 2.51 * sideS;
    return world.createCollider(RAPIER.ColliderDesc.cuboid(5.0 * sideS, hy, .56)
      .setTranslation(bx, B + hy, NZ)
      .setRotation({x: 0, y: 1, z: 0, w: 0}).setFriction(.6));
  };
  for(const bx of [-5, 5]) breachCols.push(addBreachCol(bx));

  const breachCtl = {
    open: false, groups: breachGroups, cols: breachCols, obs: breachObs, dust: 0, smokeT: 0,
    set(open, instant){
      open = !!open;
      const was = this.open;
      this.open = open;
      if(open){
        if(was && !instant) return;
        for(const c of this.cols) world.removeCollider(c, true);
        this.cols.length = 0;
        for(const o of this.obs){ const i = W.obs.indexOf(o); if(i >= 0) W.obs.splice(i, 1); }
        this.obs.length = 0;
        this.smokeT = instant ? 0 : 2.2;
        if(instant){ for(const g of this.groups) g.position.y = B - 7; }
        else if(!was){
          this.dust = 0;
          if(FX && FX.explode) for(const bx of [-5, 5]) FX.explode(bx, B + 2.5, NZ, 9);
          if(A && A.boom) A.boom(2);
          if(ctx.shake) ctx.shake(.8);
        }
      } else {
        if(!was && !instant) return;
        for(const g of this.groups) g.position.y = B;
        if(!this.cols.length) this.cols = [-5, 5].map(addBreachCol);
        if(!this.obs.length){
          const o = {x0: -10, x1: 10, z0: NZ - .7, z1: NZ + .7};
          W.obs.push(o); this.obs = [o];
        }
        this.dust = 0;
        this.smokeT = 0;
      }
    },
    tick(dt){
      if(!this.open) return;
      for(const g of this.groups) g.position.y += ((B - 7) - g.position.y) * (1 - Math.exp(-2.4 * dt));
      if(this.smokeT > 0 && this.groups.length && FX && FX.smoke){
        this.smokeT -= dt;
        this.dust += dt;
        if(this.dust > .09){
          this.dust = 0;
          for(const bx of [-5, 5]) FX.smoke(bx + (Math.random() - .5) * 6, B + 2, NZ + (Math.random() - .5) * 3, 2.2);
        }
      }
    }
  };
  W.breachCtl = breachCtl;
  W.perimeterTick = dt => { gateCtl.tick(dt); breachCtl.tick(dt); };

  const fallbackWall = () => {
    const m = new THREE.MeshStandardMaterial({color: 0x9a948a, roughness: .95});
    const mk = (x, z, w, d) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), m);
      mesh.position.set(x, B + 2.5, z);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    };
    mk(-47.6, FZ, 84.8, 1.1); mk(47.6, FZ, 84.8, 1.1);
    mk(-90, F, 1.1, 180); mk(90, F, 1.1, 180);
    mk(-50, NZ, 80, 1.1); mk(50, NZ, 80, 1.1);
    for(const bx of [-5, 5]){
      const g = new THREE.Group();
      g.position.set(bx, B, NZ);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 1.1), m);
      mesh.position.y = 2.5; mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh); scene.add(g); breachGroups.push(g);
    }
    if(breachCtl.open) for(const g of breachGroups) g.position.y = B - 7;
  };

  try{
    const ws = await load(loader, "facility_wall_10m");
    const wm = bake(ws, () => true);
    batch(wm, wallItems, scene);
    for(const bx of [-5, 5]){
      const g = wm.clone(true);
      g.position.set(bx, B, NZ);
      g.rotation.y = Math.PI;
      g.scale.setScalar(sideS);
      scene.add(g);
      breachGroups.push(g);
    }
    if(breachCtl.open) for(const g of breachGroups) g.position.y = B - 7;
  }catch(e){
    console.warn("[perimeter] wall load failed", e);
    fallbackWall();
  }

  try{
    const gs = await load(loader, "main_gate");
    const portalRoot = gs.getObjectByName("ROOT_Gate_Portal");
    const gateRoot = gs.getObjectByName("ROOT_Main_Gate_New");
    if(portalRoot){
      const pp = new THREE.Group();
      pp.position.set(0, B, FZ);
      pp.add(bake(portalRoot, () => true));
      scene.add(pp);
    }
    if(gateRoot){
      const isFixed = o => /^tg_(rail|sleeper|motor|conduit|stop)/.test(o.name || "");
      const fixed = bake(gateRoot, isFixed);
      const leaf = bake(gateRoot, o => !isFixed(o));
      const gp = new THREE.Group();
      gp.position.set(0, B, FZ - .82);
      gp.add(fixed, leaf);
      scene.add(gp);
      gateCtl.leaf = leaf;
      leaf.position.x = gateCtl.cur;
      scene.remove(fb);
    }
  }catch(e){
    console.warn("[perimeter] gate load failed", e);
  }

  try{
    const ts = await load(loader, "turret");
    const tm = bake(ts, () => true);
    const bb = new THREE.Box3().setFromObject(tm);
    tm.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    const base = new THREE.Group();
    base.add(tm);
    const items = [];
    for(const [tx, tz] of [[-84, F + 84], [84, F + 84], [-84, F - 84], [84, F - 84]]){
      const dx = -tx, dz = F - tz, l = Math.hypot(dx, dz) || 1;
      items.push({x: tx + dx / l * 1.98, z: tz + dz / l * 1.98, y: B + 15.05, ry: Math.atan2(dx, dz), s: .9});
    }
    batch(base, items, scene);
  }catch(e){
    console.warn("[perimeter] turret load failed", e);
  }

}
