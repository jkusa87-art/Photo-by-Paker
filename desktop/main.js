/* Przeglądarka i Edytor Zdjęć by Paker — komputer (Electron).
   Okno pokazuje wspólny interfejs (app/). Proces główny: dostęp do plików i folderów, okna otwierania/zapisu,
   Kosz, zmiana nazwy, tapeta, otwieranie plików z Eksploratora („Otwórz za pomocą”). */
const { app, BrowserWindow, ipcMain, Menu, shell, dialog, session, desktopCapturer, screen, protocol, net } = require('electron');
require('./menu-pol.js'); // Wklej pod prawym przyciskiem
const { pathToFileURL } = require('url');
/* Interfejs z własnego adresu app://photo/ – działa wtedy fetch, moduły i WebAssembly (usuwanie tła). */
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const fs = require('fs');
const path = require('path');
const saveDir = require('./paker-folder')('Zdjęcia', 'Photos'); // Pulpit/Paker/<nazwa>, do zmiany w ustawieniach
const { execFile } = require('child_process');

let win = null, curLang = '', closing = false, pendingOpen = null;
const OK_URL = /^(https?:|mailto:)/i;
const EXT = ['jpg', 'jpeg', 'jfif', 'pjpeg', 'png', 'apng', 'gif', 'webp', 'bmp', 'dib', 'ico', 'cur', 'avif', 'svg', 'heic', 'heif', 'hif', 'tif', 'tiff', 'dng', 'cr2', 'cr3', 'crw', 'nef', 'nrw', 'arw', 'srf', 'sr2', 'orf', 'rw2', 'raf', 'pef', 'srw', 'x3f', '3fr', 'erf', 'kdc', 'mrw', 'iiq', 'rwl'];
const isImg = (p) => EXT.includes(path.extname(p).slice(1).toLowerCase());
const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function i18n() { try { return require(path.join(__dirname, 'app', 'i18n.js')); } catch { return null; } }
function appTitle(l) { const I = i18n(); return I ? I.APP_NAMES[l || I.pick('', [app.getLocale()])] || I.APP_NAMES.en : 'Photo Viewer & Editor by Paker'; }
function tr(k) { const I = i18n(); return I ? I.translator(curLang || I.pick('', [app.getLocale()]))(k) : k; }

/* plik podany przy uruchomieniu (dwuklik w Eksploratorze, „Otwórz za pomocą”) */
function argFile(argv) {
  for (const a of argv.slice(app.isPackaged ? 1 : 2)) {
    if (!a || a.startsWith('-') || path.resolve(a) === app.getAppPath()) continue;
    try { const p = path.resolve(a); const st = fs.statSync(p); if (st.isFile() && (isImg(p) || /\.pdf$/i.test(p))) return p; if (st.isDirectory()) return p; } catch { /* to nie plik */ }
  }
  return null;
}

/* Po aktualizacji: te same zdjęcia i niezapisane zmiany (shared/app.js, keepWork i resumeWork). Kopia znika dopiero, gdy okno ją odtworzy. */
const workDir = () => path.join(app.getPath('userData'), 'wznow');
function keptWork() {
  try { const w = JSON.parse(fs.readFileSync(path.join(workDir(), 'praca.json'), 'utf8')); return w.dirty || Date.now() - w.at < 86400000 ? w : null; } catch { return null; }
}
function dropWork() { fs.rmSync(workDir(), { recursive: true, force: true }); }
async function saveWork() {
  if (!win || win.isDestroyed()) return true;
  if (!(await win.webContents.executeJavaScript('window.PhotoApp && window.PhotoApp.keepWork ? window.PhotoApp.keepWork() : false'))) return false;
  win.webContents.session.flushStorageData();
  await win.webContents.session.cookies.flushStore();
  await new Promise((r) => setTimeout(r, 1000)); // Chromium zapisuje localStorage na dysk w osobnym procesie
  return true;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 480, minHeight: 420, backgroundColor: '#0d1526',
    title: appTitle(), icon: path.join(__dirname, 'icon.png'), show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false },
  });
  win.once('ready-to-show', () => { win.show(); });
  win.loadURL('app://photo/index.html');
  win.webContents.setWindowOpenHandler(({ url }) => { if (OK_URL.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { e.preventDefault(); if (OK_URL.test(url)) shell.openExternal(url); });
  /* niezapisane zmiany: okno pyta interfejs, czy można zamknąć */
  win.on('close', (e) => { if (closing) return; e.preventDefault(); win.webContents.send('closeReq'); setTimeout(() => { if (win && !closing && win.webContents.isCrashed()) { closing = true; win.close(); } }, 2000); });
  win.on('closed', () => { win = null; });
}

function info(p) { try { const st = fs.statSync(p); return { path: p, name: path.basename(p), size: st.size, mtime: st.mtimeMs }; } catch { return null; } }
function listFolder(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isFile() && isImg(d.name))
      .map((d) => info(path.join(dir, d.name))).filter(Boolean).sort((a, b) => coll.compare(a.name, b.name));
  } catch { return []; }
}
const FILTERS = () => [{ name: tr('Zdjęcia'), extensions: EXT.concat(['pdf']) }];

