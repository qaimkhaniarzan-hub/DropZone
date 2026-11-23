# DROP ZONE

```
dropzone/
  package.json
  START.bat            <- double-click to play in its own window (Electron)
  BUILD-EXE.bat        <- makes dist/DROP ZONE.exe (portable, single file)
  electron/main.js
  game/
    index.html
    buggy.glb          <- PUT YOUR MODEL HERE (next to index.html)
    audio/             <- optional samples
    js/                <- the game code
    serve.py           <- old browser mode:  cd game && python serve.py
```

## Run as an app
1. Install Node.js (nodejs.org) once.
2. Double-click `START.bat` (first run does `npm install`, needs internet once; after that the game runs fully offline).
3. Copy `buggy.glb` into the `game` folder.

Keys: W/S throttle/brake-reverse, A/D steer, Space handbrake, C camera, R checkpoint, M mute, F11 fullscreen, F12 console.

## buggy.glb
The title screen / a yellow box in-game says exactly what happened. The loader accepts the file in `game/`, `game/assets/` or `game/models/`,
handles Draco/meshopt compression, and finds the wheels by name (`wheel_FL`, `Wheel.Front.Left`, `tire_RR` ...) or, failing that, by shape.
Front/back is detected from the wheel names. If no wheels can be found the model is still used, just without spinning wheels.
