DROP ZONE

Run: double-click `PLAY.bat` (needs Python 3; three.js, Rapier and every model are vendored locally, no internet needed), keep its window open.
Mesh-only test run: double-click `PLAY_MESH_TEST.bat`. It opens the game with `?noshaders=1&skipintro=1&test=1`, hides the HUD/post stack, renders flat mesh materials, and drops straight into the ready state. Add `&test=1` to any URL to skip the flow during development.

## Sequence

1. `assets/video/intro.mp4` plays fullscreen (muted autoplay; Skip Intro is available).
2. Fade to black, then the animated DROP ZONE title.
3. Controls screen: mouse driving (LMB accelerate, RMB brake/reverse, mouse X steer, F fire, Space handbrake) or keyboard + mouse (W/S, A/D, LMB/F). Callsign and difficulty are chosen here.
4. Mission briefing: six handler lines from `assets/audio/handler/brief_01.mp3` ... `brief_06.mp3` over `assets/video/mission_briefing.mp4`. Missing files hold the subtitle and never stall the flow.
5. Game starts in the C-17. Reverse out, run the heist, escape, jump the ravine, catch the extraction C-17 at full throttle.

## Folders

```
css/                         style sheet
js/                          game code (main, core, world, props, facility, enemies, heist, train, hud, models, fx, audio, briefing, canyon)
assets/models/player/        buggy.glb + minigun_turret.glb
assets/models/enemies/       one folder per enemy: rammer, buggy, technical, tank, truck
assets/models/turret_sentry/ facility sentry
assets/models/props/         facility, airfield and yard props
assets/models/desert_opt/    optimized desert dressing set
assets/models/world/         ravine_canyon.glb
assets/models/plane_runtime.glb  detailed C-17 used for insertion and extraction
assets/video/                intro.mp4 + mission_briefing.mp4 (user-supplied)
assets/audio/                effects and music; engine_motorcycle_loop.mp3 installed
assets/audio/handler/        brief_01.mp3 ... brief_06.mp3 (user-supplied)
vendor/                      local three.js and Rapier runtime
docs/                        handler script, Blender list, audio list, intro pipeline
tools/                       Blender generators
```

## Controls

- Mouse scheme: LMB accelerate, RMB brake/reverse, move mouse left/right to steer, F fire, Space handbrake, Q/E dodge-hop, C camera, R checkpoint, M mute, P/Esc pause.
- Keyboard scheme: W/S throttle/brake-reverse, A/D steer, LMB or F fire, Space handbrake.
- The pause menu can switch schemes live; the hint block updates to the selected scheme.
- Gamepad: left stick steer, RT throttle, LT brake, A handbrake, X fire, LB/RB dodge.

## Extraction

The C-17 flies a fixed line down the ravine at 32 m/s and does not park, circle or slide across to the player. The ramp is only reachable if the buggy is at or above 36 m/s when it crosses the bay; a slow approach shows `TOO SLOW - FLOOR IT!` and the plane leaves. The old random side camera is gone.

## Ravine

`js/core.js` cuts a slot at `z < Z.cliff` for the Rapier heightfield. `assets/models/world/ravine_canyon.glb` is the Blender-authored visual skin: irregular rim, two-tier walls, talus, hoodoos, boulders and a dark abyss plane. Rebuild it with:

```bat
"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" --background --factory-startup --python tools\build_canyon.py
```

The collision heightfield and the visual mesh share `canyonX()` / `canyonHalf()`; keep them in sync if the canyon is edited.

## Docs

- `docs/HANDLER_SCRIPT.md` - every handler line, exact `brief_*.mp3` names and delivery notes.
- `docs/AUDIO_NEEDED.md` - all effects, music, handler and video files with save paths.
- `docs/BLENDER_ASSETS.md` - generated canyon and the remaining Blender commission list.
- `ASSET_NEEDS.md` - detailed replacement specs and gameplay constraints.

## Visual pass

- Sand and road use the PBR sets in `assets/textures/terrain` (sand capped to 2K at runtime for VRAM; asphalt keeps painted centre/edge lines).
- The 3.40 m hero buggy is scaled to 4.75 m, seated at the cargo-bay floor with wheels locked while parked; chase camera is closer with a 46-degree base FOV.
- The engine bed is the supplied motorcycle recording, trimmed to 0:10-0:20, looped and pitched with RPM/throttle.
- Remaining procedural art and the exact replacement specs are tracked in `ASSET_NEEDS.md`. Nothing there is claimed complete until the asset loads on the route.