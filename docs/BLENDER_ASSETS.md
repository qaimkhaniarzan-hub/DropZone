# DROP ZONE - Blender asset list

All paths are relative to the repo root. Source `.blend` files belong in `assets/model/world/` (or the matching category folder); runtime `.glb` files belong under `assets/models/`.

## Generated in this pass

### Bottomless ravine canyon

- Runtime: `assets/models/world/ravine_canyon.glb` (4.49 MB, 68,220 vertices / 67,662 quads on the main sheet).
- Source: `assets/model/world/ravine_canyon.blend`.
- Generator: `tools/build_canyon.py`.
- Contents: `SM_RavineCanyon` (two-tier sculpted slot with irregular rim, ledges, talus and strata vertex colours), 18 `SM_Canyon_Hoodoo_*`, 22 `SM_Canyon_Boulder_*`, `SM_Canyon_Abyss` (dark floor plane).
- Footprint: x -520..520 m, z -2775..-2285 m; rim at about y 8-12 m, slot floor at about y -150 m.
- Collision: the game's Rapier heightfield still comes from `terrain()` in `js/core.js`. The GLB is the visual skin; `canyonX()` / `canyonHalf()` keep the heightfield cut aligned. Do not add a second collider for the visual mesh.
- Rebuild:

```bat
"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" --background --factory-startup --python tools\build_canyon.py
```

- The script saves the `.blend` and exports the selected meshes to the runtime path. Keep the scene collection names; `js/canyon.js` loads the file as one group.

## Still required (procedural placeholders on the route)

These are the remaining assets that must be authored in Blender. Specs and gameplay constraints are in `ASSET_NEEDS.md`; this is the commission list.

1. **Vault hangar shell + interior** -> `assets/models/facility/vault_hangar.glb` + `assets/model/facility/vault_hangar.blend`.
   - 52 x 14 x 60 m exterior, corrugated steel, blast-door frame, roof vents, lamps, apron markings.
   - Interior vault hall, catwalk, door mechanism, cable trays, HVAC, floor markings.
   - Must match the existing heist colliders (26 m half-width, 30 m half-depth) or ship a collision proxy.
   - 120k tris LOD0 / 35k LOD1; 2K PBR atlas.
2. **Watchtower kit** -> supplied as `assets/models/props/control_tower.glb`; four copies now carry the detailed roof turrets. Optional polish: searchlight, hazard stripes, dedicated LOD1/LOD2 and a four-leg collision proxy.
3. **Roadside shack + water tower set** -> `assets/models/desert_opt/shack_*.glb`, `water_tower.glb`.
   - Three 9 x 4 x 7 m shack variants and one 8 m tower; rust, broken windows, porch, roof damage.
4. **Macro terrain tiles** -> `assets/models/world/terrain_tile_00..03.glb` or a 16-bit heightmap.
   - 2.8 x 3.1 km route, 1-2 m resolution, painted sand/gravel/rock layers; keep the road and canyon cut.
5. **Micro-scatter** -> `assets/models/desert_opt/pebbles_*.glb`, `grass_clump.glb`, `tumbleweed_*.glb`.
   - 5-20 cm pebbles, dry grass, deadfall, bones, cans; 3 LODs; tumbleweed needs a simple roll rig.
6. **Road furniture** -> `assets/models/desert_opt/delineator_post.glb`, `guardrail_*.glb`, `mile_marker.glb`.
   - 0.15 x 1.0 m post with amber reflector; guardrail sections; catenary wire splines for the existing poles.
7. **C-17 cargo-hold kit** -> `assets/models/plane/cargo_hold_kit.glb` (+ source).
   - True C-17A hold 5.49 x 3.76 x 26.8 m: floor panels, tie-down rails/rings, sidewall frames, insulation, troop seats, overhead lights, bulkheads, ramp tread, control panel, extinguisher.
   - Current engine hitbox is 5.75 x 5.18 x 51.67 m; recalibrate carrier/ramp/tip-off if the visual hold becomes true scale.
8. **Cargo set** -> `assets/models/props/cargo_pallet.glb`, `cargo_net.glb`, `ammo_crate_set.glb`, `wheel_chock.glb`.
   - 463L pallets, nets, straps, chains; replaces generic ammo boxes in the bay.
9. **Hero prop touch-ups** -> existing `vault_core.glb`, `vault_door.glb`, `turret.glb` only need LOD/collision proxies if they are reused at the new hangar scale.

## Already supplied (do not regenerate)

- `assets/models/plane_runtime.glb` - C-17 exterior and basic hold.
- `assets/models/player/buggy.glb`, `minigun_turret.glb`.
- `assets/models/enemies/*/model.glb`, `assets/models/turret_sentry/model.glb`.
- `assets/models/props/*` - facility, airfield and yard props, including `control_tower.glb` and `turret.glb`.
- `assets/models/desert_opt/desert/*` - mesas, buttes, cliffs, cacti, shrubs, rocks, power poles, signs, wrecks, pump.
- `assets/textures/terrain/*` - PBR sand and asphalt road.

## Export rules

- Apply object transform; +Y up; metric units; origin at the ground contact point.
- One material per logical surface, 2K max, packed ORM, no custom shader nodes.
- Name collision proxies `UCX_*` and keep them as simple boxes/capsules.
- Test each GLB with `node tools/check_glb.mjs <path>` if present, then load it in the game before claiming the replacement is complete.