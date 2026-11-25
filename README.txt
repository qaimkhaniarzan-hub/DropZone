DROP ZONE

Run: double-click PLAY.bat (needs Python and internet for three.js / Rapier from the CDN), keep its window open.

Folders
  css/                  style sheet
  js/                   game code (main, vehicle, world, enemies, heist, train, hud, models, fx, audio, core)
  assets/models/player  buggy.glb + README (wheel and turret node names)
  assets/models/enemies one folder per enemy: rammer, buggy, technical, tank, truck (model.glb each)
  assets/models/turret_sentry  facility sentry (model.glb)
  assets/audio          sound files, list in docs/AUDIO_NEEDED.md
  docs/                 audio list

Keys: W/S gas/brake, A/D steer, Space handbrake, LMB or F gun, Q/E dodge-hop, C camera, R checkpoint, M mute, P or Esc pause

Mission order
  1. Reverse out of the hovering C-17
  2. Drive north; at the siding a supply train pulls out - catch its last car and match its speed for 4 s to get the door codes
  3. Facility heist: shoot the gate generators, hack the terminal, shoot the vault lock, take the core
  4. Escape within 20 s, then jump the cliff onto the extraction plane (only reachable at full throttle)
