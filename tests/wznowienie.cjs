// Aktualizacja otwartego programu: prośba o zamknięcie, zapis niezapisanych zmian i powrót do nich po uruchomieniu.
// Uruchomienie (po „npm install” w desktop): xvfb-run -a node tests/wznowienie.cjs
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('node:assert/strict'), { spawn } = require('child_process');
const desk = path.join(__dirname, '..', 'desktop');
if (!process.versions.electron) {
  const electron = require(path.join(desk, 'node_modules', 'electron')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paker-foto-'));
  const step = (n) => new Promise((ok) => { spawn(electron, ['--no-sandbox', __filename, n], { stdio: 'inherit', env: { ...process.env, PROBA: tmp, PAKER_WZNOWIENIE: path.join(tmp, 'prosby') } }).on('exit', ok); });
  (async () => { for (const n of ['odmowa', 'zmiany', 'powrot', 'czyste', 'schowek', 'powrot-schowek', 'pusto']) { assert.equal(await step(n), 0, 'krok: ' + n); console.log('✓', n); } fs.rmSync(tmp, { recursive: true, force: true }); })().catch((e) => { console.error(e.message); process.exit(1); });
} else {
  const { app, BrowserWindow } = require('electron'), tmp = process.env.PROBA, step = process.argv.at(-1), sleep = (n) => new Promise((r) => setTimeout(r, n));
  const dir = path.join(tmp, 'zdjecia'), asks = process.env.PAKER_WZNOWIENIE, data = path.join(tmp, 'dane'), kept = path.join(data, 'wznow'), id = path.basename(process.execPath).replace(/\.exe$/i, '');
  app.setPath('userData', data); process.argv.splice(1, process.argv.length, desk); fs.mkdirSync(dir, { recursive: true });
  setTimeout(() => { console.error('za długo'); app.exit(9); }, 60000);
  const wait = async (f, what) => { for (let i = 0; i < 300; i++) { try { if (await f()) return; } catch { /* jeszcze nie */ } await sleep(60); } throw new Error('czas minął: ' + what); };
  require(path.join(desk, 'main.js'));
  app.whenReady().then(async () => {
    await wait(() => BrowserWindow.getAllWindows()[0], 'okno'); const js = (s) => BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(s); await wait(() => js('!!(window.PhotoApp&&PhotoApp.test)'), 'program');
    const T = 'PhotoApp.test', pixel = () => js(`[...${T}.work.getContext('2d').getImageData(3,2,1,1).data]`), size = () => js(`[${T}.work.width,${T}.work.height]`);
    const make = async (n, w, h) => fs.writeFileSync(path.join(dir, n), Buffer.from(await js(`(()=>{const c=document.createElement('canvas');c.width=${w};c.height=${h};const x=c.getContext('2d');x.fillStyle='rgb(10,120,200)';x.fillRect(0,0,${w},${h});return c.toDataURL('image/png').split(',')[1]})()`), 'base64'));
    const list = (l) => js(`${T}.setList(${JSON.stringify(l.map((n) => ({ name: n, path: path.join(dir, n) })))},1)`), ask = () => { const f = path.join(asks, id + '-1.zamknij'); fs.writeFileSync(f, ''); return f; };
    const mayLeave = () => { ask(); }; // kod 0 daje sam program, gdy się zamknie
    await wait(() => fs.existsSync(path.join(asks, id + '.gotowy')), 'gotowy');
    if (step === 'odmowa') {
      for (const [n, w, h] of [['a.png', 30, 20], ['b.png', 40, 20], ['c.png', 50, 20]]) await make(n, w, h);
      await list(['a.png', 'b.png', 'c.png']); await js(`${T}.rotate(90)`); await js("document.querySelector('#bAdjust').click()"); await wait(() => js("!!document.querySelector('#dlg input')"), 'okienko');
      const f = ask(); await wait(() => !fs.existsSync(f), 'odmowa'); assert.ok(!fs.existsSync(kept)); await sleep(1500); app.exit(0);
    } else if (step === 'zmiany') {
      await list(['a.png', 'b.png', 'c.png']); await js(`${T}.rotate(90)`); await js(`${T}.effect((d)=>{for(let i=0;i<d.data.length;i+=4)d.data[i]=99})`); await wait(async () => (await pixel())[0] === 99, 'efekt'); assert.deepEqual(await size(), [20, 40]); mayLeave();
    } else if (step === 'powrot') {
      await wait(() => js(`${T}.dirty&&${T}.list.length===3`), 'zmiany wróciły'); assert.deepEqual(await size(), [20, 40]); assert.deepEqual(await pixel(), [99, 120, 200, 255]); assert.equal(await js(`${T}.idx`), 1); assert.equal(await js(`${T}.list[1].path`), path.join(dir, 'b.png'));
      await js("document.querySelector('#bUndo').click()"); assert.deepEqual(await size(), [40, 20]); assert.equal(await js(`${T}.dirty`), false); await wait(() => !fs.existsSync(kept), 'kopia posprzątana'); mayLeave(); // bez zmian: wraca samo zdjęcie
    } else if (step === 'czyste') {
      await wait(() => js(`${T}.idx===1&&${T}.list.length===3&&!!${T}.work`), 'to samo zdjęcie'); assert.equal(await js(`${T}.dirty`), false); mayLeave();
    } else if (step === 'schowek') {
      await wait(() => js(`${T}.idx===1`), 'start'); await js(`(async()=>{const c=document.createElement('canvas');c.width=12;c.height=9;const x=c.getContext('2d');x.fillStyle='rgb(1,2,3)';x.fillRect(0,0,12,9);const b=await new Promise(r=>c.toBlob(r));await ${T}.setList([{name:'Schowek.png',blob:b,size:b.size}],0);${T}.flip(true)})()`); await wait(() => js(`${T}.dirty`), 'wklejone'); mayLeave();
    } else if (step === 'powrot-schowek') {
      await wait(() => js(`${T}.dirty&&${T}.list.length===1`), 'schowek wrócił'); assert.deepEqual(await pixel(), [1, 2, 3, 255]); assert.equal(await js(`${T}.list[0].name`), 'Schowek.png'); await wait(() => !fs.existsSync(kept), 'posprzątane'); await sleep(300); app.exit(0);
    } else { await sleep(1500); assert.equal(await js(`${T}.list.length`), 0, 'zwykły start jest pusty'); app.exit(0); }
  }).catch((e) => { console.error(e); app.exit(1); });
}
