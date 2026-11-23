// DROP ZONE - Electron shell.
// Runs the game in its own window with its own GPU process (not a browser tab), fully offline:
// three.js + Rapier are served from node_modules, the game from ./game, through a tiny local HTTP server
// (GLTFLoader / fetch need http://, they don't work from file://).
const { app, BrowserWindow, Menu, dialog } = require("electron");
const http = require("http"), fs = require("fs"), path = require("path");

// ---- GPU: use the fast GPU, don't let Chromium blocklist it, don't throttle ----
app.commandLine.appendSwitch("force_high_performance_gpu");
app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("enable-zero-copy");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

const ROOT = path.join(__dirname, "..");
const GAME = path.join(ROOT, "game");
const NM = path.join(ROOT, "node_modules");
const MOUNTS = [                       // url prefix -> folder
  ["/vendor/three/", path.join(NM, "three")],
  ["/vendor/rapier/", path.join(NM, "@dimforge", "rapier3d-compat")],
  ["/", GAME],
];
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".css": "text/css", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".bin": "application/octet-stream",
  ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2" };

// the page imports three/rapier from a CDN (so it also works in a normal browser); here we point it at the local copies
function localiseImportMap(html) {
  return html
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\//g, "/vendor/three/")
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[\d.]+\//g, "/vendor/rapier/");
}

function startServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      try {
        let url = decodeURIComponent(req.url.split("?")[0]);
        if (url.endsWith("/")) url += "index.html";
        const [prefix, dir] = MOUNTS.find(([p]) => url.startsWith(p));
        const file = path.normalize(path.join(dir, url.slice(prefix.length)));
        if (!file.startsWith(dir)) { res.writeHead(403); return res.end(); }          // no path traversal
        fs.readFile(file, (err, data) => {
          if (err) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("404 " + url); }
          const ext = path.extname(file).toLowerCase();
          if (ext === ".html") data = Buffer.from(localiseImportMap(data.toString("utf8")));
          res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
          res.end(data);
        });
      } catch (e) { res.writeHead(500); res.end(String(e)); }
    });
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => resolve(srv.address().port));
  });
}

async function createWindow() {
  const missing = ["three/build/three.module.js", "@dimforge/rapier3d-compat/rapier.es.js"].filter(f => !fs.existsSync(path.join(NM, f)));
  if (missing.length) { dialog.showErrorBox("DROP ZONE", "Dependencies are missing. Run  npm install  in the game folder first.\n\nMissing: " + missing.join(", ")); app.quit(); return; }
  const port = await startServer();
  const win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540, backgroundColor: "#000000", title: "DROP ZONE", autoHideMenuBar: true, show: false,
    webPreferences: { backgroundThrottling: false, contextIsolation: true, nodeIntegration: false, autoplayPolicy: "no-user-gesture-required" },
  });
  Menu.setApplicationMenu(null);
  win.once("ready-to-show", () => win.show());
  win.webContents.on("before-input-event", (e, i) => {
    if (i.type !== "keyDown") return;
    if (i.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.key === "F12") win.webContents.toggleDevTools();                       // console, handy for model problems
    else if (i.key === "F5") win.webContents.reloadIgnoringCache();
    else if (i.key === "Escape" && win.isFullScreen()) win.setFullScreen(false);
  });
  win.loadURL(`http://127.0.0.1:${port}/`);
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
