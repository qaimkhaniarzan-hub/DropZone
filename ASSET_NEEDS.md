# DROP ZONE - asset replacement backlog

Goal: remove the remaining procedural/low-poly art from the shipped route. The lists below are
ordered by how much they affect the two problem screenshots (cargo bay + open desert) and by
collision/gameplay risk. Existing assets are listed separately so they are not commissioned twice.

## Already wired in this pass

- Ravine: `assets/models/world/ravine_canyon.glb` (Blender-authored slot canyon, 68,220 verts,
  hoodoos, boulders, abyss plane) now skins the `z < Z.cliff` cut. The Rapier heightfield still
  comes from `terrain()`; see `docs/BLENDER_ASSETS.md` for the source and rebuild command.
- Flow: intro.mp4 -> title -> controls -> six-line briefing -> game. Handler files are
  `assets/audio/handler/brief_01.mp3` ... `brief_06.mp3`; see `docs/HANDLER_SCRIPT.md`.
- Engine: `assets/audio/engine_motorcycle_loop.mp3` (0:10-0:20 segment, 10 s loop) is the
  preferred engine bed and pitches with RPM/throttle.
- Extraction: the C-17 holds a fixed line at 32 m/s, never parks or slides to the player; the
  catch is gated at 36 m/s. The random side camera is removed.
- Ground: `assets/textures/terrain/sand_albedo/normal/orm.jpg` at a 4 m repeat, normal + ORM,
  sun/environment response, 2K runtime cap for VRAM. This replaces the old 512 px canvas sand.
- Road: `assets/textures/terrain/asphalt_road_*` at an 8 m repeat, including painted centre/edge
  lines. This replaces the old 128x256 canvas asphalt.
- Power poles: `desert/power_pole.glb` is now placed every 82 m and the old procedural pole
  instances are hidden once the GLB is live.
- Hero buggy: the 3.40 m GLB is scaled to 4.75 m (`targetLen`) so it reads correctly in the bay.
- Bay seating: the car origin is now placed at `bay floor + H0 + 5 cm`; the car is aligned to the
  plane's pitch/roll while parked, and wheel spin/steer/suspension is frozen in the bay.
- Chase camera: base distance 4.15 m, height 1.82 m, FOV 46 (title 48; was 4.7 m / 1.95 m / 56).

## P0 - required for the cargo-bay and hero-car presentation

1. **C-17 cargo-hold interior kit** (missing; the exterior `plane_runtime.glb` has a basic hold
   and loose cargo boxes, but no airframe interior kit).
   - Modules: floor panels + tie-down rails/rings, sidewall frames and insulation blankets,
     fold-down troop seats, overhead cargo lights, forward/rear bulkheads, ramp tread, cargo
     control panel, fire extinguisher, static-line anchors.
   - Preferred true-scale hold: 5.49 m wide x 3.76 m high x 26.8 m long (C-17A).
   - Current engine hitbox is 5.75 x 5.18 x 51.67 m. If the new kit is true scale, the plane
     carrier, ramp, `tipOff()` pacing and extraction finale must be recalibrated together.
   - LOD0 <= 120k tris, LOD1 <= 35k, LOD2 impostor/hidden; 2K PBR, baked lighting acceptable.
   - Colliders: one floor slab, side walls, roof, forward bulkhead; no collider per small prop.

2. **Vault hangar shell + interior** (missing; the current central compound building is a
   procedural 52 x 14 x 60 m box with a procedural arch roof and a 30 x 13 m door).
   - Exterior: corrugated/steel hangar, blast-door frame, roof vents, exterior lamps, cable
     trays, warning markings, worn concrete apron edge.
   - Interior: vault hall, catwalk, blast door mechanism, guard positions, ceiling lights,
     cable runs, HVAC ducts, floor markings.
   - Reuse `vault_core.glb` (6.90 x 3.90 x 6.47 m) and `vault_door.glb` (3.48 x 3.44 x 1.16 m)
     inside the kit. Keep the current door opening and heist trigger volumes.
   - Footprint must match the existing heist colliders (26 m half-width, 30 m half-depth) or
     provide a matching collision proxy set.

3. **Watchtower, 4 variants or one modular tower** (supplied as `assets/models/props/control_tower.glb`;
   four copies now replace the procedural corner watch posts, with `turret.glb` on each roof).
   - Installed footprint ~8.5 x 15 x 8.5 m; steel lattice, stairs/ladder, cabin and railings.
   - Keep the existing `turret.glb` roof mount and yaw pivot when revising the model.
   - Optional polish: searchlight, hazard stripes, dedicated LOD1/LOD2 and a four-leg collision proxy.

4. **Remote roadside shack and water-tower variants** (missing; 16 procedural shacks/towers).
   - 3 shack variants: 9 x 4 x 7 m corrugated/wood, porch, broken windows, roof damage;
     one tower/water-tank variant ~8 m tall.
   - LOD0 5-15k tris; collision box; ground pivot; baked dirt/rust.
   - Replace the procedural `shack()`/`tower()` builders in `js/world.js`.

5. **Macro terrain detail** (the 4K sand texture is now correct, but the heightfield is still
   a 420 x 470 segment procedural plane with vertex colours).
   - 16-bit heightmap or 4 GLB terrain tiles covering at least 2.8 x 3.1 km, 1-2 m resolution;
     a low-frequency dune/wash layer plus the existing road/canyon/plateau carve.
   - Splat/albedo layers for sand, gravel, dry wash, rock shelf; packed ORM + normal.
     Include the road corridor and the plateau cut as separate paintable layers.
   - 4 LODs; collision heightfield. Keep `terrain()` API and the existing road centreline.