function setWallpaper(file) {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      const ps = `Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class W { [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int SystemParametersInfo(int a, int b, string c, int d); }'; [W]::SystemParametersInfo(20, 0, $env:PAKER_WALL, 3)`;
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { env: Object.assign({}, process.env, { PAKER_WALL: file }), windowsHide: true }, (err, out) => resolve(!err && /1/.test(String(out))));
    } else if (process.platform === 'darwin') {
      execFile('osascript', ['-e', `tell application "System Events" to tell every desktop to set picture to POSIX file "${file.replace(/"/g, '')}"`], (err) => resolve(!err));
    } else {
      const uri = 'file://' + file;
      execFile('gsettings', ['set', 'org.gnome.desktop.background', 'picture-uri', uri], (e1) => {
        execFile('gsettings', ['set', 'org.gnome.desktop.background', 'picture-uri-dark', uri], () => resolve(!e1));
      });
    }
  });
}

Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  pendingOpen = argFile(process.argv);
  app.on('second-instance', (e, argv) => {
    const f = argFile(argv);
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); if (f) win.webContents.send('open', f); }
  });
  app.on('open-file', (e, p) => { e.preventDefault(); if (win) win.webContents.send('open', p); else pendingOpen = p; });

  ipcMain.on('sync', (e, k) => {
    e.returnValue = k === 'version' ? app.getVersion() : k === 'platform' ? process.platform : k === 'sep' ? path.sep : k === 'initial' ? (() => { const p = pendingOpen; pendingOpen = null; return p; })() : k === 'kept' ? keptWork() : null;
  });
  ipcMain.on('setLang', (e, l) => { curLang = String(l); if (win) win.setTitle(appTitle(curLang)); });
  ipcMain.on('openUrl', (e, u) => { if (OK_URL.test(String(u))) shell.openExternal(String(u)); });
  ipcMain.on('closeNow', () => { closing = true; if (win) win.close(); });
  ipcMain.handle('keepWork', async (e, meta, img) => {
    if (!win || e.sender !== win.webContents) return false;
    const next = workDir() + '.nowe'; fs.rmSync(next, { recursive: true, force: true }); fs.mkdirSync(next, { recursive: true });
    if (img) await fs.promises.writeFile(path.join(next, 'obraz.png'), Buffer.from(img));
    await fs.promises.writeFile(path.join(next, 'praca.json'), JSON.stringify({ ...meta, at: Date.now() }));
    dropWork(); fs.renameSync(next, workDir()); return true;
  });
  ipcMain.handle('keptImage', () => fs.promises.readFile(path.join(workDir(), 'obraz.png')));
  ipcMain.handle('keptDone', () => dropWork());
  ipcMain.handle('infos', (e, l) => l.map((p) => info(String(p))));
  ipcMain.handle('openFiles', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: FILTERS() });
    return r.canceled ? null : r.filePaths.map(info).filter(Boolean);
  });
  ipcMain.handle('openFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
    return r.canceled || !r.filePaths[0] ? null : listFolder(r.filePaths[0]);
  });
  ipcMain.handle('pickFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? null : r.filePaths[0] || null;
  });
  ipcMain.handle('listDir', (e, p) => { p = String(p); try { if (fs.statSync(p).isDirectory()) return listFolder(p); } catch { return []; } return listFolder(path.dirname(p)); });
  ipcMain.handle('listFolder', (e, p) => listFolder(String(p)));
  ipcMain.handle('stat', (e, p) => { try { const st = fs.statSync(String(p)); return { dir: st.isDirectory(), size: st.size }; } catch { return null; } });
  ipcMain.handle('read', async (e, p) => fs.promises.readFile(String(p)));
  ipcMain.handle('write', async (e, p, data) => { const f = String(p); const tmp = f + '.paker-tmp'; await fs.promises.writeFile(tmp, Buffer.from(data)); await fs.promises.rename(tmp, f); return true; });
  ipcMain.handle('saveDialog', async (e, def, ext) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.isAbsolute(String(def || '')) ? String(def) : path.join(saveDir(), path.basename(String(def || ''))), filters: [{ name: String(ext).toUpperCase(), extensions: [String(ext)] }] });
    return r.canceled ? null : r.filePath;
  });
  ipcMain.handle('trash', async (e, p) => { try { await shell.trashItem(String(p)); return true; } catch { return false; } });
  ipcMain.handle('rename', async (e, p, n) => {
    const src = String(p), name = path.basename(String(n)), dst = path.join(path.dirname(src), name);
    if (!name || fs.existsSync(dst)) return null;
    try { await fs.promises.rename(src, dst); return dst; } catch { return null; }
  });
  /* przeniesienie lub kopia do folderu (tworzy foldery, nie nadpisuje istniejących plików) */
  ipcMain.handle('moveTo', async (e, src, dir, copy) => {
    try {
      const s0 = String(src), d0 = String(dir); await fs.promises.mkdir(d0, { recursive: true });
      const ext = path.extname(s0), stem = path.basename(s0, ext); let dst = path.join(d0, stem + ext);
      for (let k = 2; fs.existsSync(dst); k++) { if (path.resolve(dst) === path.resolve(s0)) return dst; dst = path.join(d0, `${stem} (${k})${ext}`); }
      if (copy) await fs.promises.copyFile(s0, dst);
      else { try { await fs.promises.rename(s0, dst); } catch { await fs.promises.copyFile(s0, dst); await fs.promises.unlink(s0); } }
      return dst;
    } catch { return null; }
  });
  ipcMain.on('showFile', (e, f) => { try { const p = String(f); if (fs.statSync(p).isDirectory()) shell.openPath(p); else shell.showItemInFolder(p); } catch { /* brak pliku */ } });
  ipcMain.handle('wallpaper', async (e, data) => {
    try {
      const dir = path.join(app.getPath('userData'), 'wallpaper'); fs.mkdirSync(dir, { recursive: true });
      const f = path.join(dir, 'paker-wallpaper-' + Date.now() + '.jpg');
      for (const old of fs.readdirSync(dir)) try { fs.unlinkSync(path.join(dir, old)); } catch { /* zajęty */ }
      fs.writeFileSync(f, Buffer.from(data));
      return await setWallpaper(f);
    } catch { return false; }
  });

  /* zrzut ekranu: okno programu chowa się na czas zdjęcia */
  const fullSize = () => { const d = screen.getPrimaryDisplay(); return { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) }; };
  ipcMain.handle('captureList', async () => {
    try {
      const src = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 320, height: 200 } });
      return src.filter((x) => x.name && !x.thumbnail.isEmpty() && (!win || x.id !== win.getMediaSourceId())).map((x) => ({ id: x.id, name: x.name, thumb: x.thumbnail.toDataURL() }));
    } catch { return []; }
  });
  ipcMain.handle('capture', async (e, id, delay) => {
    const wasVisible = win && win.isVisible();
    try {
      if (wasVisible) win.hide();
      await new Promise((r) => setTimeout(r, Math.max(0, +delay || 0) * 1000 + 350));
      const kind = String(id) === 'screen' ? 'screen' : 'window';
      const src = await desktopCapturer.getSources({ types: [kind], thumbnailSize: fullSize() });
      const pick = kind === 'screen' ? (src.find((x) => String(x.display_id) === String(screen.getPrimaryDisplay().id)) || src[0]) : src.find((x) => x.id === String(id));
      return pick && !pick.thumbnail.isEmpty() ? pick.thumbnail.toPNG() : null;
    } catch { return null; }
    finally { if (wasVisible && win) { win.show(); win.focus(); } }
  });

  app.whenReady().then(() => {
    // Podkład mapy OpenStreetMap: przedstawienie programu zgodnie z zasadami korzystania z kafelków OSM
    session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://tile.openstreetmap.org/*'] }, (d, cb) => {
      d.requestHeaders['User-Agent'] = 'PhotoByPaker/' + app.getVersion() + ' (+https://github.com/jkusa87-art/Photo-by-Paker)';
      d.requestHeaders.Referer = 'https://jkusa87-art.github.io/';
      cb({ requestHeaders: d.requestHeaders });
    });
    const root = path.join(__dirname, 'app');
    protocol.handle('app', (req) => {
      const u = new URL(req.url); const f = path.normalize(path.join(root, decodeURIComponent(u.pathname)));
      if (!f.startsWith(root)) return new Response('', { status: 403 });
      return net.fetch(pathToFileURL(f).toString());
    });
    session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'clipboard-sanitized-write' || permission === 'clipboard-read' || permission === 'fullscreen'));
    createWindow();
    require('./wznowienie.js')(app, saveWork);
  });
  app.on('window-all-closed', () => app.quit());
}
