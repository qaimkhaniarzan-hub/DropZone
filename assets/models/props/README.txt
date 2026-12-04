Dropzone facility / heist props
================================
All GLBs: metres, Y-up in glTF, -Z forward, pivot at ground centre, PBR metallic/roughness, embedded textures, no Draco.

hangar.glb              open-front hangar shell, 45.5 x 16.1 x 26.6 m
warehouse.glb           closed warehouse / shed, 20.3 x 8.0 x 14.6 m
control_tower.glb       airfield control tower, 6.9 x 17.4 x 7.1 m
radar_dish.glb          rotating radar landmark, 5.35 x 7.05 x 4.27 m
gate_arch.glb           perimeter gate arch, 27.6 x 6.8 x 1.8 m
guard_booth.glb         guard checkpoint, 3.9 x 5.3 x 5.9 m
silo_cluster.glb        3-silo cluster, 18.1 x 13.0 x 14.8 m
water_tower.glb         elevated water tank, 9.1 x 17.2 x 9.0 m
vault_core.glb          open vault cage interior prop, 6.9 x 3.9 x 6.5 m
vault_door.glb          round vault door, 3.5 x 3.4 x 1.2 m
generator_enclosed.glb  enclosed generator, 3.9 x 4.9 x 7.2 m
generator_open.glb      open-frame generator, 6.5 x 4.2 x 3.2 m
fence_10m.glb           10 m perimeter fence module, 10.0 x 3.9 x 1.2 m
boom_barrier.glb        vehicle boom barrier, 2.8 x 5.2 x 0.45 m
jersey_barrier.glb      concrete jersey barrier, 3.0 x 0.9 x 1.6 m
floodlight_mast.glb     floodlight tower, 2.8 x 12.4 x 0.6 m
pallet.glb              shipping pallet, 1.14 x 0.10 x 0.87 m
pallet_stack.glb        loaded pallet stack, 1.5 x 1.75 x 1.2 m
crate.glb               wooden supply crate, 1.1 x 0.62 x 1.0 m
oil_drum.glb            generic oil drum, 0.61 x 0.93 x 0.63 m
oil_drum_rust.glb       rusted desert drum, 0.62 x 0.9 x 0.62 m
traffic_cone.glb        traffic cone, 0.34 x 0.70 x 0.34 m
tyre_stack.glb          stacked tyres, 1.18 x 1.34 x 1.18 m
windsock.glb            airfield windsock, 1.9 x 6.1 x 0.9 m
container_green.glb     20 ft container, 2.53 x 2.59 x 6.28 m
container_rust.glb      20 ft container, 2.53 x 2.59 x 6.28 m
container_blue.glb      20 ft container, 2.53 x 2.59 x 6.28 m
container_tan.glb       20 ft container, 2.53 x 2.59 x 6.28 m
cable_spool.glb         industrial cable spool, 1.84 x 1.72 x 1.72 m

Notes
- Vault door and cage are separate: position vault_door at the cage opening.
- Containers share the same mesh layout; swap at runtime for variety.
- The hangar is open on its local +Y side (glTF -Z); rotate to face the compound.