6. **Desert micro-scatter** (currently 520 procedural icosahedron boulders and 420 cone shrubs).
   - Pebble/gravel clusters (5-20 cm), dune-grass clumps, deadfall, bleached bones, tin cans;
     one 2K atlas is enough. 3 LODs/instances.
   - Tumbleweed: 3 dried-branch variants with a simple 12-24 bone or blend-shape roll rig;
     current object is a 1.2 m icosahedron.
   - Existing `rock_01..05`, `shrub_creosote`, `shrub_dry`, `shrub_saltbush`, `cactus_*` and
     `dead_tree_*` are already in the tree; wire them before commissioning more rocks/plants.

7. **Road furniture and road wear** (400 procedural reflector posts remain; poles are wired).
   - Delineator post with amber reflector (0.15 x 1.0 m), guardrail sections, mile marker,
     catenary wire splines for the existing `power_pole.glb`.
   - Decals: tire tracks, oil drips, faded edge paint, road-edge gravel spill; 2K packed atlas.
   - Existing `power_pole.glb` and `sign_*.glb` are already present.

8. **C-17 bay cargo set** (the screenshot shows generic ammo boxes, not an aircraft loadmaster set).
   - Tie-down chains, cargo nets, 463L pallets, ammo crates, vehicle chocks, straps,
     loadmaster seats, fire bottles. 1-3 m props, 1-5k tris each, collision only for large items.

9. **Facility apron and floors** (procedural flat `MeshStandardMaterial` boxes).
   - Reuse `concrete_*` and `asphalt_road_*` PBR sets; provide 4 x 4 m tiling UVs and decal
     atlas for oil stains, skid marks, faded bay numbers and hazard chevrons. No new mesh
     needed for the flat apron, only correctly UV'd modules and decals.

10. **Single-puff VFX textures** (the particle shader currently uses a procedural radial canvas).
    - One 256/512 px soft dust puff, one smoke puff, one fire puff, one spark, one debris chip;
      existing 8x8 sheets can be sliced offline into separate textures.
    - Lens-flare textures for the sun (current flares are canvas-generated).

## P1 - replace after P0

- Hero buggy re-export at 4.75 m with the wheel pivots authored at that scale (current GLB is
  3.40 m and is scaled 1.40x at runtime; a native export avoids stretched UVs/normals).
- `vault_core.glb`, `vault_door.glb`, `hangar.glb`, `pallet_stack.glb`, `container_blue/green/tan`
  and the unused `rock_01`, `rock_03`, `cactus_prickly_pear`, `shrub_saltbush`, `dead_tree_02`,
  `sign_curve`, `cable_spool` GLBs should be wired before commissioning replacements.
- 8K sky HDR with a visible sun disk and high cirrus; current HDR is 4096 x 2048 and drives
  reflections, but the sun disk is not prominent at the current exposure.
- Facility silos/tanks/generators beyond the existing `silo_cluster.glb`; only if the player can
  reach them. Existing `facility.js` already uses the detailed pack for the main landmarks.
- Far-horizon mesa/cliff impostors with matching silhouettes; current mesas are 27-37k tris and
  are not LOD'd.

## Current procedural audit (visible route)

| File / builder | Procedural element | Replacement |
|---|---|---|
| `js/world.js` ground | 420 x 470 PlaneGeometry + vertex tint | P0-5 terrain tiles/heightfield |
| `js/world.js` boulders | 520 icosahedra, 10% with ball colliders | existing rock GLBs + pebble P0-6 |
| `js/world.js` shrubs | 420 five-part cone/capsule cacti | existing plant GLBs + P0-6 |
| `js/world.js` poles | 2 instanced box/cylinder pole sets | wired to `power_pole.glb`; add P0-7 wires |
| `js/world.js` road markers | 400 emissive box posts | P0-7 delineator post |
| `js/world.js` shacks/towers | 16 box shacks + cylinder tank towers | P0-4 variants |
| `js/facility.js` watchtowers | replaced by `control_tower.glb` + `turret.glb` | done |
| `js/world.js` central hangar | box shell, arch roof, box door, hazard canvas | P0-2 vault hangar kit |
| `js/world.js` apron | flat 14 x 180 m box + flat dash boxes | P0-9 concrete/asphalt + decals |
| `js/world.js` drums | 70 instanced cylinders | existing `oil_drum_rust.glb` |
| `js/world.js` tumbleweeds | 14 icosahedra | P0-6 tumbleweed variants |
| `js/world.js` runway plane | primitive carrier hidden under `plane_runtime.glb` | keep only as load fallback |
| `js/facility.js` pads | flat concrete boxes | P0-9 concrete PBR + decals |
| `js/heist.js` vault props | box/cylinder vault cage, beams | existing `vault_core.glb`/`vault_door.glb` + P0-2 |
| `js/fx.js` particles | 64 px radial canvas sprite + canvas lens flare | P0-10 single-puff textures |
| `js/enemies.js` fallbacks | primitive vehicle fallbacks | keep only on GLB failure |

## Asset delivery spec

- glTF 2.0 binary, metres, Y-up, -Z forward, pivot at ground centre, no baked world transform.
- Embedded PBR metallic/roughness. Albedo sRGB; normal OpenGL +Y; ORM R=AO, G=roughness,
  B=metalness. Prefer 2K for props and 4K for hero surfaces.
- Provide LOD0/LOD1/LOD2 and a collision proxy (convex hull or named cuboid/cylinder).
- Name interactive parts: `wheel_FL/FR/RL/RR`, `turret`, `muzzle`, `ramp`, `door`, `tie_down`.
- Triangle budgets: hero bay kit 120k; hangar 80k; watchtower 40k; shack 15k; scatter <= 5k.
- No visible procedural fallback in the shipped route; fallbacks are only for failed loads.
