import http.server, os, sys, time, threading, webbrowser, traceback

os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    # Keep connections alive: the browser loads a dozen ES modules at once, and a
    # burst of one-shot connections overflows the listen backlog on Windows.
    protocol_version = "HTTP/1.1"
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg",
        ".hdr": "image/vnd.radiance", ".flac": "audio/flac"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        try:
            sys.stderr.write(" " + (fmt % args) + "\n")
        except Exception:
            pass


class Server(http.server.ThreadingHTTPServer):
    # On Windows SO_REUSEADDR lets several servers bind the same port, so requests
    # can land on a stale process whose log pipe is gone. Bind exclusively instead.
    allow_reuse_address = False
    request_queue_size = 256

    def server_bind(self):
        import socket
        if os.name == "nt":
            try:
                self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            except OSError:
                pass
        super().server_bind()


try:
    start = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print("Serving folder:", os.getcwd())
    for f in ("index.html", "js/main.js", "assets/models/player/buggy.glb"):
        print(f" {f:34}", f"{os.path.getsize(f):>10,} bytes" if os.path.exists(f) else "MISSING")
    srv = None
    for port in range(start, start + 40):
        try:
            srv = Server(("127.0.0.1", port), Handler)
            break
        except OSError:
            print(f" port {port} is busy, trying the next one...")
    if srv is None:
        raise SystemExit("Could not find a free port.")
    query = os.environ.get("DZ_QUERY", "").strip().lstrip("?&")
    url = f"http://127.0.0.1:{port}/?v={int(time.time())}" + (("&" + query) if query else "")
    print(f"\nGame is running. Open this address (it should open by itself):\n\n {url}\n\nKeep this window open while you play. Ctrl+C to stop.")
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    srv.serve_forever()
except KeyboardInterrupt:
    pass
except SystemExit as e:
    print("\n" + str(e))
except Exception:
    traceback.print_exc()