# DROP ZONE - handler briefing script

These are the six lines the briefing screen loads. Save each file under the **exact** name below.

Save folder: `assets/audio/handler/`

| # | File name | Line | Subtitle / channel | Fallback hold |
|---|---|---|---|---|
| 1 | `brief_01.mp3` | Meridian has the Helios core. We are going to take it before sunrise. | HANDLER · OPERATION DROP ZONE | 5.2 s |
| 2 | `brief_02.mp3` | You insert from a C-17 at the landing zone. Reverse out of the bay, follow the road north, and stay off the skyline. | HANDLER · INSERTION | 6.4 s |
| 3 | `brief_03.mp3` | The facility door codes are on a Meridian supply train. Pull up behind the glowing crate car and ram it off the back. | HANDLER · DOOR CODES | 6.0 s |
| 4 | `brief_04.mp3` | At Meridian, shoot the gate generators, hack the yard terminal, then crack the vault. The core is caged behind a red lock. | HANDLER · THE HEIST | 7.2 s |
| 5 | `brief_05.mp3` | Once you have the core, the facility goes critical. Blow the north wall and get out through the breach. | HANDLER · ESCAPE | 6.2 s |
| 6 | `brief_06.mp3` | Extraction comes in low over the ravine. If you are not flat out when she passes, she will not wait. Floor it. | HANDLER · EXTRACTION | 7.0 s |

## Delivery

- Voice: the same handler across all six lines, close-mic radio delivery, calm and clipped, no shouting except the last word of line 6.
- Master: 48 kHz / 24-bit WAV. Delivery files: MP3, 192 kbps, mono or dual-mono, constant bitrate.
- Loudness: about -18 LUFS integrated, true peak no higher than -3 dBTP. Keep the noise floor low.
- Leave 150-250 ms of silence at the head and tail. Do **not** bake in a long musical tail; the game adds the radio squelch.
- The game uses the real file duration when present. The fallback hold only applies if a file is missing, so the performance can be 4-9 seconds per line.
- Optional: a light 300-3.4 kHz radio band-pass and gentle compression. Keep it intelligible on TV speakers; do not over-crush.
- Sample rate must be 48 kHz; file names are case-sensitive on the web build.

## Where it plugs in

- Script: `js/briefing.js` (`BRIEF_LINES`).
- Screen: `#briefingScreen` in `index.html`, launched after the controls screen.
- Path template: `./assets/audio/handler/brief_01.mp3` through `brief_06.mp3`.
- Missing files are non-fatal: the line stays on screen for its fallback hold and the flow continues.
- The briefing video is separate: `assets/video/mission_briefing.mp4` (muted; handler audio is the six files above).

## Gameplay handler lines (currently on-screen subtitles, not voiced files)

The game also prints these handler lines during play. They deliberately have no audio hook yet. If they are recorded later, keep the same voice and save them as `handler_01.mp3` onward in a new `assets/audio/handler/` batch; they are listed here so the script is complete.

- Clean exit: "Clean exit. Head north on the road, {callsign}."
- Train: "The Meridian door codes are on that supply train. Pull up behind it and ram the glowing crate car off the back."
- Codes: "Codes are in. Get to the facility - the gate generators are your way in."
- Facility: "The gate runs on its own power line. Shoot both generators outside the wall."
- Gate: "Gate's open. Drive to the terminal in the yard and stay in the ring - I need a few seconds."
- Hangar: "Hangar shutter's up. The core is caged in a vault - shoot the red lock on its door."
- Vault: "Vault's open! Grab the core and get out the back - it'll blow fast!"
- Core: "Core secured - the facility is going critical! I blew the north wall. Out the back and through the breach - GO!"
- Reinforcements: "Reinforcements behind you. Stay on the gas - extraction will find you."
- Extraction: "Extraction is over the ridge, ahead of you, dropping fast. She will not circle back and she will not wait."
- Jump: "Keep your foot buried. When her ramp comes level with the rim, hit the dune and jump. Do not lift!"
- Win: "You caught her. Barely. Welcome aboard, {callsign}."

Vehicle callouts (not handler): "The truck's deploying buggies behind you!", "Two fast movers closing from the flanks - they'll try to ram you. Shoot them or sidestep!", "Armour on the ridge. Watch for the red laser - that's your warning. Move!", "Enemy convoy on the road. That truck is carrying more than cargo.", "Gate guards. Punch through - the perimeter's just ahead."

The six `brief_*.mp3` files are the only handler recordings the current build consumes. The other lines are included so nothing is missing from the writing pass.