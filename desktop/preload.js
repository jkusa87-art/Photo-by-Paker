const { contextBridge, ipcRenderer, webUtils } = require('electron');
const sync = (k) => ipcRenderer.sendSync('sync', k);
const sep = sync('sep');
contextBridge.exposeInMainWorld('paker', {
  version: () => sync('version'),
  platform: () => sync('platform'),
  initial: () => sync('initial'),
  setLang: (l) => ipcRenderer.send('setLang', String(l)),
  openUrl: (u) => ipcRenderer.send('openUrl', String(u)),
  openFiles: () => ipcRenderer.invoke('openFiles'),
  openFolder: () => ipcRenderer.invoke('openFolder'),
  pickFolder: () => ipcRenderer.invoke('pickFolder'),
  listDir: (p) => ipcRenderer.invoke('listDir', String(p)),
  listFolder: (p) => ipcRenderer.invoke('listFolder', String(p)),
  stat: (p) => ipcRenderer.invoke('stat', String(p)),
  read: (p) => ipcRenderer.invoke('read', String(p)),
  write: (p, d) => ipcRenderer.invoke('write', String(p), d),
  saveDialog: (p, ext) => ipcRenderer.invoke('saveDialog', String(p || ''), String(ext || 'jpg')),
  trash: (p) => ipcRenderer.invoke('trash', String(p)),
  rename: (p, n) => ipcRenderer.invoke('rename', String(p), String(n)),
  showFile: (p) => ipcRenderer.send('showFile', String(p)),
  wallpaper: (d) => ipcRenderer.invoke('wallpaper', d),
  captureList: () => ipcRenderer.invoke('captureList'),
  capture: (id, delay) => ipcRenderer.invoke('capture', String(id), +delay || 0),
  moveTo: (src, dir, copy) => ipcRenderer.invoke('moveTo', String(src), String(dir), !!copy),
  sep,
  join: (dir, name) => String(dir).replace(/[\\/]+$/, '') + sep + String(name),
  pathOf: (file) => { try { return webUtils.getPathForFile(file) || ''; } catch { return ''; } },
  onOpen: (cb) => { ipcRenderer.on('open', (e, p) => cb(String(p || ''))); },
  onClose: (cb) => { ipcRenderer.on('closeReq', () => cb()); },
  closeNow: () => ipcRenderer.send('closeNow'),
});
contextBridge.exposeInMainWorld('pakerFolder', (a) => ipcRenderer.invoke('paker-folder', a));
