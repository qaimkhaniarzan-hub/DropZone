#!/usr/bin/env python3
"""Tiny no-cache dev server for DROP ZONE.  Usage:  python serve.py [port]
Run it INSIDE the folder that contains index.html and buggy.glb."""
import http.server, socketserver, os, sys, time

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):                       # tell the browser never to cache anything
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()
    def log_message(self, fmt, *args):
        sys.stderr.write("  " + (fmt % args) + "\n")

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
print("Serving folder:", os.getcwd())
for f in ("index.html", "js/main.js", "js/vehicle.js", "buggy.glb"):
    if os.path.exists(f):
        print(f"  {f:12} {os.path.getsize(f):>10,} bytes   modified {time.ctime(os.path.getmtime(f))}")
    else:
        print(f"  {f:12} MISSING in this folder!")
print("  audio/       " + ("found" if os.path.isdir("audio") else "not found (optional)"))

socketserver.ThreadingTCPServer.allow_reuse_address = True
try:
    srv = socketserver.ThreadingTCPServer(("", port), Handler)
except OSError:
    sys.exit(f"\nPort {port} is already in use - an OLD server is probably still running (that's why you see the old game).\n"
             f"Close that terminal / kill it, or run:  python serve.py {port + 1}")
print(f"\nOpen  http://localhost:{port}/?v={int(time.time())}   (title screen shows the build stamp)\nCtrl+C to stop.")
try:
    srv.serve_forever()
except KeyboardInterrupt:
    pass
