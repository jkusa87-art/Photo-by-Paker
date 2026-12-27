'use strict';
// Browser integration of production GPS dialog and bundled Leaflet.
// Synthetic blobs and canvases only. Run in an isolated network namespace.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const src = fs.readFileSync('shared/app.js','utf8');
const start = src.indexOf('  function validGps(');
const end = src.indexOf('  /* ---------- osoby na zdjęciach',start);
assert(start >= 0 && end > start);
const code = src.slice(start,end);
const leaf = fs.readFileSync('shared/lib/leaflet/leaflet.js','utf8');
const css = fs.readFileSync('shared/lib/leaflet/leaflet.css','utf8');
const fixture = [
  "let dlgClose, allList = null, list = [], shown = -1;",
  "let bad = []; const result = document.getElementById('result');",
  "document.addEventListener('securitypolicyviolation', e => { if (/^https?:/i.test(e.blockedURI) || e.effectiveDirective === 'connect-src') bad.push(e.blockedURI); });",
  "const check=(v,m)=>{if(!v)throw Error(m)};",
  "const T=(s,p)=>s.replace(/\\{(\\w+)\\}/g,(_,k)=>String(p?.[k]??''));",
  "const esc=s=>s, num=String, nextFrame=()=>Promise.resolve();",
  "const openDialog=(_title,html)=>{const b=document.createElement('section');b.id='dialog';b.innerHTML=html;document.body.appendChild(b);return b;};",
  "const closeDialog=()=>{dlgClose?.();document.getElementById('dialog')?.remove();};",
  "const applyList=(v)=>{list=v}, show=i=>{shown=i};",
  "const loadScript=async url=>{check(url==='lib/leaflet/leaflet.js' && !!window.L,'unexpected script');};",
  "const C={RAW:[],ext:()=> 'jpg',exif:a=>[{lat:0,lon:0},{lat:45,lon:-20},{lat:91,lon:0},null][a[0]]};",
  "const blobOf=async it=>new Blob([new Uint8Array([it.i])]);",
  "const canvasOf=async()=>{const c=document.createElement('canvas');c.width=c.height=12;c.getContext('2d').fillRect(0,0,12,12);return c;};",
  "const thumbCanvas=c=>c;",
  code,
  "(async()=>{",
  "list=[0,1,2,3].map(i=>({i,name:'Synthetic-'+i+'.jpg'}));",
  "await mapDlg(); await new Promise(r=>setTimeout(r,200));",
  "check(document.querySelectorAll('.leaflet-marker-icon.pmk').length===2,'two valid markers');",
  "check(document.querySelectorAll('.leaflet-marker-icon.pmk img[src^=\"data:image/jpeg\"]').length===2,'local thumbnails');",
  "check(document.querySelector('.leaflet-tile')?.textContent.includes('°'),'local coordinate tiles');",
  "check(document.querySelector('#mph').textContent.includes('2 z 4'),'GPS count');",
  "check(list[0]._gps[0]===0 && list[0]._gps[1]===0 && list[2]._gps===null,'zero and invalid GPS');",
  "document.querySelector('.leaflet-marker-icon.pmk').dispatchEvent(new MouseEvent('click',{bubbles:true}));",
  "check(shown===0 && !document.querySelector('#dialog'),'marker navigation and cleanup');",
  "list=[{i:2,name:'Invalid.jpg'}];await mapDlg();",
  "check(document.querySelectorAll('.leaflet-marker-icon.pmk').length===0,'no invalid marker');",
  "check(document.querySelector('#mph').textContent.includes('Żadne zdjęcie'),'empty-state message');",
  "closeDialog();await new Promise(r=>setTimeout(r,200));",
  "check(!bad.length,'remote/CSP attempt: '+bad.join(','));",
  "check(!performance.getEntriesByType('resource').some(e=>/^https?:/i.test(e.name)),'remote resource loaded');",
  "result.textContent='GPS_BROWSER_PASS';",
  "})().catch(e=>{result.textContent='GPS_BROWSER_FAIL: '+e.message;});"
].join('\n');
new Function(fixture);
const escapeScript=s=>s.replace(/<\/script/gi,'<\\/script');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'paker-gps-'));
try {
  const html="<!doctype html><meta charset=\"utf-8\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style id=\"leafcss\">"+css+" #pmap{width:700px;height:400px} </style><body><pre id=\"result\">PENDING</pre><script>"+escapeScript(leaf)+"</script><script>"+escapeScript(fixture)+"</script></body>";
  const file=path.join(tmp,'fixture.html');fs.writeFileSync(file,html);
  const chrome=process.env.CHROME_BIN || 'google-chrome';
  const out=spawnSync(chrome,['--headless','--disable-background-networking','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--user-data-dir='+path.join(tmp,'profile'),'--window-size=1000,800','--virtual-time-budget=10000','--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:45000,maxBuffer:4*1024*1024});
  if(out.error || out.status!==0) throw Error('Browser failed: '+(out.error??out.stderr));
  // Match rendered result, not the PASS literal in the embedded test script.
  const actual=out.stdout.match(/<pre id="result">([^<]*)<\/pre>/)?.[1];
  assert.equal(actual,'GPS_BROWSER_PASS', 'Browser integration result: '+actual+'; '+out.stderr.slice(-1000));
  console.log('Production GPS dialog + bundled Leaflet: synthetic markers, local thumbnails/tiles, click, invalid GPS, cleanup and no remote resources PASS');
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
