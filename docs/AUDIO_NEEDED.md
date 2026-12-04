# DROP ZONE - audio files

Put sound effects and music in `assets/audio/`, named exactly as below. The loader tries `.mp3`, `.ogg`, `.wav`, `.flac` in that order. Missing files fall back to the built-in synth, so files can be added one at a time.

## Engine (installed)

| File name | When it plays | Loop | Length / notes |
|---|---|---|---|
| `engine_motorcycle_loop.mp3` | Player engine, pitch follows RPM and throttle | yes | **Installed.** 10.000 s, 192 kbps, 241,508 bytes. Source segment 0:10-0:20 of the supplied motorcycle ride recording, trimmed and looped. The game shifts playback rate from about 0.62 to 1.20 so it pitches down at idle and screams at the limiter. |

Do not replace this with `engine_loop`; when the motorcycle file is present the older engine bed is deliberately not loaded. `engine_harley_loop` and `engine_loop` are legacy fallbacks only.

## Handler briefing (six files, required for the new sequence)

Save in `assets/audio/handler/`:

| File name | Line | Target duration |
|---|---|---|
| `brief_01.mp3` | Meridian has the Helios core. We are going to take it before sunrise. | 5.2 s hold |
| `brief_02.mp3` | You insert from a C-17 at the landing zone. Reverse out of the bay, follow the road north, and stay off the skyline. | 6.4 s hold |
| `brief_03.mp3` | The facility door codes are on a Meridian supply train. Pull up behind the glowing crate car and ram it off the back. | 6.0 s hold |
| `brief_04.mp3` | At Meridian, shoot the gate generators, hack the yard terminal, then crack the vault. The core is caged behind a red lock. | 7.2 s hold |
| `brief_05.mp3` | Once you have the core, the facility goes critical. Blow the north wall and get out through the breach. | 6.2 s hold |
| `brief_06.mp3` | Extraction comes in low over the ravine. If you are not flat out when she passes, she will not wait. Floor it. | 7.0 s hold |

Master at 48 kHz / 24-bit; deliver 192 kbps MP3. Same voice/processing across all six; leave 150-250 ms head and tail silence. Full script and direction: `docs/HANDLER_SCRIPT.md`.

## Sound effects and music

| File name | When it plays | Loop | Length / notes |
|---|---|---|---|
| `dirt_loop` | Tyres on sand/gravel, volume follows speed | yes | 2-4 s, seamless, gravel/sand rumble |
| `jet_interior` | C-17 cabin during intro and briefing | yes | 3-8 s, seamless, low jet drone + cabin rattle |
| `alarm_loop` | Facility alarm while escaping | yes | 2-4 s, seamless, klaxon |
| `ramp_hydraulic` | C-17 ramp, facility gates, hangar shutter, vault door | no | 3-5 s hydraulic hiss + servo |
| `machinegun` | Every bullet fired (player, buggies, technicals, sentries) | no | 0.1-0.2 s single shot, no tail |
| `cannon` | Tank shell | no | 0.6-1 s heavy boom |
| `impact_metal` | Bullet hit, ramming, crash | no | 0.2-0.4 s metal clang/thud |
| `explosion_small` | Buggy, rammer, sentry, generator, vault lock destroyed | no | 1-2 s |
| `explosion_large` | Tank, truck, facility collapse, detonation | no | 2-4 s with low rumble |
| `land_thud` | Landing a jump, dodge-hop | no | 0.3-0.5 s suspension slam |
| `radio_click` | Every handler radio line | no | 0.1-0.3 s squelch |
| `checkpoint` | Checkpoint reached | no | about 1 s short jingle |
| `plane_flyby` | Extraction plane arriving | no | 4-6 s jet flyover |
| `music_intro` | Intro / briefing | yes | 60-120 s, slow, tense |
| `music_drive` | Desert drive | yes | 60-120 s, driving about 118 bpm |
| `music_infil` | Heist inside the facility | yes | 60-120 s, stealthy |
| `music_escape` | Escape after the core is taken | yes | 60-120 s, frantic |
| `music_final` | Extraction landed | yes | 30-90 s, triumphant |

Total additional files: 18 effects/music + 6 handler = 24. `engine_motorcycle_loop.mp3` is already installed.

## Cinematic media (video)

| File | Save path | Notes |
|---|---|---|
| `intro.mp4` | `assets/video/intro.mp4` | Fullscreen cold open. H.264/AAC, 1920x1080 or higher, 24-30 fps, fast-start (`+faststart`). The page autoplays it muted; keep the picture self-contained or add a sound-on control if the mix matters. |
| `mission_briefing.mp4` | `assets/video/mission_briefing.mp4` | Muted briefing backdrop behind the six handler lines. H.264, 1920x1080, no audio needed. |

## Quick install check

1. Copy the files into the paths above with those exact lower-case names.
2. Hard-reload the game (Ctrl+F5).
3. The status line in the controls screen reports how many audio samples were found.
4. If the motorcycle file is present, the engine should be silent at idle and rise in pitch with RPM; if not, the game falls back to the old synth.