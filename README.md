DROP ZONE

Run: double-click PLAY.bat (needs Python 3; three.js, Rapier and every model are vendored locally, no internet needed), keep its window open.

Folders
  css/                  style sheet
  js/                   game code (main, perimeter, vehicle, world, facility, props, enemies, heist, train, hud, models, fx, audio, core)
  assets/models/player  buggy.glb + README (wheel and turret node names)
  assets/models/enemies one folder per enemy: rammer, buggy, technical, tank, truck (model.glb each)
  assets/models/turret_sentry  facility sentry (model.glb)
  assets/models/props         detailed facility, airfield and yard props
  assets/models/desert_opt    optimized desert dressing set
  assets/models/plane_runtime.glb  detailed C-17 used for insertion and extraction
  vendor/                     local three.js and Rapier runtime
  assets/audio          sound files, list in docs/AUDIO_NEEDED.md
  docs/                 audio list

Perimeter: js/perimeter.js builds the Meridian wall from facility_wall_10m, main_gate (GATE 01
portal + sliding leaf) and turret. One south vehicle gate; the north wall drops a 20 m pair for
the scripted escape breach.

Keys: W/S gas/brake, A/D steer, Space handbrake, LMB or F gun, Q/E dodge-hop, C camera, R checkpoint, M mute, P or Esc pause

Visual pass
  - Sand and road now use the 4K PBR sets in assets/textures/terrain (sand is capped to 2K at
    runtime for VRAM; asphalt keeps its painted centre and edge lines).
  - The 3.40 m hero buggy is scaled to 4.75 m, seated at the cargo-bay floor with the wheels
    locked while parked; chase camera is closer with a 46-degree base FOV.
  - The remaining procedural art and the exact asset list needed to replace it are tracked in
    ASSET_NEEDS.md. Nothing there is claimed complete until the asset loads on the route.
