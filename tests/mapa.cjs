'use strict';
/* Mapa zdjęć w prawdziwym Chromium: zdjęcia z GPS trafiają w swoje miejsca, kliknięcie otwiera zdjęcie. NODE_PATH=… CHROME_BIN=… node tests/mapa.cjs */
const assert = require('node:assert/strict'), fs = require('fs'), http = require('http'), path = require('path'), { chromium } = require('playwright-core'), root = path.join(__dirname, '../shared');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.wasm': 'application/wasm' };
function gps(jpg, lat, lon) { // dopisuje EXIF z położeniem zaraz za początkiem pliku JPEG
  const t = Buffer.alloc(8 + 2 + 12 + 4 + 2 + 48 + 4 + 48); t.write('MM\0*', 0, 'latin1'); t.writeUInt32BE(8, 4); t.writeUInt16BE(1, 8); t.writeUInt16BE(0x8825, 10); t.writeUInt16BE(4, 12); t.writeUInt32BE(1, 14); t.writeUInt32BE(26, 18); t.writeUInt16BE(4, 26);
  const w = (i, tag, ty, n, v) => { const p = 28 + 12 * i; t.writeUInt16BE(tag, p); t.writeUInt16BE(ty, p + 2); t.writeUInt32BE(n, p + 4); if (typeof v === 'string') t.write(v, p + 8, 'latin1'); else t.writeUInt32BE(v, p + 8); };
  const st = (x, o) => { x = Math.abs(x); const d = Math.floor(x), m = Math.floor((x - d) * 60); [d, 1, m, 1, Math.round(((x - d) * 60 - m) * 60000), 1000].forEach((v, i) => t.writeUInt32BE(v, o + 4 * i)); };
  w(0, 1, 2, 2, lat < 0 ? 'S' : 'N'); w(1, 2, 5, 3, 80); w(2, 3, 2, 2, lon < 0 ? 'W' : 'E'); w(3, 4, 5, 3, 104); st(lat, 80); st(lon, 104);
  const h = Buffer.from([0xff, 0xe1, 0, 0]); h.writeUInt16BE(t.length + 8, 2); return Buffer.concat([jpg.subarray(0, 2), h, Buffer.from('Exif\0\0', 'latin1'), t, jpg.subarray(2)]);
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': typ[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((ok) => srv.listen(0, 'localhost', ok)); const b = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  for (const ekran of [{ viewport: { width: 1180, height: 760 } }, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }]) {
    const p = await (await b.newContext(Object.assign({ locale: 'pl-PL' }, ekran))).newPage(), bledy = [], kafelki = []; p.on('pageerror', (e) => bledy.push(e.message));
    await p.route((u) => u.hostname !== 'localhost', (r) => { const u = r.request().url(); if (!/tile\.openstreetmap\.org/.test(u)) return r.abort(); kafelki.push(u); return r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><path fill="#cfe3d0" stroke="#9bb" d="M0 0h256v256H0z"/></svg>' }); });
    await p.addInitScript(() => { localStorage.setItem('paker-lang', 'pl'); delete window.showOpenFilePicker; }); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(600);
    const jpg = Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 300, 200); return c.toDataURL('image/jpeg'); })).split(',')[1], 'base64');
    const plik = (name, buffer) => ({ name, mimeType: 'image/jpeg', buffer }); await p.setInputFiles('#fileIn', [plik('Bratysława.jpg', gps(jpg, 48.1486, 17.1077)), plik('bez.jpg', jpg), plik('Kraków.jpg', gps(jpg, 50.0647, 19.945)), plik('Warszawa.jpg', gps(jpg, 52.2297, 21.0122))]); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((x) => x.close())); await otworz(p); await p.waitForTimeout(1500);
    assert.match(await p.locator('#mph').innerText(), /3 z 4/); assert.equal(await p.locator('#pmap .pmk img').count(), 3);
    const m = await p.evaluate(() => { const r = document.getElementById('pmap').getBoundingClientRect(); return { w: r.width, h: r.height, z: Object.fromEntries([...document.querySelectorAll('#pmap .pmk')].map((e) => { const q = e.getBoundingClientRect(); return [e.title, [q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top, q.width]]; })) }; });
    const [w, k, br] = ['Warszawa.jpg', 'Kraków.jpg', 'Bratysława.jpg'].map((n) => m.z[n]); for (const q of [w, k, br]) { assert(q[0] > 20 && q[0] < m.w - 20 && q[1] > 20 && q[1] < m.h - 20, 'zdjęcie poza mapą ' + q); assert.equal(q[2], 44); } assert(w[0] > k[0] && k[0] > br[0] && w[1] < k[1] && k[1] < br[1], 'kierunki świata');
    blisko((w[0] - br[0]) / (w[1] - br[1]), (21.0122 - 17.1077) / (merc(48.1486) - merc(52.2297))); // proporcje jak na mapie Mercatora
    assert(kafelki.length > 3 && await p.locator('#pmap .pm-jest').count() > 1); assert.equal(await p.locator('#pmap .pm-podpis a').getAttribute('href'), 'https://www.openstreetmap.org/copyright');
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/foto-${ekran.viewport.width}.png` });
    await p.locator('#pmap .pmk[title="Kraków.jpg"]').click(); await p.waitForTimeout(500); assert.equal(await p.locator('#pmap').count(), 0); assert.match(await p.evaluate(() => document.title + ' ' + document.body.innerText), /Kraków\.jpg/); await otworz(p); await p.waitForTimeout(800); assert.equal(await p.locator('#pmap .pmk img').count(), 3, 'drugie otwarcie mapy'); assert.deepEqual(bledy, []);
  }
  await b.close(); srv.close(); console.log('Mapa zdjęć: OK');
  function merc(l) { return Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)) * 180 / Math.PI; }
  function blisko(a, c) { assert(Math.abs(Math.abs(a) - Math.abs(c)) < 0.05, a + ' zamiast ' + c); }
  async function otworz(s) { await s.evaluate(() => document.getElementById('bTools').click()); await s.getByText('Mapa zdjęć…', { exact: true }).click(); }
})().catch((e) => { console.error(e); process.exit(1); });
