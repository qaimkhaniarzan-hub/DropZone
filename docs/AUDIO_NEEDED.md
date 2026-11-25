# Audio files needed

Put files in `assets/audio/` named exactly as below. Formats tried in order: `.mp3`, `.ogg`, `.wav`.
Anything missing falls back to a built-in synthesized sound, so you can add them one at a time.

| File name | When it plays | Loop | Length / notes |
|---|---|---|---|
| `engine_loop` | Player engine, pitch follows RPM | yes | 1–3 s, seamless, steady mid-rev buggy engine |
| `dirt_loop` | Tyres on sand/gravel, volume follows speed | yes | 2–4 s, seamless, gravel/sand rumble |
| `jet_interior` | C-17 cabin during intro and briefing | yes | 3–8 s, seamless, low jet drone + cabin rattle |
| `alarm_loop` | Facility alarm while escaping | yes | 2–4 s, seamless, klaxon |
| `ramp_hydraulic` | C-17 ramp, facility gates, hangar shutter, vault door | no | 3–5 s hydraulic hiss + servo |
| `machinegun` | Every bullet fired (player, buggies, technicals, sentries) | no | 0.1–0.2 s single shot, no tail (pitch is randomised) |
| `cannon` | Tank shell | no | 0.6–1 s heavy boom |
| `impact_metal` | Bullet hit, ramming, crash | no | 0.2–0.4 s metal clang/thud |
| `explosion_small` | Buggy, rammer, sentry, generator, vault lock destroyed | no | 1–2 s |
| `explosion_large` | Tank, truck, facility collapse, detonation | no | 2–4 s with low rumble |
| `land_thud` | Landing a jump, dodge-hop | no | 0.3–0.5 s suspension slam |
| `radio_click` | Every handler radio line | no | 0.1–0.3 s squelch |
| `checkpoint` | Checkpoint reached | no | ~1 s short jingle |
| `plane_flyby` | Extraction plane arriving | no | 4–6 s jet flyover |
| `music_intro` | Intro / briefing | yes | 60–120 s, slow, tense |
| `music_drive` | Desert drive | yes | 60–120 s, driving ~118 bpm |
| `music_infil` | Heist inside the facility | yes | 60–120 s, stealthy |
| `music_escape` | Escape after the core is taken | yes | 60–120 s, frantic |
| `music_final` | Extraction landed | yes | 30–90 s, triumphant |

Total: 19 files (14 sound effects, 5 music tracks).
