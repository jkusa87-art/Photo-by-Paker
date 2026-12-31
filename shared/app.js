/* Przeglądarka i Edytor Zdjęć by Paker — interfejs (komputer: Electron, Android: WebView, przeglądarka)
   GPL-3.0, (C) 2026 PakerSoft (pakersoft.com) */
(function () {
  'use strict';
  const C = window.PakerPhoto, I = window.PakerI18n;
  const A = window.PakerAndroid || null, D = window.paker || null;
  const android = !!A, desktop = !!D, web = !android && !desktop;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('paker-photo-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('paker-photo-' + k, JSON.stringify(v)); } catch (e) { /* brak miejsca */ } },
  };
  const VERSION = (D && D.version && D.version()) || (A && A.version && A.version()) || '1.0.0';
  const REPO = 'jkusa87-art/Photo-by-Paker';
  const SITE = 'https://jkusa87-art.github.io/';
  const AHOST = 'https://appassets.androidplatform.net';
  if (android) document.documentElement.classList.add('and');
  if (web) document.documentElement.classList.add('web');

  /* ====================== język ====================== */
  const sysLangs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
  const LANG = I.pick((function () { try { return localStorage.getItem('paker-lang') || ''; } catch (e) { return ''; } })(), sysLangs);
  const T = I.translator(LANG);
  const NAME = I.APP_NAMES[LANG] || I.APP_NAMES.en;
  document.documentElement.lang = LANG;
  document.title = NAME;
  if (A && A.setLang) A.setLang(LANG);
  if (D && D.setLang) D.setLang(LANG);
  const num = (n, d) => new Intl.NumberFormat(LANG, { maximumFractionDigits: d || 0 }).format(n);
  const dateFmt = (t) => { try { return new Date(t).toLocaleString(LANG); } catch (e) { return ''; } };

  /* ====================== ikony ====================== */
  const sv = (p, f) => `<svg viewBox="0 0 24 24" aria-hidden="true"${f ? ' fill="currentColor"' : ' fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"'}>${p}</svg>`;
  const ICO = {
    open: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1"/><path d="M3 7v11a2 2 0 0 0 2 2h13l3-9H7l-3 9"/>'),
    folder: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><rect x="8" y="11" width="8" height="6" rx="1"/><circle cx="10.5" cy="13" r=".8"/>'),
    save: sv('<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>'),
    saveas: sv('<path d="M5 3h11l4 4v5"/><path d="M4 5v14a2 2 0 0 0 2 2h6"/><path d="M8 3v5h7V3"/><path d="M15 21l1-3 4-4 2 2-4 4z"/>'),
    prev: sv('<path d="M15 5l-7 7 7 7"/>'), next: sv('<path d="M9 5l7 7-7 7"/>'),
    zin: sv('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5"/>'),
    zout: sv('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5"/>'),
    fit: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="8" y="8" width="8" height="8" rx="1"/>'),
    one: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 10l2-1v6M14 10l2-1v6"/>'),
    rotl: sv('<path d="M4 4v5h5"/><path d="M4.5 9A8 8 0 1 1 6 17"/>'), rotr: sv('<path d="M20 4v5h-5"/><path d="M19.5 9A8 8 0 1 0 18 17"/>'),
    fliph: sv('<path d="M12 3v18"/><path d="M8 7L3 12l5 5zM16 7l5 5-5 5z"/>'),
    crop: sv('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M2 6h14a2 2 0 0 1 2 2v14"/>'),
    resize: sv('<path d="M4 14v6h6M20 10V4h-6M4 20l7-7M20 4l-7 7"/>'),
    adjust: sv('<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
    fx: sv('<path d="M5 19L17 7l2 2L7 21z"/><path d="M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM20 13l.7 1.3L22 15l-1.3.7L20 17l-.7-1.3L18 15l1.3-.7z"/>'),
    undo: sv('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'), redo: sv('<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
    play: sv('<path d="M7 4l13 8-13 8z"/>'), full: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
    batch: sv('<rect x="3" y="3" width="11" height="11" rx="2"/><path d="M17 7h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-2"/><path d="M6 11l2.5-3 2 2 1-1 1.5 2"/>'),
    more: sv('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', true),
    x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
    copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    paste: sv('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>'),
    print: sv('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
    trash: sv('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    rename: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    loc: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5L12 16l2.5-2.5"/>'),
    wall: sv('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4M6 14l4-4 3 3 2-2 3 3"/>'),
    thumbs: sv('<rect x="3" y="14" width="5" height="6" rx="1"/><rect x="9.5" y="14" width="5" height="6" rx="1"/><rect x="16" y="14" width="5" height="6" rx="1"/><rect x="3" y="4" width="18" height="8" rx="1"/>'),
    share: sv('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'),
    draw: sv('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/><path d="M4 20c3 0 4-2 7-2"/>'),
    pen: sv('<path d="M3 17c3-6 6 2 9-4s5 2 9-3"/>'), marker: sv('<path d="M9 15l-4 5h6l2-3"/><path d="M9 15l8-11 4 3-8 11z"/>'),
    line: sv('<path d="M5 19L19 5"/>'), arrow: sv('<path d="M5 19L19 5M10 5h9v9"/>'), rect: sv('<rect x="4" y="6" width="16" height="12" rx="1"/>'),
    ellipse: sv('<ellipse cx="12" cy="12" rx="9" ry="6.5"/>'), text: sv('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),
    tools: sv('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>'),
    erase: sv('<path d="M8 20h12"/><path d="M4 15l9-9 6 6-7 7H8z"/><path d="M9 10l6 6"/>'), level: sv('<path d="M3 17L21 7"/><path d="M3 12h18" stroke-dasharray="2 3"/>'),
    pdf: sv('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 13h1.5a1.5 1.5 0 0 1 0 3H9v-4.5M14 16.5V12h2"/>'),
    collage: sv('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 12h9"/>'),
    gif: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 10H8v4h2v-2M13 10v4M16 14v-4h2M16 12h1.5"/>'),
    wm: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 15l2-6 2 4 2-4 2 6"/>'),
    persp: sv('<path d="M5 6l14-2 1 16-16-2z"/><circle cx="5" cy="6" r="1.4"/><circle cx="19" cy="4" r="1.4"/><circle cx="20" cy="20" r="1.4"/><circle cx="4" cy="18" r="1.4"/>'),
    idp: sv('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18c1-2.5 2.6-3.5 4.5-3.5s3.5 1 4.5 3.5"/>'),
    date: sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3v3"/>'),
    dup: sv('<rect x="3" y="7" width="12" height="12" rx="2"/><rect x="9" y="3" width="12" height="12" rx="2"/>'),
    shot: sv('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3"/>'),
    cut: sv('<circle cx="6" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M8.5 7.5L20 18M8.5 16.5L20 6"/>'),
    cmp: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 2v20"/><path d="M8 10l-2 2 2 2M16 10l2 2-2 2"/>'),
    pick: sv('<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 7L5 15v4h4l8-8"/>'),
    palette: sv('<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.3"/><circle cx="10" cy="7" r="1.3"/><circle cx="15" cy="7" r="1.3"/>'),
    filters: sv('<circle cx="9" cy="9" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="12" cy="15" r="5"/>'),
    curve: sv('<path d="M3 21V3h18"/><path d="M5 19C9 18 10 9 19 5"/>'),
    meme: sv('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10M7 17h10"/>'),
    noise: sv('<path d="M4 6h.01M8 4h.01M12 6h.01M16 4h.01M20 6h.01M6 10h.01M10 12h.01M14 10h.01M18 12h.01M4 16h.01M8 18h.01M12 16h.01M16 18h.01M20 16h.01"/>'),
    heal: sv('<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M10.5 10.5h.01M13.5 13.5h.01M12 12h.01"/>'),
    pin: sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    people: sv('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.6 3.1-5.5 6-5.5s5.2 1.9 6 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.4.2 4 1.9 4.5 4.9"/>'),
    scan: sv('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/>'),
    about: sv('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17v.5"/>'),
  };

  /* ====================== stan ====================== */
  let allList = null; // pełna lista, gdy włączony jest filtr
  let list = []; // pozycje: { name, path?, uri?, file?, handle?, size?, mtime? }
  let idx = -1;
  let work = null; // płótno z bieżącym (edytowanym) obrazem
  let srcBlob = null, srcBytes = null, meta = null; // oryginalny plik, EXIF
  let animUrl = ''; // animowany GIF/WebP pokazywany jako <img>, dopóki nie ma zmian
  let dirty = false, clean = null; // clean = stan zgodny z plikiem na dysku
  let hist = [], redo = [];
  let zoom = 0; // 0 = dopasuj do okna
  let panX = 0, panY = 0;
  let cropMode = false, sel = null; // zaznaczenie w pikselach obrazu
  let drawMode = false, shape = null; // rysowanie: bieżący kształt w pikselach obrazu
  let preview = null; // podgląd ustawień kolorów (płótno w rozmiarze ekranu)
  let thumbsOn = store.get('thumbs', true);
  let recent = store.get('recent', []);
  let recentOpen = false;
  let loadSeq = 0;
  const decoded = new Map(); // wcześniej wczytane sąsiednie zdjęcia

  /* ====================== szkielet ====================== */
  const OPT = ['bTools', 'bDraw', 'bFolder', 'bSaveAs', 'bPrev', 'bNext', 'bZout', 'bZin', 'bFit', 'bOne', 'bRotL', 'bFlip', 'bResize', 'bRedo', 'bShow', 'bFull', 'bInfo', 'bBatch'];
  const tb = (id, ico, key) => `<button type="button" class="ic${OPT.includes(id) ? ' opt' : ''}" id="${id}" data-t="${esc(key)}">${ICO[ico]}</button>`;
  const narrow = () => window.matchMedia('(max-width: 700px)').matches;
  $('#app').innerHTML = `
  <header>
    <button id="about" class="brand" type="button"><img class="anim" src="icon-anim.webp" alt=""><span id="appname"></span></button>
    <nav id="tools">
      ${tb('bOpen', 'open', 'Otwórz')}${desktop || android || (web && window.showDirectoryPicker) ? tb('bFolder', 'folder', 'Otwórz folder') : ''}${tb('bSave', 'save', 'Zapisz')}${tb('bSaveAs', 'saveas', 'Zapisz jako')}
      <i class="sep"></i>${tb('bPrev', 'prev', 'Poprzednie zdjęcie')}${tb('bNext', 'next', 'Następne zdjęcie')}
      <i class="sep"></i>${tb('bZout', 'zout', 'Pomniejsz')}${tb('bZin', 'zin', 'Powiększ')}${tb('bFit', 'fit', 'Dopasuj do okna')}${tb('bOne', 'one', 'Rozmiar oryginalny')}
      <i class="sep"></i>${tb('bRotL', 'rotl', 'Obróć w lewo')}${tb('bRotR', 'rotr', 'Obróć w prawo')}${tb('bFlip', 'fliph', 'Odbij w poziomie')}${tb('bCrop', 'crop', 'Kadruj')}${tb('bResize', 'resize', 'Zmień rozmiar')}${tb('bAdjust', 'adjust', 'Kolory i jasność')}${tb('bFx', 'fx', 'Efekty')}${tb('bDraw', 'draw', 'Rysuj i opisz')}
      <i class="sep"></i>${tb('bUndo', 'undo', 'Cofnij')}${tb('bRedo', 'redo', 'Ponów')}
      <i class="sep"></i>${tb('bShow', 'play', 'Pokaz slajdów')}${tb('bFull', 'full', 'Pełny ekran')}${tb('bInfo', 'info', 'Informacje o zdjęciu')}${tb('bBatch', 'batch', 'Konwersja wsadowa')}${tb('bTools', 'tools', 'Narzędzia')}${tb('bMore', 'more', 'Więcej')}
    </nav>
  </header>
  <main id="stage" tabindex="0" data-strona>
    <canvas id="cv"></canvas><img id="anim" alt="" hidden>
    <div id="empty"></div>
    <div id="cropbar" hidden></div><div id="drawbar" hidden></div><div id="pickbar" hidden></div>
    <div id="busy" hidden><i></i></div>
  </main>
  <div id="strip" hidden></div>
  <footer id="status"></footer>
  <div id="menu" hidden></div>
  <div id="dlg" hidden></div>
  <div id="toast" hidden></div>
  <div id="splash" hidden></div>
  <div id="show" hidden><img alt=""><div class="sbar"></div></div>
  <input id="fileIn" type="file" accept="image/*,.jpg,.jpeg,.png,.gif,.webp,.bmp,.ico,.avif,.svg,.heic,.heif,.tif,.tiff,.pdf,.dng,.cr2,.cr3,.nef,.nrw,.arw,.orf,.rw2,.raf,.pef,.srw" multiple hidden>`;
  $('#appname').textContent = NAME;
  $('#about').title = T('O programie');
  document.querySelectorAll('#tools [data-t]').forEach((b) => { b.title = T(b.dataset.t); b.setAttribute('aria-label', b.title); });
  const stage = $('#stage'), cv = $('#cv'), ctx = cv.getContext('2d'), animEl = $('#anim');

  /* ====================== drobne okna ====================== */
  let toastTm = 0;
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTm); toastTm = setTimeout(() => { t.hidden = true; }, ms || 2600); }
  let dlgClose = null;
  function openDialog(title, html, cls) {
    const d = $('#dlg');
    d.innerHTML = `<div class="box ${cls || ''}" role="dialog" aria-label="${esc(title)}"><div class="dh"><b>${esc(title)}</b><button type="button" class="ic x" title="${esc(T('Zamknij'))}">${ICO.x}</button></div><div class="db">${html}</div></div>`;
    d.hidden = false;
    d.querySelector('.x').onclick = closeDialog;
    d.onmousedown = (e) => { if (e.target === d) closeDialog(); };
    return d.querySelector('.box');
  }
  function closeDialog() { const d = $('#dlg'); if (d.hidden) return; d.hidden = true; d.innerHTML = ''; const f = dlgClose; dlgClose = null; if (f) f(); }
  /* Pytanie z przyciskami; zwraca indeks klikniętego przycisku albo -1 */
  function ask(title, text, buttons) {
    return new Promise((res) => {
      const b = openDialog(title, `<p class="q">${esc(text)}</p><div class="row end">${buttons.map((x, i) => `<button type="button" class="btn${i ? ' off' : ''}" data-i="${i}">${esc(x)}</button>`).join('')}</div>`);
      let done = false;
      dlgClose = () => { if (!done) { done = true; res(-1); } };
      b.querySelectorAll('[data-i]').forEach((x) => { x.onclick = () => { done = true; closeDialog(); res(+x.dataset.i); }; });
      const f = b.querySelector('[data-i="0"]'); if (f) f.focus();
    });
  }
  function busy(on) { $('#busy').hidden = !on; }
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

  /* ====================== odczyt plików ====================== */
  const aUrl = (uri) => AHOST + '/uri?u=' + encodeURIComponent(uri);
  let pdfjs = null; const pdfDocs = new Map();
  async function pdfLib() {
    if (!pdfjs) { pdfjs = await import(new URL('lib/pdf.min.mjs', location.href).href); pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).href; }
    return pdfjs;
  }
  async function pdfDoc(it) {
    if (!pdfDocs.has(it)) pdfDocs.set(it, (async () => { const data = new Uint8Array(await (await blobOf(it)).arrayBuffer()); return (await pdfLib()).getDocument({ data, isEvalSupported: false }).promise; })());
    return pdfDocs.get(it);
  }
  async function pdfPage(doc, n, dpi) {
    const page = await doc.getPage(n), vp = page.getViewport({ scale: (dpi || 150) / 72 });
    const c = blank(Math.round(vp.width), Math.round(vp.height)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: x, viewport: vp }).promise; return c;
  }
  /* Pliki PDF na liście zamieniają się w osobne strony */
  async function expandPdf(items) {
    const out = [];
    for (const it of items) {
      if (C.ext(it.name) !== 'pdf') { out.push(it); continue; }
      try { const doc = await pdfDoc(it); for (let n = 1; n <= doc.numPages; n++) out.push({ name: `${C.stem(it.name)} – ${T('strona')} ${n}.png`, pdfOf: it, page: n }); }
      catch (e) { toast(T('Nie udało się otworzyć „{n}”.', { n: it.name })); }
    }
    return out;
  }
  async function blobOf(it) {
    if (it.pdfOf) { const c = await pdfPage(await pdfDoc(it.pdfOf), it.page, 150); return new Promise((r) => c.toBlob(r, 'image/png')); }
    if (it.blob) return it.blob;
    if (it.file) return it.file;
    if (it.handle) return it.handle.getFile();
    if (it.path && D) { const b = await D.read(it.path); return new Blob([b], { type: C.mimeOf(it.name) }); }
    if (it.uri && A) { const r = await fetch(aUrl(it.uri)); if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }
    throw new Error('brak pliku');
  }
  const libs = {};
  function loadScript(src) {
    if (!libs[src]) libs[src] = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => { delete libs[src]; rej(new Error(src)); }; document.head.appendChild(sc); });
    return libs[src];
  }
  let heifMod = null;
  async function decodeHeic(bytes) {
    await loadScript('lib/libheif.js');
    if (!heifMod) { let m = window.libheif; if (typeof m === 'function') m = await m(); heifMod = m; }
    const imgs = new heifMod.HeifDecoder().decode(bytes);
    if (!imgs || !imgs.length) throw new Error('heic');
    const im = imgs[0], w = im.get_width(), h = im.get_height();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), d = x.createImageData(w, h);
    await new Promise((res, rej) => im.display(d, (r) => (r ? res() : rej(new Error('heic')))));
    x.putImageData(d, 0, 0);
    try { imgs.forEach((i) => i.free && i.free()); } catch (e) { /* ignoruj */ }
    return c;
  }
  async function decodeTiff(bytes) {
    await loadScript('lib/pako_inflate.min.js').catch(() => {});
    await loadScript('lib/UTIF.js');
    const U = window.UTIF, buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const ifds = U.decode(buf);
    const pg = ifds.find((f) => f.t256 && f.t257) || ifds[0];
    U.decodeImage(buf, pg, ifds);
    const rgba = U.toRGBA8(pg), w = pg.width, h = pg.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, w * h * 4), w, h), 0, 0);
    return c;
  }
  /* RAW z aparatu: największy wbudowany podgląd JPEG (pełny rozmiar w większości aparatów), obrócony wg EXIF */
  async function decodeRaw(all) {
    const pv = C.rawPreview(all);
    if (!pv) return decodeTiff(all);
    const bm = await createImageBitmap(new Blob([pv], { type: 'image/jpeg' }));
    const own = C.exif(pv), o = own && own.orientation > 1 ? 1 : ((C.tiffInfo(all) || {}).orientation || 1);
    if (o === 1) return bm;
    const sw = o >= 5, c = blank(sw ? bm.height : bm.width, sw ? bm.width : bm.height), x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2); x.rotate(o === 3 ? Math.PI : o === 6 ? Math.PI / 2 : o === 8 ? -Math.PI / 2 : 0); x.drawImage(bm, -bm.width / 2, -bm.height / 2);
    return c;
  }
  async function decode(blob, name, bytes) {
    if (!bytes) bytes = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
    if (C.RAW.includes(C.ext(name))) return decodeRaw(bytes.length === blob.size ? bytes : new Uint8Array(await blob.arrayBuffer()));
    const kind = C.sniff(bytes) || ({ heic: 'heic', heif: 'heic', hif: 'heic', tif: 'tif', tiff: 'tif' }[C.ext(name)] || '');
    if (kind === 'heic' || kind === 'tif') {
      const all = bytes.length === blob.size ? bytes : new Uint8Array(await blob.arrayBuffer());
      try { return await createImageBitmap(blob); } catch (e) { /* przeglądarka nie zna formatu – własny dekoder */ }
      return kind === 'heic' ? decodeHeic(all) : decodeTiff(all);
    }
    const type = blob.type || C.mimeOf(name);
    if (!/svg/.test(type)) { try { return await createImageBitmap(blob); } catch (e) { /* spróbuj przez <img> */ } }
    const url = URL.createObjectURL(type && blob.type !== type ? new Blob([blob], { type }) : blob);
    try {
      const im = new Image(); im.src = url; await im.decode();
      let w = im.naturalWidth, h = im.naturalHeight;
      if (!w || !h) { w = 1024; h = 768; }
      if (/svg/.test(type) && Math.max(w, h) < 2048) { const k = 2048 / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
      return c;
    } finally { URL.revokeObjectURL(url); }
  }
  function toCanvas(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0); return c;
  }
  function isAnimated(bytes, name) {
    const e = C.ext(name);
    if (e === 'gif') { let n = 0; for (let i = 0; i < bytes.length - 2 && n < 2; i++) if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) n++; return n > 1; }
    if (e === 'webp') { for (let i = 12; i < Math.min(bytes.length - 4, 4096); i++) if (bytes[i] === 0x41 && bytes[i + 1] === 0x4e && bytes[i + 2] === 0x49 && bytes[i + 3] === 0x4d) return true; }
    if (e === 'png' || e === 'apng') { for (let i = 8; i < Math.min(bytes.length - 4, 200000); i++) if (bytes[i] === 0x61 && bytes[i + 1] === 0x63 && bytes[i + 2] === 0x54 && bytes[i + 3] === 0x4c) return true; }
    return false;
  }

  /* ====================== otwieranie ====================== */
  async function confirmLeave() {
    if (!dirty || !work) return true;
    const r = await ask(T('Niezapisane zmiany'), T('Zapisać zmiany w „{n}”?', { n: cur() ? cur().name : '' }), [T('Zapisz'), T('Nie zapisuj'), T('Anuluj')]);
    if (r === 0) return save(false);
    return r === 1;
  }
  const cur = () => list[idx] || null;
  async function show(i, force) {
    if (!list.length) return;
    i = (i + list.length) % list.length;
    if (i === idx && !force) return;
    if (!(await confirmLeave())) return;
    const seq = ++loadSeq, it = list[i];
    idx = i; dirty = false; hist = []; redo = []; sel = null; setCrop(false); drawMode = false; shape = null; renderDrawBar(); if (persp) setPersp(false); compare = false; if (picker) setPicker(false); zoom = 0; panX = panY = 0;
    if (animUrl) { URL.revokeObjectURL(animUrl); animUrl = ''; }
    renderStatus(); markStrip();
    busy(true);
    try {
      let pre = decoded.get(it);
      if (!pre) pre = await loadItem(it);
      if (seq !== loadSeq) return;
      work = toCanvas(pre.img); clean = work; srcBlob = pre.blob; srcBytes = pre.bytes; meta = pre.meta;
      it.w = work.width; it.h = work.height; if (!it.size) it.size = srcBlob.size;
      if (pre.anim) { animUrl = URL.createObjectURL(srcBlob); animEl.src = animUrl; }
      addRecent(it);
    } catch (e) {
      if (seq !== loadSeq) return;
      work = null; srcBlob = null; meta = null;
      toast(T('Nie udało się otworzyć „{n}”.', { n: it.name }));
    }
    busy(false);
    draw(); renderStatus(); renderEmpty(); updateButtons();
    prefetch();
  }
  async function loadItem(it) {
    const blob = await blobOf(it);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const img = await decode(blob, it.name, bytes);
    return { blob, bytes, img, meta: /jpe?g|jfif/i.test(C.ext(it.name) || blob.type) ? C.exif(bytes) : null, anim: isAnimated(bytes, it.name) };
  }
  let preTm = 0;
  function prefetch() {
    clearTimeout(preTm);
    preTm = setTimeout(async () => {
      const keep = new Set([list[idx], list[(idx + 1) % list.length], list[(idx - 1 + list.length) % list.length]]);
      for (const k of Array.from(decoded.keys())) if (!keep.has(k)) decoded.delete(k);
      for (const it of [list[(idx + 1) % list.length], list[(idx - 1 + list.length) % list.length]]) {
        if (!it || it === list[idx] || decoded.has(it) || (it.size && it.size > 40e6)) continue;
        try { decoded.set(it, await loadItem(it)); } catch (e) { /* pominięte */ }
      }
    }, 250);
  }
  /* Ustawia listę zdjęć (folder) i pokazuje wybrane */
  async function setList(items, start) {
    if (!items.length) { toast(T('Brak zdjęć w wybranym miejscu.')); return; }
    if (!(await confirmLeave())) return;
    if (items.some((x) => C.ext(x.name) === 'pdf')) { busy(true); items = await expandPdf(items); busy(false); if (!items.length) return; }
    dirty = false;
    list = items; allList = null; idx = -1; decoded.clear(); thumbCache.clear();
    renderStrip();
    await show(Math.max(0, start || 0), true);
  }
  async function openFiles() {
    if (desktop) {
      const files = await D.openFiles(); if (!files || !files.length) return;
      if (files.length === 1) return openPath(files[0].path);
      return setList(files.map(fromDesk), 0);
    }
    if (android) { const r = await call('pick', true); if (r && r.length) setList(r.map(fromAnd), 0); return; }
    if (window.showOpenFilePicker) {
      try {
        const hs = await window.showOpenFilePicker({ multiple: true, types: [{ description: T('Zdjęcia'), accept: { 'image/*': C.EXT.map((e) => '.' + e) } }] });
        const items = [];
        for (const h of hs) { const f = await h.getFile(); items.push({ name: f.name, handle: h, file: f, size: f.size, mtime: f.lastModified }); }
        return setList(items, 0);
      } catch (e) { return; }
    }
    $('#fileIn').click();
  }
  $('#fileIn').onchange = (e) => {
    const fs = Array.from(e.target.files || []).filter((f) => C.isImage(f.name) || /^image\//.test(f.type));
    e.target.value = '';
    if (fs.length) setList(fs.map((f) => ({ name: f.name, file: f, size: f.size, mtime: f.lastModified })), 0);
  };
  const fromDesk = (f) => ({ name: f.name, path: f.path, size: f.size, mtime: f.mtime });
  const fromAnd = (f) => ({ name: f.name, uri: f.uri, size: f.size, mtime: f.mtime });
  async function openPath(p) {
    if (!D) return;
    const files = (await D.listDir(p)) || [];
    const st = await D.stat(p);
    if (st && st.dir) return setList(files.map(fromDesk), 0);
    const i = files.findIndex((f) => f.path === p);
    if (i < 0) return setList([fromDesk({ path: p, name: C.baseName(p) })], 0);
    return setList(files.map(fromDesk), i);
  }
  async function openFolder() {
    if (desktop) { const r = await D.openFolder(); if (r) setList(r.map(fromDesk), 0); return; }
    if (android) { const r = await call('pickFolder'); if (r) setList(r.map(fromAnd), 0); return; }
    if (window.showDirectoryPicker) {
      let dir; try { dir = await window.showDirectoryPicker(); } catch (e) { return; }
      const items = [];
      for await (const h of dir.values()) if (h.kind === 'file' && C.isImage(h.name) && C.ext(h.name) !== 'pdf') items.push({ name: h.name, handle: h });
      items.sort((a, b) => C.natural(a.name, b.name));
      setList(items, 0);
    }
  }

  /* ---------- most do Androida: wywołania z odpowiedzią ---------- */
  let cbN = 0; const cbs = {};
  function call(fn, ...args) {
    return new Promise((res) => { const id = ++cbN; cbs[id] = res; try { A[fn](...args, id); } catch (e) { delete cbs[id]; res(null); } });
  }
  window.PhotoApp = {
    cb(id, json) { const f = cbs[id]; delete cbs[id]; if (f) { let v = null; try { v = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { /* zły JSON */ } f(v); } },
    incoming(json) { try { const a = JSON.parse(json); if (a && a.length) setList(a.map(fromAnd), 0); } catch (e) { /* brak */ } },
  };

  /* ---------- ostatnio otwierane ---------- */
  const idb = (() => {
    let p = null;
    const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('paker-photo', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    return {
      async put(k, v) { try { const db = await open(); db.transaction('h', 'readwrite').objectStore('h').put(v, k); } catch (e) { /* brak IndexedDB */ } },
      async get(k) { try { const db = await open(); return await new Promise((res) => { const r = db.transaction('h').objectStore('h').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); } catch (e) { return null; } },
    };
  })();
  function addRecent(it) {
    if (it.blob && !it.path && !it.uri && !it.handle) return;
    const key = it.path || it.uri || (it.handle ? 'h:' + it.name + ':' + (it.size || 0) : '');
    if (!key) return;
    let thumb = '';
    try { const t = thumbCanvas(work, 96); thumb = t.toDataURL('image/jpeg', 0.7); } catch (e) { /* bez miniatury */ }
    recent = recent.filter((r) => r.key !== key);
    recent.unshift({ key, name: it.name, path: it.path || '', uri: it.uri || '', thumb, at: Date.now() });
    recent = recent.slice(0, 30);
    store.set('recent', recent);
    if (it.handle) idb.put(key, it.handle);
  }
  async function openRecent(r) {
    if (r.path && desktop) return openPath(r.path);
    if (r.uri && android) return setList([{ name: r.name, uri: r.uri }], 0);
    const h = await idb.get(r.key);
    if (h) {
      try { if ((await h.queryPermission({ mode: 'read' })) !== 'granted' && (await h.requestPermission({ mode: 'read' })) !== 'granted') throw new Error('perm'); return setList([{ name: r.name, handle: h }], 0); }
      catch (e) { /* plik niedostępny */ }
    }
    toast(T('Nie udało się otworzyć „{n}”.', { n: r.name }));
  }
  function thumbCanvas(src, size) {
    const k = Math.min(1, size / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c;
  }

  /* ====================== ekran startowy ====================== */
  function renderEmpty() {
    const e = $('#empty');
    if (work) { e.hidden = true; return; }
    e.hidden = false;
    const n = recent.length, shown = recentOpen ? recent : recent.slice(0, 3);
    e.innerHTML = `<div class="welcome">
      <img class="anim big" src="icon-anim.webp" alt="">
      <h1>${esc(NAME)}</h1>
      <p>${esc(android ? T('Otwórz zdjęcie albo cały folder.') : T('Przeciągnij tutaj zdjęcie albo folder, albo kliknij Otwórz.'))}</p>
      <div class="row center"><button type="button" class="btn" id="eOpen">${ICO.open}<span>${esc(T('Otwórz zdjęcie'))}</span></button>${$('#bFolder') ? `<button type="button" class="btn off" id="eFolder">${ICO.folder}<span>${esc(T('Otwórz folder'))}</span></button>` : ''}<button type="button" class="btn off" id="howTo">${ICO.about}<span>${esc(T('Jak to działa'))}</span></button></div>
      ${n ? `<div class="recent"><b>${esc(T('Ostatnio otwierane'))}</b><div class="rl">${shown.map((r, i) => `<button type="button" class="rc" data-i="${i}" title="${esc(r.path || r.name)}">${r.thumb ? `<img src="${esc(r.thumb)}" alt="">` : `<span class="ph">${ICO.open}</span>`}<span>${esc(r.name)}</span></button>`).join('')}</div>
      ${n > 3 ? `<button type="button" class="more" id="eMore">${esc(recentOpen ? T('Pokaż mniej') : T('Pokaż więcej'))}</button>` : ''}</div>` : ''}
    </div>`;
    $('#eOpen').onclick = openFiles; $('#howTo').onclick = guide;
    if ($('#eFolder')) $('#eFolder').onclick = openFolder;
    if ($('#eMore')) $('#eMore').onclick = () => { recentOpen = !recentOpen; renderEmpty(); };
    e.querySelectorAll('.rc').forEach((b) => { b.onclick = () => openRecent(recent[+b.dataset.i]); });
  }

  /* ====================== rysowanie ====================== */
  let dpr = window.devicePixelRatio || 1;
  function fitScale() { if (!work) return 1; const r = stage.getBoundingClientRect(); return Math.min(1, (r.width - 16) / work.width, (r.height - 16) / work.height); }
  function scale() { return zoom || fitScale(); }
  function viewRect() {
    const r = stage.getBoundingClientRect(), s = scale(), w = work.width * s, h = work.height * s;
    return { x: (r.width - w) / 2 + panX, y: (r.height - h) / 2 + panY, w, h, s };
  }
  function clampPan() {
    if (!work) return;
    const r = stage.getBoundingClientRect(), s = scale(), w = work.width * s, h = work.height * s;
    const mx = Math.max(0, (w - r.width) / 2 + 20), my = Math.max(0, (h - r.height) / 2 + 20);
    panX = Math.max(-mx, Math.min(mx, panX)); panY = Math.max(-my, Math.min(my, panY));
  }
  let rafD = 0;
  function draw() { if (!rafD) rafD = requestAnimationFrame(() => { rafD = 0; drawNow(); }); }
  function drawNow() {
    const r = stage.getBoundingClientRect(); dpr = window.devicePixelRatio || 1;
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const showAnim = !!animUrl && !dirty && !preview;
    if (!work) { animEl.hidden = true; return; }
    clampPan();
    const v = viewRect();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = v.s < 2; ctx.imageSmoothingQuality = 'high';
    if (showAnim) {
      animEl.hidden = false;
      Object.assign(animEl.style, { left: v.x + 'px', top: v.y + 'px', width: v.w + 'px', height: v.h + 'px' });
    } else {
      animEl.hidden = true;
      ctx.drawImage(preview || work, v.x, v.y, v.w, v.h);
    }
    if (shape) { ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.s, v.s); renderShape(ctx, shape); ctx.restore(); }
    drawPersp(v); drawCompare(v);
    if (sel && sel.w > 0 && sel.h > 0) {
      const x = v.x + sel.x * v.s, y = v.y + sel.y * v.s, w = sel.w * v.s, h = sel.h * v.s;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.rect(x, y, w, h); ctx.fill('evenodd');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.setLineDash([6, 4]); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.strokeStyle = '#f08a24'; ctx.lineDashOffset = 5; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.setLineDash([]);
      if (cropMode) {
        ctx.fillStyle = '#f08a24';
        for (const [hx, hy] of handles(x, y, w, h)) ctx.fillRect(hx - 5, hy - 5, 10, 10);
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath();
        for (let k = 1; k < 3; k++) { ctx.moveTo(x + (w * k) / 3, y); ctx.lineTo(x + (w * k) / 3, y + h); ctx.moveTo(x, y + (h * k) / 3); ctx.lineTo(x + w, y + (h * k) / 3); }
        ctx.stroke();
      }
    }
  }
  const handles = (x, y, w, h) => [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]];
  new ResizeObserver(() => draw()).observe(stage);

  /* ====================== pasek stanu ====================== */
  function renderStatus() {
    const it = cur(), s = $('#status');
    if (!it) { s.innerHTML = `<span>${esc(T('Brak otwartego zdjęcia'))}</span>`; return; }
    const parts = [`<b title="${esc(it.path || it.name)}">${esc(it.name)}${dirty ? ' •' : ''}</b>`];
    if (work) parts.push(`${num(work.width)} × ${num(work.height)} px`);
    if (it.size) parts.push(C.fmtSize(it.size));
    if (work) parts.push(`<button type="button" id="zp" title="${esc(T('Dopasuj do okna'))}">${Math.round(scale() * 100)}%</button>`);
    if (sel && sel.w && sel.h) parts.push(`${esc(T('Zaznaczenie'))}: ${num(sel.w)} × ${num(sel.h)}`);
    if (list.length > 1) parts.push(`${idx + 1} / ${list.length}${allList ? ' · ' + esc(T('filtr')) : ''}`);
    const mk = markOf(it);
    parts.push(`<span class="stars" title="${esc(T('Ocena (Alt+1…5)'))}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-r="${n}"${n <= mk.r ? ' class="on"' : ''}>★</button>`).join('')}</span><button type="button" class="lbl l-${mk.l || 'none'}" id="lbl" title="${esc(T('Etykieta (Alt+6…9)'))}"></button>`);
    s.innerHTML = parts.map((p) => `<span>${p}</span>`).join('');
    if ($('#zp')) $('#zp').onclick = () => setZoom(0);
    s.querySelectorAll('.stars [data-r]').forEach((b) => { b.onclick = () => setMark(it, { r: mk.r === +b.dataset.r ? 0 : +b.dataset.r }); });
    $('#lbl').onclick = () => { const L = ['', 'red', 'yellow', 'green', 'blue', 'purple']; setMark(it, { l: L[(L.indexOf(mk.l || '') + 1) % L.length] }); };
  }
  /* Przyciski, które nie mieszczą się na pasku, przechodzą do menu „Więcej” (inaczej chowały się pod gwiazdką i zębatką) */
  const FIT = ['bOne', 'bFull', 'bInfo', 'bRedo', 'bFit', 'bZout', 'bZin', 'bFlip', 'bRotL', 'bResize', 'bShow', 'bFolder', 'bSaveAs', 'bBatch', 'bDraw', 'bPrev', 'bNext', 'bTools'];
  function fitTools() {
    const n = $('#tools'); n.querySelectorAll('.nofit').forEach((b) => b.classList.remove('nofit'));
    for (const id of FIT) { if (n.scrollWidth <= n.clientWidth + 1) break; const b = $('#' + id); if (b) b.classList.add('nofit'); }
  }
  new ResizeObserver(fitTools).observe($('#tools'));
  function updateButtons() {
    const has = !!work, many = list.length > 1;
    const dis = { bSave: !has, bSaveAs: !has, bPrev: !many, bNext: !many, bZout: !has, bZin: !has, bFit: !has, bOne: !has, bRotL: !has, bRotR: !has, bFlip: !has, bCrop: !has, bResize: !has, bAdjust: !has, bFx: !has, bDraw: !has, bUndo: !hist.length, bRedo: !redo.length, bShow: !has, bFull: !has, bInfo: !has };
    for (const k in dis) { const b = $('#' + k); if (b) b.disabled = dis[k]; }
    $('#bCrop').classList.toggle('on', cropMode); $('#bDraw').classList.toggle('on', drawMode);
    fitTools();
  }

  /* ====================== powiększenie i przesuwanie ====================== */
  function setZoom(z, cx, cy) {
    if (!work) return;
    const old = scale();
    z = z ? Math.max(0.02, Math.min(32, z)) : 0;
    const nw = z || fitScale();
    if (cx != null && z) {
      const r = stage.getBoundingClientRect(), ox = cx - r.width / 2 - panX, oy = cy - r.height / 2 - panY;
      panX -= ox * (nw / old - 1); panY -= oy * (nw / old - 1);
    }
    if (!z) { panX = 0; panY = 0; }
    zoom = z; draw(); renderStatus();
  }
  const STEPS = [0.05, 0.1, 0.15, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32];
  function zoomStep(dir, cx, cy) {
    const s = scale();
    const n = dir > 0 ? STEPS.find((x) => x > s * 1.01) || 32 : STEPS.slice().reverse().find((x) => x < s * 0.99) || 0.02;
    setZoom(n, cx, cy);
  }
  stage.addEventListener('wheel', (e) => {
    if (!work) return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    if (e.ctrlKey || !e.shiftKey) {
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
      setZoom(scale() * k, e.clientX - r.left, e.clientY - r.top);
    } else { panX -= e.deltaY; draw(); }
  }, { passive: false });

  /* myszka i dotyk: przesuwanie, zaznaczanie, szczypanie, przesunięcie palcem do następnego zdjęcia */
  const ptrs = new Map(); let drag = null;
  function imgPt(cx, cy) { const v = viewRect(); return { x: (cx - v.x) / v.s, y: (cy - v.y) / v.s }; }
  function hitHandle(px, py) {
    if (!sel) return -1;
    const v = viewRect(), x = v.x + sel.x * v.s, y = v.y + sel.y * v.s, w = sel.w * v.s, h = sel.h * v.s;
    const hs = handles(x, y, w, h);
    for (let i = 0; i < hs.length; i++) if (Math.abs(px - hs[i][0]) < 12 && Math.abs(py - hs[i][1]) < 12) return i;
    if (px > x && px < x + w && py > y && py < y + h) return 8;
    return -1;
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!work || e.target.closest('#cropbar,#drawbar,#empty')) return;
    stage.setPointerCapture(e.pointerId);
    const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    ptrs.set(e.pointerId, { x: px, y: py });
    if (ptrs.size === 2) { const [a, b] = Array.from(ptrs.values()); drag = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y), s: scale(), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; return; }
    if (persp) { const h = perspHit(px, py); drag = h >= 0 ? { persp: h } : null; return; }
    if (compare) { const v = viewRect(); cmpX = Math.max(0, Math.min(1, (px - v.x) / v.w)); drag = { cmp: true }; draw(); return; }
    if (grayPick) { const p = imgPt(px, py); if (p.x >= 0 && p.y >= 0 && p.x < work.width && p.y < work.height) { const d = work.getContext('2d', { willReadFrequently: true }).getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data; const f = grayPick; grayPick = null; f([d[0], d[1], d[2]]); } return; }
    if (picker) { pickAt(px, py, true); return; }
    if (stamp && e.button === 0) { const p = imgPt(px, py); const c = toCanvas(work); drawStamp(c.getContext('2d'), stamp, p.x, p.y, work.width); commit(c, true); return; }
    if (drawMode && e.button === 0) {
      const p = imgPt(px, py), t = store.get('dTool', 'pen');
      shape = { t, c: store.get('dColor', '#ff3b30'), w: store.get('dWidth', 4) / scale(), pts: [p, p] };
      drag = { draw: true }; draw(); return;
    }
    const select = cropMode || e.button === 0 && e.shiftKey;
    if (select) {
      const h = cropMode ? hitHandle(px, py) : -1;
      const p = imgPt(px, py);
      drag = { sel: true, h, p0: p, s0: sel ? Object.assign({}, sel) : null };
      if (h < 0) { sel = { x: clampX(p.x), y: clampY(p.y), w: 0, h: 0 }; drag.p0 = { x: sel.x, y: sel.y }; }
    } else {
      drag = { pan: true, x: px, y: py, px: panX, py: panY, t: Date.now(), moved: false };
    }
  });
  const clampX = (x) => Math.max(0, Math.min(work.width, Math.round(x)));
  const clampY = (y) => Math.max(0, Math.min(work.height, Math.round(y)));
  stage.addEventListener('pointermove', (e) => {
    if (!work) return;
    const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: px, y: py });
    if (picker && !drag) { pickAt(px, py, false); stage.style.cursor = 'crosshair'; return; }
    if (drag && drag.cmp) { const v = viewRect(); cmpX = Math.max(0, Math.min(1, (px - v.x) / v.w)); draw(); return; }
    if (!drag && compare) { stage.style.cursor = 'ew-resize'; return; }
    if (!drag && persp) { stage.style.cursor = perspHit(px, py) >= 0 ? 'move' : ''; return; }
    if (drag && drag.persp != null) { const p = imgPt(px, py); persp[drag.persp] = { x: Math.max(0, Math.min(work.width, p.x)), y: Math.max(0, Math.min(work.height, p.y)) }; draw(); return; }
    if (!drag && drawMode) { stage.style.cursor = 'crosshair'; return; }
    if (!drag) { if (cropMode) { const h = hitHandle(px, py); stage.style.cursor = h < 0 ? 'crosshair' : h === 8 ? 'move' : ['nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize'][h]; } else stage.style.cursor = zoom && scale() > fitScale() ? 'grab' : ''; return; }
    if (drag.draw && shape) {
      const p = imgPt(px, py);
      if (shape.t === 'pen' || shape.t === 'marker' || shape.t === 'erase' || shape.t === 'heal') shape.pts.push(p); else shape.pts[1] = p;
      if (e.shiftKey && (shape.t === 'rect' || shape.t === 'ellipse')) { const a = shape.pts[0], d = Math.max(Math.abs(p.x - a.x), Math.abs(p.y - a.y)); shape.pts[1] = { x: a.x + Math.sign(p.x - a.x) * d, y: a.y + Math.sign(p.y - a.y) * d }; }
      draw(); return;
    }
    if (drag.pinch && ptrs.size === 2) {
      const [a, b] = Array.from(ptrs.values()); const d = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(drag.s * d / drag.d, drag.mx, drag.my); return;
    }
    if (drag.pan) {
      if (Math.abs(px - drag.x) + Math.abs(py - drag.y) > 4) drag.moved = true;
      panX = drag.px + (px - drag.x); panY = drag.py + (py - drag.y);
      if (zoom && scale() > fitScale()) { stage.style.cursor = 'grabbing'; draw(); }
      else { drag.swipe = px - drag.x; }
      return;
    }
    if (drag.sel) {
      const p = imgPt(px, py);
      if (drag.h < 0) {
        const x0 = drag.p0.x, y0 = drag.p0.y, x1 = clampX(p.x), y1 = clampY(p.y);
        sel = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
        if (ratio && sel.w && sel.h) fixRatio(x1 < x0, y1 < y0, x0, y0);
      } else {
        const s = Object.assign({}, drag.s0), dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
        if (drag.h === 8) { s.x = Math.max(0, Math.min(work.width - s.w, Math.round(s.x + dx))); s.y = Math.max(0, Math.min(work.height - s.h, Math.round(s.y + dy))); }
        else {
          let x0 = s.x, y0 = s.y, x1 = s.x + s.w, y1 = s.y + s.h;
          if ([0, 6, 7].includes(drag.h)) x0 = clampX(x0 + dx);
          if ([2, 3, 4].includes(drag.h)) x1 = clampX(x1 + dx);
          if ([0, 1, 2].includes(drag.h)) y0 = clampY(y0 + dy);
          if ([4, 5, 6].includes(drag.h)) y1 = clampY(y1 + dy);
          s.x = Math.min(x0, x1); s.y = Math.min(y0, y1); s.w = Math.abs(x1 - x0); s.h = Math.abs(y1 - y0);
          if (ratio && [0, 2, 4, 6].includes(drag.h)) { const k = ratio; s.h = Math.min(s.h, Math.round(s.w / k)); s.w = Math.round(s.h * k); if ([0, 6].includes(drag.h)) s.x = x1 - s.w; if ([0, 2].includes(drag.h)) s.y = y1 - s.h; }
        }
        sel = s;
      }
      draw(); renderStatus(); renderCropBar();
    }
  });
  let ratio = 0; // proporcje kadru (0 = dowolne)
  function fixRatio(left, up, x0, y0) {
    let w = sel.w, h = sel.h;
    if (w / h > ratio) w = Math.round(h * ratio); else h = Math.round(w / ratio);
    sel = { x: left ? x0 - w : x0, y: up ? y0 - h : y0, w, h };
    sel.x = Math.max(0, sel.x); sel.y = Math.max(0, sel.y);
  }
  function endPtr(e) {
    ptrs.delete(e.pointerId);
    if (!drag) return;
    if (drag.persp != null || drag.cmp) { drag = null; return; }
    if (drag.pinch) { if (ptrs.size === 0) drag = null; return; }
    if (drag.draw) { drag = null; finishShape(); return; }
    if (drag.pan) {
      const sw = drag.swipe || 0;
      if (!(zoom && scale() > fitScale()) && Math.abs(sw) > 70 && Date.now() - drag.t < 700 && list.length > 1) show(idx + (sw < 0 ? 1 : -1));
      else if (!drag.moved && e.pointerType !== 'mouse' && e.detail === 2) setZoom(zoom ? 0 : 1);
      if (!(zoom && scale() > fitScale())) { panX = 0; panY = 0; draw(); }
    }
    if (drag.sel && sel && (sel.w < 2 || sel.h < 2)) { sel = null; draw(); renderStatus(); renderCropBar(); }
    drag = null; stage.style.cursor = '';
  }
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);
  stage.addEventListener('dblclick', (e) => { if (!work || cropMode) return; if (e.target.closest('#empty')) return; toggleFull(); });

  /* ====================== historia zmian ====================== */
  function snapshot() {
    hist.push(work); if (hist.length > 20) hist.shift();
    redo = [];
  }
  function commit(next, keepSel) {
    snapshot(); work = next; dirty = work !== clean;
    if (!keepSel) sel = null;
    if (zoom === 0) { panX = panY = 0; }
    draw(); renderStatus(); updateButtons(); renderCropBar();
  }
  function undo() { if (!hist.length) return; redo.push(work); work = hist.pop(); dirty = work !== clean; sel = null; draw(); renderStatus(); updateButtons(); }
  function redoIt() { if (!redo.length) return; hist.push(work); work = redo.pop(); dirty = work !== clean; sel = null; draw(); renderStatus(); updateButtons(); }
  function blank(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ====================== edycja ====================== */
  function rotate(deg) {
    if (!work) return;
    const r = ((deg % 360) + 360) % 360, sw = r === 90 || r === 270;
    const c = blank(sw ? work.height : work.width, sw ? work.width : work.height), x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2); x.rotate((r * Math.PI) / 180); x.drawImage(work, -work.width / 2, -work.height / 2);
    commit(c);
  }
  function flip(h) {
    if (!work) return;
    const c = blank(work.width, work.height), x = c.getContext('2d');
    if (h) { x.translate(c.width, 0); x.scale(-1, 1); } else { x.translate(0, c.height); x.scale(1, -1); }
    x.drawImage(work, 0, 0); commit(c);
  }
  function rotateAny(deg, bg) {
    const a = (deg * Math.PI) / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    const w = Math.round(work.width * cs + work.height * sn), h = Math.round(work.width * sn + work.height * cs);
    const c = blank(w, h), x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.translate(w / 2, h / 2); x.rotate(a); x.imageSmoothingQuality = 'high'; x.drawImage(work, -work.width / 2, -work.height / 2);
    commit(c);
  }
  function cropTo(s) {
    if (!work || !s || s.w < 1 || s.h < 1) return;
    const c = blank(s.w, s.h); c.getContext('2d').drawImage(work, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
    commit(c); setCrop(false); zoom = 0; draw(); renderStatus();
  }
  /* Zmiana rozmiaru z dobrą jakością: pomniejszanie po połowie, potem ostatni krok */
  function resample(src, w, h) {
    let s = src;
    while (s.width / 2 >= w && s.height / 2 >= h) {
      const c = blank(Math.round(s.width / 2), Math.round(s.height / 2)), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); s = c;
    }
    const c = blank(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h);
    return c;
  }
  /* Filtr na pikselach: w zaznaczeniu, a bez zaznaczenia na całym zdjęciu */
  function pixels(fn, src, region) {
    const c = toCanvas(src || work), x = c.getContext('2d', { willReadFrequently: true });
    const r = region || { x: 0, y: 0, w: c.width, h: c.height };
    const d = x.getImageData(r.x, r.y, r.w, r.h); fn(d); x.putImageData(d, r.x, r.y);
    return c;
  }
  async function effect(fn, needsSel) {
    if (!work) return;
    if (needsSel && !(sel && sel.w && sel.h)) { toast(T('Najpierw zaznacz obszar na zdjęciu (przeciągnij z klawiszem Shift albo użyj kadrowania).'), 4200); return; }
    busy(true); await nextFrame();
    try { commit(pixels(fn, work, sel && sel.w && sel.h ? sel : null), true); } finally { busy(false); }
  }
  function blur(px) {
    const c = blank(work.width, work.height), x = c.getContext('2d');
    if (sel && sel.w && sel.h) { x.drawImage(work, 0, 0); x.save(); x.beginPath(); x.rect(sel.x, sel.y, sel.w, sel.h); x.clip(); }
    x.filter = `blur(${px}px)`; x.drawImage(work, 0, 0); x.filter = 'none';
    if (sel && sel.w && sel.h) x.restore();
    commit(c, true);
  }
  const FX = [
    ['gray', 'Odcienie szarości', () => effect(C.gray)],
    ['sepia', 'Sepia', () => effect(C.sepia)],
    ['invert', 'Negatyw', () => effect(C.invert)],
    ['auto', 'Automatyczna korekta kolorów', () => effect(C.autoLevels)],
    ['sharpen', 'Wyostrz', () => effect((d) => C.convolve(d, C.KERNEL.sharpen))],
    ['blur', 'Rozmyj', () => blur(2)],
    ['emboss', 'Płaskorzeźba', () => effect((d) => C.convolve(d, C.KERNEL.emboss, 1, 0))],
    ['edges', 'Krawędzie', () => effect((d) => C.convolve(d, C.KERNEL.edges))],
    ['noise', 'Szum', () => effect((d) => C.noise(d.data, 40))],
    ['vignette', 'Winieta', () => effect((d) => C.vignette(d.data, d.width, d.height))],
    ['pixel', 'Pikselizacja (zamazanie twarzy, tablic)', () => effect((d) => C.pixelate(d, Math.max(6, Math.round(Math.max(d.width, d.height) / 24))))],
    ['redeye', 'Usuń czerwone oczy (w zaznaczeniu)', () => effect(C.redEye, true)],
    ['-'],
    ['r180', 'Obróć o 180°', () => rotate(180)],
    ['flipv', 'Odbij w pionie', () => flip(false)],
    ['angle', 'Obróć o dowolny kąt…', () => angleDlg()],
    ['text', 'Dodaj tekst…', () => textDlg()],
    ['frame', 'Dodaj ramkę…', () => frameDlg()],
  ];

  /* ====================== menu ====================== */
  function openMenu(anchor, items) {
    const m = $('#menu');
    m.innerHTML = items.filter(Boolean).map((it, i) => it[0] === '-' ? '<i class="ms"></i>' : `<button type="button" data-i="${i}"${it[3] ? ' disabled' : ''}>${it[2] || ''}<span>${esc(it[1])}</span>${it[4] ? `<kbd>${esc(it[4])}</kbd>` : ''}</button>`).join('');
    m.hidden = false; m.scrollTop = 0;
    const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
    m.style.left = Math.max(6, Math.min(window.innerWidth - mw - 6, r.left)) + 'px';
    m.style.top = Math.max(6, Math.min(window.innerHeight - mh - 6, r.bottom + 4)) + 'px';
    const fl = items.filter(Boolean);
    m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(); const it = fl[+b.dataset.i]; if (it && it[5]) it[5](); };
    setTimeout(() => document.addEventListener('mousedown', outMenu, true), 0);
  }
  function outMenu(e) { if (!$('#menu').contains(e.target)) closeMenu(); }
  function closeMenu() { $('#menu').hidden = true; document.removeEventListener('mousedown', outMenu, true); }
  function fxMenu() {
    const keys = { gray: 'Ctrl+G', sharpen: 'Shift+S', auto: 'Shift+U' };
    openMenu($('#bFx'), FX.map((f) => f[0] === '-' ? ['-'] : [f[0], T(f[1]), '', false, keys[f[0]] || '', f[2]]));
  }
  function moreMenu() {
    const it = cur(), has = !!work;
    const out = OPT.map((id) => $('#' + id)).filter((b) => b && !b.offsetWidth && (narrow() || b.classList.contains('nofit'))), extra = out.length ? out.map((b) => [b.id, b.title, b.innerHTML, b.disabled, '', () => b.click()]).concat([['-']]) : [];
    openMenu($('#bMore'), extra.concat([
      ['copy', T('Kopiuj do schowka'), ICO.copy, !has, 'Ctrl+C', copyImg],
      ['paste', T('Wklej ze schowka'), ICO.paste, false, 'Ctrl+V', pasteImg],
      ['print', T('Drukuj'), ICO.print, !has, 'Ctrl+P', printImg],
      android ? ['share', T('Udostępnij'), ICO.share, !has, '', shareImg] : null,
      desktop || android ? ['wall', T('Ustaw jako tapetę'), ICO.wall, !has, '', wallpaper] : null,
      ['-'],
      desktop ? ['rename', T('Zmień nazwę pliku'), ICO.rename, !(it && it.path), 'F2', renameFile] : null,
      desktop ? ['loc', T('Pokaż w folderze'), ICO.loc, !(it && it.path), '', () => D.showFile(it.path)] : null,
      desktop ? ['del', T('Usuń plik (do Kosza)'), ICO.trash, !(it && it.path), 'Del', deleteFile] : null,
      ['-'],
      ['thumbs', thumbsOn ? T('Ukryj miniatury') : T('Pokaż miniatury'), ICO.thumbs, false, 'T', () => { thumbsOn = !thumbsOn; store.set('thumbs', thumbsOn); renderStrip(); }],
      ['how', T('Jak to działa'), ICO.about, false, '', guide],
      ['keys', T('Skróty klawiszowe'), ICO.about, false, 'F1', keysDlg],
      ['about', T('O programie'), ICO.info, false, '', about],
    ]));
  }

  /* ====================== instrukcja „Jak to działa” (wspólna: pakersoft.com/pomoc) ====================== */
  function guide() {
    const title = T('Jak to działa');
    if (!navigator.onLine) { toast(T('Do obejrzenia instrukcji potrzebny jest internet.')); return; }
    openDialog(title, `<iframe title="${esc(title)}" src="https://pakersoft.com/pomoc/?app=photo&amp;embed=1&amp;lang=${LANG}&amp;theme=${document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'}"></iframe>`, 'guide');
    $('#dlg .x').focus();
  }

  /* ====================== rysowanie i opisy ====================== */
  function renderShape(x, sh) {
    const [a, b] = [sh.pts[0], sh.pts[sh.pts.length - 1]];
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = sh.c; x.lineWidth = sh.w;
    if (sh.t === 'heal') { x.globalAlpha = 0.4; x.strokeStyle = '#30a46c'; x.lineWidth = sh.w * 1.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(sh.pts[0].x, sh.pts[0].y); for (const p of sh.pts) x.lineTo(p.x, p.y); x.stroke(); }
    else if (sh.t === 'erase') { x.globalAlpha = 0.45; x.strokeStyle = '#ff2d55'; x.lineWidth = sh.w * 3; x.beginPath(); x.moveTo(sh.pts[0].x, sh.pts[0].y); for (const p of sh.pts) x.lineTo(p.x, p.y); x.stroke(); }
    else if (sh.t === 'level') { x.setLineDash([sh.w * 3, sh.w * 2]); x.strokeStyle = '#f08a24'; x.lineWidth = Math.max(1, sh.w / 2); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
    else if (sh.t === 'pen' || sh.t === 'marker') {
      if (sh.t === 'marker') { x.globalAlpha = 0.38; x.lineWidth = sh.w * 4; x.lineCap = 'square'; x.globalCompositeOperation = 'multiply'; }
      x.beginPath(); x.moveTo(sh.pts[0].x, sh.pts[0].y); for (const p of sh.pts) x.lineTo(p.x, p.y); x.stroke();
    } else if (sh.t === 'line' || sh.t === 'arrow') {
      x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke();
      if (sh.t === 'arrow') {
        const ang = Math.atan2(b.y - a.y, b.x - a.x), L = Math.max(sh.w * 5, 12);
        x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - L * Math.cos(ang - 0.45), b.y - L * Math.sin(ang - 0.45)); x.lineTo(b.x - L * Math.cos(ang + 0.45), b.y - L * Math.sin(ang + 0.45)); x.closePath(); x.fill();
      }
    } else if (sh.t === 'rect') { x.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); }
    else if (sh.t === 'ellipse') { x.beginPath(); x.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2 || 0.5, Math.abs(b.y - a.y) / 2 || 0.5, 0, 0, Math.PI * 2); x.stroke(); }
    else if (sh.t === 'text' && sh.txt) {
      x.font = `600 ${sh.size}px "Segoe UI", system-ui, sans-serif`; x.textBaseline = 'top';
      x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = sh.size / 8;
      sh.txt.split('\n').forEach((ln, i) => x.fillText(ln, a.x, a.y + i * sh.size * 1.2));
    }
    x.restore();
  }
  function finishShape() {
    const sh = shape; if (!sh || !work) return;
    if (sh.t === 'text') { shape = null; draw(); return textAt(sh); }
    if (sh.t === 'erase') { shape = null; return eraseStroke(sh); }
    if (sh.t === 'heal') { shape = null; return eraseStroke(Object.assign({}, sh, { w: sh.w / 2 })); }
    if (sh.t === 'level') { shape = null; draw(); const a = sh.pts[0], b = sh.pts[1]; if (Math.hypot(b.x - a.x, b.y - a.y) < 10) return; let ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180; if (Math.abs(ang) > 45) ang = ang > 0 ? ang - 90 : ang + 90; return straighten(-ang); }
    const moved = sh.pts.some((p) => Math.abs(p.x - sh.pts[0].x) + Math.abs(p.y - sh.pts[0].y) > 1);
    if (!moved && sh.t !== 'pen' && sh.t !== 'marker' && sh.t !== 'erase' && sh.t !== 'heal') { shape = null; draw(); return; }
    const c = toCanvas(work); renderShape(c.getContext('2d'), sh); shape = null; commit(c, true);
  }
  function textAt(sh) {
    const b = openDialog(T('Tekst'), `<label class="fld">${esc(T('Tekst'))}<input type="text" id="dt"></label>
      <label class="fld">${esc(T('Rozmiar'))}<input type="number" id="ds" min="6" max="2000" value="${store.get('dSize', Math.max(14, Math.round(Math.min(work.width, work.height) / 25)))}"></label>
      <div class="row end"><button type="button" class="btn" id="dok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="dno">${esc(T('Anuluj'))}</button></div>`);
    const go = () => { const txt = $('#dt').value.trim(), size = +$('#ds').value || 24; closeDialog(); if (!txt) return; store.set('dSize', size); const c = toCanvas(work); renderShape(c.getContext('2d'), Object.assign({}, sh, { txt, size })); commit(c, true); };
    $('#dok').onclick = go; $('#dno').onclick = closeDialog; b.querySelector('#dt').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    b.querySelector('#dt').focus();
  }
  function setDraw(on) {
    drawMode = !!on && !!work; shape = null;
    if (drawMode && cropMode) setCrop(false);
    renderDrawBar(); updateButtons(); draw();
  }
  function renderDrawBar() {
    const b = $('#drawbar');
    if (!drawMode) { b.hidden = true; return; }
    b.hidden = false;
    const tools = [['heal', 'Pędzel naprawczy (pryszcze, plamy)'], ['erase', 'Gumka do obiektów'], ['level', 'Prostuj: przeciągnij wzdłuż horyzontu'], ['pen', 'Pędzel'], ['marker', 'Zakreślacz'], ['line', 'Linia'], ['arrow', 'Strzałka'], ['rect', 'Prostokąt'], ['ellipse', 'Elipsa'], ['text', 'Tekst']];
    const t = store.get('dTool', 'pen');
    b.innerHTML = `${tools.map((x) => `<button type="button" class="ic${x[0] === t ? ' on' : ''}" data-t="${x[0]}" title="${esc(T(x[1]))}">${ICO[x[0]]}</button>`).join('')}
      <input type="color" id="dc" value="${store.get('dColor', '#ff3b30')}" title="${esc(T('Kolor'))}">
      <select id="dw" title="${esc(T('Grubość'))}">${[2, 4, 6, 10, 16, 24].map((w) => `<option value="${w}"${w === store.get('dWidth', 4) ? ' selected' : ''}>${w} px</option>`).join('')}</select>
      <button type="button" class="btn" id="dDone">${esc(T('Gotowe'))}</button>`;
    b.querySelectorAll('[data-t]').forEach((x) => { x.onclick = () => { store.set('dTool', x.dataset.t); renderDrawBar(); }; });
    $('#dc').oninput = () => store.set('dColor', $('#dc').value);
    $('#dw').onchange = () => store.set('dWidth', +$('#dw').value);
    $('#dDone').onclick = () => setDraw(false);
  }

  /* ====================== kadrowanie ====================== */
  function setCrop(on) {
    cropMode = !!on && !!work;
    if (cropMode && drawMode) { drawMode = false; shape = null; renderDrawBar(); }
    if (cropMode && !sel && work) { const m = Math.round(Math.min(work.width, work.height) * 0.08); sel = { x: m, y: m, w: work.width - 2 * m, h: work.height - 2 * m }; }
    if (!cropMode) ratio = 0;
    renderCropBar(); updateButtons(); draw(); renderStatus();
  }
  function renderCropBar() {
    const b = $('#cropbar');
    if (!cropMode) { b.hidden = true; return; }
    b.hidden = false;
    const R = [[0, T('Dowolnie')], [1, '1:1 · Instagram'], [4 / 5, '4:5 · Instagram'], [1.91, '1.91:1 · Facebook'], [16 / 9, '16:9 · YouTube'], [9 / 16, '9:16 · Stories, TikTok'], [4 / 3, '4:3'], [3 / 2, '3:2'], [5 / 4, '5:4'], [21 / 9, '21:9'], [3 / 4, '3:4'], [2 / 3, '2:3'], [35 / 45, '35×45 · ' + T('zdjęcie do dowodu')]];
    b.innerHTML = `<select id="cr">${R.map((x) => `<option value="${x[0]}"${Math.abs(x[0] - ratio) < 1e-6 ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select>
      <span class="cs">${sel ? `${num(sel.w)} × ${num(sel.h)}` : ''}</span>
      <button type="button" class="btn" id="crOk">${esc(T('Kadruj'))}</button><button type="button" class="btn off" id="crNo">${esc(T('Anuluj'))}</button>`;
    $('#cr').onchange = (e) => {
      ratio = +e.target.value;
      if (ratio && sel) { const cx = sel.x + sel.w / 2, cy = sel.y + sel.h / 2; let w = sel.w, h = sel.h; if (w / h > ratio) w = Math.round(h * ratio); else h = Math.round(w / ratio); sel = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h }; }
      draw(); renderStatus(); renderCropBar();
    };
    $('#crOk').onclick = () => cropTo(sel);
    $('#crNo').onclick = () => { sel = null; setCrop(false); };
  }

  /* ====================== okna dialogowe edycji ====================== */
  function resizeDlg() {
    if (!work) return;
    const w0 = work.width, h0 = work.height;
    const b = openDialog(T('Zmień rozmiar'), `
      <div class="seg" id="rm"><button type="button" data-m="px" class="on">${esc(T('Piksele'))}</button><button type="button" data-m="pct">${esc(T('Procent'))}</button></div>
      <div class="grid2" id="rpx"><label>${esc(T('Szerokość'))}<input type="number" id="rw" min="1" value="${w0}"></label><label>${esc(T('Wysokość'))}<input type="number" id="rh" min="1" value="${h0}"></label></div>
      <div class="grid2" id="rpc" hidden><label>${esc(T('Procent'))}<input type="number" id="rp" min="1" max="1000" value="50"></label><span></span></div>
      <label class="chk"><input type="checkbox" id="rk" checked> ${esc(T('Zachowaj proporcje'))}</label>
      <div class="presets">${[640, 800, 1024, 1280, 1920, 2560, 3840].map((p) => `<button type="button" class="chip" data-p="${p}">${p} px</button>`).join('')}</div>
      <p class="hint" id="rinfo"></p>
      <div class="row end"><button type="button" class="btn" id="rok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="rno">${esc(T('Anuluj'))}</button></div>`);
    let mode = 'px';
    const out = () => C.fit(w0, h0, mode === 'pct' ? { mode, pct: +$('#rp').value || 100 } : { mode, w: +$('#rw').value, h: +$('#rh').value, keep: false });
    const info = () => { const o = out(); $('#rinfo').textContent = `${num(w0)} × ${num(h0)} → ${num(o.w)} × ${num(o.h)} px`; };
    b.querySelector('#rm').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; mode = x.dataset.m; b.querySelectorAll('#rm button').forEach((y) => y.classList.toggle('on', y === x)); $('#rpx').hidden = mode !== 'px'; $('#rpc').hidden = mode !== 'pct'; info(); };
    $('#rw').oninput = () => { if ($('#rk').checked) $('#rh').value = Math.max(1, Math.round((+$('#rw').value * h0) / w0)); info(); };
    $('#rh').oninput = () => { if ($('#rk').checked) $('#rw').value = Math.max(1, Math.round((+$('#rh').value * w0) / h0)); info(); };
    $('#rp').oninput = info;
    b.querySelectorAll('[data-p]').forEach((x) => { x.onclick = () => { const p = +x.dataset.p, o = C.fit(w0, h0, { mode: 'max', max: p }); const k = p / Math.max(w0, h0); const o2 = k > 1 ? { w: Math.round(w0 * k), h: Math.round(h0 * k) } : o; $('#rw').value = o2.w; $('#rh').value = o2.h; info(); }; });
    $('#rno').onclick = closeDialog;
    $('#rok').onclick = async () => { const o = out(); closeDialog(); busy(true); await nextFrame(); try { commit(resample(work, o.w, o.h)); zoom = 0; draw(); } finally { busy(false); } };
    info(); $('#rw').select();
  }
  function adjustDlg() {
    if (!work) return;
    const base = thumbCanvas(work, 1600), baseData = base.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, base.width, base.height);
    preview = toCanvas(base);
    const S = [['brightness', 'Jasność', -100, 100, 0, 1], ['contrast', 'Kontrast', -100, 100, 0, 1], ['saturation', 'Nasycenie', -100, 100, 0, 1], ['gamma', 'Gamma', 0.2, 3, 1, 0.01], ['hue', 'Odcień', -180, 180, 0, 1]];
    const b = openDialog(T('Kolory i jasność'), `${S.map((s) => `<label class="sl"><span>${esc(T(s[1]))}</span><input type="range" id="a_${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[5]}" value="${s[4]}"><output id="o_${s[0]}">${s[4]}</output></label>`).join('')}
      <div class="row"><button type="button" class="btn off" id="aauto">${esc(T('Automatycznie'))}</button><button type="button" class="btn off" id="areset">${esc(T('Wyzeruj'))}</button></div>
      <div class="row end"><button type="button" class="btn" id="aok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="ano">${esc(T('Anuluj'))}</button></div>`, 'side');
    let auto = false;
    const vals = () => { const o = {}; S.forEach((s) => { o[s[0]] = +$('#a_' + s[0]).value; $('#o_' + s[0]).textContent = s[0] === 'gamma' ? (+o[s[0]]).toFixed(2) : o[s[0]]; }); return o; };
    let raf = 0;
    const upd = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const o = vals(); const d = new ImageData(new Uint8ClampedArray(baseData.data), baseData.width, baseData.height); if (auto) C.autoLevels(d.data); C.adjust(d.data, o); preview.getContext('2d').putImageData(d, 0, 0); draw(); }); };
    b.querySelectorAll('input[type=range]').forEach((x) => { x.oninput = upd; x.ondblclick = () => { x.value = S.find((s) => 'a_' + s[0] === x.id)[4]; upd(); }; });
    $('#aauto').onclick = () => { auto = !auto; $('#aauto').classList.toggle('off', !auto); upd(); };
    $('#areset').onclick = () => { S.forEach((s) => { $('#a_' + s[0]).value = s[4]; }); auto = false; $('#aauto').classList.add('off'); upd(); };
    dlgClose = () => { preview = null; draw(); };
    $('#ano').onclick = closeDialog;
    $('#aok').onclick = async () => {
      const o = vals(), a = auto; closeDialog(); busy(true); await nextFrame();
      try { commit(pixels((d) => { if (a) C.autoLevels(d.data); C.adjust(d.data, o); }, work, sel && sel.w && sel.h ? sel : null), true); } finally { busy(false); }
    };
    upd();
  }
  function angleDlg() {
    const b = openDialog(T('Obróć o dowolny kąt'), `<label class="sl"><span>${esc(T('Kąt'))}</span><input type="range" id="ag" min="-45" max="45" step="0.5" value="0"><input type="number" id="agn" min="-360" max="360" step="0.5" value="0" class="n"></label>
      <label class="fld">${esc(T('Tło'))}<select id="abg"><option value="">${esc(T('Przezroczyste'))}</option><option value="#ffffff">${esc(T('Białe'))}</option><option value="#000000">${esc(T('Czarne'))}</option></select></label>
      <div class="row end"><button type="button" class="btn" id="aok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="ano">${esc(T('Anuluj'))}</button></div>`);
    const base = thumbCanvas(work, 1400);
    const pv = () => { const a = (+$('#agn').value * Math.PI) / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); const w = Math.round(base.width * cs + base.height * sn), h = Math.round(base.width * sn + base.height * cs); const c = blank(w, h), x = c.getContext('2d'); const bg = $('#abg').value; if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.translate(w / 2, h / 2); x.rotate(a); x.drawImage(base, -base.width / 2, -base.height / 2); preview = resample(c, Math.round(w * work.width / base.width), Math.round(h * work.width / base.width)); draw(); };
    $('#ag').oninput = () => { $('#agn').value = $('#ag').value; pv(); };
    $('#agn').oninput = () => { $('#ag').value = $('#agn').value; pv(); };
    $('#abg').onchange = pv;
    dlgClose = () => { preview = null; draw(); };
    $('#ano').onclick = closeDialog;
    $('#aok').onclick = () => { const a = +$('#agn').value, bg = $('#abg').value; closeDialog(); if (a) rotateAny(a, bg); };
    b.querySelector('#agn').focus();
  }
  function textDlg() {
    if (!work) return;
    const P = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];
    const b = openDialog(T('Dodaj tekst'), `<label class="fld">${esc(T('Tekst'))}<input type="text" id="tt" value="© ${new Date().getFullYear()}"></label>
      <div class="grid2"><label class="fld">${esc(T('Rozmiar'))}<input type="number" id="ts" min="6" max="2000" value="${Math.max(12, Math.round(Math.min(work.width, work.height) / 18))}"></label><label class="fld">${esc(T('Kolor'))}<input type="color" id="tc" value="#ffffff"></label></div>
      <label class="chk"><input type="checkbox" id="tsh" checked> ${esc(T('Cień'))}</label>
      <div class="pos" id="tp">${P.map((p) => `<button type="button" data-p="${p}"${p === 'br' ? ' class="on"' : ''}></button>`).join('')}</div>
      <div class="row end"><button type="button" class="btn" id="tok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="tno">${esc(T('Anuluj'))}</button></div>`);
    let pos = 'br';
    const render = (target) => {
      const c = toCanvas(work), x = c.getContext('2d'), s = +$('#ts').value || 24, m = Math.round(s * 0.6), txt = $('#tt').value;
      x.font = `600 ${s}px "Segoe UI", system-ui, sans-serif`; x.textBaseline = 'alphabetic';
      const tw = x.measureText(txt).width;
      const px = pos[1] === 'l' ? m : pos[1] === 'c' ? (c.width - tw) / 2 : c.width - tw - m;
      const py = pos[0] === 't' ? m + s * 0.8 : pos[0] === 'm' ? c.height / 2 + s * 0.3 : c.height - m;
      if ($('#tsh').checked) { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = s / 6; x.shadowOffsetX = x.shadowOffsetY = Math.max(1, s / 20); }
      x.fillStyle = $('#tc').value; x.fillText(txt, px, py);
      return target ? c : thumbCanvas(c, 1600);
    };
    const pv = () => { preview = render(false); draw(); };
    b.querySelectorAll('input').forEach((x) => { x.oninput = pv; });
    $('#tp').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; pos = x.dataset.p; b.querySelectorAll('#tp button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    dlgClose = () => { preview = null; draw(); };
    $('#tno').onclick = closeDialog;
    $('#tok').onclick = () => { const c = render(true); closeDialog(); commit(c); };
    pv(); $('#tt').select();
  }
  function frameDlg() {
    if (!work) return;
    const b = openDialog(T('Dodaj ramkę'), `<div class="grid2"><label class="fld">${esc(T('Grubość (px)'))}<input type="number" id="fw" min="1" max="2000" value="${Math.max(4, Math.round(Math.min(work.width, work.height) / 40))}"></label><label class="fld">${esc(T('Kolor'))}<input type="color" id="fc" value="#ffffff"></label></div>
      <div class="row end"><button type="button" class="btn" id="fok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="fno">${esc(T('Anuluj'))}</button></div>`);
    const render = () => { const w = +$('#fw').value || 1, c = blank(work.width + 2 * w, work.height + 2 * w), x = c.getContext('2d'); x.fillStyle = $('#fc').value; x.fillRect(0, 0, c.width, c.height); x.drawImage(work, w, w); return c; };
    const pv = () => { preview = thumbCanvas(render(), 1600); draw(); };
    b.querySelectorAll('input').forEach((x) => { x.oninput = pv; });
    dlgClose = () => { preview = null; draw(); };
    $('#fno').onclick = closeDialog;
    $('#fok').onclick = () => { const c = render(); closeDialog(); commit(c); };
    pv();
  }

  /* ====================== zapis ====================== */
  const FORMATS = [['jpg', 'JPG', 'image/jpeg'], ['png', 'PNG', 'image/png'], ['webp', 'WEBP', 'image/webp'], ['bmp', 'BMP', 'image/bmp'], ['tif', 'TIFF', 'image/tiff'], ['ico', 'ICO', 'image/x-icon']];
  async function encode(src, fmt, q) {
    if (fmt === 'bmp') { const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height); return C.bmp(src.width, src.height, d.data); }
    if (fmt === 'tif') {
      await loadScript('lib/UTIF.js');
      const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height);
      return new Uint8Array(window.UTIF.encodeImage(d.data.buffer, src.width, src.height));
    }
    if (fmt === 'ico') {
      const s = Math.min(256, Math.max(src.width, src.height)), c = thumbCanvas(src, s);
      const sq = blank(s, s); sq.getContext('2d').drawImage(c, (s - c.width) / 2, (s - c.height) / 2);
      return C.ico(await encode(sq, 'png'), s, s);
    }
    let s = src;
    if (fmt === 'jpg') { s = blank(src.width, src.height); const x = s.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, s.width, s.height); x.drawImage(src, 0, 0); }
    const mime = fmt === 'jpg' ? 'image/jpeg' : 'image/' + fmt;
    const blob = await new Promise((res) => s.toBlob(res, mime, q));
    if (!blob) throw new Error('encode');
    return new Uint8Array(await blob.arrayBuffer());
  }
  /* Zapis z opcjami: maks. rozmiar pliku (JPG/WEBP – jakość, a w razie potrzeby wymiary) i dane EXIF (JPG) */
  async function encodeOut(src, fmt, q, o) {
    o = o || {};
    let data = await encode(src, fmt, q);
    const lim = (+o.maxKB || 0) * 1024;
    if (lim && (fmt === 'jpg' || fmt === 'webp') && data.length > lim) {
      let s = src;
      for (let round = 0; round < 10; round++) {
        let lo = 0.05, hi = Math.min(q, 0.95), best = null;
        for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; const d = await encode(s, fmt, m); if (d.length <= lim) { best = d; lo = m; } else hi = m; }
        if (!best) { const d = await encode(s, fmt, 0.05); if (d.length <= lim) best = d; }
        if (best) { data = best; break; }
        s = resample(s, Math.max(1, Math.round(s.width * 0.8)), Math.max(1, Math.round(s.height * 0.8)));
        data = await encode(s, fmt, 0.05);
      }
    }
    if (fmt === 'jpg' && o.exif) {
      const seg = C.fixExif(o.exif, { w: src.width, h: src.height, noGps: !!o.noGps });
      if (seg) data = C.insertExif(data, seg);
    }
    return data;
  }
  const srcExif = () => (srcBytes && meta ? C.exifSegment(srcBytes) : null);
  const exifOpts = () => ({ exif: store.get('keepExif', true) ? srcExif() : null, noGps: store.get('noGps', true) });
  const fmtOf = (name) => { const e = C.ext(name); return e === 'jpeg' || e === 'jfif' ? 'jpg' : e === 'tiff' ? 'tif' : FORMATS.some((f) => f[0] === e) ? e : ''; };
  async function save(asNew) {
    const it = cur(); if (!work || !it) return false;
    const f = fmtOf(it.name);
    if (!asNew && f && (it.path || it.handle)) {
      if (!dirty) { toast(T('Brak zmian do zapisania.')); return true; }
      const q = store.get('q', 90) / 100;
      try {
        busy(true); const data = await encodeOut(work, f, q, exifOpts());
        if (it.path) await D.write(it.path, data);
        else { const w = await it.handle.createWritable(); await w.write(data); await w.close(); }
        it.size = data.length; dirty = false; clean = work; it.blob = null; decoded.delete(it); thumbCache.delete(it);
        renderStatus(); renderStrip(); toast(T('Zapisano „{n}”.', { n: it.name }));
        return true;
      } catch (e) { toast(T('Nie udało się zapisać pliku.')); return false; }
      finally { busy(false); }
    }
    return saveAsDlg();
  }
  function saveAsDlg() {
    return new Promise((resolve) => {
      const it = cur(); const f0 = store.get('fmt', '') || fmtOf(it.name) || 'jpg';
      const ex = srcExif(), gps = C.hasGps(ex);
      const b = openDialog(T('Zapisz jako'), `<label class="fld">${esc(T('Nazwa pliku'))}<input type="text" id="sn" value="${esc(C.stem(it.name))}"></label>
        <label class="fld">${esc(T('Format'))}<select id="sf">${FORMATS.map((f) => `<option value="${f[0]}"${f[0] === f0 ? ' selected' : ''}>${f[1]}</option>`).join('')}</select></label>
        <label class="sl" id="sql"><span>${esc(T('Jakość'))}</span><input type="range" id="sq" min="10" max="100" value="${store.get('q', 90)}"><output id="sqo"></output></label>
        <label class="fld" id="skl">${esc(T('Maks. rozmiar pliku (KB, puste = bez limitu)'))}<input type="number" id="sk" min="10" step="10" value="${store.get('maxKB', '') || ''}" placeholder="${esc(T('bez limitu'))}"></label>
        <label class="chk" id="sel"${ex ? '' : ' hidden'}><input type="checkbox" id="se"${store.get('keepExif', true) ? ' checked' : ''}> ${esc(T('Zachowaj dane zdjęcia (data, aparat)'))}</label>
        <label class="chk" id="sgl"${gps ? '' : ' hidden'}><input type="checkbox" id="sg"${store.get('noGps', true) ? ' checked' : ''}> ${esc(T('Usuń lokalizację (GPS)'))}</label>
        <p class="hint" id="ssz"></p>
        <div class="row end"><button type="button" class="btn" id="sok">${esc(T('Zapisz'))}</button><button type="button" class="btn off" id="sno">${esc(T('Anuluj'))}</button></div>`);
      let done = false, tm = 0;
      const fin = (v) => { if (!done) { done = true; resolve(v); } };
      dlgClose = () => fin(false);
      const opts = () => ({ maxKB: +$('#sk').value || 0, exif: ex && $('#se').checked ? ex : null, noGps: $('#sg').checked });
      const est = () => { clearTimeout(tm); tm = setTimeout(async () => { try { const d = await encodeOut(work, $('#sf').value, +$('#sq').value / 100, opts()); if ($('#ssz')) $('#ssz').textContent = T('Rozmiar pliku: około {s}', { s: C.fmtSize(d.length) }); } catch (e) { /* ignoruj */ } }, 300); };
      const upd = () => { const f = $('#sf').value, lossy = f === 'jpg' || f === 'webp'; $('#sql').hidden = !lossy; $('#skl').hidden = !lossy; $('#sel').hidden = !(ex && f === 'jpg'); $('#sgl').hidden = !(gps && f === 'jpg' && $('#se').checked); $('#sqo').textContent = $('#sq').value; est(); };
      $('#sf').onchange = upd; $('#sq').oninput = upd; $('#sk').oninput = upd; $('#se').onchange = upd; $('#sg').onchange = upd;
      $('#sno').onclick = closeDialog;
      $('#sok').onclick = async () => {
        const fmt = $('#sf').value, q = +$('#sq').value, o = opts(), name = (($('#sn').value || '').trim().replace(/[\\/:*?"<>|]+/g, '_') || 'zdjecie') + '.' + fmt;
        store.set('fmt', fmt); store.set('q', q); store.set('maxKB', o.maxKB || ''); if (ex) { store.set('keepExif', $('#se').checked); if (gps) store.set('noGps', $('#sg').checked); }
        done = true; closeDialog();
        busy(true);
        try { const data = await encodeOut(work, fmt, q / 100, o); resolve(await writeOut(name, fmt, data, true)); }
        catch (e) { toast(T('Nie udało się zapisać pliku.')); resolve(false); }
        finally { busy(false); }
      };
      upd(); $('#sn').select();
    });
  }
  const outDir = () => (window.PakerFolderAndroid ? window.PakerFolderAndroid.dir() : '');
  /* Zapisuje dane do nowego pliku: komputer – okno zapisu, Android – folder zapisu (Pobrane/Paker/Zdjęcia), przeglądarka – okno zapisu lub pobranie */
  async function writeOut(name, fmt, data, makeCurrent) {
    const mime = (FORMATS.find((f) => f[0] === fmt) || [])[2] || MIME_OUT[fmt] || 'application/octet-stream';
    const it = cur();
    if (desktop) {
      const p = await D.saveDialog(it && it.path ? it.path.replace(/[^\\/]+$/, name) : name, fmt);
      if (!p) return false;
      await D.write(p, data);
      if (makeCurrent) { dirty = false; await openPath(p); }
      toast(T('Zapisano „{n}”.', { n: C.baseName(p) }));
      return true;
    }
    if (android) {
      const r = await call('save', name, mime, b64(data));
      if (r && r.ok) { if (makeCurrent) { dirty = false; clean = work; } renderStatus(); toast(/^image\//.test(mime) ? T('Zapisano „{n}”.', { n: outDir() + '/' + (r.name || name) }) : T('Zapisano w Pobranych: Download/Paker/{n}', { n: r.name || name }), 4000); return true; }
      toast(T('Nie udało się zapisać pliku.')); return false;
    }
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: fmt.toUpperCase(), accept: { [mime]: ['.' + fmt] } }] });
        const w = await h.createWritable(); await w.write(data); await w.close();
        if (makeCurrent) { dirty = false; clean = work; it.name = h.name; it.handle = h; it.file = null; it.blob = null; it.size = data.length; renderStatus(); }
        toast(T('Zapisano „{n}”.', { n: h.name }));
        return true;
      } catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    download(name, new Blob([data], { type: mime }));
    if (makeCurrent) { dirty = false; clean = work; renderStatus(); }
    return true;
  }
  function download(name, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }

  /* ====================== schowek, druk, tapeta, pliki ====================== */
  async function copyImg() {
    if (!work) return;
    try {
      const src = sel && sel.w && sel.h ? (() => { const c = blank(sel.w, sel.h); c.getContext('2d').drawImage(work, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h); return c; })() : work;
      const blob = await new Promise((r) => src.toBlob(r, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast(T('Skopiowano do schowka.'));
    } catch (e) { toast(T('Nie udało się skopiować do schowka.')); }
  }
  async function pasteBlob(blob) {
    if (!blob) return false;
    const name = T('Schowek') + '.png';
    await setList([{ name, blob, size: blob.size }], 0);
    clean = null; dirty = true; renderStatus();
    return true;
  }
  async function pasteImg() {
    try {
      const items = await navigator.clipboard.read();
      for (const it of items) { const t = it.types.find((x) => /^image\//.test(x)); if (t) { await pasteBlob(await it.getType(t)); return; } }
      toast(T('W schowku nie ma obrazu.'));
    } catch (e) { toast(T('W schowku nie ma obrazu.')); }
  }
  document.addEventListener('paste', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const f = Array.from((e.clipboardData && e.clipboardData.files) || []).find((x) => /^image\//.test(x.type));
    if (f) { e.preventDefault(); pasteBlob(f); }
  });
  async function printImg() {
    if (!work) return;
    if (android) { const d = await encode(work, 'jpg', 0.95); A.print(b64(d), cur() ? cur().name : 'Paker', work.dpi || 0); return; }
    const url = work.toDataURL('image/png');
    const p = document.createElement('div'); p.id = 'printArea';
    const real = work.dpi ? ` style="width:${(work.width / work.dpi) * 25.4}mm;max-width:none;max-height:none"` : '';
    p.innerHTML = `<img src="${url}" alt=""${real}>`;
    document.body.appendChild(p);
    await new Promise((r) => { const im = p.querySelector('img'); if (im.complete) r(); else im.onload = r; });
    window.print();
    setTimeout(() => p.remove(), 500);
  }
  async function shareImg() { if (!work || !A) return; const it = cur(); const d = await encode(work, 'jpg', 0.92); A.share(C.stem(it.name) + '.jpg', 'image/jpeg', b64(d)); }
  async function wallpaper() {
    if (!work) return;
    const d = await encode(work, 'jpg', 0.95);
    const ok = android ? await call('wallpaper', b64(d)) : await D.wallpaper(d);
    toast(ok ? T('Ustawiono tapetę.') : T('Nie udało się ustawić tapety.'));
  }
  async function deleteFile() {
    const it = cur(); if (!it || !it.path) return;
    const r = await ask(T('Usuń plik'), T('Przenieść „{n}” do Kosza?', { n: it.name }), [T('Usuń'), T('Anuluj')]);
    if (r !== 0) return;
    if (!(await D.trash(it.path))) { toast(T('Nie udało się usunąć pliku.')); return; }
    dirty = false;
    list.splice(idx, 1); decoded.delete(it); thumbCache.delete(it);
    recent = recent.filter((x) => x.path !== it.path); store.set('recent', recent);
    if (!list.length) { idx = -1; work = null; draw(); renderStatus(); renderEmpty(); renderStrip(); updateButtons(); return; }
    renderStrip(); const n = Math.min(idx, list.length - 1); idx = -1; show(n, true);
  }
  async function renameFile() {
    const it = cur(); if (!it || !it.path) return;
    const b = openDialog(T('Zmień nazwę pliku'), `<label class="fld">${esc(T('Nowa nazwa'))}<input type="text" id="nn" value="${esc(it.name)}"></label><div class="row end"><button type="button" class="btn" id="nok">${esc(T('Zmień'))}</button><button type="button" class="btn off" id="nno">${esc(T('Anuluj'))}</button></div>`);
    const inp = b.querySelector('#nn'); inp.focus(); inp.setSelectionRange(0, C.stem(it.name).length);
    $('#nno').onclick = closeDialog;
    const go = async () => {
      const n = inp.value.trim().replace(/[\\/:*?"<>|]+/g, '_'); if (!n || n === it.name) return closeDialog();
      const p = await D.rename(it.path, n);
      if (!p) { toast(T('Nie udało się zmienić nazwy.')); return; }
      closeDialog(); it.path = p; it.name = C.baseName(p); renderStatus(); renderStrip();
    };
    $('#nok').onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  /* ====================== informacje ====================== */
  function infoDlg() {
    const it = cur(); if (!it || !work) return;
    const m = meta || {};
    const rows = [
      [T('Nazwa'), it.name], it.path ? [T('Folder'), it.path.replace(/[\\/][^\\/]*$/, '')] : null,
      [T('Wymiary'), `${num(work.width)} × ${num(work.height)} px (${num((work.width * work.height) / 1e6, 1)} MP)`],
      it.size ? [T('Rozmiar pliku'), `${C.fmtSize(it.size)} (${num(it.size)} B)`] : null,
      [T('Format'), (C.ext(it.name) || (srcBlob && srcBlob.type) || '').toUpperCase()],
      it.mtime ? [T('Zmodyfikowano'), dateFmt(it.mtime)] : null,
      m.taken ? [T('Data wykonania'), m.taken.replace(/^(\d{4}):(\d\d):(\d\d)/, '$1-$2-$3')] : null,
      m.make || m.model ? [T('Aparat'), [m.make, m.model].filter(Boolean).join(' ').replace(/^(\w+) \1/i, '$1')] : null,
      m.lens ? [T('Obiektyw'), m.lens] : null,
      m.exposure ? [T('Czas naświetlania'), C.exposure(m.exposure)] : null,
      m.fnumber ? [T('Przysłona'), 'f/' + (+m.fnumber).toFixed(1)] : null,
      m.iso ? ['ISO', String(Array.isArray(m.iso) ? m.iso[0] : m.iso)] : null,
      m.focal ? [T('Ogniskowa'), (+m.focal).toFixed(0) + ' mm' + (m.focal35 ? ` (${m.focal35} mm ${T('dla pełnej klatki')})` : '')] : null,
      m.flash != null ? [T('Lampa błyskowa'), m.flash & 1 ? T('tak') : T('nie')] : null,
      m.software ? [T('Program'), m.software] : null,
      m.lat != null ? [T('Miejsce (GPS)'), `<a href="https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lon}#map=15/${m.lat}/${m.lon}" target="_blank" rel="noopener" data-u="1">${m.lat}, ${m.lon}</a>`, true] : null,
    ].filter(Boolean);
    const b = openDialog(T('Informacje o zdjęciu'), `<table class="info">${rows.map((r) => `<tr><th>${esc(r[0])}</th><td>${r[2] ? r[1] : esc(r[1])}</td></tr>`).join('')}</table><canvas id="hist" width="512" height="110"></canvas><p class="hint">${esc(T('Histogram jasności'))}</p>`, 'wide');
    const a = b.querySelector('a[data-u]'); if (a) a.onclick = (e) => { if (!web) { e.preventDefault(); openUrl(a.href); } };
    const t = thumbCanvas(work, 800), d = t.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, t.width, t.height), h = C.histogram(d.data);
    const hc = b.querySelector('#hist'), x = hc.getContext('2d'), mx = Math.max(...h) || 1;
    x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--acc') || '#f08a24';
    for (let i = 0; i < 256; i++) { const v = (h[i] / mx) * 108; x.fillRect(i * 2, 110 - v, 2, v); }
  }
  function openUrl(u) { if (D) D.openUrl(u); else if (A && A.openUrl) A.openUrl(u); else window.open(u, '_blank', 'noopener'); }

  /* ====================== miniatury ====================== */
  const thumbCache = new Map(); let thumbQ = [], thumbBusy = 0;
  let thumbObs = null;
  function renderStrip() {
    const s = $('#strip');
    s.hidden = !thumbsOn || list.length < 2;
    if (s.hidden) { draw(); return; }
    s.innerHTML = list.map((it, i) => { const m = markOf(it); return `<button type="button" class="th${i === idx ? ' on' : ''}${m.l ? ' l-' + m.l : ''}" data-i="${i}" title="${esc(it.name)}"><span class="ti">${m.r ? `<i class="st">${'★'.repeat(m.r)}</i>` : ''}</span><span class="tn">${esc(it.name)}</span></button>`; }).join('');
    if (thumbObs) thumbObs.disconnect();
    thumbObs = new IntersectionObserver((ents) => { ents.forEach((en) => { if (en.isIntersecting) { thumbObs.unobserve(en.target); queueThumb(+en.target.dataset.i, en.target); } }); }, { root: s, rootMargin: '200px' });
    s.querySelectorAll('.th').forEach((b) => thumbObs.observe(b));
    markStrip(); draw();
  }
  s0();
  function s0() { $('#strip').onclick = (e) => { const b = e.target.closest('.th'); if (b) show(+b.dataset.i); }; }
  function markStrip() {
    const s = $('#strip'); if (s.hidden) return;
    s.querySelectorAll('.th.on').forEach((b) => b.classList.remove('on'));
    const b = s.querySelector(`.th[data-i="${idx}"]`); if (b) { b.classList.add('on'); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
  }
  function queueThumb(i, el) {
    const it = list[i]; if (!it) return;
    if (thumbCache.has(it)) { setThumb(el, thumbCache.get(it)); return; }
    thumbQ.push([it, el]); pump();
  }
  function setThumb(el, url) { const sp = el.querySelector('.ti'); if (sp && url) sp.style.backgroundImage = `url("${url}")`; }
  async function pump() {
    while (thumbBusy < 3 && thumbQ.length) {
      const [it, el] = thumbQ.shift(); thumbBusy++;
      (async () => {
        try {
          const blob = await blobOf(it);
          let bm; try { bm = await createImageBitmap(blob, { resizeHeight: 120, resizeQuality: 'medium' }); } catch (e) { bm = await decode(blob, it.name); }
          const c = thumbCanvas(bm, 160); const url = c.toDataURL('image/jpeg', 0.75);
          thumbCache.set(it, url); setThumb(el, url);
        } catch (e) { /* bez miniatury */ }
        thumbBusy--; pump();
      })();
    }
  }

  /* ====================== pokaz slajdów i pełny ekran ====================== */
  let showTm = 0, showI = 0;
  async function slideshow() {
    if (!list.length) return;
    const el = $('#show'), im = el.querySelector('img'), bar = el.querySelector('.sbar');
    const sec = store.get('sec', 4);
    el.hidden = false; showI = Math.max(0, idx); document.documentElement.dataset.pilot = 'off';
    bar.innerHTML = `<button type="button" class="ic" id="shp">${ICO.prev}</button><select id="shs">${[2, 3, 4, 5, 8, 10, 15, 30].map((s) => `<option value="${s}"${s === sec ? ' selected' : ''}>${s} s</option>`).join('')}</select><button type="button" class="ic" id="shn">${ICO.next}</button><button type="button" class="ic" id="shx" title="${esc(T('Zamknij'))}">${ICO.x}</button>`;
    try { await el.requestFullscreen(); } catch (e) { /* bez pełnego ekranu */ }
    let urls = [];
    const step = async (d) => {
      clearTimeout(showTm);
      showI = (showI + d + list.length) % list.length;
      const it = list[showI];
      try {
        let url;
        if (showI === idx && work && dirty) url = work.toDataURL('image/jpeg', 0.92);
        else { const b = await blobOf(it); url = URL.createObjectURL(b); urls.push(url); }
        im.src = url; im.classList.remove('in'); void im.offsetWidth; im.classList.add('in');
        if (urls.length > 3) URL.revokeObjectURL(urls.shift());
      } catch (e) { /* pomiń */ }
      showTm = setTimeout(() => step(1), (+$('#shs').value || sec) * 1000);
    };
    const stop = () => { clearTimeout(showTm); el.hidden = true; delete document.documentElement.dataset.pilot; urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; im.removeAttribute('src'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.removeEventListener('keydown', key, true); document.removeEventListener('fullscreenchange', fsch); };
    const key = (e) => { e.stopPropagation(); if (e.key === 'Escape') stop(); else if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); } };
    const fsch = () => { if (!document.fullscreenElement) stop(); };
    document.addEventListener('keydown', key, true);
    setTimeout(() => document.addEventListener('fullscreenchange', fsch), 500);
    $('#shs').onchange = () => { store.set('sec', +$('#shs').value); step(0); };
    $('#shp').onclick = () => step(-1); $('#shn').onclick = () => step(1); $('#shx').onclick = stop;
    im.onclick = () => step(1);
    step(0);
  }
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }
  document.addEventListener('fullscreenchange', () => { document.documentElement.classList.toggle('fs', !!document.fullscreenElement && $('#show').hidden); setTimeout(draw, 50); });

  /* ====================== konwersja wsadowa ====================== */
  /* Wsadowo: tylko nowe nazwy (komputer), rozszerzenie zostaje */
  async function renameAll(files, pat) {
    let ok = 0, bad = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i]; if (!f.path) { bad++; continue; }
      const n = C.pattern(pat, f.name, i + 1) + '.' + C.ext(f.name);
      if (n === f.name) { ok++; continue; }
      const p = await D.rename(f.path, n);
      if (p) { ok++; const li = list.find((x) => x.path === f.path); if (li) { li.path = p; li.name = C.baseName(p); } } else bad++;
    }
    if ($('#bpt')) { $('#bp').hidden = false; $('#bpr').value = 1; $('#bpt').textContent = T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(bad) }); }
    renderStrip(); renderStatus();
  }
  function batchDlg() {
    let files = list.slice();
    const b = openDialog(T('Konwersja wsadowa'), `
      <div class="row"><span id="bc"></span><button type="button" class="btn off" id="badd">${esc(T('Wybierz zdjęcia…'))}</button></div>
      <div class="presets" id="bpre"><button type="button" class="chip" data-p="web">${esc(T('Na stronę www'))}</button><button type="button" class="chip" data-p="mail">${esc(T('Do maila (maks. 500 KB)'))}</button><button type="button" class="chip" data-p="insta">Instagram (1080 px)</button><button type="button" class="chip" data-p="print">${esc(T('Do druku'))}</button></div>
      <div class="grid2"><label class="fld">${esc(T('Format'))}<select id="bf"><option value="">${esc(T('Bez zmiany'))}</option>${FORMATS.map((f) => `<option value="${f[0]}">${f[1]}</option>`).join('')}</select></label>
      <label class="fld">${esc(T('Jakość'))} (JPG/WEBP)<input type="number" id="bq" min="10" max="100" value="${store.get('q', 90)}"></label></div>
      <div class="grid2"><label class="fld">${esc(T('Zmień rozmiar'))}<select id="br"><option value="">${esc(T('Bez zmiany'))}</option><option value="max">${esc(T('Najdłuższy bok (px)'))}</option><option value="pct">${esc(T('Procent'))}</option></select></label>
      <label class="fld" id="brvl" hidden>${esc(T('Wartość'))}<input type="number" id="brv" min="1" value="1920"></label></div>
      <label class="chk"><input type="checkbox" id="bg"> ${esc(T('Odcienie szarości'))}</label>
      <label class="chk"><input type="checkbox" id="ba"> ${esc(T('Automatyczna korekta kolorów'))}</label>
      <label class="chk"><input type="checkbox" id="bs"> ${esc(T('Wyostrz'))}</label>
      <label class="chk"><input type="checkbox" id="bw"> ${esc(T('Dodaj znak wodny (ustawienia: Narzędzia → Znak wodny)'))}</label>
      <label class="fld" id="bkl">${esc(T('Maks. rozmiar pliku (KB, puste = bez limitu)'))}<input type="number" id="bk" min="10" step="10" placeholder="${esc(T('bez limitu'))}"></label>
      <label class="chk"><input type="checkbox" id="be"${store.get('keepExif', true) ? ' checked' : ''}> ${esc(T('Zachowaj dane zdjęcia (data, aparat)'))}</label>
      <label class="chk"><input type="checkbox" id="bgps"${store.get('noGps', true) ? ' checked' : ''}> ${esc(T('Usuń lokalizację (GPS)'))}</label>
      ${desktop ? `<label class="chk"><input type="checkbox" id="bro"> ${esc(T('Tylko zmień nazwy plików (bez konwersji)'))}</label>` : ''}
      <label class="fld">${esc(T('Nazwy plików'))}<input type="text" id="bn" value="{name}"></label>
      <p class="hint">${esc(T('{name} – nazwa oryginału, {nnn} – kolejny numer (001, 002…)'))}</p>
      <div id="bp" hidden><progress id="bpr" max="1" value="0"></progress><span id="bpt"></span></div>
      <div class="row end"><button type="button" class="btn" id="bok">${esc(T('Konwertuj'))}</button><button type="button" class="btn off" id="bno">${esc(T('Zamknij'))}</button></div>`, 'wide');
    const cnt = () => { $('#bc').textContent = T('Zdjęcia: {n}', { n: num(files.length) }); $('#bok').disabled = !files.length; };
    const PRE = { web: { bf: 'webp', bq: 80, br: 'max', brv: 1920, bk: '', be: false, bgps: true }, mail: { bf: 'jpg', bq: 85, br: 'max', brv: 2048, bk: 500, be: true, bgps: true }, insta: { bf: 'jpg', bq: 92, br: 'max', brv: 1080, bk: '', be: false, bgps: true }, print: { bf: 'jpg', bq: 95, br: '', brv: 1920, bk: '', be: true, bgps: false } };
    b.querySelector('#bpre').onclick = (e) => { const x = e.target.closest('[data-p]'); if (!x) return; const p2 = PRE[x.dataset.p]; b.querySelectorAll('#bpre .chip').forEach((y) => y.classList.toggle('on', y === x)); $('#bf').value = p2.bf; $('#bq').value = p2.bq; $('#br').value = p2.br; $('#brvl').hidden = !p2.br; $('#brv').value = p2.brv; $('#bk').value = p2.bk; $('#be').checked = p2.be; $('#bgps').checked = p2.bgps; };
    $('#br').onchange = () => { const v = $('#br').value; $('#brvl').hidden = !v; $('#brv').value = v === 'pct' ? 50 : 1920; };
    $('#badd').onclick = async () => {
      if (desktop) { const r = await D.openFiles(); if (r && r.length) files = r.map(fromDesk); }
      else if (android) { const r = await call('pick', true); if (r && r.length) files = r.map(fromAnd); }
      else {
        const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'image/*';
        await new Promise((res) => { inp.onchange = res; inp.click(); });
        const fs = Array.from(inp.files || []); if (fs.length) files = fs.map((f) => ({ name: f.name, file: f, size: f.size }));
      }
      cnt();
    };
    let cancel = false, running = false;
    dlgClose = () => { cancel = true; };
    $('#bno').onclick = () => { if (running) cancel = true; else closeDialog(); };
    $('#bok').onclick = async () => {
      const o = { fmt: $('#bf').value, q: (+$('#bq').value || 90) / 100, rs: $('#br').value, rv: +$('#brv').value, gray: $('#bg').checked, auto: $('#ba').checked, sharp: $('#bs').checked, pat: $('#bn').value || '{name}', maxKB: +$('#bk').value || 0, keep: $('#be').checked, noGps: $('#bgps').checked, ro: !!($('#bro') && $('#bro').checked), wm: $('#bw').checked };
      let outDir = null, dirH = null; const zipFiles = [];
      if (o.ro) return renameAll(files, o.pat);
      if (desktop) { outDir = await D.pickFolder(); if (!outDir) return; }
      else if (web && window.showDirectoryPicker) { try { dirH = await window.showDirectoryPicker({ mode: 'readwrite' }); } catch (e) { return; } }
      running = true; cancel = false; $('#bok').disabled = true; $('#bp').hidden = false; $('#bno').textContent = T('Anuluj');
      let ok = 0, bad = 0; const used = new Set();
      for (let i = 0; i < files.length && !cancel; i++) {
        $('#bpr').value = i / files.length; $('#bpt').textContent = `${i + 1} / ${files.length}: ${files[i].name}`;
        try {
          const blob = await blobOf(files[i]); const raw = new Uint8Array(await blob.arrayBuffer()); let c = toCanvas(await decode(blob, files[i].name, raw));
          if (o.rs) { const s = C.fit(c.width, c.height, o.rs === 'pct' ? { mode: 'pct', pct: o.rv } : { mode: 'max', max: o.rv }); if (s.w !== c.width) c = resample(c, s.w, s.h); }
          if (o.gray || o.auto || o.sharp) c = pixels((d) => { if (o.auto) C.autoLevels(d.data); if (o.gray) C.gray(d.data); if (o.sharp) C.convolve(d, C.KERNEL.sharpen); }, c);
          if (o.wm) c = await wmApply(c, wmCfg());
          const fmt = o.fmt || fmtOf(files[i].name) || 'jpg';
          const data = await encodeOut(c, fmt, o.q, { maxKB: o.maxKB, exif: o.keep ? C.exifSegment(raw) : null, noGps: o.noGps });
          let name = C.pattern(o.pat, files[i].name, i + 1) + '.' + fmt;
          for (let k = 2; used.has(name.toLowerCase()); k++) name = C.pattern(o.pat, files[i].name, i + 1) + ' (' + k + ').' + fmt;
          used.add(name.toLowerCase());
          if (outDir) await D.write(D.join(outDir, name), data);
          else if (dirH) { const h = await dirH.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(data); await w.close(); }
          else if (android) { const r = await call('save', name, (FORMATS.find((f) => f[0] === fmt) || [])[2], b64(data)); if (!r || !r.ok) throw new Error('save'); }
          else zipFiles.push({ name, data });
          ok++;
        } catch (e) { bad++; }
        await nextFrame();
      }
      if (zipFiles.length) download('Paker-' + new Date().toISOString().slice(0, 10) + '.zip', new Blob([C.zip(zipFiles)], { type: 'application/zip' }));
      running = false;
      if (!$('#bpr')) return;
      $('#bpr').value = 1; $('#bpt').textContent = T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(bad) }) + (android ? ' – ' + outDir() : '');
      $('#bok').disabled = false; $('#bno').textContent = T('Zamknij');
      if (outDir) D.showFile(outDir);
    };
    cnt();
  }


  /* ====================== narzędzia (1.2.0) ====================== */
  const MIME_OUT = { txt: 'text/plain', pdf: 'application/pdf', gif: 'image/gif', zip: 'application/zip', png: 'image/png', jpg: 'image/jpeg' };
  /* Otwiera nowy obraz (kolaż, zrzut, zdjęcia do dowodu) jako niezapisany */
  async function openCanvas(c, name) {
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    await setList([{ name, blob, size: blob.size }], 0);
    clean = null; dirty = true; renderStatus();
  }
  /* Zdjęcia do narzędzia: z listy albo wybrane */
  async function pickFiles() {
    if (desktop) { const r = await D.openFiles(); return r ? r.map(fromDesk) : null; }
    if (android) { const r = await call('pick', true); return r ? r.map(fromAnd) : null; }
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = $('#fileIn').accept;
    await new Promise((res) => { inp.onchange = res; inp.click(); });
    const fs = Array.from(inp.files || []); return fs.length ? fs.map((f) => ({ name: f.name, file: f, size: f.size })) : null;
  }
  function srcRow(get, set) {
    return {
      html: `<div class="row"><span class="srcn"></span><button type="button" class="btn off srcb">${esc(T('Wybierz zdjęcia…'))}</button></div>`,
      bind(b, onChange) {
        const upd = () => { b.querySelector('.srcn').textContent = T('Zdjęcia: {n}', { n: num(get().length) }); if (onChange) onChange(); };
        b.querySelector('.srcb').onclick = async () => { const r = await pickFiles(); if (r && r.length) { set(r); upd(); } };
        upd();
      },
    };
  }
  /* Obraz pozycji: bieżące zdjęcie z poprawkami albo plik z dysku */
  async function canvasOf(it) {
    if (it === cur() && work) return work;
    const blob = await blobOf(it); return toCanvas(await decode(blob, it.name));
  }
  /* Zapis wielu plików: komputer – folder, przeglądarka – folder albo ZIP, Android – Galeria/Pobrane */
  async function saveMany(files, zipName) {
    if (desktop) { const dir = await D.pickFolder(); if (!dir) return false; for (const f of files) await D.write(D.join(dir, f.name), f.data); D.showFile(dir); return true; }
    if (android) { for (const f of files) await call('save', f.name, f.mime || C.mimeOf(f.name), b64(f.data)); toast(outDir()); return true; }
    if (window.showDirectoryPicker) {
      try { const dir = await window.showDirectoryPicker({ mode: 'readwrite' }); for (const f of files) { const h = await dir.getFileHandle(f.name, { create: true }); const w = await h.createWritable(); await w.write(f.data); await w.close(); } return true; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    download(zipName || 'Paker.zip', new Blob([C.zip(files)], { type: 'application/zip' }));
    return true;
  }
  function progress(b) {
    const el = document.createElement('div'); el.className = 'prog'; el.innerHTML = '<progress max="1" value="0"></progress><span></span>';
    b.querySelector('.db').insertBefore(el, b.querySelector('.row.end'));
    return (v, t) => { el.querySelector('progress').value = v; el.querySelector('span').textContent = t || ''; };
  }

  function toolsMenu() {
    const has = !!work, it = cur();
    const anim = has && !!animUrl;
    openMenu($('#bTools'), [
      ['pdf', T('Zdjęcia → PDF…'), ICO.pdf, false, '', pdfDlg],
      ['pdf2', T('PDF → zdjęcia…'), ICO.pdf, false, '', pdf2imgDlg],
      ['collage', T('Kolaż…'), ICO.collage, false, '', collageDlg],
      ['calendar', T('Kalendarz ze zdjęć…'), ICO.date, false, '', calendarDlg],
      ['card', T('Kartka z życzeniami…'), ICO.meme, !has, '', cardDlg],
      ['pano', T('Panorama…'), ICO.fit, false, '', panoDlg],
      ['hdr', T('HDR z kilku ekspozycji…'), ICO.adjust, false, '', hdrDlg],
      ['scan', T('Skaner dokumentów…'), ICO.scan, !has, '', scanDlg],
      ['frames2', T('Klatki z filmu…'), ICO.play, false, '', videoDlg],
      ['map', T('Mapa zdjęć…'), ICO.pin, !list.length, '', mapDlg],
      ['people', T('Osoby na zdjęciach…'), ICO.people, !list.length, '', peopleDlg],
      ['gif', T('GIF z kilku zdjęć…'), ICO.gif, false, '', gifDlg],
      anim && window.ImageDecoder ? ['frames', T('Zapisz klatki animacji'), ICO.gif, false, '', gifFrames] : null,
      ['-'],
      ['filters', T('Filtry…'), ICO.filters, !has, '', filtersDlg],
      ['curve', T('Krzywe, poziomy i balans bieli…'), ICO.curve, !has, '', curvesDlg],
      ['noise', T('Odszumianie i poprawa starych zdjęć…'), ICO.noise, !has, '', denoiseDlg],
      ['cmp', T('Porównaj przed i po'), ICO.cmp, !has, '\\', () => setCompare(!compare)],
      ['pick', T('Pipeta (kolor spod kursora)'), ICO.pick, !has, 'K', () => setPicker(!picker)],
      ['palette', T('Paleta kolorów zdjęcia'), ICO.palette, !has, '', paletteDlg],
      ['meme', T('Mem…'), ICO.meme, !has, '', memeDlg],
      ['sticker', T('Naklejki, emoji i dymki…'), ICO.fx, !has, '', stickerDlg],
      ['frames', T('Ramki ozdobne…'), ICO.idp, !has, '', framesDlg],
      ['sky', T('Wymiana nieba…'), ICO.wall, !has, '', skyDlg],
      ['skin', T('Wygładzanie skóry i retusz…'), ICO.idp, !has, '', skinDlg],
      ['color', T('Kolorowanie czarno-białych (AI)…'), ICO.palette, !has, '', colorizeDlg],
      ['movie', T('Film ze zdjęć…'), ICO.play, list.length < 1, '', movieDlg],
      ['-'],
      ['wm', T('Znak wodny…'), ICO.wm, !has, '', () => wmDlg(false)],
      ['bg', T('Usuń tło…'), ICO.cut, !has, '', bgDlg],
      ['ocr', T('Kopiuj tekst ze zdjęcia (OCR)…'), ICO.text, !has, 'Ctrl+Shift+T', ocrDlg],
      ['up', T('Powiększ AI ×2 / ×4…'), ICO.zin, !has, '', upscaleDlg],
      ['faces', T('Zamaż twarze automatycznie…'), ICO.idp, !has, '', facesDlg],
      ['erase', T('Gumka do obiektów'), ICO.erase, !has, '', () => { store.set('dTool', 'erase'); setDraw(true); }],
      ['level', T('Prostuj horyzont'), ICO.level, !has, '', () => { store.set('dTool', 'level'); setDraw(true); }],
      ['persp', T('Perspektywa (wyprostuj kartkę)'), ICO.persp, !has, '', () => setPersp(true)],
      ['-'],
      ['idp', T('Zdjęcia do dowodu na wydruk…'), ICO.idp, !has, '', idDlg],
      ['date', T('Zmień datę zdjęcia…'), ICO.date, !(has && it), '', dateDlg],
      ['dup', T('Szukaj duplikatów'), ICO.dup, list.length < 2, '', dupDlg],
      ['sortf', T('Sortuj i filtruj…'), ICO.thumbs, (allList || list).length < 2, '', sortDlg],
      ['meta', T('Opis, autor i prawa autorskie…'), ICO.info, !(has && it), '', metaDlg],
      desktop ? ['rdate', T('Zmień nazwy wg daty zdjęcia…'), ICO.rename, list.length < 1, '', renameDateDlg] : null,
      desktop ? ['fdate', T('Uporządkuj w folderach wg daty…'), ICO.folder, list.length < 1, '', foldersDlg] : null,
      ['sheet', T('Stykówka (wiele zdjęć na kartce)…'), ICO.print, list.length < 1, '', sheetDlg],
      desktop || (web && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) ? ['shot', T('Zrzut ekranu…'), ICO.shot, false, 'Ctrl+Shift+P', shotDlg] : null,
    ]);
  }

  /* ---------- Zdjęcia → PDF ---------- */
  function pdfDlg() {
    let files = list.length ? list.slice() : [];
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('Zdjęcia → PDF'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Rozmiar strony'))}<select id="pp"><option value="a4">A4</option><option value="a5">A5</option><option value="letter">Letter</option><option value="fit">${esc(T('Jak zdjęcie'))}</option></select></label>
      <label class="fld">${esc(T('Orientacja'))}<select id="po"><option value="auto">${esc(T('Automatycznie'))}</option><option value="0">${esc(T('Pionowo'))}</option><option value="1">${esc(T('Poziomo'))}</option></select></label></div>
      <div class="grid2"><label class="fld">${esc(T('Marginesy (mm)'))}<input type="number" id="pm" min="0" max="50" value="10"></label>
      <label class="fld">${esc(T('Zdjęcia do (px)'))}<select id="pz"><option value="0">${esc(T('Bez zmiany'))}</option><option value="1600">1600</option><option value="2400" selected>2400</option><option value="3500">3500</option></select></label></div>
      <label class="fld">${esc(T('Jakość'))}<input type="range" id="pq" min="40" max="100" value="85"></label>
      <div class="row end"><button type="button" class="btn" id="pok">${esc(T('Utwórz PDF'))}</button><button type="button" class="btn off" id="pno">${esc(T('Anuluj'))}</button></div>`, 'wide');
    src.bind(b, () => { $('#pok').disabled = !files.length; });
    $('#pno').onclick = closeDialog;
    $('#pok').onclick = async () => {
      const o = { page: $('#pp').value, landscape: $('#po').value === 'auto' ? 'auto' : $('#po').value === '1', margin: +$('#pm').value || 0 }, mx = +$('#pz').value, q = +$('#pq').value / 100;
      const bar = progress(b); $('#pok').disabled = true; const pages = [];
      for (let i = 0; i < files.length; i++) {
        bar(i / files.length, files[i].name);
        try {
          let c = await canvasOf(files[i]);
          if (mx && Math.max(c.width, c.height) > mx) { const z = C.fit(c.width, c.height, { mode: 'max', max: mx }); c = resample(c, z.w, z.h); }
          pages.push({ jpg: await encode(c, 'jpg', q), w: c.width, h: c.height });
        } catch (e) { /* pomiń */ }
        await nextFrame();
      }
      bar(1, '');
      if (!pages.length) { toast(T('Nie udało się zapisać pliku.')); return; }
      const data = C.pdf(pages, o); closeDialog();
      await writeOut(C.stem(files[0].name) + '.pdf', 'pdf', data, false);
    };
  }

  /* ---------- kolaż ---------- */
  function collage(cans, o) {
    const n = cans.length, gap = o.gap, W = o.width;
    let c;
    if (o.layout === 'row' || o.layout === 'col') {
      const row = o.layout === 'row';
      const sum = cans.reduce((a, x) => a + (row ? x.width / x.height : x.height / x.width), 0);
      const S = (W - gap * (n + 1)) / sum;
      c = blank(Math.round(W), Math.round(row ? S + 2 * gap : W));
      if (!row) { const H = cans.reduce((a, x) => a + (x.height / x.width) * (W - 2 * gap), 0) + gap * (n + 1); c.height = Math.round(H); }
      const x = c.getContext('2d'); x.fillStyle = o.bg; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
      let pos = gap;
      for (const im of cans) {
        if (row) { const w = (im.width / im.height) * S; x.drawImage(im, pos, gap, w, S); pos += w + gap; }
        else { const w = W - 2 * gap, h = (im.height / im.width) * w; x.drawImage(im, gap, pos, w, h); pos += h + gap; }
      }
      return c;
    }
    const cols = o.cols || Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    const asp = cans.map((x) => x.width / x.height).sort((a, b) => a - b)[Math.floor(n / 2)] || 1;
    const cw = (W - gap * (cols + 1)) / cols, ch = cw / asp;
    c = blank(Math.round(W), Math.round(ch * rows + gap * (rows + 1)));
    const x = c.getContext('2d'); x.fillStyle = o.bg; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    cans.forEach((im, i) => {
      const r = Math.floor(i / cols), k = i % cols, inRow = r === rows - 1 ? n - r * cols : cols;
      const off = (W - (inRow * cw + (inRow + 1) * gap)) / 2;
      const dx = off + gap + k * (cw + gap), dy = gap + r * (ch + gap);
      const s = Math.max(cw / im.width, ch / im.height), sw = cw / s, sh = ch / s;
      x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, dx, dy, cw, ch);
    });
    return c;
  }
  function collageDlg() {
    let files = list.slice(0, 12);
    const src = srcRow(() => files, (r) => { files = r.slice(0, 16); });
    const b = openDialog(T('Kolaż'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Układ'))}<select id="cl"><option value="grid">${esc(T('Siatka'))}</option><option value="row">${esc(T('Obok siebie'))}</option><option value="col">${esc(T('Jedno pod drugim'))}</option></select></label>
      <label class="fld">${esc(T('Szerokość (px)'))}<select id="cw"><option>1600</option><option selected>2400</option><option>3600</option></select></label></div>
      <div class="grid2"><label class="fld">${esc(T('Odstęp (px)'))}<input type="number" id="cg" min="0" max="200" value="16"></label><label class="fld">${esc(T('Tło'))}<input type="color" id="cb" value="#ffffff"></label></div>
      <div class="row end"><button type="button" class="btn" id="cok">${esc(T('Utwórz kolaż'))}</button><button type="button" class="btn off" id="cno">${esc(T('Anuluj'))}</button></div>`);
    src.bind(b, () => { $('#cok').disabled = files.length < 2; });
    $('#cno').onclick = closeDialog;
    $('#cok').onclick = async () => {
      const o = { layout: $('#cl').value, width: +$('#cw').value, gap: +$('#cg').value || 0, bg: $('#cb').value };
      const bar = progress(b); $('#cok').disabled = true; const cans = [];
      for (let i = 0; i < files.length; i++) { bar(i / files.length, files[i].name); try { cans.push(thumbCanvas(await canvasOf(files[i]), o.width)); } catch (e) { /* pomiń */ } }
      closeDialog(); busy(true); await nextFrame();
      try { await openCanvas(collage(cans, o), T('Kolaż') + '.jpg'); } finally { busy(false); }
    };
  }

  /* ---------- GIF z kilku zdjęć i klatki animacji ---------- */
  function gifDlg() {
    let files = list.slice();
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('GIF z kilku zdjęć'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Najdłuższy bok (px)'))}<select id="gs"><option>320</option><option selected>480</option><option>640</option><option>800</option><option>1080</option></select></label>
      <label class="fld">${esc(T('Czas klatki'))}<select id="gd">${[100, 200, 300, 500, 800, 1000, 1500, 2000, 3000].map((d) => `<option value="${d}"${d === 500 ? ' selected' : ''}>${d / 1000} s</option>`).join('')}</select></label></div>
      <label class="chk"><input type="checkbox" id="gl" checked> ${esc(T('Odtwarzaj w kółko'))}</label>
      <div class="row end"><button type="button" class="btn" id="gok">${esc(T('Utwórz GIF'))}</button><button type="button" class="btn off" id="gno">${esc(T('Anuluj'))}</button></div>`);
    src.bind(b, () => { $('#gok').disabled = files.length < 2; });
    $('#gno').onclick = closeDialog;
    $('#gok').onclick = async () => {
      const mx = +$('#gs').value, delay = +$('#gd').value, loop = $('#gl').checked;
      const bar = progress(b); $('#gok').disabled = true;
      await loadScript('lib/gifenc.js'); const G = window.gifenc;
      let W = 0, H = 0; const enc = G.GIFEncoder();
      for (let i = 0; i < files.length; i++) {
        bar(i / files.length, files[i].name);
        try {
          let c = await canvasOf(files[i]);
          if (!W) { const z = C.fit(c.width, c.height, { mode: 'max', max: mx }); W = z.w; H = z.h; }
          const f = blank(W, H), x = f.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
          const s = Math.min(W / c.width, H / c.height), dw = c.width * s, dh = c.height * s; x.imageSmoothingQuality = 'high';
          x.drawImage(c.width > dw * 2 ? resample(c, Math.round(dw), Math.round(dh)) : c, (W - dw) / 2, (H - dh) / 2, dw, dh);
          const d = x.getImageData(0, 0, W, H).data, pal = G.quantize(d, 256), ix = G.applyPalette(d, pal);
          enc.writeFrame(ix, W, H, { palette: pal, delay, repeat: loop ? 0 : -1 });
        } catch (e) { /* pomiń */ }
        await nextFrame();
      }
      enc.finish(); bar(1, ''); closeDialog();
      await writeOut(T('Animacja') + '.gif', 'gif', enc.bytes(), false);
    };
  }
  async function gifFrames() {
    if (!srcBlob || !window.ImageDecoder) return;
    busy(true);
    try {
      const dec = new ImageDecoder({ data: await srcBlob.arrayBuffer(), type: srcBlob.type || C.mimeOf(cur().name) });
      await dec.tracks.ready; const n = dec.tracks.selectedTrack.frameCount, files = [], st = C.stem(cur().name);
      for (let i = 0; i < n; i++) {
        const { image } = await dec.decode({ frameIndex: i });
        const c = blank(image.displayWidth, image.displayHeight); c.getContext('2d').drawImage(image, 0, 0); image.close();
        files.push({ name: `${st}_${String(i + 1).padStart(3, '0')}.png`, data: await encode(c, 'png'), mime: 'image/png' });
      }
      busy(false);
      await saveMany(files, st + '-klatki.zip');
      toast(T('Zdjęcia: {n}', { n: num(files.length) }));
    } catch (e) { busy(false); toast(T('Nie udało się zapisać pliku.')); }
  }

  /* ---------- znak wodny ---------- */
  const WM0 = { kind: 'text', text: '© ' + new Date().getFullYear(), color: '#ffffff', op: 70, size: 5, pos: 'br', logo: '' };
  const wmCfg = () => Object.assign({}, WM0, store.get('wm', {}));
  let wmLogo = null, wmLogoSrc = '';
  async function wmLogoImg(cfg) {
    if (!cfg.logo) return null;
    if (wmLogoSrc !== cfg.logo) { const im = new Image(); im.src = cfg.logo; await im.decode(); wmLogo = im; wmLogoSrc = cfg.logo; }
    return wmLogo;
  }
  async function wmApply(src, cfg) {
    const c = toCanvas(src), x = c.getContext('2d'), m = Math.round(Math.min(c.width, c.height) * 0.025);
    x.globalAlpha = cfg.op / 100;
    let w, h, draw;
    if (cfg.kind === 'logo') {
      const im = await wmLogoImg(cfg); if (!im) return c;
      w = (c.width * cfg.size * 3) / 100; h = (im.naturalHeight / im.naturalWidth) * w;
      draw = (px, py) => x.drawImage(im, px, py, w, h);
    } else {
      const fs = Math.max(8, (Math.min(c.width, c.height) * cfg.size) / 100);
      x.font = `600 ${fs}px "Segoe UI", system-ui, sans-serif`; x.textBaseline = 'top';
      w = x.measureText(cfg.text).width; h = fs * 1.1;
      x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = fs / 8; x.fillStyle = cfg.color;
      draw = (px, py) => x.fillText(cfg.text, px, py);
    }
    if (cfg.pos === 'tile') {
      x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-Math.PI / 6); x.translate(-c.width, -c.height);
      for (let yy = 0; yy < c.height * 2; yy += h * 4) for (let xx = (yy / (h * 4)) % 2 ? w : 0; xx < c.width * 2; xx += w * 2) draw(xx, yy);
      x.restore();
    } else {
      const px = cfg.pos[1] === 'l' ? m : cfg.pos[1] === 'c' ? (c.width - w) / 2 : c.width - w - m;
      const py = cfg.pos[0] === 't' ? m : cfg.pos[0] === 'm' ? (c.height - h) / 2 : c.height - h - m;
      draw(px, py);
    }
    return c;
  }
  function wmDlg() {
    const cfg = wmCfg(), P = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];
    const b = openDialog(T('Znak wodny'), `<div class="seg" id="wk"><button type="button" data-k="text"${cfg.kind === 'text' ? ' class="on"' : ''}>${esc(T('Tekst'))}</button><button type="button" data-k="logo"${cfg.kind === 'logo' ? ' class="on"' : ''}>${esc(T('Logo (obraz)'))}</button></div>
      <div id="wtx"><label class="fld">${esc(T('Tekst'))}<input type="text" id="wt" value="${esc(cfg.text)}"></label><label class="fld">${esc(T('Kolor'))}<input type="color" id="wc" value="${cfg.color}"></label></div>
      <div id="wlg"><div class="row"><button type="button" class="btn off" id="wl">${esc(T('Wybierz logo…'))}</button><img id="wli" alt="" class="wli"></div></div>
      <label class="sl"><span>${esc(T('Krycie'))}</span><input type="range" id="wo" min="10" max="100" value="${cfg.op}"><output id="woo">${cfg.op}%</output></label>
      <label class="sl"><span>${esc(T('Rozmiar'))}</span><input type="range" id="ws" min="1" max="20" value="${cfg.size}"><output id="wso">${cfg.size}</output></label>
      <div class="row"><div class="pos" id="wp">${P.map((p) => `<button type="button" data-p="${p}"${p === cfg.pos ? ' class="on"' : ''}></button>`).join('')}</div><label class="chk"><input type="checkbox" id="wtile"${cfg.pos === 'tile' ? ' checked' : ''}> ${esc(T('Powtarzaj na całym zdjęciu'))}</label></div>
      <p class="hint">${esc(T('Te same ustawienia można użyć w konwersji wsadowej.'))}</p>
      <div class="row end"><button type="button" class="btn" id="wok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="wno">${esc(T('Anuluj'))}</button></div>`, 'side');
    const read = () => { cfg.text = $('#wt').value; cfg.color = $('#wc').value; cfg.op = +$('#wo').value; cfg.size = +$('#ws').value; if ($('#wtile').checked) cfg.pos = 'tile'; else if (cfg.pos === 'tile') cfg.pos = 'br'; $('#woo').textContent = cfg.op + '%'; $('#wso').textContent = cfg.size; $('#wtx').hidden = cfg.kind !== 'text'; $('#wlg').hidden = cfg.kind !== 'logo'; if (cfg.logo) $('#wli').src = cfg.logo; };
    let tm = 0; const base = thumbCanvas(work, 1600);
    const pv = () => { read(); clearTimeout(tm); tm = setTimeout(async () => { const r = await wmApply(base, cfg); preview = r; draw(); }, 60); };
    b.querySelector('#wk').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; cfg.kind = x.dataset.k; b.querySelectorAll('#wk button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    b.querySelector('#wp').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; cfg.pos = x.dataset.p; $('#wtile').checked = false; b.querySelectorAll('#wp button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    b.querySelectorAll('input').forEach((x) => { x.oninput = pv; x.onchange = pv; });
    $('#wl').onclick = async () => {
      const r = await pickFiles(); if (!r || !r.length) return;
      try { const c = thumbCanvas(await canvasOf(r[0]), 600); cfg.logo = c.toDataURL('image/png'); cfg.kind = 'logo'; b.querySelectorAll('#wk button').forEach((y) => y.classList.toggle('on', y.dataset.k === 'logo')); pv(); } catch (e) { toast(T('Nie udało się otworzyć „{n}”.', { n: r[0].name })); }
    };
    dlgClose = () => { preview = null; draw(); };
    $('#wno').onclick = closeDialog;
    $('#wok').onclick = async () => { read(); store.set('wm', cfg); closeDialog(); busy(true); try { commit(await wmApply(work, cfg), true); } finally { busy(false); } };
    pv();
  }

  /* ---------- gumka do obiektów ---------- */
  async function eraseStroke(sh) {
    const W = sh.w * 3, pad = Math.ceil(W * 3 + 8);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of sh.pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); x1 = Math.min(work.width, Math.ceil(x1 + pad)); y1 = Math.min(work.height, Math.ceil(y1 + pad));
    const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) { draw(); return; }
    busy(true); await nextFrame();
    try {
      const mk = blank(w, h), mx = mk.getContext('2d', { willReadFrequently: true });
      mx.strokeStyle = '#fff'; mx.lineWidth = W; mx.lineCap = 'round'; mx.lineJoin = 'round'; mx.beginPath();
      mx.moveTo(sh.pts[0].x - x0, sh.pts[0].y - y0); for (const p of sh.pts) mx.lineTo(p.x - x0, p.y - y0); mx.stroke();
      const md = mx.getImageData(0, 0, w, h).data, mask = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) mask[i] = md[i * 4 + 3] > 40 ? 1 : 0;
      const c = toCanvas(work), cx = c.getContext('2d', { willReadFrequently: true }), d = cx.getImageData(x0, y0, w, h);
      C.inpaint(d, mask); cx.putImageData(d, x0, y0);
      commit(c, true);
    } finally { busy(false); }
  }

  /* ---------- prostowanie horyzontu: obrót i przycięcie pustych rogów ---------- */
  function straighten(deg) {
    if (!work || Math.abs(deg) < 0.05) return;
    const a = (Math.abs(deg) * Math.PI) / 180, w = work.width, h = work.height, cs = Math.cos(a), sn = Math.sin(a);
    const k = Math.min(w / (w * cs + h * sn), h / (w * sn + h * cs)), cw = Math.floor(w * k), ch = Math.floor(h * k);
    const c = blank(cw, ch), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.translate(cw / 2, ch / 2); x.rotate((deg * Math.PI) / 180); x.drawImage(work, -w / 2, -h / 2);
    commit(c); toast(T('Obrócono o {a}°', { a: num(deg, 1) }));
  }

  /* ---------- perspektywa: 4 rogi kartki → prostokąt ---------- */
  let persp = null; // [{x,y}x4] w pikselach obrazu: lewy górny, prawy górny, prawy dolny, lewy dolny
  function setPersp(on) {
    if (on && !work) return;
    if (on) { setCrop(false); setDraw(false); const mx = work.width * 0.08, my = work.height * 0.08; persp = [{ x: mx, y: my }, { x: work.width - mx, y: my }, { x: work.width - mx, y: work.height - my }, { x: mx, y: work.height - my }]; }
    else persp = null;
    const bar = $('#cropbar');
    if (persp) {
      bar.hidden = false;
      bar.innerHTML = `<span class="cs">${esc(T('Przeciągnij rogi na rogi kartki'))}</span><button type="button" class="btn" id="psOk">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="psNo">${esc(T('Anuluj'))}</button>`;
      $('#psOk').onclick = applyPersp; $('#psNo').onclick = () => setPersp(false);
    } else if (!cropMode) bar.hidden = true;
    draw();
  }
  async function applyPersp() {
    const q = persp; if (!q) return;
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const w = Math.round(Math.max(d(q[0], q[1]), d(q[3], q[2]))), h = Math.round(Math.max(d(q[0], q[3]), d(q[1], q[2])));
    setPersp(false); busy(true); await nextFrame();
    try {
      const src = work.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, work.width, work.height);
      const out = C.warp(src, q.map((p) => [p.x, p.y]), w, h), c = blank(w, h); c.getContext('2d').putImageData(out, 0, 0);
      commit(c); zoom = 0; draw();
    } finally { busy(false); }
  }
  function drawPersp(v) {
    if (!persp) return;
    const P = persp.map((p) => [v.x + p.x * v.s, v.y + p.y * v.s]);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.moveTo(P[0][0], P[0][1]); for (let i = 3; i >= 0; i--) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath(); ctx.fill('evenodd');
    ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    for (const p of P) { ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, Math.PI * 2); ctx.fillStyle = '#f08a24'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function perspHit(px, py) { if (!persp) return -1; const v = viewRect(); for (let i = 0; i < 4; i++) if (Math.hypot(v.x + persp[i].x * v.s - px, v.y + persp[i].y * v.s - py) < 22) return i; return -1; }

  /* ---------- zdjęcia do dowodu na wydruk ---------- */
  function idDlg() {
    const F = [['pl', '35 × 45 mm (PL, UE)', 35, 45], ['us', '2 × 2 in (USA)', 50.8, 50.8], ['cn', '33 × 48 mm (CN)', 33, 48], ['sq', '30 × 40 mm', 30, 40]];
    const b = openDialog(T('Zdjęcia do dowodu na wydruk'), `<label class="fld">${esc(T('Format zdjęcia'))}<select id="if">${F.map((f) => `<option value="${f[0]}">${f[1]}</option>`).join('')}</select></label>
      <label class="fld">${esc(T('Papier'))}<select id="ipa"><option value="10x15">10 × 15 cm</option><option value="a4">A4</option><option value="one">${esc(T('Jedno zdjęcie'))}</option></select></label>
      <label class="chk"><input type="checkbox" id="ic" checked> ${esc(T('Linie cięcia'))}</label>
      <p class="hint">${esc(T('Najpierw wykadruj twarz (Kadruj → 35×45). Bez kadru program weźmie środek zdjęcia.'))}</p>
      <div class="row end"><button type="button" class="btn" id="iok">${esc(T('Utwórz'))}</button><button type="button" class="btn off" id="ino">${esc(T('Anuluj'))}</button></div>`);
    $('#ino').onclick = closeDialog;
    $('#iok').onclick = async () => {
      const f = F.find((x) => x[0] === $('#if').value), paper = $('#ipa').value, cut = $('#ic').checked; closeDialog();
      const DPI = 300, mmPx = (mm) => Math.round((mm / 25.4) * DPI), pw = mmPx(f[2]), ph = mmPx(f[3]);
      let src = work, r = f[2] / f[3];
      const s0 = sel && sel.w && sel.h ? sel : null;
      let sx = 0, sy = 0, sw = src.width, sh = src.height;
      if (s0) { sx = s0.x; sy = s0.y; sw = s0.w; sh = s0.h; }
      if (sw / sh > r) { const nw = sh * r; sx += (sw - nw) / 2; sw = nw; } else { const nh = sw / r; sy += (sh - nh) / 2; sh = nh; }
      const one = blank(pw, ph); const ox = one.getContext('2d'); ox.imageSmoothingQuality = 'high';
      const cr = blank(Math.round(sw), Math.round(sh)); cr.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, cr.width, cr.height);
      ox.drawImage(resample(cr, Math.min(cr.width, pw * 2), Math.min(cr.height, ph * 2)), 0, 0, pw, ph);
      let out = one;
      if (paper !== 'one') {
        const PW = paper === 'a4' ? mmPx(210) : mmPx(102), PH = paper === 'a4' ? mmPx(297) : mmPx(152), g = mmPx(3);
        const cols = Math.max(1, Math.floor((PW - g) / (pw + g))), rows = Math.max(1, Math.floor((PH - g) / (ph + g)));
        out = blank(PW, PH); const x = out.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, PW, PH);
        const ox0 = (PW - cols * pw - (cols - 1) * g) / 2, oy0 = (PH - rows * ph - (rows - 1) * g) / 2;
        for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) x.drawImage(one, Math.round(ox0 + cc * (pw + g)), Math.round(oy0 + rr * (ph + g)));
        if (cut) {
          x.strokeStyle = '#bbb'; x.lineWidth = 2; x.setLineDash([12, 10]); x.beginPath();
          for (let cc = 0; cc <= cols; cc++) { const xx = Math.round(ox0 + cc * (pw + g) - g / 2); x.moveTo(xx, 0); x.lineTo(xx, PH); }
          for (let rr = 0; rr <= rows; rr++) { const yy = Math.round(oy0 + rr * (ph + g) - g / 2); x.moveTo(0, yy); x.lineTo(PW, yy); }
          x.stroke();
        }
      }
      out.dpi = DPI;
      await openCanvas(out, T('Zdjęcia do dowodu') + '.jpg');
      work.dpi = DPI;
    };
  }

  /* ---------- zmiana daty zdjęcia (EXIF, bez przekodowania) ---------- */
  function dateDlg() {
    const it = cur(); if (!it) return;
    const t0 = C.parseExifDate(meta && meta.taken) || new Date(it.mtime || Date.now());
    const loc = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    const b = openDialog(T('Zmień datę zdjęcia'), `<div class="seg" id="dm"><button type="button" data-m="set" class="on">${esc(T('Ustaw datę'))}</button><button type="button" data-m="shift">${esc(T('Przesuń o…'))}</button></div>
      <label class="fld" id="dsl">${esc(T('Data wykonania'))}<input type="datetime-local" step="1" id="dv" value="${loc(t0)}"></label>
      <div class="grid2" id="dsh" hidden><label class="fld">${esc(T('Godziny'))}<input type="number" id="dh" value="0"></label><label class="fld">${esc(T('Dni'))}<input type="number" id="dd" value="0"></label></div>
      <label class="chk" id="dal"${list.length > 1 ? '' : ' hidden'}><input type="checkbox" id="da"> ${esc(T('Wszystkie zdjęcia z listy ({n})', { n: num(list.length) }))}</label>
      <p class="hint">${esc(T('Dotyczy zdjęć JPG. Zdjęcie nie jest przekodowywane – zmienia się tylko zapisana data.'))}</p>
      <div class="row end"><button type="button" class="btn" id="dok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="dno">${esc(T('Anuluj'))}</button></div>`);
    let mode = 'set';
    b.querySelector('#dm').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; mode = x.dataset.m; b.querySelectorAll('#dm button').forEach((y) => y.classList.toggle('on', y === x)); $('#dsl').hidden = mode !== 'set'; $('#dsh').hidden = mode !== 'shift'; if (mode === 'shift') $('#da').checked = true; };
    $('#dno').onclick = closeDialog;
    $('#dok').onclick = async () => {
      const all = $('#da').checked, items = all ? list.slice() : [it], target = new Date($('#dv').value), shift = ((+$('#dh').value || 0) + (+$('#dd').value || 0) * 24) * 3600e3;
      closeDialog(); busy(true); let ok = 0, bad = 0;
      for (const x of items) {
        try {
          if (!/jpe?g|jfif/i.test(C.ext(x.name))) { bad++; continue; }
          const bytes = new Uint8Array(await (await blobOf(x)).arrayBuffer());
          const old = C.parseExifDate((C.exif(bytes) || {}).taken) || new Date(x.mtime || Date.now());
          const nd = mode === 'set' ? target : new Date(old.getTime() + shift);
          if (isNaN(nd)) { bad++; continue; }
          const out = C.setJpegDate(bytes, C.exifDate(nd)); if (!out) { bad++; continue; }
          if (x.path && D) await D.write(x.path, out);
          else if (x.handle && x.handle.createWritable) { const w = await x.handle.createWritable(); await w.write(out); await w.close(); }
          else if (android) { const r = await call('save', x.name, 'image/jpeg', b64(out)); if (!r || !r.ok) throw new Error('save'); }
          else download(x.name, new Blob([out], { type: 'image/jpeg' }));
          x.blob = null; decoded.delete(x); if (x.size) x.size = out.length; ok++;
        } catch (e) { bad++; }
      }
      busy(false);
      toast(T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(bad) }) + (android ? ' – ' + outDir() : ''), 4000);
      if (!dirty) show(idx, true);
    };
  }

  /* ---------- szukanie duplikatów ---------- */
  async function dupDlg() {
    const b = openDialog(T('Szukaj duplikatów'), `<div id="dg"></div><div class="row end"><button type="button" class="btn off" id="dgx">${esc(T('Zamknij'))}</button></div>`, 'wide');
    $('#dgx').onclick = closeDialog;
    const bar = progress(b), items = list.slice(), hashes = [], colors = [];
    let stop = false; dlgClose = () => { stop = true; };
    for (let i = 0; i < items.length && !stop; i++) {
      bar(i / items.length, items[i].name);
      try {
        const blob = await blobOf(items[i]); let bm;
        try { bm = await createImageBitmap(blob, { resizeWidth: 9, resizeHeight: 8, resizeQuality: 'medium' }); } catch (e) { const c = await decode(blob, items[i].name); bm = blank(9, 8); bm.getContext('2d').drawImage(c, 0, 0, 9, 8); }
        const c = blank(9, 8), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0, 9, 8);
        const d = x.getImageData(0, 0, 9, 8).data, g = new Float32Array(72); for (let k = 0; k < 72; k++) g[k] = d[k * 4] * 0.299 + d[k * 4 + 1] * 0.587 + d[k * 4 + 2] * 0.114;
        hashes.push(C.dhash(g)); let cr = 0, cg = 0, cb = 0; for (let k = 0; k < 72; k++) { cr += d[k * 4]; cg += d[k * 4 + 1]; cb += d[k * 4 + 2]; } colors.push([cr / 72, cg / 72, cb / 72]); if (!items[i].size) items[i].size = blob.size;
      } catch (e) { hashes.push(null); colors.push(null); }
      if (i % 8 === 7) await nextFrame();
    }
    if (stop) return;
    bar(1, '');
    const gs = C.groups(hashes, 6, colors, 36), el = $('#dg');
    if (!gs.length) { el.innerHTML = `<p class="q">${esc(T('Nie znaleziono podobnych zdjęć.'))}</p>`; return; }
    el.innerHTML = `<p class="hint">${esc(T('Grupy podobnych zdjęć: {n}. Zaznaczone są kopie – największe zdjęcie z grupy zostaje.', { n: num(gs.length) }))}</p>` + gs.map((g, gi) => {
      const keep = g.slice().sort((a, b2) => (items[b2].size || 0) - (items[a].size || 0))[0];
      return `<div class="dupg">${g.map((i) => `<label class="dupi"><span class="ti" data-i="${i}"></span><span class="tn">${esc(items[i].name)}</span><small>${C.fmtSize(items[i].size || 0)}</small>${desktop && items[i].path ? `<input type="checkbox" data-i="${i}"${i !== keep ? ' checked' : ''}>` : ''}</label>`).join('')}</div>`;
    }).join('') + (desktop ? `<div class="row"><button type="button" class="btn" id="dgdel">${esc(T('Przenieś zaznaczone do Kosza'))}</button></div>` : '');
    el.querySelectorAll('.ti').forEach(async (t) => {
      const it = items[+t.dataset.i];
      t.onclick = () => { const k = list.indexOf(it); if (k >= 0) { closeDialog(); show(k); } };
      try { let u = thumbCache.get(it); if (!u) { const c = thumbCanvas(await canvasOf(it), 160); u = c.toDataURL('image/jpeg', 0.7); thumbCache.set(it, u); } t.style.backgroundImage = `url("${u}")`; } catch (e) { /* bez miniatury */ }
    });
    if ($('#dgdel')) $('#dgdel').onclick = async () => {
      const sel2 = Array.from(el.querySelectorAll('input[type=checkbox]:checked')).map((x) => items[+x.dataset.i]);
      if (!sel2.length) return;
      const r = await ask(T('Usuń plik'), T('Przenieść do Kosza zaznaczone pliki: {n}?', { n: num(sel2.length) }), [T('Usuń'), T('Anuluj')]);
      if (r !== 0) return;
      let ok = 0; for (const it of sel2) if (await D.trash(it.path)) { ok++; const k = list.indexOf(it); if (k >= 0) list.splice(k, 1); }
      toast(T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(sel2.length - ok) }));
      if (!list.length) { idx = -1; work = null; renderEmpty(); } else { idx = Math.min(idx, list.length - 1); }
      renderStrip(); show(Math.max(0, idx), true);
    };
  }


  /* ---------- usuwanie tła (sieć U²-Net lite, działa na urządzeniu) ---------- */
  let bgSess = null;
  async function ortReady() {
    await loadScript('lib/ort.wasm.min.js');
    const ort = window.ort;
    ort.env.wasm.wasmPaths = new URL('lib/', location.href).href;
    ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
    return ort;
  }
  const models = {};
  async function model(file) {
    if (!models[file]) models[file] = (async () => { const ort = await ortReady(); const buf = await (await fetch('lib/' + file)).arrayBuffer(); return ort.InferenceSession.create(buf, { executionProviders: ['wasm'] }); })();
    try { return await models[file]; } catch (e) { delete models[file]; throw e; }
  }
  async function bgModel() { if (!bgSess) bgSess = await model('u2netp.onnx'); return bgSess; }
  /* Maska pierwszego planu (płótno w rozmiarze zdjęcia, kanał alfa = 0..255) */
  async function bgMask(src) {
    const sess = await bgModel(), ort = window.ort, S = 320;
    const c = blank(S, S), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(thumbCanvas(src, 1024), 0, 0, S, S);
    const d = x.getImageData(0, 0, S, S).data; let mx = 1; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]);
    const M = [0.485, 0.456, 0.406], SD = [0.229, 0.224, 0.225], inp = new Float32Array(3 * S * S);
    for (let i = 0, p = 0; i < S * S; i++, p += 4) for (let k = 0; k < 3; k++) inp[k * S * S + i] = (d[p + k] / mx - M[k]) / SD[k];
    const feeds = {}; feeds[sess.inputNames[0]] = new ort.Tensor('float32', inp, [1, 3, S, S]);
    const out = await sess.run(feeds), m = out[sess.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < S * S; i++) { lo = Math.min(lo, m[i]); hi = Math.max(hi, m[i]); }
    const mc = blank(S, S), mx2 = mc.getContext('2d'), md = mx2.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const v = (m[i] - lo) / (hi - lo || 1); md.data[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((v - 0.05) * 1.15 * 255))); }
    mx2.putImageData(md, 0, 0);
    const full = blank(src.width, src.height), fx = full.getContext('2d'); fx.imageSmoothingQuality = 'high'; fx.filter = `blur(${Math.max(0.5, src.width / 1500)}px)`; fx.drawImage(mc, 0, 0, src.width, src.height);
    return full;
  }
  function bgCompose(src, mask, mode, color) {
    const fg = toCanvas(src), fx = fg.getContext('2d'); fx.globalCompositeOperation = 'destination-in'; fx.drawImage(mask, 0, 0);
    if (mode === 'none') return fg;
    const c = blank(src.width, src.height), x = c.getContext('2d');
    if (mode === 'blur') { x.filter = `blur(${Math.max(4, Math.round(Math.max(src.width, src.height) / 120))}px)`; x.drawImage(src, 0, 0); x.filter = 'none'; }
    else if (mode === 'gray') { x.filter = 'grayscale(1)'; x.drawImage(src, 0, 0); x.filter = 'none'; }
    else { x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(fg, 0, 0);
    return c;
  }
  async function bgDlg() {
    if (!work) return;
    const b = openDialog(T('Usuń tło'), `<p class="hint" id="bgs">${esc(T('Wczytywanie modelu…'))}</p>
      <div class="seg" id="bgm"><button type="button" data-m="none" class="on">${esc(T('Przezroczyste'))}</button><button type="button" data-m="color">${esc(T('Kolor'))}</button><button type="button" data-m="blur">${esc(T('Rozmyte'))}</button><button type="button" data-m="gray">${esc(T('Szare'))}</button></div>
      <label class="fld" id="bgcl" hidden>${esc(T('Kolor'))}<input type="color" id="bgc" value="#ffffff"></label>
      <p class="hint">${esc(T('Najlepiej działa na zdjęciach osób, zwierząt i produktów. Zapisz jako PNG, żeby zachować przezroczystość.'))}</p>
      <div class="row end"><button type="button" class="btn" id="bgok" disabled>${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="bgno">${esc(T('Anuluj'))}</button></div>`, 'side');
    let mode = 'none', mask = null, small = null, smask = null, closed = false;
    dlgClose = () => { closed = true; preview = null; draw(); };
    $('#bgno').onclick = closeDialog;
    const pv = () => { if (!smask) return; $('#bgcl').hidden = mode !== 'color'; preview = bgCompose(small, smask, mode, $('#bgc').value); draw(); };
    b.querySelector('#bgm').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; mode = x.dataset.m; b.querySelectorAll('#bgm button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    $('#bgc').oninput = pv;
    try {
      busy(true);
      mask = await bgMask(work);
      if (closed) return;
      small = thumbCanvas(work, 1600); smask = blank(small.width, small.height); smask.getContext('2d').drawImage(mask, 0, 0, small.width, small.height);
      $('#bgs').textContent = T('Gotowe – wybierz tło.'); $('#bgok').disabled = false; pv();
    } catch (e) { if (!closed) $('#bgs').textContent = T('Nie udało się uruchomić usuwania tła na tym urządzeniu.'); }
    finally { busy(false); }
    $('#bgok').onclick = () => { const m = mode, col = $('#bgc').value; closeDialog(); commit(bgCompose(work, mask, m, col), true); if (m === 'none') store.set('fmt', 'png'); };
  }


  /* ====================== 1.4.0: PDF → zdjęcia, porównanie, pipeta, paleta, filtry, krzywe, odszumianie, memy ====================== */
  async function pdf2imgDlg() {
    let files = list.filter((x) => x.pdfOf).map((x) => x.pdfOf).filter((v, i, a) => a.indexOf(v) === i);
    const src = srcRow(() => files, (r) => { files = r.filter((x) => C.ext(x.name) === 'pdf'); });
    const b = openDialog(T('PDF → zdjęcia'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Format'))}<select id="xf"><option value="jpg">JPG</option><option value="png">PNG</option></select></label>
      <label class="fld">${esc(T('Jakość wydruku (DPI)'))}<select id="xd"><option>96</option><option selected>150</option><option>200</option><option>300</option></select></label></div>
      <div class="row end"><button type="button" class="btn" id="xok">${esc(T('Konwertuj'))}</button><button type="button" class="btn off" id="xno">${esc(T('Anuluj'))}</button></div>`);
    src.bind(b, () => { b.querySelector('.srcn').textContent = T('Pliki PDF: {n}', { n: num(files.length) }); $('#xok').disabled = !files.length; });
    $('#xno').onclick = closeDialog;
    $('#xok').onclick = async () => {
      const fmt = $('#xf').value, dpi = +$('#xd').value, bar = progress(b), out = []; $('#xok').disabled = true;
      for (const f of files) {
        try {
          const doc = await pdfDoc(f);
          for (let n = 1; n <= doc.numPages; n++) { bar(n / doc.numPages, `${f.name}: ${n} / ${doc.numPages}`); const c = await pdfPage(doc, n, dpi); out.push({ name: `${C.stem(f.name)}_${String(n).padStart(3, '0')}.${fmt}`, data: await encode(c, fmt, 0.92), mime: MIME_OUT[fmt] }); await nextFrame(); }
        } catch (e) { toast(T('Nie udało się otworzyć „{n}”.', { n: f.name })); }
      }
      closeDialog(); if (out.length) { await saveMany(out, C.stem(files[0].name) + '.zip'); toast(T('Zdjęcia: {n}', { n: num(out.length) })); }
    };
  }

  /* ---------- porównanie przed i po (suwak) ---------- */
  let compare = false, cmpX = 0.5;
  function setCompare(on) { compare = !!on && !!work; if (compare) { setCrop(false); setDraw(false); } if (compare) toast(T('Przeciągnij suwak, żeby porównać. Esc kończy.'), 3000); draw(); }
  function drawCompare(v) {
    if (!compare) return;
    const orig = clean || hist[0] || work, sx = v.x + v.w * cmpX;
    ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, sx - v.x, v.h); ctx.clip(); ctx.drawImage(orig, v.x, v.y, v.w, v.h); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.fillRect(sx - 1, v.y, 2, v.h);
    ctx.beginPath(); ctx.arc(sx, v.y + v.h / 2, 14, 0, Math.PI * 2); ctx.fillStyle = '#f08a24'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '600 12px system-ui'; ctx.textBaseline = 'top';
    const lb = (t, x, al) => { ctx.textAlign = al; ctx.fillStyle = 'rgba(0,0,0,.55)'; const w = ctx.measureText(t).width + 12; ctx.fillRect(al === 'left' ? x : x - w, v.y + 8, w, 20); ctx.fillStyle = '#fff'; ctx.fillText(t, al === 'left' ? x + 6 : x - 6, v.y + 12); };
    lb(T('Przed'), v.x + 8, 'left'); lb(T('Po'), v.x + v.w - 8, 'right'); ctx.textAlign = 'left';
  }

  /* ---------- pipeta ---------- */
  let picker = false, pickData = null;
  function setPicker(on) {
    picker = !!on && !!work; pickData = picker ? work.getContext('2d', { willReadFrequently: true }) : null;
    const b = $('#pickbar'); b.hidden = !picker; if (picker) b.innerHTML = `<span class="sw"></span><code>—</code><button type="button" class="btn off" id="pkx">${esc(T('Zamknij'))}</button>`;
    if (picker) $('#pkx').onclick = () => setPicker(false);
    if (picker) { setCrop(false); setDraw(false); }
  }
  function pickAt(px, py, copy) {
    const p = imgPt(px, py); if (p.x < 0 || p.y < 0 || p.x >= work.width || p.y >= work.height) return;
    const d = pickData.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data, h = C.hex(d[0], d[1], d[2]);
    $('#pickbar .sw').style.background = h; $('#pickbar code').textContent = `${h}  ·  RGB ${d[0]}, ${d[1]}, ${d[2]}`;
    if (copy) { try { navigator.clipboard.writeText(h); toast(T('Skopiowano: {t}', { t: h })); } catch (e) { /* bez schowka */ } }
  }

  /* ---------- paleta kolorów ---------- */
  function paletteDlg() {
    const t = thumbCanvas(work, 300), d = t.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, t.width, t.height).data, pal = C.palette(d, 8);
    const b = openDialog(T('Paleta kolorów zdjęcia'), `<div class="pal">${pal.map((c) => { const h = C.hex(c[0], c[1], c[2]); return `<button type="button" data-h="${h}"><span style="background:${h}"></span><b>${h}</b><small>RGB ${c[0]}, ${c[1]}, ${c[2]} · ${Math.round(c[3] * 100)}%</small></button>`; }).join('')}</div><p class="hint">${esc(T('Kliknij kolor, żeby skopiować jego kod.'))}</p>`);
    b.querySelectorAll('[data-h]').forEach((x) => { x.onclick = () => { try { navigator.clipboard.writeText(x.dataset.h); toast(T('Skopiowano: {t}', { t: x.dataset.h })); } catch (e) { /* bez schowka */ } }; });
  }

  /* ---------- filtry jednym kliknięciem ---------- */
  const PRESETS = [
    ['Oryginał', null],
    ['Żywy', { saturation: 35, contrast: 12 }],
    ['Ciepły', { temp: 35, saturation: 8 }],
    ['Chłodny', { temp: -35, contrast: 6 }],
    ['Vintage', { saturation: -35, contrast: -12, brightness: 6, temp: 25, fade: 28, vig: true }],
    ['Czarno-biały', { gray: true, contrast: 18 }],
    ['Noir', { gray: true, contrast: 45, brightness: -6, vig: true }],
    ['Sepia', { sepia: true }],
    ['Matowy', { contrast: -18, fade: 35, saturation: -10 }],
    ['Dramatyczny', { contrast: 38, saturation: -15, brightness: -5, vig: true }],
    ['Jasny', { brightness: 18, contrast: -6, gamma: 1.15 }],
    ['Zachód słońca', { temp: 55, tint: 12, saturation: 15, contrast: 8 }],
  ];
  function presetApply(d, o, k) {
    if (!o) return;
    const orig = k < 1 ? new Uint8ClampedArray(d.data) : null;
    if (o.temp || o.tint) { const g = C.wbGains(o.temp, o.tint), I = C.levelsLut(0, 1, 255); C.applyLuts(d.data, I, I, I, I, g); }
    C.adjust(d.data, { brightness: o.brightness || 0, contrast: o.contrast || 0, saturation: o.saturation || 0, gamma: o.gamma || 1, hue: 0 });
    if (o.fade) { const f = o.fade * 0.6; for (let i = 0; i < d.data.length; i += 4) for (let c = 0; c < 3; c++) d.data[i + c] = f + d.data[i + c] * (1 - f / 255); }
    if (o.gray) C.gray(d.data); if (o.sepia) C.sepia(d.data); if (o.vig) C.vignette(d.data, d.width, d.height);
    if (orig) for (let i = 0; i < d.data.length; i++) d.data[i] = orig[i] + (d.data[i] - orig[i]) * k;
  }
  function filtersDlg() {
    const small = thumbCanvas(work, 140), base = thumbCanvas(work, 1600);
    const b = openDialog(T('Filtry'), `<div class="presets2">${PRESETS.map((p2, i) => `<button type="button" data-i="${i}"${i ? '' : ' class="on"'}><canvas width="${small.width}" height="${small.height}"></canvas><span>${esc(T(p2[0]))}</span></button>`).join('')}</div>
      <label class="sl"><span>${esc(T('Siła'))}</span><input type="range" id="fk" min="0" max="100" value="100"><output id="fko">100%</output></label>
      <div class="row end"><button type="button" class="btn" id="fok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="fno">${esc(T('Anuluj'))}</button></div>`, 'side wide2');
    let cur2 = 0;
    b.querySelectorAll('.presets2 button').forEach((x) => {
      const cv2 = x.querySelector('canvas'), cx2 = cv2.getContext('2d', { willReadFrequently: true }); cx2.drawImage(small, 0, 0);
      const d = cx2.getImageData(0, 0, cv2.width, cv2.height); presetApply(d, PRESETS[+x.dataset.i][1], 1); cx2.putImageData(d, 0, 0);
      x.onclick = () => { cur2 = +x.dataset.i; b.querySelectorAll('.presets2 button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    });
    const pv = () => { const k = +$('#fk').value / 100; $('#fko').textContent = Math.round(k * 100) + '%'; preview = pixels((d) => presetApply(d, PRESETS[cur2][1], k), base); draw(); };
    $('#fk').oninput = pv;
    dlgClose = () => { preview = null; draw(); };
    $('#fno').onclick = closeDialog;
    $('#fok').onclick = async () => { const k = +$('#fk').value / 100, o = PRESETS[cur2][1]; closeDialog(); if (!o) return; busy(true); await nextFrame(); try { commit(pixels((d) => presetApply(d, o, k), work, sel && sel.w && sel.h ? sel : null), true); } finally { busy(false); } };
  }

  /* ---------- krzywe, poziomy, balans bieli ---------- */
  function curvesDlg() {
    const base = thumbCanvas(work, 1600), bd = base.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, base.width, base.height);
    const st = { ch: 'rgb', pts: { rgb: [[0, 0], [255, 255]], r: [[0, 0], [255, 255]], g: [[0, 0], [255, 255]], b: [[0, 0], [255, 255]] }, lv: { rgb: [0, 1, 255], r: [0, 1, 255], g: [0, 1, 255], b: [0, 1, 255] }, temp: 0, tint: 0 };
    const hist = { rgb: new Uint32Array(256), r: new Uint32Array(256), g: new Uint32Array(256), b: new Uint32Array(256) };
    for (let i = 0; i < bd.data.length; i += 4) { hist.r[bd.data[i]]++; hist.g[bd.data[i + 1]]++; hist.b[bd.data[i + 2]]++; hist.rgb[(bd.data[i] * 0.299 + bd.data[i + 1] * 0.587 + bd.data[i + 2] * 0.114) | 0]++; }
    const b = openDialog(T('Krzywe, poziomy i balans bieli'), `<div class="seg" id="kc"><button type="button" data-c="rgb" class="on">RGB</button><button type="button" data-c="r">R</button><button type="button" data-c="g">G</button><button type="button" data-c="b">B</button></div>
      <canvas id="kcv" width="256" height="256"></canvas>
      <p class="hint">${esc(T('Kliknij, żeby dodać punkt, przeciągnij, żeby go przesunąć, kliknij dwukrotnie, żeby usunąć.'))}</p>
      <div class="lv"><label>${esc(T('Czerń'))}<input type="number" id="l0" min="0" max="254" value="0"></label><label>Gamma<input type="number" id="l1" min="0.1" max="5" step="0.05" value="1"></label><label>${esc(T('Biel'))}<input type="number" id="l2" min="1" max="255" value="255"></label><button type="button" class="btn off" id="lauto">${esc(T('Automatycznie'))}</button></div>
      <label class="sl"><span>${esc(T('Temperatura'))}</span><input type="range" id="wt" min="-100" max="100" value="0"><output id="wto">0</output></label>
      <label class="sl"><span>${esc(T('Odcień'))}</span><input type="range" id="wn" min="-100" max="100" value="0"><output id="wno2">0</output></label>
      <div class="row"><button type="button" class="btn off" id="wgp">${ICO.pick}<span>${esc(T('Wskaż szary punkt'))}</span></button><button type="button" class="btn off" id="kres">${esc(T('Wyzeruj'))}</button></div>
      <div class="row end"><button type="button" class="btn" id="kok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="kno">${esc(T('Anuluj'))}</button></div>`, 'side');
    const cv2 = $('#kcv'), cx2 = cv2.getContext('2d');
    const luts = () => { const L = {}; for (const c of ['rgb', 'r', 'g', 'b']) { const cl = C.curveLut(st.pts[c]), ll = C.levelsLut(st.lv[c][0], st.lv[c][1], st.lv[c][2]); L[c] = new Uint8ClampedArray(256).map((_, i) => cl[ll[i]]); } return L; };
    const apply = (d) => { const L = luts(); C.applyLuts(d.data, L.rgb, L.r, L.g, L.b, st.temp || st.tint ? C.wbGains(st.temp, st.tint) : null); };
    const paint = () => {
      const h = hist[st.ch], mx = Math.max(...h) || 1, col = { rgb: '#888', r: '#e55', g: '#4b4', b: '#58f' }[st.ch];
      cx2.clearRect(0, 0, 256, 256); cx2.fillStyle = 'rgba(127,127,127,.25)'; for (let i = 0; i < 256; i++) { const v = Math.sqrt(h[i] / mx) * 256; cx2.fillRect(i, 256 - v, 1, v); }
      cx2.strokeStyle = 'rgba(127,127,127,.35)'; cx2.lineWidth = 1; cx2.beginPath(); for (let k = 1; k < 4; k++) { cx2.moveTo(k * 64, 0); cx2.lineTo(k * 64, 256); cx2.moveTo(0, k * 64); cx2.lineTo(256, k * 64); } cx2.stroke();
      const lut = C.curveLut(st.pts[st.ch]); cx2.strokeStyle = col; cx2.lineWidth = 2; cx2.beginPath(); for (let x = 0; x < 256; x++) cx2.lineTo(x, 255 - lut[x]); cx2.stroke();
      for (const p2 of st.pts[st.ch]) { cx2.beginPath(); cx2.arc(p2[0], 255 - p2[1], 5, 0, Math.PI * 2); cx2.fillStyle = '#fff'; cx2.fill(); cx2.strokeStyle = col; cx2.stroke(); }
    };
    let raf = 0; const pv = () => { paint(); if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const d = new ImageData(new Uint8ClampedArray(bd.data), bd.width, bd.height); apply(d); preview = toCanvas(base); preview.getContext('2d').putImageData(d, 0, 0); draw(); }); };
    const syncLv = () => { const l = st.lv[st.ch]; $('#l0').value = l[0]; $('#l1').value = l[1]; $('#l2').value = l[2]; };
    b.querySelector('#kc').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; st.ch = x.dataset.c; b.querySelectorAll('#kc button').forEach((y) => y.classList.toggle('on', y === x)); syncLv(); pv(); };
    let dragI = -1;
    const pt = (e) => { const r = cv2.getBoundingClientRect(); return [Math.max(0, Math.min(255, Math.round(((e.clientX - r.left) / r.width) * 255))), Math.max(0, Math.min(255, Math.round(255 - ((e.clientY - r.top) / r.height) * 255)))]; };
    cv2.onpointerdown = (e) => { cv2.setPointerCapture(e.pointerId); const p2 = pt(e), P = st.pts[st.ch]; dragI = P.findIndex((q) => Math.abs(q[0] - p2[0]) < 10 && Math.abs(q[1] - p2[1]) < 10); if (dragI < 0) { P.push(p2); P.sort((a, c) => a[0] - c[0]); dragI = P.indexOf(p2); } pv(); };
    cv2.onpointermove = (e) => { if (dragI < 0) return; const P = st.pts[st.ch], p2 = pt(e); const lo = dragI ? P[dragI - 1][0] + 1 : 0, hi = dragI < P.length - 1 ? P[dragI + 1][0] - 1 : 255; P[dragI] = [Math.max(lo, Math.min(hi, p2[0])), p2[1]]; pv(); };
    cv2.onpointerup = () => { dragI = -1; };
    cv2.ondblclick = (e) => { const p2 = pt(e), P = st.pts[st.ch]; const i = P.findIndex((q) => Math.abs(q[0] - p2[0]) < 10 && Math.abs(q[1] - p2[1]) < 10); if (i > 0 && i < P.length - 1) { P.splice(i, 1); pv(); } };
    ['l0', 'l1', 'l2'].forEach((id, k) => { $('#' + id).oninput = () => { st.lv[st.ch][k] = +$('#' + id).value; pv(); }; });
    $('#lauto').onclick = () => { for (const c of ['r', 'g', 'b']) { const h = hist[c]; let n = 0; for (const v of h) n += v; let s0 = 0, lo = 0, hi = 255; while (lo < 254 && (s0 += h[lo]) < n * 0.003) lo++; s0 = 0; while (hi > lo + 1 && (s0 += h[hi]) < n * 0.003) hi--; st.lv[c] = [lo, 1, hi]; } syncLv(); pv(); };
    $('#wt').oninput = () => { st.temp = +$('#wt').value; $('#wto').textContent = st.temp; pv(); };
    $('#wn').oninput = () => { st.tint = +$('#wn').value; $('#wno2').textContent = st.tint; pv(); };
    $('#kres').onclick = () => { for (const c of ['rgb', 'r', 'g', 'b']) { st.pts[c] = [[0, 0], [255, 255]]; st.lv[c] = [0, 1, 255]; } st.temp = st.tint = 0; $('#wt').value = $('#wn').value = 0; $('#wto').textContent = $('#wno2').textContent = '0'; syncLv(); pv(); };
    /* szary punkt: kliknięcie na zdjęciu ustawia mnożniki kanałów tak, by ten kolor stał się szary */
    $('#wgp').onclick = () => { grayPick = (rgb) => { const m = (rgb[0] + rgb[1] + rgb[2]) / 3; for (const [c, v] of [['r', rgb[0]], ['g', rgb[1]], ['b', rgb[2]]]) st.lv[c] = [0, 1, Math.max(30, Math.min(255, Math.round((255 * v) / Math.max(1, m))))]; st.temp = st.tint = 0; syncLv(); pv(); }; toast(T('Kliknij na zdjęciu coś, co powinno być szare lub białe.'), 3000); };
    dlgClose = () => { preview = null; grayPick = null; draw(); };
    $('#kno').onclick = closeDialog;
    $('#kok').onclick = async () => { closeDialog(); busy(true); await nextFrame(); try { commit(pixels(apply, work, sel && sel.w && sel.h ? sel : null), true); } finally { busy(false); } };
    pv();
  }
  let grayPick = null;

  /* ---------- odszumianie i poprawa starych zdjęć ---------- */
  function denoiseDlg() {
    const base = thumbCanvas(work, 1200);
    const b = openDialog(T('Odszumianie i poprawa starych zdjęć'), `<label class="sl"><span>${esc(T('Odszumianie'))}</span><input type="range" id="nz" min="0" max="100" value="40"><output id="nzo">40</output></label>
      <label class="chk"><input type="checkbox" id="nza"> ${esc(T('Popraw kolory i kontrast'))}</label>
      <label class="chk"><input type="checkbox" id="nzs"> ${esc(T('Wyostrz'))}</label>
      <label class="chk"><input type="checkbox" id="nzf"> ${esc(T('Usuń żółknięcie (stare odbitki)'))}</label>
      <div class="row end"><button type="button" class="btn" id="nok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="nno">${esc(T('Anuluj'))}</button></div>`, 'side');
    const fn = (d, o) => { if (o.f) { const I = C.levelsLut(0, 1, 255); C.applyLuts(d.data, I, I, I, I, C.wbGains(-30, 0)); } if (o.a) C.autoLevels(d.data); for (let k = 0; k < (o.n > 66 ? 2 : o.n > 0 ? 1 : 0); k++) C.denoise(d, o.n); if (o.s) C.convolve(d, C.KERNEL.sharpen); };
    const opts = () => ({ n: +$('#nz').value, a: $('#nza').checked, s: $('#nzs').checked, f: $('#nzf').checked });
    let tm = 0; const pv = () => { $('#nzo').textContent = $('#nz').value; clearTimeout(tm); tm = setTimeout(() => { preview = pixels((d) => fn(d, opts()), base); draw(); }, 120); };
    b.querySelectorAll('input').forEach((x) => { x.oninput = pv; x.onchange = pv; });
    dlgClose = () => { preview = null; draw(); };
    $('#nno').onclick = closeDialog;
    $('#nok').onclick = async () => { const o = opts(); closeDialog(); busy(true); await nextFrame(); try { commit(pixels((d) => fn(d, o), work, sel && sel.w && sel.h ? sel : null), true); } finally { busy(false); } };
    pv();
  }

  /* ---------- mem ---------- */
  function memeDlg() {
    const b = openDialog(T('Mem'), `<label class="fld">${esc(T('Tekst u góry'))}<input type="text" id="mt"></label><label class="fld">${esc(T('Tekst na dole'))}<input type="text" id="mb"></label>
      <label class="sl"><span>${esc(T('Rozmiar'))}</span><input type="range" id="ms" min="4" max="20" value="10"><output id="mso">10</output></label>
      <label class="chk"><input type="checkbox" id="mu" checked> ${esc(T('Wielkie litery'))}</label>
      <div class="row end"><button type="button" class="btn" id="mok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="mno">${esc(T('Anuluj'))}</button></div>`, 'side');
    const render = (src) => {
      const c = toCanvas(src), x = c.getContext('2d'), size = (c.width * +$('#ms').value) / 100, up = $('#mu').checked;
      x.font = `900 ${size}px Impact, "Anton", "Arial Black", "Segoe UI Black", sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = size / 7; x.strokeStyle = '#000'; x.fillStyle = '#fff';
      const lines = (t) => { const words = (up ? t.toUpperCase() : t).split(/\s+/).filter(Boolean), out = []; let ln = ''; for (const w of words) { const tt = ln ? ln + ' ' + w : w; if (x.measureText(tt).width > c.width * 0.94 && ln) { out.push(ln); ln = w; } else ln = tt; } if (ln) out.push(ln); return out; };
      const put = (arr, top) => arr.forEach((ln, i) => { const y = top ? size * 0.25 + (i + 1) * size : c.height - size * 0.3 - (arr.length - 1 - i) * size; x.strokeText(ln, c.width / 2, y); x.fillText(ln, c.width / 2, y); });
      put(lines($('#mt').value), true); put(lines($('#mb').value), false);
      return c;
    };
    const base = thumbCanvas(work, 1600);
    const pv = () => { $('#mso').textContent = $('#ms').value; preview = render(base); draw(); };
    b.querySelectorAll('input').forEach((x) => { x.oninput = pv; x.onchange = pv; });
    dlgClose = () => { preview = null; draw(); };
    $('#mno').onclick = closeDialog;
    $('#mok').onclick = () => { const c = render(work); closeDialog(); commit(c, true); };
    pv(); $('#mt').focus();
  }


  /* ====================== 1.5.0: funkcje AI na urządzeniu ====================== */
  const abs = (u) => new URL(u, location.href).href;

  /* ---------- OCR: tekst ze zdjęcia (Tesseract) ---------- */
  const OCRL = { pl: 'pol', en: 'eng', de: 'deu', fr: 'fra', es: 'spa', it: 'ita', pt: 'por', nl: 'nld', cs: 'ces', sk: 'slk', uk: 'ukr', ru: 'rus', tr: 'tur', zh: 'chi_sim' };
  let tessW = null, tessLang = '';
  async function ocr(c, lang, onp) {
    await loadScript('lib/tess/tesseract.min.js');
    const local = lang === 'eng' || lang === 'pol';
    if (!tessW || tessLang !== lang) {
      if (tessW) { try { await tessW.terminate(); } catch (e) { /* ignoruj */ } }
      tessW = await window.Tesseract.createWorker(lang, 1, {
        workerPath: abs('lib/tess/worker.min.js'), corePath: abs('lib/tess/'), workerBlobURL: false,
        langPath: local ? abs('lib/tess') : `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${lang}/4.0.0_best_int`, gzip: !local,
        logger: (m) => { if (onp && m && typeof m.progress === 'number') onp(m.progress, m.status); },
      });
      tessLang = lang;
    }
    const r = await tessW.recognize(c);
    return (r.data.text || '').replace(/\n{3,}/g, '\n\n').trim();
  }
  function ocrDlg() {
    if (!work) return;
    const def = store.get('ocrLang', OCRL[LANG] || 'eng');
    const b = openDialog(T('Kopiuj tekst ze zdjęcia (OCR)'), `<div class="grid2"><label class="fld">${esc(T('Język tekstu'))}<select id="ol">${Object.keys(OCRL).map((k) => `<option value="${OCRL[k]}"${OCRL[k] === def ? ' selected' : ''}>${esc(I.NAMES[k])}</option>`).join('')}</select></label><span></span></div>
      <p class="hint">${esc(sel && sel.w && sel.h ? T('Odczytam tylko zaznaczony obszar.') : T('Odczytam całe zdjęcie. Żeby odczytać fragment, zaznacz go (Shift + przeciągnij).'))}${OCRL.pl === def || def === 'eng' ? '' : ' ' + esc(T('Słownik tego języka zostanie pobrany przy pierwszym użyciu.'))}</p>
      <textarea id="ot" rows="10" placeholder="…" spellcheck="false"></textarea>
      <div class="row end"><button type="button" class="btn" id="ogo">${esc(T('Odczytaj tekst'))}</button><button type="button" class="btn off" id="ocp" disabled>${ICO.copy}<span>${esc(T('Kopiuj'))}</span></button><button type="button" class="btn off" id="osv" disabled>${esc(T('Zapisz jako TXT'))}</button></div>`, 'wide');
    const bar = progress(b);
    $('#ol').onchange = () => store.set('ocrLang', $('#ol').value);
    $('#ogo').onclick = async () => {
      $('#ogo').disabled = true;
      try {
        let c = work; if (sel && sel.w && sel.h) { c = blank(sel.w, sel.h); c.getContext('2d').drawImage(work, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h); }
        if (Math.max(c.width, c.height) < 1000) { const k = 1000 / Math.max(c.width, c.height); const u = blank(Math.round(c.width * k), Math.round(c.height * k)); const ux = u.getContext('2d'); ux.imageSmoothingQuality = 'high'; ux.drawImage(c, 0, 0, u.width, u.height); c = u; }
        const txt = await ocr(c, $('#ol').value, (p, st) => bar(p, st));
        bar(1, ''); $('#ot').value = txt || ''; if (!txt) toast(T('Nie znaleziono tekstu.'));
        $('#ocp').disabled = $('#osv').disabled = !txt;
      } catch (e) { toast(T('Nie udało się odczytać tekstu. Sprawdź połączenie z internetem (słownik języka).'), 4000); }
      $('#ogo').disabled = false;
    };
    $('#ocp').onclick = async () => { try { await navigator.clipboard.writeText($('#ot').value); toast(T('Skopiowano do schowka.')); } catch (e) { $('#ot').select(); document.execCommand('copy'); } };
    $('#osv').onclick = () => writeOut(C.stem(cur() ? cur().name : 'tekst') + '.txt', 'txt', new TextEncoder().encode($('#ot').value), false);
    $('#ogo').click();
  }

  /* ---------- powiększanie AI (Real-ESRGAN, realesr-general-x4v3) ---------- */
  async function upscaleAI(src, onp, isCancel) {
    const sess = await model('esrgan-x4.onnx'), ort = window.ort, TILE = 96, PAD = 8, W = src.width, H = src.height;
    const out = blank(W * 4, H * 4), ox = out.getContext('2d'), sx = src.getContext ? src.getContext('2d', { willReadFrequently: true }) : toCanvas(src).getContext('2d', { willReadFrequently: true });
    const tiles = []; for (let y = 0; y < H; y += TILE) for (let x = 0; x < W; x += TILE) tiles.push([x, y]);
    let t0 = Date.now();
    for (let i = 0; i < tiles.length; i++) {
      if (isCancel()) throw new Error('cancel');
      const [x, y] = tiles[i], x0 = Math.max(0, x - PAD), y0 = Math.max(0, y - PAD), x1 = Math.min(W, x + TILE + PAD), y1 = Math.min(H, y + TILE + PAD), w = x1 - x0, h = y1 - y0;
      const d = sx.getImageData(x0, y0, w, h).data, inp = new Float32Array(3 * w * h);
      for (let k = 0, p = 0; k < w * h; k++, p += 4) { inp[k] = d[p] / 255; inp[w * h + k] = d[p + 1] / 255; inp[2 * w * h + k] = d[p + 2] / 255; }
      const r = await sess.run({ input: new ort.Tensor('float32', inp, [1, 3, h, w]) }), o = r.output.data, W4 = w * 4, H4 = h * 4;
      const cw = Math.min(TILE, W - x) * 4, ch = Math.min(TILE, H - y) * 4, offx = (x - x0) * 4, offy = (y - y0) * 4, img = ox.createImageData(cw, ch);
      for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
        const s0 = (yy + offy) * W4 + xx + offx, q = (yy * cw + xx) * 4;
        img.data[q] = o[s0] * 255; img.data[q + 1] = o[W4 * H4 + s0] * 255; img.data[q + 2] = o[2 * W4 * H4 + s0] * 255; img.data[q + 3] = 255;
      }
      ox.putImageData(img, x * 4, y * 4);
      const el = (Date.now() - t0) / 1000, left = (el / (i + 1)) * (tiles.length - i - 1);
      onp((i + 1) / tiles.length, T('Zostało około {t}', { t: left > 90 ? Math.round(left / 60) + ' min' : Math.round(left) + ' s' }));
      await nextFrame();
    }
    return out;
  }
  function upscaleDlg() {
    if (!work) return;
    const mp = (work.width * work.height) / 1e6;
    const b = openDialog(T('Powiększ AI'), `<div class="seg" id="uf"><button type="button" data-f="2" class="on">×2</button><button type="button" data-f="4">×4</button></div>
      <p class="hint" id="uinfo"></p>
      <p class="hint">${esc(T('Sztuczna inteligencja dorysowuje szczegóły – najlepiej działa na małych i starych zdjęciach. Duże zdjęcia liczą się długo.'))}</p>
      <div class="row end"><button type="button" class="btn" id="uok">${esc(T('Powiększ'))}</button><button type="button" class="btn off" id="uno">${esc(T('Anuluj'))}</button></div>`);
    let f = 2, run = false, cancel = false;
    const info = () => { const w = work.width * f, h = work.height * f; $('#uinfo').textContent = `${num(work.width)} × ${num(work.height)} → ${num(w)} × ${num(h)} px` + (mp > 1 ? ' · ' + T('Duże zdjęcie: najpierw zostanie zmniejszone do {n} MP.', { n: 1 }) : ''); };
    b.querySelector('#uf').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; f = +x.dataset.f; b.querySelectorAll('#uf button').forEach((y) => y.classList.toggle('on', y === x)); info(); };
    dlgClose = () => { cancel = true; };
    $('#uno').onclick = () => { if (run) cancel = true; else closeDialog(); };
    $('#uok').onclick = async () => {
      run = true; $('#uok').disabled = true; const bar = progress(b); bar(0, T('Wczytywanie modelu…'));
      try {
        let src = work; if (mp > 1) { const k = Math.sqrt(1 / mp); src = resample(work, Math.round(work.width * k), Math.round(work.height * k)); }
        let out = await upscaleAI(src, bar, () => cancel);
        const tw = Math.round(work.width * f), th = Math.round(work.height * f);
        if (out.width !== tw) out = resample(out, tw, th);
        if (cancel) return;
        closeDialog(); commit(out); zoom = 0; draw();
        toast(T('Powiększono do {w} × {h} px.', { w: num(out.width), h: num(out.height) }));
      } catch (e) { if (!cancel) toast(T('Nie udało się uruchomić tej funkcji na tym urządzeniu.')); }
      run = false;
    };
    info();
  }

  /* ---------- automatyczne zamazywanie twarzy (Ultra-Light Face Detector RFB-640) ---------- */
  async function detectFacesIn(c, ox, oy) {
    const sess = await model('face-rfb640.onnx'), ort = window.ort, W = 640, H = 480;
    const t = blank(W, H), x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, inp = new Float32Array(3 * W * H);
    for (let k = 0, p = 0; k < W * H; k++, p += 4) { inp[k] = (d[p] - 127) / 128; inp[W * H + k] = (d[p + 1] - 127) / 128; inp[2 * W * H + k] = (d[p + 2] - 127) / 128; }
    const r = await sess.run({ input: new ort.Tensor('float32', inp, [1, 3, H, W]) }), sc = r.scores.data, bx = r.boxes.data, out = [];
    for (let i = 0; i < sc.length / 2; i++) if (sc[i * 2 + 1] > 0.75) out.push({ s: sc[i * 2 + 1], x: ox + bx[i * 4] * c.width, y: oy + bx[i * 4 + 1] * c.height, x2: ox + bx[i * 4 + 2] * c.width, y2: oy + bx[i * 4 + 3] * c.height });
    return out;
  }
  function nms(bs, th) {
    bs.sort((a, b) => b.s - a.s); const keep = [];
    const iou = (a, b) => { const w = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x, b.x)), h = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y, b.y)), i = w * h; return i / ((a.x2 - a.x) * (a.y2 - a.y) + (b.x2 - b.x) * (b.y2 - b.y) - i); };
    const inside = (a, b) => a.x >= b.x - 4 && a.y >= b.y - 4 && a.x2 <= b.x2 + 4 && a.y2 <= b.y2 + 4;
    for (const b of bs) if (!keep.some((k) => iou(k, b) > th || inside(b, k) || inside(k, b))) keep.push(b);
    return keep;
  }
  async function detectFaces(src) {
    let all = await detectFacesIn(src, 0, 0);
    const W = src.width, H = src.height;
    if (Math.max(W, H) > 1200) {
      for (const [gx, gy] of [[2, 2], [3, 3]]) {
        const tw = Math.ceil(W / gx * 1.25), th = Math.ceil(H / gy * 1.25);
        for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
          const x0 = Math.max(0, Math.min(W - tw, Math.round((i * W) / gx - tw * 0.1))), y0 = Math.max(0, Math.min(H - th, Math.round((j * H) / gy - th * 0.1)));
          const c = blank(Math.min(tw, W), Math.min(th, H)); c.getContext('2d').drawImage(src, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
          all = all.concat(await detectFacesIn(c, x0, y0));
          await nextFrame();
        }
      }
    }
    return nms(all, 0.3).map((b) => ({ x: Math.max(0, b.x), y: Math.max(0, b.y), w: Math.min(W, b.x2) - Math.max(0, b.x), h: Math.min(H, b.y2) - Math.max(0, b.y) })).filter((b) => b.w > 6 && b.h > 6);
  }
  function hideFaces(src, faces, mode, grow) {
    const c = toCanvas(src), x = c.getContext('2d', { willReadFrequently: true });
    for (const f of faces) {
      const g = grow / 100, fx = Math.max(0, Math.round(f.x - f.w * g)), fy = Math.max(0, Math.round(f.y - f.h * g)), fw = Math.min(c.width - fx, Math.round(f.w * (1 + 2 * g))), fh = Math.min(c.height - fy, Math.round(f.h * (1 + 2 * g)));
      x.save(); x.beginPath(); x.ellipse(fx + fw / 2, fy + fh / 2, fw / 2, fh / 2, 0, 0, Math.PI * 2); x.clip();
      if (mode === 'black') { x.fillStyle = '#000'; x.fillRect(fx, fy, fw, fh); }
      else if (mode === 'pixel') { const d = x.getImageData(fx, fy, fw, fh), t = blank(fw, fh); C.pixelate(d, Math.max(6, Math.round(Math.max(fw, fh) / 8))); t.getContext('2d').putImageData(d, 0, 0); x.drawImage(t, fx, fy); }
      else { x.filter = `blur(${Math.max(6, Math.round(Math.max(fw, fh) / 7))}px)`; x.drawImage(src, fx - fw, fy - fh, fw * 3, fh * 3, fx - fw, fy - fh, fw * 3, fh * 3); x.filter = 'none'; }
      x.restore();
    }
    return c;
  }
  async function facesDlg() {
    if (!work) return;
    const b = openDialog(T('Zamaż twarze automatycznie'), `<p class="hint" id="fs">${esc(T('Szukam twarzy…'))}</p>
      <div class="seg" id="fm"><button type="button" data-m="blur" class="on">${esc(T('Rozmycie'))}</button><button type="button" data-m="pixel">${esc(T('Pikseloza'))}</button><button type="button" data-m="black">${esc(T('Czarne'))}</button></div>
      <label class="sl"><span>${esc(T('Margines'))}</span><input type="range" id="fg" min="0" max="50" value="15"><output id="fgo">15%</output></label>
      <p class="hint">${esc(T('Twarzy, której program nie znalazł, możesz ukryć ręcznie: zaznacz ją (Shift + przeciągnij) i użyj Efekty → Pikselizacja.'))}</p>
      <div class="row end"><button type="button" class="btn" id="fok" disabled>${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="fno">${esc(T('Anuluj'))}</button></div>`, 'side');
    let mode = 'blur', faces = [], closed = false;
    const base = thumbCanvas(work, 1600), k = base.width / work.width;
    const pv = () => { $('#fgo').textContent = $('#fg').value + '%'; if (!faces.length) return; preview = hideFaces(base, faces.map((f) => ({ x: f.x * k, y: f.y * k, w: f.w * k, h: f.h * k })), mode, +$('#fg').value); draw(); };
    b.querySelector('#fm').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; mode = x.dataset.m; b.querySelectorAll('#fm button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    $('#fg').oninput = pv;
    dlgClose = () => { closed = true; preview = null; draw(); };
    $('#fno').onclick = closeDialog;
    $('#fok').onclick = () => { const m = mode, g = +$('#fg').value; closeDialog(); commit(hideFaces(work, faces, m, g), true); };
    busy(true);
    try { faces = await detectFaces(work); if (closed) return; $('#fs').textContent = faces.length ? T('Znalezione twarze: {n}', { n: num(faces.length) }) : T('Nie znaleziono twarzy.'); $('#fok').disabled = !faces.length; pv(); }
    catch (e) { if (!closed) $('#fs').textContent = T('Nie udało się uruchomić tej funkcji na tym urządzeniu.'); }
    finally { busy(false); }
  }


  /* ====================== 1.6.0: porządek w zdjęciach ====================== */
  const keyOf = (it) => it.path || it.uri || (it.name + ':' + (it.size || 0));
  let marks = store.get('marks', {});
  const markOf = (it) => (it && marks[keyOf(it)]) || { r: 0, l: '' };
  function setMark(it, m) {
    if (!it) return;
    const k = keyOf(it), v = Object.assign({}, markOf(it), m);
    if (!v.r && !v.l) delete marks[k]; else marks[k] = v;
    store.set('marks', marks); renderStatus(); renderStrip();
  }
  /* data wykonania: EXIF (początek pliku), a gdy brak – data modyfikacji */
  async function takenOf(it) {
    if (it._taken) return it._taken;
    let d = null;
    try { const b = await blobOf(it); const head = new Uint8Array(await b.slice(0, 256 * 1024).arrayBuffer()); const e = C.exif(head) || (C.RAW.includes(C.ext(it.name)) ? C.tiffInfo(head) : null); d = C.parseExifDate(e && (e.taken || e.dateTime)); if (!it.size) it.size = b.size; } catch (e) { /* brak */ }
    it._taken = d || (it.mtime ? new Date(it.mtime) : null);
    return it._taken;
  }

  function sortDlg() {
    const base = allList || list;
    const b = openDialog(T('Sortuj i filtruj'), `<div class="grid2"><label class="fld">${esc(T('Sortuj według'))}<select id="so"><option value="name">${esc(T('Nazwa'))}</option><option value="taken">${esc(T('Data wykonania'))}</option><option value="mtime">${esc(T('Zmodyfikowano'))}</option><option value="size">${esc(T('Rozmiar pliku'))}</option><option value="rate">${esc(T('Ocena'))}</option></select></label>
      <label class="fld">${esc(T('Kolejność'))}<select id="sd2"><option value="1">${esc(T('Rosnąco'))}</option><option value="-1">${esc(T('Malejąco'))}</option></select></label></div>
      <div class="grid2"><label class="fld">${esc(T('Najmniej gwiazdek'))}<select id="fr"><option value="0">${esc(T('Wszystkie'))}</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></label>
      <label class="fld">${esc(T('Etykieta'))}<select id="fl"><option value="">${esc(T('Wszystkie'))}</option>${[['red', 'Czerwona'], ['yellow', 'Żółta'], ['green', 'Zielona'], ['blue', 'Niebieska'], ['purple', 'Fioletowa']].map((x) => `<option value="${x[0]}">${esc(T(x[1]))}</option>`).join('')}</select></label></div>
      <label class="fld">${esc(T('Nazwa zawiera'))}<input type="text" id="fn"></label>
      <div class="row end">${allList ? `<button type="button" class="btn off" id="sall">${esc(T('Pokaż wszystkie'))}</button>` : ''}<button type="button" class="btn" id="sok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="sno">${esc(T('Anuluj'))}</button></div>`);
    const f0 = store.get('sortf', {}); if (f0.by) { $('#so').value = f0.by; $('#sd2').value = f0.dir; }
    $('#sno').onclick = closeDialog;
    if ($('#sall')) $('#sall').onclick = () => { applyList(allList, null); closeDialog(); };
    $('#sok').onclick = async () => {
      const by = $('#so').value, dir = +$('#sd2').value, minR = +$('#fr').value, lab = $('#fl').value, q = $('#fn').value.trim().toLowerCase();
      store.set('sortf', { by, dir });
      let arr = base.slice();
      if (by === 'taken') { const bar = progress(b); for (let i = 0; i < arr.length; i++) { bar(i / arr.length, arr[i].name); await takenOf(arr[i]); } }
      const val = (it) => (by === 'name' ? it.name : by === 'taken' ? (it._taken ? it._taken.getTime() : 0) : by === 'mtime' ? it.mtime || 0 : by === 'size' ? it.size || 0 : markOf(it).r);
      arr.sort((a, c) => { const x = val(a), y = val(c); return (typeof x === 'string' ? C.natural(x, y) : x - y) * dir || C.natural(a.name, c.name); });
      const filtered = arr.filter((it) => markOf(it).r >= minR && (!lab || markOf(it).l === lab) && (!q || it.name.toLowerCase().includes(q)));
      closeDialog();
      if (!filtered.length) { toast(T('Żadne zdjęcie nie pasuje do filtra.')); return; }
      applyList(filtered, filtered.length === arr.length ? null : (allList || base));
    };
  }
  function applyList(arr, master) {
    const c = cur(); allList = master; list = arr;
    const i = list.indexOf(c); renderStrip();
    if (i >= 0) { idx = i; markStrip(); renderStatus(); updateButtons(); } else { idx = -1; show(0, true); }
  }

  async function renameDateDlg() {
    const b = openDialog(T('Zmień nazwy wg daty zdjęcia'), `<label class="fld">${esc(T('Wzór nazwy'))}<select id="rp"><option>RRRR-MM-DD_GGmmSS</option><option>RRRR-MM-DD GG.mm.SS</option><option>RRRRMMDD_GGmmSS</option><option>RRRR-MM-DD ({nnn})</option><option>RRRR-MM-DD {name}</option></select></label>
      <p class="hint">${esc(T('RRRR – rok, MM – miesiąc, DD – dzień, GG – godzina, mm – minuty, SS – sekundy, {name} – stara nazwa, {nnn} – numer.'))}</p>
      <p class="hint" id="rpx"></p>
      <div class="row end"><button type="button" class="btn" id="rok">${esc(T('Zmień nazwy'))}</button><button type="button" class="btn off" id="rno">${esc(T('Anuluj'))}</button></div>`);
    const files = list.filter((x) => x.path);
    const ex = async () => { const it = files[0]; if (!it) return; const d = (await takenOf(it)) || new Date(); $('#rpx').textContent = `${it.name} → ${C.datePattern($('#rp').value, d, it.name, 1)}.${C.ext(it.name)}`; };
    $('#rp').onchange = ex; ex();
    $('#rno').onclick = closeDialog;
    $('#rok').onclick = async () => {
      const pat = $('#rp').value, bar = progress(b); $('#rok').disabled = true; let ok = 0, bad = 0; const used = new Set();
      const sorted = files.slice(); for (let i = 0; i < sorted.length; i++) { bar(i / sorted.length / 2, sorted[i].name); await takenOf(sorted[i]); }
      sorted.sort((a, c) => ((a._taken || 0) - (c._taken || 0)) || C.natural(a.name, c.name));
      for (let i = 0; i < sorted.length; i++) {
        const it = sorted[i]; bar(0.5 + i / sorted.length / 2, it.name);
        const d = it._taken; if (!d) { bad++; continue; }
        let base0 = C.datePattern(pat, d, it.name, i + 1), n = base0 + '.' + C.ext(it.name);
        for (let k = 2; used.has(n.toLowerCase()); k++) n = `${base0} (${k}).${C.ext(it.name)}`;
        used.add(n.toLowerCase());
        if (n === it.name) { ok++; continue; }
        const p2 = await D.rename(it.path, n); if (p2) { it.path = p2; it.name = C.baseName(p2); ok++; } else bad++;
      }
      closeDialog(); renderStrip(); renderStatus();
      toast(T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(bad) }), 4000);
    };
  }

  async function foldersDlg() {
    const b = openDialog(T('Uporządkuj w folderach wg daty'), `<label class="fld">${esc(T('Układ folderów'))}<select id="fu"><option value="RRRR/MM">RRRR/MM</option><option value="RRRR/RRRR-MM">RRRR/RRRR-MM</option><option value="RRRR/RRRR-MM-DD">RRRR/RRRR-MM-DD</option><option value="RRRR-MM">RRRR-MM</option></select></label>
      <div class="seg" id="fmv"><button type="button" data-m="move" class="on">${esc(T('Przenieś'))}</button><button type="button" data-m="copy">${esc(T('Kopiuj'))}</button></div>
      <p class="hint">${esc(T('Najpierw wybierzesz folder docelowy. Zdjęcia bez daty trafią do folderu „Bez daty”.'))}</p>
      <div class="row end"><button type="button" class="btn" id="fok2">${esc(T('Uporządkuj'))}</button><button type="button" class="btn off" id="fno2">${esc(T('Anuluj'))}</button></div>`);
    let mode = 'move';
    b.querySelector('#fmv').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; mode = x.dataset.m; b.querySelectorAll('#fmv button').forEach((y) => y.classList.toggle('on', y === x)); };
    $('#fno2').onclick = closeDialog;
    $('#fok2').onclick = async () => {
      const dst = await D.pickFolder(); if (!dst) return;
      const lay = $('#fu').value, bar = progress(b), files = list.filter((x) => x.path); $('#fok2').disabled = true; let ok = 0, bad = 0;
      for (let i = 0; i < files.length; i++) {
        const it = files[i]; bar(i / files.length, it.name);
        const d = await takenOf(it), sub = d ? C.datePattern(lay.replace(/\//g, '\u0001'), d, '', 0).split('\u0001') : [T('Bez daty')];
        const p2 = await D.moveTo(it.path, D.join(dst, sub.join(D.sep)), mode === 'copy');
        if (p2) { ok++; if (mode === 'move') { it.path = p2; } } else bad++;
      }
      closeDialog(); toast(T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(bad) }), 4000); D.showFile(dst);
    };
  }

  function metaDlg() {
    const it = cur(); if (!it) return;
    const isJ = /jpe?g|jfif/i.test(C.ext(it.name)), cur0 = isJ && srcBytes ? C.exifText(srcBytes) : {}, def = store.get('metaDef', {});
    const b = openDialog(T('Opis, autor i prawa autorskie'), `<label class="fld">${esc(T('Opis'))}<input type="text" id="md" value="${esc(cur0.desc || '')}"></label>
      <label class="fld">${esc(T('Autor'))}<input type="text" id="ma" value="${esc(cur0.artist || def.artist || '')}"></label>
      <label class="fld">${esc(T('Prawa autorskie'))}<input type="text" id="mc" value="${esc(cur0.copyright || def.copyright || '')}" placeholder="© ${new Date().getFullYear()}"></label>
      <label class="chk"${list.length > 1 ? '' : ' hidden'}><input type="checkbox" id="mall"> ${esc(T('Wszystkie zdjęcia z listy ({n})', { n: num(list.length) }))}</label>
      <p class="hint">${esc(T('Dotyczy zdjęć JPG. Zdjęcie nie jest przekodowywane – zmieniają się tylko dane opisu.'))}</p>
      <div class="row end"><button type="button" class="btn off" id="mstrip">${esc(T('Usuń wszystkie metadane'))}</button><button type="button" class="btn" id="mok">${esc(T('Zapisz'))}</button><button type="button" class="btn off" id="mno">${esc(T('Anuluj'))}</button></div>`);
    $('#mno').onclick = closeDialog;
    const run = async (fn) => {
      const items = $('#mall').checked ? list.slice() : [it]; closeDialog(); busy(true); let ok = 0, bad = 0;
      for (const x of items) {
        try {
          if (!/jpe?g|jfif/i.test(C.ext(x.name))) { bad++; continue; }
          const bytes = new Uint8Array(await (await blobOf(x)).arrayBuffer()), out = fn(bytes); if (!out) { bad++; continue; }
          if (x.path && D) await D.write(x.path, out);
          else if (x.handle && x.handle.createWritable) { const w = await x.handle.createWritable(); await w.write(out); await w.close(); }
          else if (android) { const r = await call('save', x.name, 'image/jpeg', b64(out)); if (!r || !r.ok) throw new Error('save'); }
          else download(x.name, new Blob([out], { type: 'image/jpeg' }));
          x.blob = null; decoded.delete(x); x.size = out.length; ok++;
        } catch (e) { bad++; }
      }
      busy(false); toast(T('Gotowe: {a}, błędy: {b}', { a: num(ok), b: num(bad) }) + (android ? ' – ' + outDir() : ''), 4000);
      if (!dirty) show(idx, true);
    };
    $('#mok').onclick = () => { const f = { desc: $('#md').value.trim(), artist: $('#ma').value.trim(), copyright: $('#mc').value.trim() }; store.set('metaDef', { artist: f.artist, copyright: f.copyright }); run((bytes) => C.setExifText(bytes, f)); };
    $('#mstrip').onclick = async () => { if ((await ask(T('Usuń wszystkie metadane'), T('Usunąć datę, aparat, lokalizację GPS i opisy ze zdjęć? Obraz się nie zmieni.'), [T('Usuń'), T('Anuluj')])) === 0) run((bytes) => C.stripMeta(bytes)); };
  }

  /* ---------- stykówka: miniatury z podpisami na stronach PDF ---------- */
  function sheetDlg() {
    let files = list.slice();
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('Stykówka (wiele zdjęć na kartce)'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Rozmiar strony'))}<select id="kp"><option value="a4">A4</option><option value="letter">Letter</option><option value="a5">A5</option></select></label>
      <label class="fld">${esc(T('Orientacja'))}<select id="ko"><option value="0">${esc(T('Pionowo'))}</option><option value="1">${esc(T('Poziomo'))}</option></select></label></div>
      <div class="grid2"><label class="fld">${esc(T('Kolumny'))}<select id="kc2">${[1, 2, 3, 4, 5, 6, 8].map((n) => `<option${n === 4 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">${esc(T('Podpisy'))}<select id="ks"><option value="name">${esc(T('Nazwa'))}</option><option value="namedate">${esc(T('Nazwa i data'))}</option><option value="">${esc(T('Bez podpisów'))}</option></select></label></div>
      <label class="fld">${esc(T('Tytuł strony'))}<input type="text" id="kt"></label>
      <div class="row end"><button type="button" class="btn" id="kok2">${esc(T('Utwórz PDF'))}</button><button type="button" class="btn off" id="kno2">${esc(T('Anuluj'))}</button></div>`, 'wide');
    src.bind(b, () => { $('#kok2').disabled = !files.length; });
    $('#kno2').onclick = closeDialog;
    $('#kok2').onclick = async () => {
      const pk = $('#kp').value, SZ = { a4: [210, 297], letter: [215.9, 279.4], a5: [148, 210] }[pk], land = $('#ko').value === '1', cols = +$('#kc2').value, cap = $('#ks').value, title = $('#kt').value.trim();
      const DPI = 200, mm = (x) => Math.round((x / 25.4) * DPI), PW = mm(land ? SZ[1] : SZ[0]), PH = mm(land ? SZ[0] : SZ[1]), M = mm(10), G = mm(4);
      const th = title ? mm(9) : 0, capH = cap ? mm(cap === 'namedate' ? 8 : 5) : 0, cw = (PW - 2 * M - (cols - 1) * G) / cols, ch = cw * 0.75 + capH;
      const rows = Math.max(1, Math.floor((PH - 2 * M - th + G) / (ch + G))), per = rows * cols, pages = [], bar = progress(b); $('#kok2').disabled = true;
      let pg = null, px = null;
      for (let i = 0; i < files.length; i++) {
        bar(i / files.length, files[i].name);
        if (i % per === 0) {
          if (pg) pages.push({ jpg: await encode(pg, 'jpg', 0.9), w: pg.width, h: pg.height });
          pg = blank(PW, PH); px = pg.getContext('2d'); px.fillStyle = '#fff'; px.fillRect(0, 0, PW, PH); px.fillStyle = '#111';
          if (title) { px.font = `600 ${mm(5)}px "Segoe UI", system-ui, sans-serif`; px.textBaseline = 'top'; px.fillText(title, M, M); }
        }
        const k = i % per, r = Math.floor(k / cols), c = k % cols, x0 = M + c * (cw + G), y0 = M + th + r * (ch + G), ih = ch - capH;
        try {
          const im = thumbCanvas(await canvasOf(files[i]), Math.round(cw * 1.5)), s2 = Math.min(cw / im.width, ih / im.height), dw = im.width * s2, dh = im.height * s2;
          px.imageSmoothingQuality = 'high'; px.drawImage(im, x0 + (cw - dw) / 2, y0 + (ih - dh) / 2, dw, dh);
        } catch (e) { px.strokeStyle = '#ccc'; px.strokeRect(x0, y0, cw, ih); }
        if (cap) {
          px.fillStyle = '#222'; px.font = `${mm(3)}px "Segoe UI", system-ui, sans-serif`; px.textBaseline = 'top'; px.textAlign = 'center';
          let n = files[i].name; while (px.measureText(n).width > cw && n.length > 4) n = n.slice(0, -4) + '…';
          px.fillText(n, x0 + cw / 2, y0 + ih + mm(1));
          if (cap === 'namedate') { const d = await takenOf(files[i]); if (d) { px.fillStyle = '#777'; px.fillText(d.toLocaleString(LANG), x0 + cw / 2, y0 + ih + mm(4.5)); } }
          px.textAlign = 'left';
        }
      }
      if (pg) pages.push({ jpg: await encode(pg, 'jpg', 0.9), w: pg.width, h: pg.height });
      closeDialog();
      await writeOut(T('Stykówka') + '.pdf', 'pdf', C.pdf(pages, { page: pk, landscape: land, margin: 0 }), false);
    };
  }


  /* ====================== 1.7.0: funkcje twórcze ====================== */
  /* ---------- naklejki, emoji, dymki ---------- */
  const EMOJI = '😀 😂 🥰 😍 😎 🤩 😜 🤔 😮 😢 😡 🥳 👍 👎 👏 🙌 💪 🙏 ❤️ 💔 🔥 ⭐ ✨ 🎉 🎂 🎁 🎈 🌹 🌸 ☀️ 🌈 ⚡ ❄️ 🍕 🍺 ☕ ⚽ 🏆 🚗 ✈️ 🏠 🐶 🐱 🦄 💯 ✅ ❌ ❗ ❓ 👀'.split(' ');
  let stamp = null; // { kind: 'emoji'|'bubble', val, size }
  function stickerDlg() {
    const b = openDialog(T('Naklejki, emoji i dymki'), `<div class="seg" id="sk"><button type="button" data-k="emoji" class="on">Emoji</button><button type="button" data-k="bubble">${esc(T('Dymek'))}</button></div>
      <div id="ske" class="emojis">${EMOJI.map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>
      <div id="skb" hidden><label class="fld">${esc(T('Tekst w dymku'))}<input type="text" id="sbt" value="${esc(T('Cześć!'))}"></label><div class="seg" id="sbs"><button type="button" data-s="say" class="on">${esc(T('Mowa'))}</button><button type="button" data-s="think">${esc(T('Myśl'))}</button></div></div>
      <label class="sl"><span>${esc(T('Rozmiar'))}</span><input type="range" id="sks" min="3" max="40" value="12"><output id="skso">12%</output></label>
      <p class="hint">${esc(T('Wybierz, a potem kliknij na zdjęciu, gdzie ma się pojawić. Esc kończy.'))}</p>`, 'side');
    let kind = 'emoji', bs = 'say';
    const upd = () => { $('#skso').textContent = $('#sks').value + '%'; $('#ske').hidden = kind !== 'emoji'; $('#skb').hidden = kind !== 'bubble'; if (kind === 'bubble') stamp = { kind, val: $('#sbt').value, style: bs, size: +$('#sks').value }; else if (stamp) stamp.size = +$('#sks').value; };
    b.querySelector('#sk').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; kind = x.dataset.k; b.querySelectorAll('#sk button').forEach((y) => y.classList.toggle('on', y === x)); stamp = null; upd(); };
    b.querySelector('#ske').onclick = (e) => { const x = e.target.closest('[data-e]'); if (!x) return; b.querySelectorAll('#ske button').forEach((y) => y.classList.toggle('on', y === x)); stamp = { kind: 'emoji', val: x.dataset.e, size: +$('#sks').value }; };
    b.querySelector('#sbs').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; bs = x.dataset.s; b.querySelectorAll('#sbs button').forEach((y) => y.classList.toggle('on', y === x)); upd(); };
    $('#sks').oninput = upd; $('#sbt').oninput = upd;
    dlgClose = () => { stamp = null; draw(); };
    upd();
  }
  function drawStamp(x, st, cx, cy, W) {
    const size = (W * st.size) / 100;
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (st.kind === 'emoji') { x.font = `${size}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`; x.fillText(st.val, cx, cy); }
    else {
      const fs = size / 3.2; x.font = `600 ${fs}px "Segoe UI", system-ui, sans-serif`;
      const words = st.val.split(/\s+/), lines = []; let ln = '';
      for (const w of words) { const t = ln ? ln + ' ' + w : w; if (x.measureText(t).width > size * 1.6 && ln) { lines.push(ln); ln = w; } else ln = t; } if (ln) lines.push(ln);
      const tw = Math.max(...lines.map((l) => x.measureText(l).width)) + fs * 1.6, th = lines.length * fs * 1.25 + fs * 1.2, bx = cx - tw / 2, by = cy - th / 2;
      x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = Math.max(2, fs / 9);
      if (st.style === 'think') {
        x.beginPath(); x.ellipse(cx, cy, tw / 1.7, th / 1.6, 0, 0, Math.PI * 2); x.fill(); x.stroke();
        for (const [k, r] of [[0.75, 0.14], [1.0, 0.09]]) { x.beginPath(); x.arc(bx - fs * k * 0.6, by + th + fs * k * 1.1, fs * r * 3, 0, Math.PI * 2); x.fill(); x.stroke(); }
      } else {
        const r = Math.min(fs, th / 2); x.beginPath(); x.moveTo(bx + r, by); x.arcTo(bx + tw, by, bx + tw, by + th, r); x.arcTo(bx + tw, by + th, bx, by + th, r);
        x.lineTo(bx + tw * 0.32, by + th); x.lineTo(bx + tw * 0.12, by + th + fs * 1.4); x.lineTo(bx + tw * 0.2, by + th); x.arcTo(bx, by + th, bx, by, r); x.arcTo(bx, by, bx + tw, by, r); x.closePath(); x.fill(); x.stroke();
      }
      x.fillStyle = '#111'; lines.forEach((l, i) => x.fillText(l, cx, by + fs * 0.6 + fs * 1.25 * (i + 0.5)));
    }
    x.restore();
  }

  /* ---------- ramki ozdobne ---------- */
  const FRAMES = [['polaroid', 'Polaroid'], ['round', 'Zaokrąglone rogi'], ['shadow', 'Cień i passe-partout'], ['film', 'Klisza'], ['double', 'Podwójna linia'], ['vintage', 'Postrzępione brzegi'], ['heart', 'Serce'], ['circle', 'Koło']];
  function frameRender(src, kind, col, txt) {
    const W = src.width, H = src.height, m = Math.round(Math.min(W, H) * 0.05);
    let c, x;
    const mk = (w, h) => { c = blank(w, h); x = c.getContext('2d'); };
    if (kind === 'polaroid') { mk(W + 2 * m, H + m * 5); x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, m, m); if (txt) { x.fillStyle = '#333'; x.font = `${m * 1.6}px "Segoe Print", "Comic Sans MS", cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, c.width / 2, H + m * 3); } }
    else if (kind === 'round') { mk(W, H); const r = Math.min(W, H) * 0.08; x.beginPath(); x.roundRect(0, 0, W, H, r); x.clip(); x.drawImage(src, 0, 0); }
    else if (kind === 'shadow') { mk(W + m * 4, H + m * 4); x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = m; x.shadowOffsetY = m / 3; x.drawImage(src, m * 2, m * 2); }
    else if (kind === 'film') { const h = Math.round(H * 0.12); mk(W, H + 2 * h); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, h); x.fillStyle = '#eee'; const hw = h * 0.45, step = h * 0.8; for (let p = step / 2; p < W; p += step) { x.fillRect(p, h * 0.28, hw, hw * 0.8); x.fillRect(p, H + h + h * 0.28, hw, hw * 0.8); } }
    else if (kind === 'double') { mk(W, H); x.drawImage(src, 0, 0); x.strokeStyle = col; x.lineWidth = m / 3; x.strokeRect(m * 0.7, m * 0.7, W - m * 1.4, H - m * 1.4); x.lineWidth = m / 8; x.strokeRect(m * 1.3, m * 1.3, W - m * 2.6, H - m * 2.6); }
    else if (kind === 'vintage') { mk(W, H); x.fillStyle = col; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); const j = () => (Math.random() - 0.5) * m * 0.6, step = m / 2; x.moveTo(m, m); for (let p = m; p < W - m; p += step) x.lineTo(p, m + j()); for (let p = m; p < H - m; p += step) x.lineTo(W - m + j(), p); for (let p = W - m; p > m; p -= step) x.lineTo(p, H - m + j()); for (let p = H - m; p > m; p -= step) x.lineTo(m + j(), p); x.closePath(); x.clip(); x.drawImage(src, 0, 0); x.restore(); }
    else if (kind === 'heart' || kind === 'circle') {
      const S = Math.min(W, H); mk(S, S); x.save(); x.beginPath();
      if (kind === 'circle') x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
      else { x.moveTo(S / 2, S * 0.92); x.bezierCurveTo(S * -0.15, S * 0.5, S * 0.12, S * -0.05, S / 2, S * 0.26); x.bezierCurveTo(S * 0.88, S * -0.05, S * 1.15, S * 0.5, S / 2, S * 0.92); }
      x.clip(); x.drawImage(src, (W - S) / 2, (H - S) / 2, S, S, 0, 0, S, S); x.restore();
    }
    return c;
  }
  function framesDlg() {
    const base = thumbCanvas(work, 1200);
    const b = openDialog(T('Ramki ozdobne'), `<div class="presets2" id="frm">${FRAMES.map((f, i) => `<button type="button" data-i="${i}"${i ? '' : ' class="on"'}><canvas width="120" height="90"></canvas><span>${esc(T(f[1]))}</span></button>`).join('')}</div>
      <div class="grid2"><label class="fld">${esc(T('Kolor'))}<input type="color" id="frc" value="#ffffff"></label><label class="fld">${esc(T('Podpis (Polaroid)'))}<input type="text" id="frt"></label></div>
      <div class="row end"><button type="button" class="btn" id="frok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="frno">${esc(T('Anuluj'))}</button></div>`, 'side wide2');
    let k = 0; const small = thumbCanvas(work, 200);
    b.querySelectorAll('#frm button').forEach((x) => { const cv2 = x.querySelector('canvas'), r = frameRender(small, FRAMES[+x.dataset.i][0], '#ffffff', ''), cx2 = cv2.getContext('2d'), sc = Math.min(120 / r.width, 90 / r.height); cx2.drawImage(r, (120 - r.width * sc) / 2, (90 - r.height * sc) / 2, r.width * sc, r.height * sc); x.onclick = () => { k = +x.dataset.i; b.querySelectorAll('#frm button').forEach((y) => y.classList.toggle('on', y === x)); pv(); }; });
    const pv = () => { preview = frameRender(base, FRAMES[k][0], $('#frc').value, $('#frt').value); preview._scale = base.width / work.width; draw(); };
    $('#frc').oninput = pv; $('#frt').oninput = pv;
    dlgClose = () => { preview = null; draw(); };
    $('#frno').onclick = closeDialog;
    $('#frok').onclick = () => { const c = frameRender(work, FRAMES[k][0], $('#frc').value, $('#frt').value); closeDialog(); commit(c); zoom = 0; draw(); };
    pv();
  }

  /* ---------- wymiana nieba ---------- */
  function skyImage(kind, w, h) {
    const c = blank(w, h), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h);
    const G = { blue: ['#1d5fbf', '#4f9be8', '#bfe0fb'], clouds: ['#2a6fd0', '#6aaef0', '#d9ecfb'], sunset: ['#2a1d5c', '#c2457a', '#ff9b45', '#ffd58a'], storm: ['#2b2f36', '#4a525c', '#8a939b'], night: ['#020617', '#0b1d4a', '#21386b'] }[kind];
    G.forEach((col, i) => g.addColorStop(i / (G.length - 1), col)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const rnd = (() => { let s0 = 7; return () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647); })();
    if (kind === 'clouds' || kind === 'storm' || kind === 'sunset') {
      const n = kind === 'storm' ? 70 : 40;
      for (let i = 0; i < n; i++) {
        const cx = rnd() * w, cy = rnd() * h * 0.75, r = (0.04 + rnd() * 0.09) * w;
        const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r), a = kind === 'storm' ? 0.35 : kind === 'sunset' ? 0.18 : 0.5, col = kind === 'storm' ? '60,64,72' : kind === 'sunset' ? '255,200,170' : '255,255,255';
        rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`); x.fillStyle = rg; x.beginPath(); x.ellipse(cx, cy, r * 1.8, r * 0.7, 0, 0, Math.PI * 2); x.fill();
      }
    }
    if (kind === 'sunset') { const rg = x.createRadialGradient(w * 0.7, h * 0.85, 0, w * 0.7, h * 0.85, h * 0.6); rg.addColorStop(0, 'rgba(255,240,190,.95)'); rg.addColorStop(0.1, 'rgba(255,210,140,.6)'); rg.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h); }
    if (kind === 'night') { for (let i = 0; i < (w * h) / 2500; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; const r = rnd() < 0.08 ? 1.6 : 0.8; x.beginPath(); x.arc(rnd() * w, rnd() * h * 0.9, r * Math.max(1, w / 1500), 0, Math.PI * 2); x.fill(); } x.fillStyle = '#f4f1de'; x.beginPath(); x.arc(w * 0.78, h * 0.2, h * 0.06, 0, Math.PI * 2); x.fill(); }
    return c;
  }
  /* maska nieba: jasne, chłodne lub szare, gładkie piksele połączone z górną krawędzią */
  function skyMask(src, sens) {
    const S = 320, k = Math.min(1, S / Math.max(src.width, src.height)), w = Math.max(8, Math.round(src.width * k)), h = Math.max(8, Math.round(src.height * k));
    const t = blank(w, h), tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(src, 0, 0, w, h); const d = tx.getImageData(0, 0, w, h).data;
    const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const isSky = (i) => { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], x = i % w, y = (i / w) | 0; const gx = Math.abs(L[Math.min(w * h - 1, i + 1)] - L[Math.max(0, i - 1)]), gy = y > 0 && y < h - 1 ? Math.abs(L[i + w] - L[i - w]) : 0; const smooth = gx + gy < 22 + sens * 0.5; const blue = b > r + 8 && b > 90; const gray = Math.abs(r - g) < 22 && Math.abs(g - b) < 26 && L[i] > 140 - sens; return smooth && (blue || gray) && L[i] > 60 && x >= 0; };
    const m = new Uint8Array(w * h), q = [];
    for (let x = 0; x < w; x++) if (isSky(x)) { m[x] = 1; q.push(x); }
    while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !m[j] && isSky(j)) { m[j] = 1; q.push(j); } }
    const mc = blank(w, h), mx2 = mc.getContext('2d'), md = mx2.createImageData(w, h); for (let i = 0; i < w * h; i++) md.data[i * 4 + 3] = m[i] ? 255 : 0; mx2.putImageData(md, 0, 0);
    const full = blank(src.width, src.height), fx = full.getContext('2d'); fx.filter = `blur(${Math.max(1, src.width / 400)}px)`; fx.imageSmoothingQuality = 'high'; fx.drawImage(mc, 0, 0, src.width, src.height);
    let any = 0; for (let i = 0; i < w * h; i++) any += m[i]; full._frac = any / (w * h);
    return full;
  }
  function skyCompose(src, mask, sky, tone) {
    const W = src.width, H = src.height, c = toCanvas(src), x = c.getContext('2d');
    const s = blank(W, H), sx = s.getContext('2d'); sx.drawImage(sky, 0, 0, W, H); sx.globalCompositeOperation = 'destination-in'; sx.drawImage(mask, 0, 0);
    x.drawImage(s, 0, 0);
    if (tone) { const t = blank(1, 1).getContext('2d', { willReadFrequently: true }); t.drawImage(sky, 0, 0, 1, 1); const [r, g, b] = t.getImageData(0, 0, 1, 1).data; x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.25; x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    return c;
  }
  function skyDlg() {
    const SK = [['blue', 'Błękitne'], ['clouds', 'Z chmurami'], ['sunset', 'Zachód słońca'], ['storm', 'Burzowe'], ['night', 'Nocne z gwiazdami']];
    const base = thumbCanvas(work, 1200);
    const b = openDialog(T('Wymiana nieba'), `<div class="presets2" id="skp">${SK.map((x, i) => `<button type="button" data-k="${x[0]}"${i ? '' : ' class="on"'}><canvas width="120" height="64"></canvas><span>${esc(T(x[1]))}</span></button>`).join('')}<button type="button" data-k="own"><canvas width="120" height="64"></canvas><span>${esc(T('Własne zdjęcie…'))}</span></button></div>
      <label class="sl"><span>${esc(T('Czułość'))}</span><input type="range" id="sks2" min="0" max="60" value="25"><output id="sks2o">25</output></label>
      <label class="chk"><input type="checkbox" id="skt" checked> ${esc(T('Dopasuj kolory do nowego nieba'))}</label>
      <p class="hint" id="skh"></p>
      <div class="row end"><button type="button" class="btn" id="skok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="skno">${esc(T('Anuluj'))}</button></div>`, 'side wide2');
    let kind = 'blue', own = null, mask = null;
    b.querySelectorAll('#skp button').forEach((x) => { if (x.dataset.k !== 'own') x.querySelector('canvas').getContext('2d').drawImage(skyImage(x.dataset.k, 240, 128), 0, 0, 120, 64); });
    const sky = (w, h) => (kind === 'own' && own ? own : skyImage(kind, w, h));
    const pv = () => { $('#sks2o').textContent = $('#sks2').value; mask = skyMask(base, +$('#sks2').value); $('#skh').textContent = mask._frac < 0.03 ? T('Nie znaleziono nieba – zwiększ czułość.') : ''; preview = skyCompose(base, mask, sky(base.width, base.height), $('#skt').checked); draw(); };
    b.querySelector('#skp').onclick = async (e) => { const x = e.target.closest('button'); if (!x) return; if (x.dataset.k === 'own') { const r = await pickFiles(); if (!r || !r.length) return; own = await canvasOf(r[0]); x.querySelector('canvas').getContext('2d').drawImage(own, 0, 0, 120, 64); } kind = x.dataset.k; b.querySelectorAll('#skp button').forEach((y) => y.classList.toggle('on', y === x)); pv(); };
    $('#sks2').oninput = pv; $('#skt').onchange = pv;
    dlgClose = () => { preview = null; draw(); };
    $('#skno').onclick = closeDialog;
    $('#skok').onclick = async () => { const sens = +$('#sks2').value, tone = $('#skt').checked; closeDialog(); busy(true); await nextFrame(); try { commit(skyCompose(work, skyMask(work, sens), sky(work.width, work.height), tone), true); } finally { busy(false); } };
    pv();
  }

  /* ---------- wygładzanie skóry ---------- */
  function skinRender(src, faces, amt, bright) {
    const c = toCanvas(src), x = c.getContext('2d', { willReadFrequently: true });
    for (const f of faces) {
      const g = 0.25, fx = Math.max(0, Math.round(f.x - f.w * g)), fy = Math.max(0, Math.round(f.y - f.h * g)), fw = Math.min(c.width - fx, Math.round(f.w * (1 + 2 * g))), fh = Math.min(c.height - fy, Math.round(f.h * (1 + 2 * g)));
      if (fw < 4 || fh < 4) continue;
      const d = x.getImageData(fx, fy, fw, fh), o = new Uint8ClampedArray(d.data); const sm = new ImageData(new Uint8ClampedArray(d.data), fw, fh);
      for (let k = 0; k < Math.ceil(amt / 34); k++) C.denoise(sm, 60 + amt);
      for (let yy = 0; yy < fh; yy++) for (let xx = 0; xx < fw; xx++) {
        const i = (yy * fw + xx) * 4, r = o[i], gg = o[i + 1], b = o[i + 2];
        const Y = 0.299 * r + 0.587 * gg + 0.114 * b, Cr = 128 + 0.5 * r - 0.419 * gg - 0.081 * b, Cb = 128 - 0.169 * r - 0.331 * gg + 0.5 * b;
        const skin = Cr > 133 && Cr < 175 && Cb > 77 && Cb < 130 && Y > 50 ? 1 : 0;
        const ex = ((xx - fw / 2) / (fw / 2)) ** 2 + ((yy - fh / 2) / (fh / 2)) ** 2, fall = Math.max(0, Math.min(1, (1.05 - ex) * 3));
        const a = skin * fall * (amt / 100);
        for (let ch = 0; ch < 3; ch++) { let v = o[i + ch] + (sm.data[i + ch] - o[i + ch]) * a; v += bright * fall * skin * 0.6; d.data[i + ch] = v; }
      }
      x.putImageData(d, fx, fy);
    }
    return c;
  }
  async function skinDlg() {
    const b = openDialog(T('Wygładzanie skóry i retusz'), `<p class="hint" id="sfs">${esc(T('Szukam twarzy…'))}</p>
      <label class="sl"><span>${esc(T('Wygładzenie'))}</span><input type="range" id="sma" min="0" max="100" value="50"><output id="smao">50</output></label>
      <label class="sl"><span>${esc(T('Rozjaśnienie'))}</span><input type="range" id="smb" min="0" max="40" value="8"><output id="smbo">8</output></label>
      <p class="hint">${esc(T('Pojedyncze pryszcze i plamy usuniesz pędzlem naprawczym: Rysuj i opisz → Pędzel naprawczy.'))}</p>
      <div class="row end"><button type="button" class="btn off" id="smheal">${ICO.heal}<span>${esc(T('Pędzel naprawczy'))}</span></button><button type="button" class="btn" id="smok" disabled>${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="smno">${esc(T('Anuluj'))}</button></div>`, 'side');
    let faces = [], closed = false; const base = thumbCanvas(work, 1400), k = base.width / work.width;
    let tm = 0; const pv = () => { $('#smao').textContent = $('#sma').value; $('#smbo').textContent = $('#smb').value; if (!faces.length) return; clearTimeout(tm); tm = setTimeout(() => { preview = skinRender(base, faces.map((f) => ({ x: f.x * k, y: f.y * k, w: f.w * k, h: f.h * k })), +$('#sma').value, +$('#smb').value); draw(); }, 80); };
    $('#sma').oninput = pv; $('#smb').oninput = pv;
    dlgClose = () => { closed = true; preview = null; draw(); };
    $('#smno').onclick = closeDialog;
    $('#smheal').onclick = () => { closeDialog(); store.set('dTool', 'heal'); store.set('dWidth', Math.min(store.get('dWidth', 4), 10)); setDraw(true); };
    $('#smok').onclick = async () => { const a = +$('#sma').value, br = +$('#smb').value; closeDialog(); busy(true); await nextFrame(); try { commit(skinRender(work, faces, a, br), true); } finally { busy(false); } };
    busy(true);
    try { faces = await detectFaces(work); if (closed) return; $('#sfs').textContent = faces.length ? T('Znalezione twarze: {n}', { n: num(faces.length) }) : T('Nie znaleziono twarzy.'); $('#smok').disabled = !faces.length; pv(); }
    catch (e) { if (!closed) $('#sfs').textContent = T('Nie udało się uruchomić tej funkcji na tym urządzeniu.'); }
    finally { busy(false); }
  }

  /* ---------- film ze zdjęć ---------- */
  function movieDlg() {
    let files = list.slice(), music = null;
    const mp4 = window.MediaRecorder && ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
    const webm = window.MediaRecorder && ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('Film ze zdjęć'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Czas zdjęcia'))}<select id="mvs">${[2, 3, 4, 5, 7, 10].map((s2) => `<option value="${s2}"${s2 === 3 ? ' selected' : ''}>${s2} s</option>`).join('')}</select></label>
      <label class="fld">${esc(T('Rozdzielczość'))}<select id="mvr"><option value="1280x720">HD 1280×720</option><option value="1920x1080" selected>Full HD 1920×1080</option><option value="1080x1080">1080×1080 (Instagram)</option><option value="1080x1920">1080×1920 (Stories, TikTok)</option></select></label></div>
      <div class="grid2"><label class="fld">${esc(T('Przejście'))}<select id="mvt"><option value="fade">${esc(T('Przenikanie'))}</option><option value="kb">${esc(T('Przybliżanie (Ken Burns)'))}</option><option value="none">${esc(T('Bez przejścia'))}</option></select></label>
      <label class="fld">${esc(T('Format'))}<select id="mvf">${mp4 ? '<option value="mp4">MP4</option>' : ''}${webm ? '<option value="webm">WebM</option>' : ''}</select></label></div>
      <div class="row"><button type="button" class="btn off" id="mvm">${esc(T('Dodaj muzykę…'))}</button><span id="mvmn" class="srcn"></span></div>
      <p class="hint">${esc(T('Film nagrywa się w czasie rzeczywistym – trwa tyle, ile sam film.'))}</p>
      <div class="row end"><button type="button" class="btn" id="mvok">${esc(T('Utwórz film'))}</button><button type="button" class="btn off" id="mvno">${esc(T('Anuluj'))}</button></div>`, 'wide');
    src.bind(b, () => { $('#mvok').disabled = !files.length || !(mp4 || webm); });
    if (!(mp4 || webm)) toast(T('Nie udało się uruchomić tej funkcji na tym urządzeniu.'));
    $('#mvm').onclick = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*'; inp.onchange = () => { music = inp.files && inp.files[0]; $('#mvmn').textContent = music ? music.name : ''; }; inp.click(); };
    let cancel = false, running = false; dlgClose = () => { cancel = true; };
    $('#mvno').onclick = () => { if (running) cancel = true; else closeDialog(); };
    $('#mvok').onclick = async () => {
      running = true; $('#mvok').disabled = true; const bar = progress(b);
      const [W, H] = $('#mvr').value.split('x').map(Number), per = +$('#mvs').value, tr = $('#mvt').value, fmt = $('#mvf').value, mime = fmt === 'mp4' ? mp4 : webm;
      const frames = []; for (let i = 0; i < files.length; i++) { bar(i / files.length * 0.2, files[i].name); try { frames.push(thumbCanvas(await canvasOf(files[i]), Math.max(W, H) * 1.2)); } catch (e) { /* pomiń */ } }
      const cv2 = blank(W, H), x = cv2.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      const vs = cv2.captureStream(30); let ac = null, audioEl = null;
      if (music) { try { ac = new AudioContext(); audioEl = new Audio(URL.createObjectURL(music)); audioEl.loop = true; const srcN = ac.createMediaElementSource(audioEl), dest = ac.createMediaStreamDestination(); srcN.connect(dest); dest.stream.getAudioTracks().forEach((t) => vs.addTrack(t)); } catch (e) { /* bez muzyki */ } }
      const rec = new MediaRecorder(vs, { mimeType: mime, videoBitsPerSecond: W * H * 6 }), chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      const done = new Promise((r) => { rec.onstop = r; });
      const fit = (im, z, ox, oy) => { const s2 = Math.max(W / im.width, H / im.height) * z, dw = im.width * s2, dh = im.height * s2; x.drawImage(im, (W - dw) / 2 + ox * dw, (H - dh) / 2 + oy * dh, dw, dh); };
      const total = frames.length * per, TD = Math.min(1, per / 3);
      const paint = (t) => {
        const i = Math.min(frames.length - 1, Math.floor(t / per)), lt = t - i * per;
        x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
        const kb = (k, tt) => (tr === 'kb' ? [1 + 0.12 * (tt / per), (k % 2 ? 1 : -1) * 0.03 * (tt / per), 0] : [1, 0, 0]);
        let [z, ox, oy] = kb(i, lt); fit(frames[i], z, ox, oy);
        if (tr !== 'none' && i < frames.length - 1 && lt > per - TD) { x.globalAlpha = (lt - (per - TD)) / TD; [z, ox, oy] = kb(i + 1, 0); fit(frames[i + 1], z, ox, oy); x.globalAlpha = 1; }
      };
      paint(0); rec.start(500); if (audioEl) { try { await audioEl.play(); } catch (e) { /* bez dźwięku */ } }
      const t0 = performance.now();
      await new Promise((res) => {
        const tick = () => { if (cancel) return res(); const t = (performance.now() - t0) / 1000; if (t >= total) return res(); paint(t); bar(0.2 + 0.8 * t / total, T('Nagrywanie: {a} / {b} s', { a: Math.floor(t), b: total })); setTimeout(tick, 1000 / 30); };
        tick();
      });
      rec.stop(); await done; if (audioEl) { audioEl.pause(); URL.revokeObjectURL(audioEl.src); } if (ac) ac.close();
      running = false; if (cancel) return;
      const blob = new Blob(chunks, { type: mime.split(';')[0] }); closeDialog();
      MIME_OUT.mp4 = 'video/mp4'; MIME_OUT.webm = 'video/webm';
      await writeOut(T('Film') + '.' + fmt, fmt, new Uint8Array(await blob.arrayBuffer()), false);
    };
  }


  /* ---------- kolorowanie czarno-białych zdjęć (Zhang i in., ECCV 2016) ---------- */
  async function colorAb(src) {
    const sess = await model('colorize.onnx'), ort = window.ort, S = 256;
    const c = blank(S, S), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(thumbCanvas(src, 1024), 0, 0, S, S);
    const d = x.getImageData(0, 0, S, S).data, inp = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) inp[i] = C.rgb2lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])[0];
    const r = await sess.run({ l: new ort.Tensor('float32', inp, [1, 1, S, S]) });
    return { ab: r.ab.data, w: r.ab.dims[3], h: r.ab.dims[2] };
  }
  function colorRender(src, res, sat) {
    const c = toCanvas(src), x = c.getContext('2d', { willReadFrequently: true }), img = x.getImageData(0, 0, c.width, c.height);
    C.applyAb(img.data, c.width, c.height, res.ab, res.w, res.h, sat); x.putImageData(img, 0, 0); return c;
  }
  function colorizeDlg() {
    if (!work) return;
    const b = openDialog(T('Kolorowanie czarno-białych (AI)'), `<p class="hint" id="cst">${esc(T('Wczytywanie modelu…'))}</p>
      <label class="sl"><span>${esc(T('Intensywność kolorów'))}</span><input type="range" id="csat" min="30" max="250" value="110"><output id="csato">110%</output></label>
      <p class="hint">${esc(T('Sztuczna inteligencja zgaduje kolory na podstawie tego, co widzi – najlepiej wychodzą krajobrazy, niebo, roślinność i twarze. Wszystko liczy się na urządzeniu.'))}</p>
      <div class="row end"><button type="button" class="btn" id="cok" disabled>${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="cno">${esc(T('Anuluj'))}</button></div>`, 'side');
    let res = null, closed = false, tm = 0; const base = thumbCanvas(work, 1000);
    const pv = () => { $('#csato').textContent = $('#csat').value + '%'; if (!res) return; clearTimeout(tm); tm = setTimeout(() => { preview = colorRender(base, res, $('#csat').value / 100); preview._scale = base.width / work.width; draw(); }, 60); };
    $('#csat').oninput = pv;
    dlgClose = () => { closed = true; preview = null; draw(); };
    $('#cno').onclick = closeDialog;
    $('#cok').onclick = async () => { const sat = $('#csat').value / 100; closeDialog(); busy(true); await nextFrame(); try { commit(colorRender(work, res, sat), true); } finally { busy(false); } };
    busy(true);
    (async () => {
      try { res = await colorAb(work); if (closed) return; $('#cst').textContent = ''; $('#cok').disabled = false; pv(); }
      catch (e) { if (!closed) $('#cst').textContent = T('Nie udało się uruchomić tej funkcji na tym urządzeniu.'); }
      finally { busy(false); }
    })();
  }


  /* ====================== 1.9.0: kalendarz, kartki, panorama, HDR ====================== */
  const FONT = '"Segoe UI", system-ui, sans-serif', SCRIPT = '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive';
  function fitImg(x, im, X, Y, W, H, cover) { const s2 = cover ? Math.max(W / im.width, H / im.height) : Math.min(W / im.width, H / im.height), dw = im.width * s2, dh = im.height * s2; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(im, X + (W - dw) / 2, Y + (H - dh) / 2, dw, dh); x.restore(); }

  /* ---------- kalendarz ---------- */
  function calendarPage(PW, PH, img, y, m, o) {
    const c = blank(PW, PH), x = c.getContext('2d'), M = PW * 0.05, acc = o.color;
    x.fillStyle = '#fff'; x.fillRect(0, 0, PW, PH);
    const land = PW > PH, photoH = land ? PH - 2 * M : PH * 0.55, photoW = land ? PW * 0.55 : PW - 2 * M;
    if (img) fitImg(x, img, M, M, photoW, photoH, true); else { x.fillStyle = '#eee'; x.fillRect(M, M, photoW, photoH); }
    const gx = land ? M * 2 + photoW : M, gy = land ? M : M * 1.6 + photoH, gw = land ? PW - gx - M : PW - 2 * M, gh = PH - gy - M;
    const mName = new Intl.DateTimeFormat(LANG, { month: 'long' }).format(new Date(Date.UTC(y, m - 1, 15)));
    x.fillStyle = acc; x.textBaseline = 'alphabetic'; x.font = `700 ${gh * 0.1}px ${FONT}`; x.fillText(mName.charAt(0).toUpperCase() + mName.slice(1), gx, gy + gh * 0.1);
    x.fillStyle = '#888'; x.font = `400 ${gh * 0.06}px ${FONT}`; x.textAlign = 'right'; x.fillText(String(y), gx + gw, gy + gh * 0.1); x.textAlign = 'left';
    const wk = C.monthGrid(y, m), hol = o.holidays ? C.plHolidays(y) : new Set(), top = gy + gh * 0.17, rowH = (gh - (top - gy)) / (wk.length + 1), cw = gw / 7;
    const wd = new Intl.DateTimeFormat(LANG, { weekday: 'short' });
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 7; i++) { x.fillStyle = i === 6 ? '#d33' : '#777'; x.font = `600 ${rowH * 0.32}px ${FONT}`; x.fillText(wd.format(new Date(Date.UTC(2024, 0, 1 + i))).replace('.', ''), gx + cw * (i + 0.5), top + rowH * 0.5); }
    x.strokeStyle = '#ddd'; x.lineWidth = Math.max(1, PW / 1200); x.beginPath(); x.moveTo(gx, top + rowH); x.lineTo(gx + gw, top + rowH); x.stroke();
    wk.forEach((w, r) => w.forEach((d, i) => { if (!d) return; const red = i === 6 || hol.has(m + '-' + d); x.fillStyle = red ? '#d33' : '#222'; x.font = `${red ? 700 : 500} ${rowH * 0.42}px ${FONT}`; x.fillText(String(d), gx + cw * (i + 0.5), top + rowH * (r + 1.5)); }));
    x.textAlign = 'left'; return c;
  }
  function calendarDlg() {
    let files = list.slice(); const now = new Date(), y0 = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('Kalendarz ze zdjęć'), `${src.html}
      <div class="grid2"><label class="fld">${esc(T('Rok'))}<input type="number" id="cy" min="1900" max="2200" value="${y0}"></label>
      <label class="fld">${esc(T('Pierwszy miesiąc'))}<select id="cm">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${esc(new Intl.DateTimeFormat(LANG, { month: 'long' }).format(new Date(Date.UTC(2024, i, 15))))}</option>`).join('')}</select></label></div>
      <div class="grid2"><label class="fld">${esc(T('Orientacja'))}<select id="co"><option value="0">${esc(T('Pionowo'))}</option><option value="1">${esc(T('Poziomo'))}</option></select></label>
      <label class="fld">${esc(T('Kolor'))}<input type="color" id="cc" value="#e8590c"></label></div>
      <label class="chk"><input type="checkbox" id="ch"${LANG === 'pl' ? ' checked' : ''}> ${esc(T('Zaznacz polskie święta na czerwono'))}</label>
      <canvas id="cpv" class="pv"></canvas>
      <p class="hint">${esc(T('12 stron A4 w jednym PDF – jedno zdjęcie na miesiąc, kolejno z listy.'))}</p>
      <div class="row end"><button type="button" class="btn" id="cok3">${esc(T('Utwórz PDF'))}</button><button type="button" class="btn off" id="cno3">${esc(T('Anuluj'))}</button></div>`, 'wide');
    const opts = () => ({ y: +$('#cy').value || y0, m: +$('#cm').value, land: $('#co').value === '1', color: $('#cc').value, holidays: $('#ch').checked });
    let pimg = null;
    const pv = async () => { const o = opts(), cv2 = $('#cpv'); if (!cv2) return; if (!pimg && files.length) { try { pimg = thumbCanvas(await canvasOf(files[0]), 600); } catch (e) { /* brak */ } } const pw = o.land ? 420 : 297, ph = o.land ? 297 : 420; cv2.width = pw; cv2.height = ph; cv2.getContext('2d').drawImage(calendarPage(pw * 2, ph * 2, pimg, o.y, o.m, o), 0, 0, pw, ph); };
    src.bind(b, () => { $('#cok3').disabled = !files.length; pimg = null; pv(); });
    ['#cy', '#cm', '#co', '#cc', '#ch'].forEach((q) => { $(q).oninput = pv; $(q).onchange = pv; });
    $('#cno3').onclick = closeDialog;
    $('#cok3').onclick = async () => {
      const o = opts(), DPI = 200, mm = (v) => Math.round((v / 25.4) * DPI), PW = mm(o.land ? 297 : 210), PH = mm(o.land ? 210 : 297), pages = [], bar = progress(b); $('#cok3').disabled = true;
      for (let i = 0; i < 12; i++) {
        const mm2 = ((o.m - 1 + i) % 12) + 1, yy = o.y + Math.floor((o.m - 1 + i) / 12); bar(i / 12, String(mm2) + '/' + yy);
        let im = null; if (files.length) { try { im = thumbCanvas(await canvasOf(files[i % files.length]), Math.max(PW, PH)); } catch (e) { /* brak */ } }
        const pg = calendarPage(PW, PH, im, yy, mm2, o); pages.push({ jpg: await encode(pg, 'jpg', 0.9), w: PW, h: PH }); await nextFrame();
      }
      closeDialog(); await writeOut(T('Kalendarz') + ' ' + o.y + '.pdf', 'pdf', C.pdf(pages, { page: 'a4', landscape: o.land, margin: 0 }), false);
    };
    pv();
  }

  /* ---------- kartki z życzeniami ---------- */
  const CARDS = [
    ['bday', 'Urodziny', 'Wszystkiego najlepszego!', 'Dużo zdrowia, radości i spełnienia marzeń!', ['#ff9a9e', '#fad0c4'], '#c2185b', '🎈🎂🎁🎉'],
    ['xmas', 'Boże Narodzenie', 'Wesołych Świąt!', 'Zdrowych, spokojnych i radosnych Świąt Bożego Narodzenia.', ['#0b3d2e', '#14532d'], '#fde68a', '❄️⭐🎄✨'],
    ['easter', 'Wielkanoc', 'Wesołych Świąt Wielkanocnych!', 'Smacznego jajka, mokrego dyngusa i wiosennej radości!', ['#fef9c3', '#d9f99d'], '#4d7c0f', '🐣🌷🥚🌼'],
    ['ny', 'Nowy Rok', 'Szczęśliwego Nowego Roku!', 'Niech nadchodzący rok będzie pełen sukcesów i dobrych chwil.', ['#0f172a', '#312e81'], '#fbbf24', '🎆✨🥂🎇'],
    ['wedding', 'Ślub', 'Wszystkiego dobrego na nowej drodze życia!', 'Miłości, szczęścia i wzajemnego zrozumienia każdego dnia.', ['#fdf2f8', '#fce7f3'], '#9d174d', '💍🤍🌸💐'],
    ['invite', 'Zaproszenie', 'Zapraszamy!', 'Serdecznie zapraszamy na nasze spotkanie. Data: … Miejsce: …', ['#e0f2fe', '#bae6fd'], '#0369a1', '🎊🎈✨🎉'],
    ['thanks', 'Podziękowanie', 'Dziękujemy!', 'Z całego serca dziękujemy za Waszą obecność i życzliwość.', ['#fff7ed', '#ffedd5'], '#c2410c', '💐🌻💛🌸'],
  ];
  function cardRender(img, t, title, msg, fmt, k) {
    const [W, H] = { post: [1800, 1200], square: [1600, 1600], a6: [1240, 1748] }[fmt].map((v) => Math.round(v * k)), c = blank(W, H), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, t[4][0]); g.addColorStop(1, t[4][1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const em = [...t[6]].filter((ch) => ch.trim() && ch !== '\ufe0f'); let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    x.globalAlpha = 0.35; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 26; i++) { const sz = (0.03 + rnd() * 0.04) * Math.min(W, H); x.font = `${sz}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`; const ex = rnd() * W, ey = rnd() * H; x.fillText(em[i % em.length], ex, ey); }
    x.globalAlpha = 1;
    const land = W > H, M = Math.min(W, H) * 0.06, pw = land ? W * 0.52 : W - 2 * M, ph = land ? H - 2 * M : H * 0.55, b2 = M * 0.25;
    x.save(); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = M * 0.4; x.shadowOffsetY = M * 0.1; x.fillStyle = '#fff'; x.fillRect(M - b2, M - b2, pw + 2 * b2, ph + 2 * b2); x.restore();
    if (img) fitImg(x, img, M, M, pw, ph, true);
    const tx = land ? M * 2 + pw : M, ty = land ? M : M * 1.5 + ph, tw = land ? W - tx - M : W - 2 * M, th = H - ty - M, cx = tx + tw / 2;
    const wrap = (txt, font, maxW) => { x.font = font; const out = []; for (const para of txt.split('\n')) { let ln = ''; for (const w of para.split(/\s+/)) { const tt = ln ? ln + ' ' + w : w; if (x.measureText(tt).width > maxW && ln) { out.push(ln); ln = w; } else ln = tt; } out.push(ln); } return out; };
    let fs = th * 0.16, tl; do { tl = wrap(title, `700 ${fs}px ${SCRIPT}`, tw); fs *= 0.92; } while (tl.length * fs * 1.2 > th * 0.5 && fs > 8);
    fs /= 0.92; const ms = Math.min(fs * 0.45, th * 0.075), ml = wrap(msg, `400 ${ms}px ${FONT}`, tw * 0.95);
    const total = tl.length * fs * 1.2 + ml.length * ms * 1.45 + ms; let yy = ty + (th - total) / 2 + fs * 0.6;
    x.fillStyle = t[5]; x.font = `700 ${fs}px ${SCRIPT}`; for (const l of tl) { x.fillText(l, cx, yy); yy += fs * 1.2; }
    yy += ms * 0.6; x.fillStyle = /#0|#1|#3/.test(t[4][0]) ? '#f8fafc' : '#334155'; x.font = `400 ${ms}px ${FONT}`; for (const l of ml) { x.fillText(l, cx, yy); yy += ms * 1.45; }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; return c;
  }
  function cardDlg() {
    if (!work) return;
    const b = openDialog(T('Kartka z życzeniami'), `<div class="presets2" id="cdt">${CARDS.map((t, i) => `<button type="button" data-i="${i}"${i ? '' : ' class="on"'}><span>${t[6].slice(0, 2)}</span><span>${esc(T(t[1]))}</span></button>`).join('')}</div>
      <label class="fld">${esc(T('Tytuł'))}<input type="text" id="cdh"></label>
      <label class="fld">${esc(T('Życzenia'))}<textarea id="cdm" rows="3"></textarea></label>
      <label class="fld">${esc(T('Format'))}<select id="cdf"><option value="post">${esc(T('Pocztówka 15 × 10 cm (poziomo)'))}</option><option value="a6">${esc(T('Kartka A6 (pionowo)'))}</option><option value="square">${esc(T('Kwadrat (do wysłania w komunikatorze)'))}</option></select></label>
      <canvas id="cdpv" class="pv"></canvas>
      <div class="row end"><button type="button" class="btn" id="cdok">${esc(T('Utwórz kartkę'))}</button><button type="button" class="btn off" id="cdno">${esc(T('Anuluj'))}</button></div>`, 'wide');
    let ti = 0; const small = thumbCanvas(work, 700);
    const setT = () => { $('#cdh').value = T(CARDS[ti][2]); $('#cdm').value = T(CARDS[ti][3]); };
    const pv = () => { const c = cardRender(small, CARDS[ti], $('#cdh').value, $('#cdm').value, $('#cdf').value, 0.3), cv2 = $('#cdpv'); cv2.width = c.width; cv2.height = c.height; cv2.getContext('2d').drawImage(c, 0, 0); };
    b.querySelector('#cdt').onclick = (e) => { const x = e.target.closest('button'); if (!x) return; ti = +x.dataset.i; b.querySelectorAll('#cdt button').forEach((y) => y.classList.toggle('on', y === x)); setT(); pv(); };
    $('#cdh').oninput = pv; $('#cdm').oninput = pv; $('#cdf').onchange = pv;
    $('#cdno').onclick = closeDialog;
    $('#cdok').onclick = async () => { const c = cardRender(work, CARDS[ti], $('#cdh').value, $('#cdm').value, $('#cdf').value, 1); closeDialog(); await openCanvas(c, T('Kartka') + '.jpg'); };
    setT(); pv();
  }

  /* ---------- panorama ---------- */
  async function stitch(cans, onp) {
    const H0 = Math.min(1600, ...cans.map((c) => c.height)), ims = cans.map((c) => (c.height > H0 ? resample(c, Math.round((c.width * H0) / c.height), H0) : c));
    const data = ims.map((c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height));
    const pos = [[0, 0]], gains = [1];
    for (let i = 1; i < ims.length; i++) {
      onp(i / ims.length * 0.8, T('Dopasowywanie zdjęć {a} i {b}…', { a: i, b: i + 1 })); await nextFrame();
      const a = data[i - 1], bb = data[i], r = C.findOffset(a.data, a.width, a.height, bb.data, bb.width, bb.height, 'pano');
      if (r.score < 0.25) throw new Error('nomatch');
      pos.push([pos[i - 1][0] + r.dx, pos[i - 1][1] + r.dy]);
      // wyrównanie jasności w zakładce
      let sa = 0, sb = 0; for (let y = Math.max(0, r.dy); y < Math.min(a.height, bb.height + r.dy); y += 4) for (let x = r.dx; x < a.width; x += 4) { const p = (y * a.width + x) * 4, q = ((y - r.dy) * bb.width + (x - r.dx)) * 4; sa += a.data[p] + a.data[p + 1] + a.data[p + 2]; sb += bb.data[q] + bb.data[q + 1] + bb.data[q + 2]; }
      gains.push(gains[i - 1] * (sb ? sa / sb : 1));
    }
    const minY = Math.min(...pos.map((p) => p[1])), maxY = Math.max(...pos.map((p, i) => p[1] + ims[i].height)), W = pos[pos.length - 1][0] + ims[ims.length - 1].width, H = maxY - minY;
    const top = Math.max(...pos.map((p) => p[1])) - minY, bot = Math.min(...pos.map((p, i) => p[1] + ims[i].height)) - minY;
    const acc = new Float32Array(W * H * 3), wsum = new Float32Array(W * H);
    for (let i = 0; i < ims.length; i++) {
      onp(0.8 + (i / ims.length) * 0.2, T('Łączenie…')); await nextFrame();
      const d = data[i], ox = pos[i][0], oy = pos[i][1] - minY, g = Math.min(1.6, Math.max(0.6, gains[i]));
      for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) {
        const wx = Math.min(x + 1, d.width - x) / d.width, wgt = wx * wx + 1e-6, p = (y * d.width + x) * 4, q = (y + oy) * W + x + ox;
        acc[q * 3] += d.data[p] * g * wgt; acc[q * 3 + 1] += d.data[p + 1] * g * wgt; acc[q * 3 + 2] += d.data[p + 2] * g * wgt; wsum[q] += wgt;
      }
    }
    const out = blank(W, bot - top), ox2 = out.getContext('2d'), img = ox2.createImageData(W, bot - top);
    for (let y = top; y < bot; y++) for (let x = 0; x < W; x++) { const q = y * W + x, p = ((y - top) * W + x) * 4, w = wsum[q] || 1; img.data[p] = acc[q * 3] / w; img.data[p + 1] = acc[q * 3 + 1] / w; img.data[p + 2] = acc[q * 3 + 2] / w; img.data[p + 3] = 255; }
    ox2.putImageData(img, 0, 0); return out;
  }
  function panoDlg() {
    let files = list.slice();
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('Panorama'), `${src.html}
      <p class="hint">${esc(T('Wybierz od 2 do 12 zdjęć zrobionych kolejno od lewej do prawej, z zakładką około jednej trzeciej. Zdjęcia łączą się w kolejności nazw.'))}</p>
      <div class="row end"><button type="button" class="btn" id="pok">${esc(T('Połącz'))}</button><button type="button" class="btn off" id="pno">${esc(T('Anuluj'))}</button></div>`);
    src.bind(b, () => { $('#pok').disabled = files.length < 2 || files.length > 12; });
    $('#pno').onclick = closeDialog;
    $('#pok').onclick = async () => {
      $('#pok').disabled = true; const bar = progress(b);
      try {
        const sorted = files.slice().sort((a, c) => C.natural(a.name, c.name)), cans = [];
        for (const f of sorted) cans.push(toCanvas(await canvasOf(f)));
        const out = await stitch(cans, bar); closeDialog(); await openCanvas(out, T('Panorama') + '.jpg');
      } catch (e) { toast(e.message === 'nomatch' ? T('Nie udało się dopasować zdjęć – sprawdź kolejność i zakładkę.') : T('Nie udało się uruchomić tej funkcji na tym urządzeniu.')); $('#pok').disabled = false; }
    };
  }

  /* ---------- HDR (łączenie ekspozycji) ---------- */
  function hdrDlg() {
    let files = list.slice(0, 3);
    const src = srcRow(() => files, (r) => { files = r; });
    const b = openDialog(T('HDR z kilku ekspozycji'), `${src.html}
      <p class="hint">${esc(T('Wybierz 2–5 zdjęć tego samego kadru: ciemne, normalne i jasne. Najlepiej ze statywu – małe przesunięcia zostaną wyrównane.'))}</p>
      <label class="chk"><input type="checkbox" id="hal" checked> ${esc(T('Wyrównaj zdjęcia'))}</label>
      <div class="row end"><button type="button" class="btn" id="hok">${esc(T('Połącz'))}</button><button type="button" class="btn off" id="hno">${esc(T('Anuluj'))}</button></div>`);
    src.bind(b, () => { $('#hok').disabled = files.length < 2 || files.length > 5; });
    $('#hno').onclick = closeDialog;
    $('#hok').onclick = async () => {
      $('#hok').disabled = true; const bar = progress(b), al = $('#hal').checked;
      try {
        let first = toCanvas(await canvasOf(files[0])); const k = Math.min(1, 2400 / Math.max(first.width, first.height));
        if (k < 1) first = resample(first, Math.round(first.width * k), Math.round(first.height * k));
        const W = first.width, H = first.height, ds = [first.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data];
        for (let i = 1; i < files.length; i++) {
          bar(i / files.length * 0.5, files[i].name); await nextFrame();
          const c = blank(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(await canvasOf(files[i]), 0, 0, W, H);
          let d = x.getImageData(0, 0, W, H).data;
          if (al) { const r = C.findOffset(ds[0], W, H, d, W, H, 'align'); if (r.dx || r.dy) { x.clearRect(0, 0, W, H); x.drawImage(c, 0, 0); const c2 = blank(W, H), x2 = c2.getContext('2d', { willReadFrequently: true }); x2.drawImage(c, r.dx, r.dy); x2.globalCompositeOperation = 'destination-over'; x2.drawImage(first, 0, 0); d = x2.getImageData(0, 0, W, H).data; } }
          ds.push(d);
        }
        bar(0.6, T('Łączenie…')); await nextFrame();
        const out = blank(W, H); out.getContext('2d').putImageData(new ImageData(C.fuse(ds, W, H), W, H), 0, 0);
        closeDialog(); await openCanvas(out, 'HDR.jpg');
      } catch (e) { toast(T('Nie udało się uruchomić tej funkcji na tym urządzeniu.')); $('#hok').disabled = false; }
    };
  }


  /* ====================== 2.0.0: skaner, klatki z filmu, mapa, osoby ====================== */
  /* ---------- skaner dokumentów ---------- */
  function scanRender(src, quad, mode, a4) {
    const S = src.getContext ? src : toCanvas(src), d = S.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S.width, S.height);
    const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let w = Math.max(len(quad[0], quad[1]), len(quad[3], quad[2])), h = Math.max(len(quad[0], quad[3]), len(quad[1], quad[2]));
    if (a4) { if (h >= w) h = w * 1.4142; else w = h * 1.4142; }
    const k = Math.min(1, 2480 / Math.max(w, h)); w = Math.max(8, Math.round(w * k)); h = Math.max(8, Math.round(h * k));
    const out = C.warp(d, quad, w, h); if (mode !== 'none') C.docClean(out.data, w, h, mode);
    const c = blank(w, h); c.getContext('2d').putImageData(out, 0, 0); return c;
  }
  function autoQuad(src) { const c = thumbCanvas(src, 800), d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), k = src.width / c.width; return C.findDoc(d.data, c.width, c.height).map((p) => [p[0] * k, p[1] * k]); }
  function scanDlg() {
    if (!work) return;
    const b = openDialog(T('Skaner dokumentów'), `<canvas id="scv" class="pv scan"></canvas>
      <p class="hint">${esc(T('Przeciągnij narożniki, jeśli kartka została wykryta niedokładnie.'))}</p>
      <div class="grid2"><label class="fld">${esc(T('Tryb'))}<select id="scm"><option value="color">${esc(T('Kolor (wybielone tło)'))}</option><option value="gray">${esc(T('Odcienie szarości'))}</option><option value="bw">${esc(T('Czarno-biały (tekst)'))}</option><option value="none">${esc(T('Bez poprawek'))}</option></select></label>
      <label class="fld">${esc(T('Proporcje'))}<select id="sca"><option value="0">${esc(T('Jak kartka'))}</option><option value="1">A4</option></select></label></div>
      <div class="row end"><button type="button" class="btn off" id="scall">${ICO.pdf}<span>${esc(T('Wszystkie zdjęcia do PDF'))}</span></button><button type="button" class="btn" id="scok">${esc(T('Zastosuj'))}</button><button type="button" class="btn off" id="scno">${esc(T('Anuluj'))}</button></div>`, 'wide');
    const base = thumbCanvas(work, 900), kb = base.width / work.width; let quad = autoQuad(work), drag = -1;
    const cv2 = $('#scv'), x = cv2.getContext('2d'); cv2.width = base.width; cv2.height = base.height;
    const paint = () => { x.drawImage(base, 0, 0); x.fillStyle = 'rgba(232,89,12,.18)'; x.strokeStyle = '#e8590c'; x.lineWidth = Math.max(2, base.width / 300); x.beginPath(); quad.forEach((p, i) => (i ? x.lineTo(p[0] * kb, p[1] * kb) : x.moveTo(p[0] * kb, p[1] * kb))); x.closePath(); x.fill(); x.stroke(); const r = Math.max(7, base.width / 60); quad.forEach((p) => { x.beginPath(); x.arc(p[0] * kb, p[1] * kb, r, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.stroke(); }); };
    const pt = (e) => { const r = cv2.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * cv2.width / kb, ((e.clientY - r.top) / r.height) * cv2.height / kb]; };
    cv2.onpointerdown = (e) => { const p = pt(e); let bi = -1, bd = 1e9; quad.forEach((q, i) => { const dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bd) { bd = dd; bi = i; } }); drag = bi; cv2.setPointerCapture(e.pointerId); };
    cv2.onpointermove = (e) => { if (drag < 0) return; const p = pt(e); quad[drag] = [Math.min(work.width, Math.max(0, p[0])), Math.min(work.height, Math.max(0, p[1]))]; paint(); };
    cv2.onpointerup = () => { drag = -1; };
    $('#scno').onclick = closeDialog;
    $('#scok').onclick = async () => { const m = $('#scm').value, a4 = $('#sca').value === '1'; closeDialog(); busy(true); await nextFrame(); try { commit(scanRender(work, quad, m, a4)); zoom = 0; draw(); } finally { busy(false); } };
    $('#scall').onclick = async () => {
      const m = $('#scm').value, a4 = $('#sca').value === '1', bar = progress(b), pages = []; $('#scall').disabled = $('#scok').disabled = true;
      for (let i = 0; i < list.length; i++) {
        bar(i / list.length, list[i].name); await nextFrame();
        try { const src = toCanvas(await canvasOf(list[i])), q = list[i] === cur() ? quad : autoQuad(src), c = scanRender(src, q, m, a4); pages.push({ jpg: await encode(c, 'jpg', m === 'bw' ? 0.8 : 0.88), w: c.width, h: c.height }); } catch (e) { /* pomiń */ }
      }
      closeDialog(); if (pages.length) await writeOut(T('Skan') + '.pdf', 'pdf', C.pdf(pages, { page: 'a4', margin: 0 }), false);
    };
    paint();
  }

  /* ---------- klatki z filmu ---------- */
  function videoDlg() {
    const b = openDialog(T('Klatki z filmu'), `<div class="row"><button type="button" class="btn off" id="vpick">${esc(T('Wybierz film…'))}</button><span id="vname" class="srcn"></span></div>
      <video id="vv" class="pv" controls playsinline hidden></video>
      <div class="grid2"><label class="fld">${esc(T('Co ile sekund'))}<select id="vstep">${[0.5, 1, 2, 5, 10, 30].map((v) => `<option value="${v}"${v === 2 ? ' selected' : ''}>${String(v).replace('.', LANG === 'en' ? '.' : ',')} s</option>`).join('')}</select></label>
      <label class="fld">${esc(T('Format'))}<select id="vfmt"><option value="jpg">JPG</option><option value="png">PNG</option></select></label></div>
      <div class="row end"><button type="button" class="btn off" id="vone" disabled>${esc(T('Zapisz tę klatkę'))}</button><button type="button" class="btn" id="vall" disabled>${esc(T('Wyciągnij klatki (ZIP)'))}</button><button type="button" class="btn off" id="vno">${esc(T('Zamknij'))}</button></div>`, 'wide');
    const v = $('#vv'); let url = null, name = 'film', cancel = false;
    dlgClose = () => { cancel = true; try { v.pause(); } catch (e) { /* nic */ } if (url) URL.revokeObjectURL(url); };
    $('#vno').onclick = closeDialog;
    $('#vpick').onclick = () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*';
      inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); name = C.stem(f.name); $('#vname').textContent = f.name; v.hidden = false; v.src = url; };
      inp.click();
    };
    v.onloadedmetadata = () => { $('#vone').disabled = $('#vall').disabled = false; };
    v.onerror = () => toast(T('Tego filmu nie da się odtworzyć na tym urządzeniu.'));
    const grab = () => { const c = blank(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0); return c; };
    const seek = (t) => new Promise((res) => { const on = () => { v.removeEventListener('seeked', on); res(); }; v.addEventListener('seeked', on); v.currentTime = t; });
    const ts = (t) => { const m = Math.floor(t / 60), s2 = t - m * 60; return String(m).padStart(2, '0') + 'm' + s2.toFixed(1).padStart(4, '0').replace('.', ',') + 's'; };
    $('#vone').onclick = async () => { v.pause(); const c = grab(), t = v.currentTime; closeDialog(); await openCanvas(c, name + ' ' + ts(t) + '.png'); };
    $('#vall').onclick = async () => {
      v.pause(); const step = +$('#vstep').value, fmt = $('#vfmt').value, dur = v.duration || 0, n = Math.min(2000, Math.floor(dur / step) + 1), files = [], bar = progress(b);
      $('#vall').disabled = $('#vone').disabled = true;
      for (let i = 0; i < n && !cancel; i++) { const t = Math.min(dur - 0.01, i * step); bar(i / n, ts(t)); await seek(t); files.push({ name: `${name}_${String(i + 1).padStart(4, '0')}.${fmt}`, data: await encode(grab(), fmt, 0.92) }); }
      if (cancel) return; closeDialog();
      await writeOut(name + ' – ' + T('klatki') + '.zip', 'zip', C.zip(files), false);
    };
  }

  /* ---------- mapa zdjęć ---------- */
  async function gpsOf(it) {
    if (it._gps !== undefined) return it._gps;
    let g = null; try { const bl = await blobOf(it), head = new Uint8Array(await bl.slice(0, 256 * 1024).arrayBuffer()), e = C.exif(head) || (C.RAW.includes(C.ext(it.name)) ? C.tiffInfo(head) : null); if (e && isFinite(e.lat) && isFinite(e.lon) && (e.lat || e.lon)) g = [e.lat, e.lon]; } catch (e) { /* brak */ }
    it._gps = g; return g;
  }
  async function mapDlg() {
    const base = allList || list;
    const b = openDialog(T('Mapa zdjęć'), `<div id="pmap"></div><p class="hint" id="mph">${esc(T('Szukam lokalizacji w zdjęciach…'))}</p><p class="hint small">${esc(T('Mapa: © autorzy OpenStreetMap. Podkład mapy pobierany jest z internetu; zdjęcia nie są nigdzie wysyłane.'))}</p>`, 'wide map');
    let closed = false; dlgClose = () => { closed = true; };
    try {
      await loadScript('lib/leaflet/leaflet.js');
      if (!document.getElementById('leafcss')) { const l = document.createElement('link'); l.id = 'leafcss'; l.rel = 'stylesheet'; l.href = 'lib/leaflet/leaflet.css'; document.head.appendChild(l); }
    } catch (e) { $('#mph').textContent = T('Nie udało się uruchomić tej funkcji na tym urządzeniu.'); return; }
    const L = window.L, m = L.map('pmap', { zoomControl: true, attributionControl: true }).setView([52, 19], 4); m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    const bounds = []; let n = 0;
    for (let i = 0; i < base.length && !closed; i++) {
      const it = base[i], g = await gpsOf(it); if (!g) continue; n++;
      let src = ''; try { const im = thumbCanvas(await canvasOf(it), 96); src = im.toDataURL('image/jpeg', 0.7); } catch (e) { /* brak */ }
      const icon = L.divIcon({ className: 'pmk', html: src ? `<img src="${src}" alt="">` : '', iconSize: [44, 44], iconAnchor: [22, 22] });
      L.marker(g, { icon, title: it.name }).addTo(m).on('click', () => { closeDialog(); if (allList && !list.includes(it)) applyList(allList, null); const k = list.indexOf(it); if (k >= 0) show(k); });
      bounds.push(g); $('#mph').textContent = T('Zdjęcia z lokalizacją: {n} z {m}', { n: num(n), m: num(i + 1) });
      if (bounds.length === 1) m.setView(g, 12); else if (n % 10 === 0) m.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
      if (i % 20 === 0) await nextFrame();
    }
    if (closed) return;
    $('#mph').textContent = n ? T('Zdjęcia z lokalizacją: {n} z {m}', { n: num(n), m: num(base.length) }) : T('Żadne zdjęcie nie ma zapisanej lokalizacji GPS.');
    if (bounds.length > 1) m.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
    setTimeout(() => m.invalidateSize(), 50);
  }

  /* ---------- osoby na zdjęciach ---------- */
  let faceApiP = null; const faceCache = new Map();
  function faceApi() {
    if (!faceApiP) faceApiP = (async () => {
      await loadScript('lib/faceapi/face-api.js'); const F = window.faceapi;
      try { await F.tf.setBackend('webgl'); await F.tf.ready(); } catch (e) { await F.tf.setBackend('cpu'); await F.tf.ready(); }
      await F.nets.tinyFaceDetector.loadFromUri('lib/faceapi'); await F.nets.faceLandmark68Net.loadFromUri('lib/faceapi'); await F.nets.faceRecognitionNet.loadFromUri('lib/faceapi');
      return F;
    })().catch((e) => { faceApiP = null; throw e; });
    return faceApiP;
  }
  async function facesOf(F, it) {
    const k = keyOf(it); if (faceCache.has(k)) return faceCache.get(k);
    const src = toCanvas(await canvasOf(it)), boxes = (await detectFaces(src)).filter((f) => f.w >= 24 && f.h >= 24), out = [];
    for (const bx of boxes) { // dokładne punkty twarzy i opis na powiększonym wycinku
      const side = Math.max(bx.w, bx.h) * 2, cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2, c = blank(256, 256);
      c.getContext('2d').drawImage(src, cx - side / 2, cy - side / 2, side, side, 0, 0, 256, 256);
      const r = await F.detectSingleFace(c, new F.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 })).withFaceLandmarks().withFaceDescriptor();
      if (!r) continue;
      const t = blank(72, 72); t.getContext('2d').drawImage(c, 64, 64, 128, 128, 0, 0, 72, 72);
      out.push({ it, desc: Array.from(r.descriptor), thumb: t.toDataURL('image/jpeg', 0.8) });
    }
    faceCache.set(k, out); return out;
  }
  const fdist = (a, b) => { let s2 = 0; for (let i = 0; i < a.length; i++) s2 += (a[i] - b[i]) ** 2; return Math.sqrt(s2); };
  function peopleDlg() {
    const base = allList || list;
    const b = openDialog(T('Osoby na zdjęciach'), `<p class="hint" id="pph">${esc(T('Wczytywanie modelu…'))}</p><div id="ppl" class="people"></div>
      <p class="hint small">${esc(T('Twarze są rozpoznawane wyłącznie na tym urządzeniu. Nazwy osób zapisują się tylko tutaj.'))}</p>
      <div class="row end"><button type="button" class="btn off" id="ppno">${esc(T('Zamknij'))}</button></div>`, 'wide');
    let closed = false; dlgClose = () => { closed = true; };
    $('#ppno').onclick = closeDialog;
    (async () => {
      let F; try { F = await faceApi(); } catch (e) { if (!closed) $('#pph').textContent = T('Nie udało się uruchomić tej funkcji na tym urządzeniu.'); return; }
      const all = [];
      for (let i = 0; i < base.length && !closed; i++) { $('#pph').textContent = T('Szukam twarzy: {n} z {m}', { n: num(i + 1), m: num(base.length) }); try { all.push(...(await facesOf(F, base[i]))); } catch (e) { /* pomiń */ } await nextFrame(); }
      if (closed) return;
      const ids = new Map(), groups = (all.length > 1500 ? all.map((_, i) => [i]) : C.clusterFaces(all.map((f) => f.desc), all.map((f) => { if (!ids.has(f.it)) ids.set(f.it, ids.size); return ids.get(f.it); }), 0.42)).map((ix) => { const faces = ix.map((i) => all[i]), c = faces[0].desc.map((_, j) => faces.reduce((sm, f) => sm + f.desc[j], 0) / faces.length); return { c, faces }; });
      const saved = store.get('people', []);
      for (const g of groups) { g.items = [...new Set(g.faces.map((f) => f.it))]; let bn = null, bd = 0.45; for (const p of saved) { const dd = fdist(g.c, p.c); if (dd < bd) { bd = dd; bn = p; } } g.name = bn ? bn.name : ''; }
      groups.sort((a, c) => (!!c.name - !!a.name) || c.items.length - a.items.length);
      const many = groups.filter((g) => g.items.length > 1 || g.name), one = groups.length - many.length;
      $('#pph').textContent = all.length ? T('Twarze: {n}, osoby: {m}', { n: num(all.length), m: num(groups.length) }) : T('Nie znaleziono twarzy.');
      $('#ppl').innerHTML = many.map((g, i) => `<div class="pp" data-i="${i}"><img src="${g.faces[0].thumb}" alt=""><input type="text" placeholder="${esc(T('Imię'))}" value="${esc(g.name)}"><button type="button" class="btn off">${esc(T('Zdjęcia: {n}', { n: num(g.items.length) }))}</button></div>`).join('') + (one ? `<p class="hint">${esc(T('Osoby widoczne tylko na jednym zdjęciu: {n}', { n: num(one) }))}</p>` : '');
      $('#ppl').querySelectorAll('.pp').forEach((el) => {
        const g = many[+el.dataset.i];
        el.querySelector('input').onchange = (e) => { const nm = e.target.value.trim(); let sv = store.get('people', []).filter((p) => fdist(p.c, g.c) >= 0.45); if (nm) sv.push({ name: nm, c: g.c.map((v) => +v.toFixed(4)) }); store.set('people', sv); g.name = nm; };
        el.querySelector('button').onclick = () => { closeDialog(); applyList(g.items, allList || base); toast(g.name ? g.name : T('Zdjęcia: {n}', { n: num(g.items.length) })); };
      });
    })();
  }

  /* ---------- zrzut ekranu ---------- */
  function shotDlg() {
    if (web) return webShot();
    const b = openDialog(T('Zrzut ekranu'), `<div class="shots">
      <button type="button" class="btn off" data-k="screen">${ICO.shot}<span>${esc(T('Cały ekran'))}</span></button>
      <button type="button" class="btn off" data-k="region">${ICO.crop}<span>${esc(T('Obszar (zaznacz po zrobieniu)'))}</span></button>
      <button type="button" class="btn off" data-k="window">${ICO.full}<span>${esc(T('Okno…'))}</span></button></div>
      <label class="fld">${esc(T('Opóźnienie'))}<select id="sd"><option value="0">0 s</option><option value="3">3 s</option><option value="5">5 s</option><option value="10">10 s</option></select></label>
      <div id="swl"></div>`);
    b.querySelectorAll('[data-k]').forEach((x) => { x.onclick = async () => {
      const k = x.dataset.k, delay = +$('#sd').value;
      if (k === 'window') {
        const srcs = await D.captureList('window');
        $('#swl').innerHTML = `<div class="wins">${(srcs || []).map((s2, i) => `<button type="button" class="win" data-i="${i}"><img src="${s2.thumb}" alt=""><span>${esc(s2.name)}</span></button>`).join('')}</div>`;
        $('#swl').querySelectorAll('.win').forEach((w) => { w.onclick = () => { const s2 = srcs[+w.dataset.i]; closeDialog(); grab(s2.id, delay, false); }; });
        return;
      }
      closeDialog(); grab('screen', delay, k === 'region');
    }; });
    async function grab(id, delay, region) {
      const png = await D.capture(id, delay);
      if (!png) { toast(T('Nie udało się zrobić zrzutu ekranu.')); return; }
      const blob = new Blob([png], { type: 'image/png' });
      const d = new Date(), nm = `${T('Zrzut ekranu')} ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}.png`;
      await setList([{ name: nm, blob, size: blob.size }], 0); clean = null; dirty = true; renderStatus();
      if (region) setCrop(true);
    }
  }
  async function webShot() {
    try {
      const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const v = document.createElement('video'); v.srcObject = st; v.muted = true; await v.play(); await new Promise((r) => setTimeout(r, 300));
      const c = blank(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0); st.getTracks().forEach((t) => t.stop());
      await openCanvas(c, T('Zrzut ekranu') + '.png');
    } catch (e) { /* anulowano */ }
  }

  /* ====================== skróty, o programie ====================== */
  const KEYS = [
    ['→ / PgDn / Spacja', 'Następne zdjęcie'], ['← / PgUp / Backspace', 'Poprzednie zdjęcie'], ['Home / End', 'Pierwsze / ostatnie zdjęcie'],
    ['+ / −', 'Powiększ / pomniejsz'], ['0 / F', 'Dopasuj do okna'], ['1', 'Rozmiar oryginalny'],
    ['R / L', 'Obróć w prawo / w lewo'], ['H / V', 'Odbij w poziomie / w pionie'], ['C', 'Kadruj'], ['D', 'Rysuj i opisz'], ['K', 'Pipeta (kolor spod kursora)'], ['\\', 'Porównaj przed i po'], ['Shift + ' + T('przeciągnij'), 'Zaznacz obszar'],
    ['Ctrl+R', 'Zmień rozmiar'], ['Shift+C', 'Kolory i jasność'], ['Ctrl+G', 'Odcienie szarości'], ['Shift+U', 'Automatyczna korekta kolorów'], ['Shift+S', 'Wyostrz'],
    ['Ctrl+Z / Ctrl+Y', 'Cofnij / ponów'], ['Ctrl+S', 'Zapisz'], ['Ctrl+Shift+S', 'Zapisz jako'], ['Ctrl+O', 'Otwórz'],
    ['Ctrl+C / Ctrl+V', 'Kopiuj / wklej'], ['Ctrl+P', 'Drukuj'], ['Ctrl+Shift+P', 'Zrzut ekranu…'], ['Ctrl+Shift+T', 'Kopiuj tekst ze zdjęcia (OCR)…'], ['Alt+1…5 / Alt+0', 'Ocena gwiazdkami / bez oceny'], ['Alt+6…9', 'Etykieta: czerwona, żółta, zielona, niebieska'], ['I', 'Informacje o zdjęciu'], ['W', 'Pokaz slajdów'], ['Enter / F11', 'Pełny ekran'], ['T', 'Miniatury'], ['B', 'Konwersja wsadowa'], ['Del', 'Usuń plik (do Kosza)'], ['F2', 'Zmień nazwę pliku'],
  ];
  function keysDlg() { openDialog(T('Skróty klawiszowe'), `<table class="info keys">${KEYS.map((k) => `<tr><th><kbd>${esc(k[0])}</kbd></th><td>${esc(T(k[1]))}</td></tr>`).join('')}</table>`, 'wide'); }
  function about() {
    const lnk = (u, t) => `<a href="${u}" target="_blank" rel="noopener" data-u="${u}">${esc(t)}</a>`;
    const d = openDialog(T('O programie'), `<div class="about"><img class="anim big" src="icon-anim.webp" alt=""><h2>${esc(NAME)}</h2>
      <p>${T('Wersja {v}', { v: esc(VERSION) })}</p><p>${T('Autor: {a}', { a: 'pakersoft.com' })}</p><p>${T('Licencja: GNU GPL v3')}</p>
      <p class="src">${esc(T('Zdjęcia są otwierane i edytowane tylko na Twoim urządzeniu – nic nie jest wysyłane do internetu.'))}</p>
      <p class="links">${lnk(SITE, T('Strona programu'))} · ${lnk('https://github.com/' + REPO, T('Kod źródłowy'))}</p>
      ${web ? `<p class="links">${lnk('https://github.com/' + REPO + '/releases/latest', T('Pobierz program'))}</p>` : ''}</div>`);
    d.querySelectorAll('a[data-u]').forEach((a) => a.addEventListener('click', (e) => { if (!web) { e.preventDefault(); openUrl(a.dataset.u); } }));
  }
  $('#about').onclick = about;

  /* ====================== przyciski ====================== */
  const on = (id, f) => { const b = $('#' + id); if (b) b.onclick = f; };
  on('bOpen', openFiles); on('bFolder', openFolder); on('bSave', () => save(false)); on('bSaveAs', () => work && saveAsDlg());
  on('bPrev', () => show(idx - 1)); on('bNext', () => show(idx + 1));
  on('bZin', () => zoomStep(1)); on('bZout', () => zoomStep(-1)); on('bFit', () => setZoom(0)); on('bOne', () => setZoom(1));
  on('bRotL', () => rotate(-90)); on('bRotR', () => rotate(90)); on('bFlip', () => flip(true)); on('bCrop', () => setCrop(!cropMode));
  on('bDraw', () => setDraw(!drawMode)); on('bResize', resizeDlg); on('bAdjust', adjustDlg); on('bFx', fxMenu); on('bUndo', undo); on('bRedo', redoIt);
  on('bShow', slideshow); on('bFull', toggleFull); on('bInfo', infoDlg); on('bBatch', batchDlg); on('bTools', toolsMenu); on('bMore', moreMenu);

  document.addEventListener('keydown', (e) => {
    if (!$('#dlg').hidden) { if (e.key === 'Escape') closeDialog(); return; }
    if (!$('#menu').hidden && e.key === 'Escape') { closeMenu(); return; }
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key, c = e.ctrlKey || e.metaKey, s = e.shiftKey;
    const act = (() => {
      if (c && s && (k === 'S' || k === 's')) return () => work && saveAsDlg();
      if (e.altKey && /^[0-9]$/.test(k) && cur()) { const n = +k; return () => (n <= 5 ? setMark(cur(), { r: n }) : setMark(cur(), { l: ['red', 'yellow', 'green', 'blue'][n - 6] === markOf(cur()).l ? '' : ['red', 'yellow', 'green', 'blue'][n - 6] })); }
      if (c && s && (k === 'P' || k === 'p')) return () => (desktop || web) && shotDlg();
      if (c && s && (k === 'T' || k === 't')) return () => work && ocrDlg();
      if (c) return { s: () => save(false), o: openFiles, z: undo, y: redoIt, r: resizeDlg, g: () => effect(C.gray), c: copyImg, p: printImg, '0': () => setZoom(0), '=': () => zoomStep(1), '+': () => zoomStep(1), '-': () => zoomStep(-1) }[k.toLowerCase()];
      if (s) return { S: () => effect((d) => C.convolve(d, C.KERNEL.sharpen)), U: () => effect(C.autoLevels), C: adjustDlg }[k.toUpperCase()];
      return {
        ArrowRight: () => show(idx + 1), PageDown: () => show(idx + 1), ' ': () => show(idx + 1),
        ArrowLeft: () => show(idx - 1), PageUp: () => show(idx - 1), Backspace: () => show(idx - 1),
        Home: () => show(0), End: () => show(list.length - 1),
        '+': () => zoomStep(1), '=': () => zoomStep(1), '-': () => zoomStep(-1), '0': () => setZoom(0), f: () => setZoom(0), '1': () => setZoom(1),
        d: () => setDraw(!drawMode), k: () => setPicker(!picker), '\\': () => setCompare(!compare), r: () => rotate(90), l: () => rotate(-90), h: () => flip(true), v: () => flip(false), c: () => setCrop(!cropMode),
        i: infoDlg, w: slideshow, t: () => { thumbsOn = !thumbsOn; store.set('thumbs', thumbsOn); renderStrip(); }, b: batchDlg,
        Enter: () => (persp ? applyPersp() : cropMode ? cropTo(sel) : toggleFull()), F11: toggleFull, F1: keysDlg, F2: renameFile, Delete: deleteFile,
        Escape: () => { if (stamp) { stamp = null; closeDialog(); } else if (compare) setCompare(false); else if (picker) setPicker(false); else if (persp) setPersp(false); else if (drawMode) setDraw(false); else if (cropMode) setCrop(false); else if (sel) { sel = null; draw(); renderStatus(); } },
      }[k.length === 1 ? k.toLowerCase() : k];
    })();
    if (act) { e.preventDefault(); act(); }
  });

  /* ====================== przeciągnij i upuść ====================== */
  stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drop'); });
  stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
  stage.addEventListener('drop', async (e) => {
    e.preventDefault(); stage.classList.remove('drop');
    const dt = e.dataTransfer; if (!dt) return;
    if (desktop) {
      const ps = Array.from(dt.files || []).map((f) => D.pathOf(f)).filter(Boolean);
      if (ps.length === 1) { const st = await D.stat(ps[0]); if (st && st.dir) { const r = await D.listFolder(ps[0]); if (r) setList(r.map(fromDesk), 0); } else openPath(ps[0]); return; }
      const fs = ps.filter((p) => C.isImage(p)); if (fs.length) setList(fs.map((p) => ({ name: C.baseName(p), path: p })), 0);
      return;
    }
    const items = [];
    const its = Array.from(dt.items || []);
    for (const di of its) {
      if (di.kind !== 'file') continue;
      let h = null; try { if (di.getAsFileSystemHandle) h = await di.getAsFileSystemHandle(); } catch (er) { /* brak */ }
      if (h && h.kind === 'directory') { for await (const c of h.values()) if (c.kind === 'file' && C.isImage(c.name) && C.ext(c.name) !== 'pdf') items.push({ name: c.name, handle: c }); continue; }
      const f = di.getAsFile(); if (f && (C.isImage(f.name) || /^image\//.test(f.type))) items.push({ name: f.name, file: f, handle: h || null, size: f.size, mtime: f.lastModified });
    }
    items.sort((a, b) => C.natural(a.name, b.name));
    if (items.length) setList(items, 0);
  });

  /* O nową wersję pyta wspólne okno „Aktualizuj / Pomiń” z paker-ads.js. */

  /* ====================== pierwsze uruchomienie na Androidzie ====================== */
  function splash() {
    const s = $('#splash'); s.hidden = false;
    s.innerHTML = `<img class="anim big" src="icon-anim.webp" alt=""><h1>${esc(NAME)}</h1>`;
    setTimeout(() => {
      const codes = Object.keys(I.NAMES);
      s.innerHTML = `<img class="anim" src="icon-anim.webp" alt=""><h2>${T('Wybierz język')}</h2><div class="langs">${codes.map((c) => `<button type="button" class="lb${c === LANG ? ' sel' : ''}" data-c="${c}">${I.NAMES[c]}</button>`).join('')}</div>`;
      s.querySelector('.langs').addEventListener('click', (e) => {
        const b = e.target.closest('.lb'); if (!b) return;
        store.set('welcomed', true);
        if (b.dataset.c !== LANG) { try { localStorage.setItem('paker-lang', b.dataset.c); } catch (er) { /* ignoruj */ } location.reload(); }
        else s.hidden = true;
      });
    }, 1600);
  }

  /* ====================== zamknięcie okna z niezapisanymi zmianami ====================== */
  window.addEventListener('beforeunload', (e) => { if (dirty && web) { e.preventDefault(); e.returnValue = ''; } });
  if (D && D.onClose) D.onClose(async () => { const ok = await confirmLeave(); if (ok) { dirty = false; D.closeNow(); } });

  /* ====================== aktualizacja otwartego programu (desktop/wznowienie.js) ====================== */
  /* Zapamiętuje listę zdjęć i bieżący obraz razem ze zmianami. false = teraz nie można zamknąć programu. */
  async function keepWork() {
    if (!$('#busy').hidden || drag) return false;
    if (!$('#dlg').hidden && $('#dlg').querySelector('input, select, textarea, progress, canvas')) return false; // niedokończona czynność w okienku
    const it = cur(); if (!it || !work) return D.keepWork({ list: [] }, null);
    const all = allList || list, own = !it.path && !it.pdfOf, withImg = dirty || own;
    const rows = all.map((x) => (x.path ? { path: x.path } : x.pdfOf && x.pdfOf.path ? { pdf: x.pdfOf.path, page: x.page, name: x.name } : x === it ? { own: true } : null));
    if (rows.includes(null)) return false;
    let png = null;
    if (withImg) { const b = await new Promise((r) => work.toBlob(r, 'image/png')); if (!b) return false; png = new Uint8Array(await b.arrayBuffer()); }
    const was = work;
    return (await D.keepWork({ list: rows, i: all.indexOf(it), name: it.name, img: withImg, dirty, dpi: work.dpi || 0, zoom, panX, panY }, png)) && was === work;
  }
  async function resumeWork(k) {
    if (!k.list.length) return D.keptDone();
    const blob = k.img ? new Blob([await D.keptImage()], { type: 'image/png' }) : null, found = await D.infos(k.list.map((r) => r.path || r.pdf || '')), pdfs = {}, items = [];
    let at = -1;
    k.list.forEach((r, i) => {
      const f = found[i]; let x = null;
      if (r.path) x = f && fromDesk(f);
      else if (r.pdf) x = f && { name: r.name, pdfOf: pdfs[r.pdf] || (pdfs[r.pdf] = fromDesk(f)), page: r.page };
      if (!x && i === k.i && blob) x = { name: k.name, blob, size: blob.size }; // pliku już nie ma, ale obraz ocalał
      if (x) { if (i === k.i) at = items.length; items.push(x); }
    });
    if (!items.length) return D.keptDone();
    const img = blob && at >= 0 ? await createImageBitmap(blob) : null;
    await setList(items, Math.max(0, at));
    if (img) {
      const base = items[at].blob ? null : work;
      work = toCanvas(img); if (k.dpi) work.dpi = k.dpi;
      dirty = !!k.dirty; hist = dirty && base ? [base] : []; clean = dirty ? base : work;
    }
    if (at >= 0 && work) { zoom = k.zoom || 0; panX = k.panX || 0; panY = k.panY || 0; }
    draw(); renderStatus(); updateButtons();
    return D.keptDone();
  }
  window.PhotoApp.keepWork = keepWork;

  /* ====================== start ====================== */
  renderEmpty(); renderStatus(); updateButtons(); renderStrip();
  if (D && D.onOpen) D.onOpen((p) => { if (p) openPath(p); });
  if (D && D.initial) {
    const p = D.initial(), k = D.kept ? D.kept() : null;
    if (k) resumeWork(k).catch(() => { toast(T('Nie udało się otworzyć „{n}”.', { n: k.name || '' })); }).then(() => { if (p) openPath(p); });
    else if (p) openPath(p);
  }
  if (android && A.incoming) { try { const a = JSON.parse(A.incoming() || '[]'); if (a.length) setList(a.map(fromAnd), 0); } catch (e) { /* brak */ } }
  if (android && !store.get('welcomed', false)) splash();
  window.PhotoApp.test = { get work() { return work; }, get list() { return list; }, get idx() { return idx; }, get dirty() { return dirty; }, setList, rotate, flip, cropTo, effect, encode, resample, get faceCache() { return faceCache; } };
})();
