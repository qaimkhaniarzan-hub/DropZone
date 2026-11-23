#!/usr/bin/env python3
"""DROP ZONE local server. Run:  python serve.py   (PLAY.bat does this for you).
Picks a free port automatically and opens your browser at the right address."""
import http.server, os, sys, time, threading, webbrowser, traceback

os.chdir(os.path.dirname(os.path.abspath(__file__)))

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg"}
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        super().end_headers()
    def log_message(self, fmt, *args):
        sys.stderr.write("  " + (fmt % args) + "\n")

try:
    start = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print("Serving folder:", os.getcwd())
    for f in ("index.html", "js/main.js", "buggy.glb"):
        print(f"  {f:12}", f"{os.path.getsize(f):>10,} bytes" if os.path.exists(f) else "MISSING in this folder!")
    srv = None
    for port in range(start, start + 40):
        try:
            srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler); break
        except OSError:
            print(f"  port {port} is busy, trying the next one...")
    if srv is None:
        raise SystemExit("Could not find a free port.")
    url = f"http://127.0.0.1:{port}/?v={int(time.time())}"
    print(f"\nGame is running. Open this address (it should open by itself):\n\n    {url}\n\nKeep this window open while you play. Ctrl+C to stop.")
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    srv.serve_forever()
except KeyboardInterrupt:
    pass
except SystemExit as e:
    print("\n" + str(e))
except Exception:
    traceback.print_exc()
