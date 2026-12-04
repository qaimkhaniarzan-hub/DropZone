# UI overlays

- damage_vignette.png 2048x1024, transparent centre, red-black damaged edges.
- minimap_frame.png 1024x1024, brass ring, compass ticks and centre reticle.
- radar_sweep.png 1024x1024, additive sweep wedge.

Draw the vignette full-screen with mix-blend-mode normal; it is already alpha-premultiplied-friendly.
Scale the minimap frame to the radar circle and mask the map to the inner circle.
