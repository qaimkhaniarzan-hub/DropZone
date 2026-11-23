DROP ZONE - plain browser version (no EXE, no Electron)

1. Put buggy.glb in this folder (next to index.html).
2. Double-click PLAY.bat  (needs Python installed; it opens your browser at http://localhost:8000).
   Or by hand:  python serve.py   then open http://localhost:8000
3. Needs internet (three.js and Rapier load from a CDN). Keep the black PLAY window open while playing.

Keys: W/S gas/brake-reverse  A/D steer  Space handbrake  LMB or F machine gun  Q/E dodge-hop
      C camera  R checkpoint  M mute
Tuning: the car's handling is the VehicleSim line in js/main.js (mu, rearGrip, steerMax, steerRate, assist ...).
