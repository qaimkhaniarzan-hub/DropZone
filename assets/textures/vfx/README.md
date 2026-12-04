# VFX flipbooks

All PNG RGBA, straight alpha, 256 px cells, no padding.

- vfx_dust_8x8.png - 8x8 dust burst (64 frames)
- vfx_smoke_8x8.png - 8x8 smoke plume (64)
- vfx_fire_8x8.png - 8x8 fire plume (64), additive-friendly
- vfx_muzzle_8x8.png - 8x8 muzzle flash (64), additive
- vfx_sparks_4x4.png - 4x4 spark burst (16), additive
- vfx_debris_4x4.png - 4x4 debris burst (16)

Frame index = row * columns + col, starting top-left.
Use THREE.AdditiveBlending for fire/muzzle/sparks; alpha blending for dust/smoke/debris.
