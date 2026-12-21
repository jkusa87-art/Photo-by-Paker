/* Przeglądarka i Edytor Zdjęć by Paker — funkcje bez interfejsu (EXIF, BMP, ZIP, filtry, nazwy plików).
   GPL-3.0, (C) 2026 PakerSoft (pakersoft.com) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PakerPhoto = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* Formaty, które przeglądarka (Chromium) potrafi wyświetlić */
  const EXT = ['jpg', 'jpeg', 'jfif', 'pjpeg', 'png', 'apng', 'gif', 'webp', 'bmp', 'dib', 'ico', 'cur', 'avif', 'svg', 'heic', 'heif', 'hif', 'tif', 'tiff', 'pdf', 'dng', 'cr2', 'cr3', 'crw', 'nef', 'nrw', 'arw', 'srf', 'sr2', 'orf', 'rw2', 'raf', 'pef', 'srw', 'x3f', '3fr', 'erf', 'kdc', 'mrw', 'iiq', 'rwl'];
  const RAW = ['dng', 'cr2', 'cr3', 'crw', 'nef', 'nrw', 'arw', 'srf', 'sr2', 'orf', 'rw2', 'raf', 'pef', 'srw', 'x3f', '3fr', 'erf', 'kdc', 'mrw', 'iiq', 'rwl'];
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', pjpeg: 'image/jpeg', png: 'image/png', apng: 'image/apng', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', dib: 'image/bmp', ico: 'image/x-icon', cur: 'image/x-icon', avif: 'image/avif', svg: 'image/svg+xml', heic: 'image/heic', heif: 'image/heif', hif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff', pdf: 'application/pdf' };
  const ext = (n) => { const m = /\.([a-z0-9]+)$/i.exec(String(n || '')); return m ? m[1].toLowerCase() : ''; };
  const isImage = (n) => EXT.indexOf(ext(n)) >= 0;
  const mimeOf = (n) => MIME[ext(n)] || 'application/octet-stream';
  const baseName = (n) => String(n || '').replace(/^.*[\\/]/, '');
  const stem = (n) => baseName(n).replace(/\.[^.]+$/, '');
  /* Sortowanie naturalne (zdjecie2 przed zdjecie10), jak w Eksploratorze */
  const coll = typeof Intl !== 'undefined' ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }) : null;
  const natural = (a, b) => (coll ? coll.compare(a, b) : (a < b ? -1 : a > b ? 1 : 0));

  function newer(a, b) {
    const pa = String(a).split('.').map((x) => parseInt(x, 10) || 0), pb = String(b).split('.').map((x) => parseInt(x, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0; }
    return false;
  }
  function fmtSize(n) {
    if (!(n >= 0)) return '';
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + ' ' + u[i];
  }
  /* Nazwa pliku w konwersji wsadowej: {name} = nazwa bez rozszerzenia, {n} / {nn} / {nnn} = numer */
  function pattern(p, name, i) {
    const s = String(p || '{name}').replace(/\{(n+)\}/g, (m, k) => String(i).padStart(k.length, '0')).replace(/\{name\}/g, stem(name));
    return s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim() || stem(name) || 'zdjecie';
  }
  /* Wymiary po zmianie rozmiaru: mode 'px' (w,h; keep = zachowaj proporcje), 'pct' (procent), 'max' (najdłuższy bok) */
  function fit(w0, h0, o) {
    let w = w0, h = h0;
    if (o.mode === 'pct') { w = w0 * o.pct / 100; h = h0 * o.pct / 100; }
    else if (o.mode === 'max') { const k = Math.min(1, o.max / Math.max(w0, h0)); w = w0 * k; h = h0 * k; }
    else {
      const W = +o.w || 0, H = +o.h || 0;
      if (o.keep) { if (W && H) { const k = Math.min(W / w0, H / h0); w = w0 * k; h = h0 * k; } else if (W) { w = W; h = h0 * W / w0; } else if (H) { h = H; w = w0 * H / h0; } }
      else { w = W || w0; h = H || h0; }
    }
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
  }

  /* ---------- EXIF (JPEG): aparat, data, ekspozycja, GPS ---------- */
  const TAGS = { 0x010f: 'make', 0x0110: 'model', 0x0112: 'orientation', 0x0131: 'software', 0x0132: 'dateTime', 0x8769: 'exif', 0x8825: 'gps', 0x829a: 'exposure', 0x829d: 'fnumber', 0x8827: 'iso', 0x9003: 'taken', 0x920a: 'focal', 0x9209: 'flash', 0xa405: 'focal35', 0xa434: 'lens', 0xa002: 'pxW', 0xa003: 'pxH' };
  const GPS = { 1: 'latRef', 2: 'lat', 3: 'lonRef', 4: 'lon', 6: 'alt' };
  function exif(buf) {
    try {
      const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength);
      if (v.getUint16(0) !== 0xffd8) return null;
      let p = 2;
      while (p + 4 < v.byteLength) {
        const m = v.getUint16(p); const len = v.getUint16(p + 2);
        if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) return tiff(v, p + 10);
        if ((m & 0xff00) !== 0xff00 || m === 0xffda) break;
        p += 2 + len;
      }
    } catch (e) { /* uszkodzony plik */ }
    return null;
  }
  function tiff(v, t) {
    const le = v.getUint16(t) === 0x4949;
    const u16 = (o) => v.getUint16(t + o, le), u32 = (o) => v.getUint32(t + o, le), s32 = (o) => v.getInt32(t + o, le);
    const out = {};
    const val = (type, cnt, off) => {
      const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1;
      const at = size * cnt > 4 ? u32(off) : off;
      const one = (i) => {
        const o = at + i * size;
        switch (type) {
          case 3: return u16(o);
          case 4: return u32(o);
          case 9: return s32(o);
          case 5: { const d = u32(o + 4); return d ? u32(o) / d : 0; }
          case 10: { const d = s32(o + 4); return d ? s32(o) / d : 0; }
          default: return v.getUint8(t + o);
        }
      };
      if (type === 2) { let s = ''; for (let i = 0; i < cnt; i++) { const c = v.getUint8(t + at + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); }
      if (cnt === 1) return one(0);
      const a = []; for (let i = 0; i < Math.min(cnt, 8); i++) a.push(one(i)); return a;
    };
    const ifd = (off, map, into) => {
      const n = u16(off);
      for (let i = 0; i < n; i++) {
        const e = off + 2 + i * 12, tag = u16(e), name = map[tag];
        if (!name) continue;
        const r = val(u16(e + 2), u32(e + 4), e + 8);
        if (name === 'exif') ifd(r, TAGS, into);
        else if (name === 'gps') { const g = {}; ifd(r, GPS, g); into.gps = g; }
        else into[name] = r;
      }
    };
    ifd(u32(4), TAGS, out);
    const g = out.gps; delete out.gps;
    if (g && Array.isArray(g.lat) && Array.isArray(g.lon)) {
      const dms = (a) => a[0] + a[1] / 60 + (a[2] || 0) / 3600;
      out.lat = +(dms(g.lat) * (g.latRef === 'S' ? -1 : 1)).toFixed(6);
      out.lon = +(dms(g.lon) * (g.lonRef === 'W' ? -1 : 1)).toFixed(6);
    }
    return out;
  }
  function exposure(s) { if (!(s > 0)) return ''; return s >= 1 ? (+s.toFixed(1)) + ' s' : '1/' + Math.round(1 / s) + ' s'; }

  /* Rozpoznanie formatu po zawartości (HEIC z iPhone'a, TIFF), gdy rozszerzenie nie mówi wszystkiego */
  function sniff(b) {
    if (b.length > 12 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
      const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
      if (/^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|heif)$/.test(brand)) return 'heic';
      if (/^avi[fs]$/.test(brand)) return 'avif';
    }
    if (b.length > 4 && ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0 && b[3] === 0x2a))) return 'tif';
    return '';
  }

  /* ---------- zdjęcia RAW z aparatu: największy wbudowany podgląd JPEG ---------- */
  function rawPreview(b) {
    let best = null, area = 0;
    for (let i = 0; i < b.length - 4; i++) {
      if (b[i] !== 0xff || b[i + 1] !== 0xd8 || b[i + 2] !== 0xff) continue;
      let p = i + 2, w = 0, h = 0, sos = 0;
      while (p + 4 < b.length) {
        if (b[p] !== 0xff) break;
        const m = b[p + 1]; if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { p += 2; continue; }
        const len = (b[p + 2] << 8) | b[p + 3];
        if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb) || (m >= 0xcd && m <= 0xcf)) { h = (b[p + 5] << 8) | b[p + 6]; w = (b[p + 7] << 8) | b[p + 8]; }
        if (m === 0xda) { sos = p + 2 + len; break; }
        if (len < 2) break;
        p += 2 + len;
      }
      if (!sos || !w || !h || (b[i + 3] === 0xc3)) continue;
      if (w * h > area) {
        let e = sos; while (e < b.length - 1 && !(b[e] === 0xff && b[e + 1] === 0xd9)) e++;
        if (e < b.length - 1) { area = w * h; best = b.subarray(i, e + 2); }
      }
      i = sos;
    }
    return best;
  }
  /* Znaczniki TIFF (np. orientacja w plikach RAW opartych na TIFF) */
  function tiffInfo(b) {
    try { if (!((b[0] === 0x49 && b[1] === 0x49) || (b[0] === 0x4d && b[1] === 0x4d))) return null; const v = new DataView(b.buffer, b.byteOffset, b.byteLength); return tiff(v, 0); } catch (e) { return null; }
  }

  /* ---------- EXIF przy zapisie JPG: zachowanie daty i aparatu, usuwanie GPS ---------- */
  /* Zwraca kopię segmentu APP1 (Exif) z oryginalnego JPEG albo null */
  function exifSegment(buf) {
    try {
      const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      if (v.getUint16(0) !== 0xffd8) return null;
      let p = 2;
      while (p + 4 < v.byteLength) {
        const m = v.getUint16(p), len = v.getUint16(p + 2);
        if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) return buf.slice(p, p + 2 + len);
        if ((m & 0xff00) !== 0xff00 || m === 0xffda) break;
        p += 2 + len;
      }
    } catch (e) { /* uszkodzony plik */ }
    return null;
  }
  /* Poprawia kopię segmentu: orientacja = 1 (piksele są już obrócone), nowe wymiary, bez miniatury, opcjonalnie bez GPS */
  function fixExif(seg, o) {
    const s = seg.slice(), v = new DataView(s.buffer), t = 10;
    if (v.getUint32(4) !== 0x45786966) return null;
    const le = v.getUint16(t) === 0x4949;
    const u16 = (x) => v.getUint16(t + x, le), u32 = (x) => v.getUint32(t + x, le);
    const ifd = (off, fn) => { if (!off || t + off + 2 > s.length) return; const n = u16(off); for (let i = 0; i < n; i++) { const e = off + 2 + i * 12; if (t + e + 12 > s.length) return; fn(e, u16(e), u16(e + 2)); } };
    const ifd0 = u32(4); let exifOff = 0, gpsOff = 0, gpsEntry = 0;
    ifd(ifd0, (e, tag) => {
      if (tag === 0x0112) v.setUint16(t + e + 8, 1, le);
      if (tag === 0x8769) exifOff = u32(e + 8);
      if (tag === 0x8825) { gpsOff = u32(e + 8); gpsEntry = e; }
    });
    const n0 = u16(ifd0), next = ifd0 + 2 + n0 * 12;
    if (t + next + 4 <= s.length) v.setUint32(t + next, 0, le); // bez miniatury (IFD1)
    ifd(exifOff, (e, tag, type) => {
      if ((tag === 0xa002 || tag === 0xa003) && o.w && o.h) { const val = tag === 0xa002 ? o.w : o.h; if (type === 3) v.setUint16(t + e + 8, Math.min(65535, val), le); else v.setUint32(t + e + 8, val, le); }
    });
    if (o.noGps && gpsOff) {
      const SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
      ifd(gpsOff, (e, tag, type) => {
        const len = (SZ[type] || 1) * u32(e + 4);
        if (len > 4) { const at = u32(e + 8); for (let i = 0; i < len && t + at + i < s.length; i++) s[t + at + i] = 0; }
      });
      const n = u16(gpsOff);
      for (let i = 0; i < n * 12 + 2 && t + gpsOff + i < s.length; i++) s[t + gpsOff + i] = 0;
      v.setUint16(t + gpsEntry, 0xfffe, le); v.setUint32(t + gpsEntry + 8, 0, le);
    }
    return s;
  }
  /* Wstawia segment APP1 do JPEG zaraz po SOI/APP0 */
  function insertExif(jpg, seg) {
    if (!seg || jpg[0] !== 0xff || jpg[1] !== 0xd8) return jpg;
    let p = 2;
    if (jpg[2] === 0xff && jpg[3] === 0xe0) p = 4 + ((jpg[4] << 8) | jpg[5]);
    const out = new Uint8Array(jpg.length + seg.length);
    out.set(jpg.subarray(0, p)); out.set(seg, p); out.set(jpg.subarray(p), p + seg.length);
    return out;
  }
  const hasGps = (seg) => { const e = seg ? exif(new Uint8Array([0xff, 0xd8, ...seg])) : null; return !!(e && e.lat != null); };


  /* ---------- PDF ze zdjęć (JPEG wstawiane bez przekodowania: DCTDecode) ---------- */
  /* pages: [{ jpg: Uint8Array, w, h }], o: { page: 'a4'|'letter'|'fit', margin (mm), landscape: 'auto'|true|false } */
  function pdf(pages, o) {
    o = o || {};
    const mm = 72 / 25.4, SIZE = { a4: [210, 297], letter: [215.9, 279.4], a5: [148, 210] };
    const enc = new TextEncoder(), parts = [], offs = [];
    let len = 0;
    const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    const n = pages.length, objs = 2 + n * 3;
    const obj = (i, body, stream) => { offs[i] = len; put(i + ' 0 obj\n' + body); if (stream) { put('\nstream\n'); put(stream); put('\nendstream'); } put('\nendobj\n'); };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + pages.map((p, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>');
    pages.forEach((p, i) => {
      const id = 3 + i * 3;
      let W, H, m = (o.margin || 0) * mm;
      if (o.page === 'fit' || !SIZE[o.page]) { W = p.w * 0.75 + 2 * m; H = p.h * 0.75 + 2 * m; }
      else {
        let [a, b] = SIZE[o.page]; a *= mm; b *= mm;
        const land = o.landscape === 'auto' || o.landscape == null ? p.w > p.h : !!o.landscape;
        W = land ? b : a; H = land ? a : b;
      }
      const k = Math.min((W - 2 * m) / p.w, (H - 2 * m) / p.h), dw = p.w * k, dh = p.h * k, dx = (W - dw) / 2, dy = (H - dh) / 2;
      const f = (x) => x.toFixed(2);
      const content = 'q ' + f(dw) + ' 0 0 ' + f(dh) + ' ' + f(dx) + ' ' + f(dy) + ' cm /Im0 Do Q';
      obj(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(W) + ' ' + f(H) + '] /Resources << /XObject << /Im0 ' + (id + 2) + ' 0 R >> >> /Contents ' + (id + 1) + ' 0 R >>');
      obj(id + 1, '<< /Length ' + content.length + ' >>', enc.encode(content));
      obj(id + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>', p.jpg);
    });
    const xref = len;
    let x = 'xref\n0 ' + (objs + 1) + '\n0000000000 65535 f \n';
    for (let i = 1; i <= objs; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    put(x + 'trailer\n<< /Size ' + (objs + 1) + ' /Root 1 0 R /Info << /Producer (Paker) >> >>\nstartxref\n' + xref + '\n%%EOF\n');
    const out = new Uint8Array(len); let p = 0; for (const b of parts) { out.set(b, p); p += b.length; }
    return out;
  }

  /* ---------- podobieństwo zdjęć: dHash 64-bit z miniatury 9x8 w odcieniach szarości ---------- */
  function dhash(gray9x8) { let h = 0n; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { h <<= 1n; if (gray9x8[y * 9 + x] > gray9x8[y * 9 + x + 1]) h |= 1n; } return h; }
  function hamming(a, b) { let x = a ^ b, n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; }
  /* Grupy podobnych: items [{hash}] -> tablica grup indeksów (tylko grupy > 1) */
  function groups(hashes, maxDist, colors, maxColor) {
    const n = hashes.length, par = Array.from({ length: n }, (_, i) => i);
    const f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
    const near = (i, j) => !colors || !colors[i] || !colors[j] || Math.abs(colors[i][0] - colors[j][0]) + Math.abs(colors[i][1] - colors[j][1]) + Math.abs(colors[i][2] - colors[j][2]) <= (maxColor || 36);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (hashes[i] != null && hashes[j] != null && hamming(hashes[i], hashes[j]) <= maxDist && near(i, j)) par[f(i)] = f(j);
    const m = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!m.has(r)) m.set(r, []); m.get(r).push(i); }
    return Array.from(m.values()).filter((g) => g.length > 1);
  }

  /* ---------- gumka do obiektów: wypełnianie zaznaczonego obszaru od brzegów do środka ---------- */
  /* img: ImageData (fragment), mask: Uint8Array (1 = do usunięcia) */
  function inpaint(img, mask) {
    const w = img.width, h = img.height, d = img.data, known = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) known[i] = mask[i] ? 0 : 1;
    let todo = []; for (let i = 0; i < w * h; i++) if (!known[i]) todo.push(i);
    const R = 2;
    for (let pass = 0; todo.length && pass < 4000; pass++) {
      const fill = [], rest = [];
      for (const i of todo) {
        const x = i % w, y = (i / w) | 0; let r = 0, g = 0, b = 0, ws = 0;
        for (let dy = -R; dy <= R; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -R; dx <= R; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const j = yy * w + xx; if (!known[j]) continue; const wt = 1 / (dx * dx + dy * dy); r += d[j * 4] * wt; g += d[j * 4 + 1] * wt; b += d[j * 4 + 2] * wt; ws += wt; } }
        if (ws > 0) fill.push([i, r / ws, g / ws, b / ws]); else rest.push(i);
      }
      if (!fill.length) break;
      for (const [i, r, g, b] of fill) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; known[i] = 1; }
      todo = rest;
    }
    /* lekki szum, żeby łata nie była gładka jak plastik */
    for (let i = 0; i < w * h; i++) if (mask[i]) { const n = (Math.random() - 0.5) * 6; d[i * 4] = clamp(d[i * 4] + n); d[i * 4 + 1] = clamp(d[i * 4 + 1] + n); d[i * 4 + 2] = clamp(d[i * 4 + 2] + n); }
  }

  /* ---------- perspektywa: macierz przekształcenia czworokąta w prostokąt ---------- */
  function homography(src, dst) {
    /* src, dst: [[x,y]x4]; zwraca H (3x3, h33 = 1) takie, że dst ~ H * src */
    const A = [], B = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v);
    }
    for (let c = 0; c < 8; c++) {
      let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      for (let r = 0; r < 8; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; }
    }
    const h = B.map((b, i) => b / A[i][i]);
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }
  /* Prostuje czworokąt quad ze źródła src (ImageData) do prostokąta w x h (interpolacja dwuliniowa) */
  function warp(src, quad, w, h) {
    const H = homography([[0, 0], [w, 0], [w, h], [0, h]], quad), out = new ImageData(w, h), s = src.data, o = out.data, sw = src.width, sh = src.height;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const z = H[6] * x + H[7] * y + 1, fx = (H[0] * x + H[1] * y + H[2]) / z, fy = (H[3] * x + H[4] * y + H[5]) / z;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0, i = (y * w + x) * 4;
      if (x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) { o[i + 3] = 0; continue; }
      const p = (y0 * sw + x0) * 4, q = p + sw * 4;
      for (let c = 0; c < 4; c++) o[i + c] = (s[p + c] * (1 - ax) + s[p + 4 + c] * ax) * (1 - ay) + (s[q + c] * (1 - ax) + s[q + 4 + c] * ax) * ay;
    }
    return out;
  }

  /* ---------- data wykonania w EXIF (bez przekodowania zdjęcia) ---------- */
  const pad = (n, k) => String(n).padStart(k || 2, '0');
  const exifDate = (d) => `${d.getFullYear()}:${pad(d.getMonth() + 1)}:${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const parseExifDate = (s) => { const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null; };
  /* Ustawia datę (napis „RRRR:MM:DD GG:MM:SS”) w znacznikach DateTime, DateTimeOriginal i DateTimeDigitized.
     Gdy zdjęcie nie ma EXIF, dopisuje mały segment z tymi znacznikami. Zwraca nowy JPEG albo null. */
  function setJpegDate(jpg, str) {
    if (jpg[0] !== 0xff || jpg[1] !== 0xd8 || str.length !== 19) return null;
    const seg = exifSegment(jpg);
    if (seg) {
      const s = seg.slice(), v = new DataView(s.buffer), t = 10, le = v.getUint16(t) === 0x4949;
      const u16 = (x) => v.getUint16(t + x, le), u32 = (x) => v.getUint32(t + x, le);
      let hit = 0, exifOff = 0;
      const scan = (off) => {
        if (!off || t + off + 2 > s.length) return;
        const n = u16(off);
        for (let i = 0; i < n; i++) {
          const e = off + 2 + i * 12; if (t + e + 12 > s.length) return;
          const tag = u16(e);
          if (tag === 0x8769) exifOff = u32(e + 8);
          if ((tag === 0x0132 || tag === 0x9003 || tag === 0x9004) && u16(e + 2) === 2 && u32(e + 4) >= 20) {
            const at = t + u32(e + 8); for (let k = 0; k < 19; k++) s[at + k] = str.charCodeAt(k); s[at + 19] = 0; hit++;
          }
        }
      };
      scan(u32(4)); scan(exifOff);
      if (hit) {
        const p = indexOf(jpg, seg); const out = new Uint8Array(jpg.length); out.set(jpg); out.set(s, p); return out;
      }
    }
    /* nowy segment: IFD0 { DateTime, ExifIFD } ; ExifIFD { DateTimeOriginal, DateTimeDigitized } */
    const b = new Uint8Array(2 + 2 + 6 + 8 + 2 + 24 + 4 + 2 + 24 + 4 + 60), v = new DataView(b.buffer);
    let p = 0;
    v.setUint16(p, 0xffe1); p += 2; const lenAt = p; p += 2;
    b.set([0x45, 0x78, 0x69, 0x66, 0, 0], p); p += 6;
    const T0 = p; v.setUint16(p, 0x4d4d); v.setUint16(p + 2, 42); v.setUint32(p + 4, 8); p += 8;
    const ifd0 = 8, exifIfd = ifd0 + 2 + 24 + 4, d1 = exifIfd + 2 + 24 + 4, d2 = d1 + 20, d3 = d2 + 20;
    const entry = (at, tag, type, cnt, val) => { v.setUint16(T0 + at, tag); v.setUint16(T0 + at + 2, type); v.setUint32(T0 + at + 4, cnt); v.setUint32(T0 + at + 8, val); };
    v.setUint16(T0 + ifd0, 2); entry(ifd0 + 2, 0x0132, 2, 20, d1); entry(ifd0 + 14, 0x8769, 4, 1, exifIfd); v.setUint32(T0 + ifd0 + 26, 0);
    v.setUint16(T0 + exifIfd, 2); entry(exifIfd + 2, 0x9003, 2, 20, d2); entry(exifIfd + 14, 0x9004, 2, 20, d3); v.setUint32(T0 + exifIfd + 26, 0);
    for (const at of [d1, d2, d3]) for (let k = 0; k < 19; k++) b[T0 + at + k] = str.charCodeAt(k);
    v.setUint16(lenAt, b.length - 2);
    return insertExif(jpg, b);
  }
  function indexOf(a, b) { outer: for (let i = 0; i <= a.length - b.length; i++) { for (let j = 0; j < 8; j++) if (a[i + j] !== b[j]) continue outer; return i; } return -1; }


  /* ---------- opis, autor, prawa autorskie w EXIF (bez przekodowania) ---------- */
  /* Nowy katalog IFD0 dopisywany na końcu danych TIFF: stare wpisy + nowe teksty; reszta danych zostaje na miejscu */
  function setExifText(jpg, f) {
    if (jpg[0] !== 0xff || jpg[1] !== 0xd8) return null;
    let seg = exifSegment(jpg);
    if (!seg) { const d = setJpegDate(jpg, exifDate(new Date())); if (!d) return null; jpg = d; seg = exifSegment(jpg); }
    const at = indexOf(jpg, seg), t = 10, v0 = new DataView(seg.buffer, seg.byteOffset, seg.byteLength), le = v0.getUint16(t) === 0x4949;
    const u16 = (x) => v0.getUint16(t + x, le), u32 = (x) => v0.getUint32(t + x, le), tlen = seg.length - t, ifd0 = u32(4), n = u16(ifd0);
    const ents = []; for (let i = 0; i < n; i++) { const e = ifd0 + 2 + i * 12; ents.push(Array.from(seg.subarray(t + e, t + e + 12))); }
    const next = u32(ifd0 + 2 + n * 12), enc = new TextEncoder();
    const u16le = (str) => { const a = new Uint8Array(str.length * 2 + 2); for (let i = 0; i < str.length; i++) { a[i * 2] = str.charCodeAt(i) & 255; a[i * 2 + 1] = str.charCodeAt(i) >> 8; } return a; };
    /* teksty ASCII/UTF-8 + znaczniki Windows (XPComment, XPAuthor) w UTF-16, żeby Eksplorator pokazał polskie litery */
    const want = [[0x010e, f.desc], [0x013b, f.artist], [0x8298, f.copyright], [0x9c9c, f.desc == null ? null : f.desc === '' ? '' : u16le(f.desc)], [0x9c9d, f.artist == null ? null : f.artist === '' ? '' : u16le(f.artist)]].filter((x) => x[1] != null);
    const tagOf = (e) => (le ? e[0] | (e[1] << 8) : (e[0] << 8) | e[1]);
    let kept = ents.filter((e) => !want.some((w) => w[0] === tagOf(e)));
    const extra = []; let dataOff = tlen + 2 + (kept.length + want.filter((w) => w[1] !== '').length) * 12 + 4; if (dataOff % 2) dataOff++;
    const newEnts = [];
    for (const [tag, val] of want) {
      if (val === '') continue;
      const bin = val instanceof Uint8Array, b = bin ? val : enc.encode(String(val).replace(/[^\x20-\x7e\u00a0-\uffff]/g, ' ')), len = bin ? b.length : b.length + 1, e = new Uint8Array(12), dv = new DataView(e.buffer);
      dv.setUint16(0, tag, le); dv.setUint16(2, bin ? 1 : 2, le); dv.setUint32(4, len, le);
      if (len <= 4) { e.set(b, 8); } else { dv.setUint32(8, dataOff, le); extra.push([dataOff, b]); dataOff += len + (len % 2); }
      newEnts.push(Array.from(e));
    }
    kept = kept.concat(newEnts).sort((a, b) => tagOf(a) - tagOf(b));
    let size = tlen + 2 + kept.length * 12 + 4; if (size % 2) size++;
    const end = extra.length ? extra[extra.length - 1][0] + extra[extra.length - 1][1].length + 1 + ((extra[extra.length - 1][1].length + 1) % 2) : size;
    const tiffNew = new Uint8Array(Math.max(size, end)); tiffNew.set(seg.subarray(t)); const dv = new DataView(tiffNew.buffer);
    let p = tlen; dv.setUint16(p, kept.length, le); p += 2; for (const e of kept) { tiffNew.set(e, p); p += 12; } dv.setUint32(p, next, le);
    for (const [o, b] of extra) tiffNew.set(b, o);
    dv.setUint32(4, tlen, le);
    if (tiffNew.length + 8 > 65533) return null;
    const segNew = new Uint8Array(10 + tiffNew.length); segNew.set(seg.subarray(0, 10)); new DataView(segNew.buffer).setUint16(2, segNew.length - 2); segNew.set(tiffNew, 10);
    const out = new Uint8Array(jpg.length - seg.length + segNew.length); out.set(jpg.subarray(0, at)); out.set(segNew, at); out.set(jpg.subarray(at + seg.length), at + segNew.length);
    return out;
  }
  function exifText(jpg) {
    const seg = exifSegment(jpg); if (!seg) return {};
    const v = new DataView(seg.buffer, seg.byteOffset, seg.byteLength), t = 10, le = v.getUint16(t) === 0x4949, u16 = (x) => v.getUint16(t + x, le), u32 = (x) => v.getUint32(t + x, le), out = {};
    const ifd0 = u32(4), n = u16(ifd0), dec = new TextDecoder();
    for (let i = 0; i < n; i++) { const e = ifd0 + 2 + i * 12, tag = u16(e), type = u16(e + 2), cnt = u32(e + 4); if (type !== 2) continue; const k = { 0x010e: 'desc', 0x013b: 'artist', 0x8298: 'copyright' }[tag]; if (!k) continue; const o = cnt > 4 ? t + u32(e + 8) : t + e + 8; out[k] = dec.decode(seg.subarray(o, o + cnt)).replace(/\0+$/, '').trim(); }
    return out;
  }
  /* Usuwa wszystkie metadane (EXIF, XMP, IPTC, komentarze) – bez przekodowania obrazu */
  function stripMeta(jpg) {
    if (jpg[0] !== 0xff || jpg[1] !== 0xd8) return null;
    const parts = [jpg.subarray(0, 2)]; let p = 2;
    while (p + 4 <= jpg.length) {
      if (jpg[p] !== 0xff) return null;
      const m = jpg[p + 1], len = (jpg[p + 2] << 8) | jpg[p + 3];
      if (m === 0xda) { parts.push(jpg.subarray(p)); break; }
      const drop = (m >= 0xe1 && m <= 0xef) || m === 0xfe;
      if (!drop) parts.push(jpg.subarray(p, p + 2 + len));
      p += 2 + len;
    }
    const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let q = 0; for (const b of parts) { out.set(b, q); q += b.length; } return out;
  }
  /* Wzór nazwy z daty: RRRR, MM, DD, GG, mm, SS + {name} i {n} */
  function datePattern(p, d, name, i) {
    const z = (x) => String(x).padStart(2, '0');
    return pattern(String(p).replace(/RRRR|YYYY/g, d.getFullYear()).replace(/MM/g, z(d.getMonth() + 1)).replace(/DD/g, z(d.getDate())).replace(/GG|HH/g, z(d.getHours())).replace(/mm/g, z(d.getMinutes())).replace(/SS|ss/g, z(d.getSeconds())), name, i);
  }

  /* ---------- zapis BMP (24-bit) ---------- */
  function bmp(w, h, rgba) {
    const row = (w * 3 + 3) & ~3, size = 54 + row * h, b = new Uint8Array(size), v = new DataView(b.buffer);
    b[0] = 0x42; b[1] = 0x4d; v.setUint32(2, size, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true);
    v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, row * h, true);
    v.setInt32(38, 2835, true); v.setInt32(42, 2835, true);
    for (let y = 0; y < h; y++) {
      let o = 54 + (h - 1 - y) * row, s = y * w * 4;
      for (let x = 0; x < w; x++, s += 4) {
        const a = rgba[s + 3] / 255; // przezroczystość na białym tle
        b[o++] = Math.round(rgba[s + 2] * a + 255 * (1 - a)); b[o++] = Math.round(rgba[s + 1] * a + 255 * (1 - a)); b[o++] = Math.round(rgba[s] * a + 255 * (1 - a));
      }
    }
    return b;
  }
  /* ---------- ICO z PNG (jeden rozmiar do 256 px) ---------- */
  function ico(png, w, h) {
    const b = new Uint8Array(22 + png.length), v = new DataView(b.buffer);
    v.setUint16(2, 1, true); v.setUint16(4, 1, true);
    b[6] = w >= 256 ? 0 : w; b[7] = h >= 256 ? 0 : h; v.setUint16(10, 1, true); v.setUint16(12, 32, true);
    v.setUint32(14, png.length, true); v.setUint32(18, 22, true); b.set(png, 22);
    return b;
  }

  /* ---------- ZIP (bez kompresji) do pobierania wielu plików w przeglądarce ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(d) { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    const now = new Date(), dt = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)), dd = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate());
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const h = new Uint8Array(30 + name.length), v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(10, dt, true); v.setUint16(12, dd, true);
      v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, name.length, true); h.set(name, 30);
      const c = new Uint8Array(46 + name.length), w = new DataView(c.buffer);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(12, dt, true); w.setUint16(14, dd, true);
      w.setUint32(16, crc, true); w.setUint32(20, data.length, true); w.setUint32(24, data.length, true); w.setUint16(28, name.length, true); w.setUint32(42, off, true); c.set(name, 46);
      parts.push(h, data); cen.push(c); off += h.length + data.length;
    }
    const csize = cen.reduce((a, c) => a + c.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, csize, true); ev.setUint32(16, off, true);
    const out = new Uint8Array(off + csize + 22); let p = 0;
    for (const x of parts.concat(cen, [e])) { out.set(x, p); p += x.length; }
    return out;
  }

  /* ---------- filtry na pikselach (RGBA, w miejscu) ---------- */
  const clamp = (x) => (x < 0 ? 0 : x > 255 ? 255 : x);
  /* jasność -100..100, kontrast -100..100, nasycenie -100..100, gamma 0.2..3, odcień -180..180 */
  function adjust(d, o) {
    const br = (o.brightness || 0) * 2.55, ct = (o.contrast || 0) * 2.55, f = (259 * (ct + 255)) / (255 * (259 - ct));
    const sat = 1 + (o.saturation || 0) / 100, g = 1 / (o.gamma || 1), hue = ((o.hue || 0) * Math.PI) / 180;
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) { let x = f * (i + br - 128) + 128; x = 255 * Math.pow(clamp(x) / 255, g); lut[i] = x; }
    const cosA = Math.cos(hue), sinA = Math.sin(hue);
    const hm = hue ? [
      0.213 + cosA * 0.787 - sinA * 0.213, 0.715 - cosA * 0.715 - sinA * 0.715, 0.072 - cosA * 0.072 + sinA * 0.928,
      0.213 - cosA * 0.213 + sinA * 0.143, 0.715 + cosA * 0.285 + sinA * 0.140, 0.072 - cosA * 0.072 - sinA * 0.283,
      0.213 - cosA * 0.213 - sinA * 0.787, 0.715 - cosA * 0.715 + sinA * 0.715, 0.072 + cosA * 0.928 + sinA * 0.072] : null;
    for (let i = 0; i < d.length; i += 4) {
      let r = lut[d[i]], gg = lut[d[i + 1]], b = lut[d[i + 2]];
      if (sat !== 1) { const l = 0.299 * r + 0.587 * gg + 0.114 * b; r = l + (r - l) * sat; gg = l + (gg - l) * sat; b = l + (b - l) * sat; }
      if (hm) { const R = r, G = gg, B = b; r = hm[0] * R + hm[1] * G + hm[2] * B; gg = hm[3] * R + hm[4] * G + hm[5] * B; b = hm[6] * R + hm[7] * G + hm[8] * B; }
      d[i] = clamp(r); d[i + 1] = clamp(gg); d[i + 2] = clamp(b);
    }
  }
  function gray(d) { for (let i = 0; i < d.length; i += 4) { const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = l; } }
  function sepia(d) {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = clamp(r * 0.393 + g * 0.769 + b * 0.189); d[i + 1] = clamp(r * 0.349 + g * 0.686 + b * 0.168); d[i + 2] = clamp(r * 0.272 + g * 0.534 + b * 0.131);
    }
  }
  function invert(d) { for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } }
  /* Automatyczna korekta kolorów: rozciągnięcie każdego kanału (0,5% skrajnych pikseli odcięte) */
  function autoLevels(d) {
    const hs = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]; let n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; hs[0][d[i]]++; hs[1][d[i + 1]]++; hs[2][d[i + 2]]++; n++; }
    if (!n) return;
    const cut = n * 0.005, luts = hs.map((h) => {
      let lo = 0, hi = 255, s = 0;
      while (lo < 255 && (s += h[lo]) <= cut) lo++;
      s = 0; while (hi > 0 && (s += h[hi]) <= cut) hi--;
      const l = new Uint8ClampedArray(256);
      for (let i = 0; i < 256; i++) l[i] = hi > lo ? ((i - lo) * 255) / (hi - lo) : i;
      return l;
    });
    for (let i = 0; i < d.length; i += 4) { d[i] = luts[0][d[i]]; d[i + 1] = luts[1][d[i + 1]]; d[i + 2] = luts[2][d[i + 2]]; }
  }
  /* Splot 3x3 (wyostrzanie, wypukłość, krawędzie) */
  function convolve(img, k, div, add) {
    const w = img.width, h = img.height, s = img.data, o = new Uint8ClampedArray(s.length);
    div = div || 1; add = add || 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0, j = 0;
        for (let ky = -1; ky <= 1; ky++) {
          const yy = y + ky < 0 ? 0 : y + ky >= h ? h - 1 : y + ky;
          for (let kx = -1; kx <= 1; kx++, j++) {
            const xx = x + kx < 0 ? 0 : x + kx >= w ? w - 1 : x + kx, p = (yy * w + xx) * 4, kv = k[j];
            r += s[p] * kv; g += s[p + 1] * kv; b += s[p + 2] * kv;
          }
        }
        const p = (y * w + x) * 4;
        o[p] = r / div + add; o[p + 1] = g / div + add; o[p + 2] = b / div + add; o[p + 3] = s[p + 3];
      }
    }
    s.set(o);
  }
  const KERNEL = { sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0], emboss: [-2, -1, 0, -1, 1, 1, 0, 1, 2], edges: [-1, -1, -1, -1, 8, -1, -1, -1, -1] };
  function noise(d, amount) { const a = amount || 30; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * a; d[i] = clamp(d[i] + n); d[i + 1] = clamp(d[i + 1] + n); d[i + 2] = clamp(d[i + 2] + n); } }
  function vignette(d, w, h) {
    const cx = w / 2, cy = h / 2, R = Math.sqrt(cx * cx + cy * cy);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const r = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / R, k = 1 - Math.max(0, r - 0.45) * 1.1;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  function pixelate(img, size) {
    const w = img.width, h = img.height, d = img.data, s = Math.max(2, size | 0);
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y; yy < Math.min(h, y + s); yy++) for (let xx = x; xx < Math.min(w, x + s); xx++) { const p = (yy * w + xx) * 4; r += d[p]; g += d[p + 1]; b += d[p + 2]; a += d[p + 3]; n++; }
      r /= n; g /= n; b /= n; a /= n;
      for (let yy = y; yy < Math.min(h, y + s); yy++) for (let xx = x; xx < Math.min(w, x + s); xx++) { const p = (yy * w + xx) * 4; d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = a; }
    }
  }
  /* Czerwone oczy w zaznaczeniu: obniża czerwień tam, gdzie wyraźnie dominuje */
  function redEye(d) { for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 80 && r > 1.6 * ((g + b) / 2)) d[i] = (g + b) / 2; } }
  /* Krzywa tonalna: punkty [[x,y],...] 0..255 -> LUT (monotoniczna interpolacja sześcienna) */
  function curveLut(pts) {
    const P = pts.slice().sort((a, b) => a[0] - b[0]), n = P.length, lut = new Uint8ClampedArray(256);
    if (n < 2) { for (let i = 0; i < 256; i++) lut[i] = i; return lut; }
    const dx = [], dy = [], m = [];
    for (let i = 0; i < n - 1; i++) { dx.push(P[i + 1][0] - P[i][0] || 1e-6); dy.push(P[i + 1][1] - P[i][1]); m.push(dy[i] / dx[i]); }
    const t = [m[0]]; for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i])); t.push(m[n - 2]);
    for (let x = 0; x < 256; x++) {
      if (x <= P[0][0]) { lut[x] = P[0][1]; continue; } if (x >= P[n - 1][0]) { lut[x] = P[n - 1][1]; continue; }
      let k = 0; while (P[k + 1][0] < x) k++;
      const h = dx[k], u = (x - P[k][0]) / h, u2 = u * u, u3 = u2 * u;
      lut[x] = (2 * u3 - 3 * u2 + 1) * P[k][1] + (u3 - 2 * u2 + u) * h * t[k] + (-2 * u3 + 3 * u2) * P[k + 1][1] + (u3 - u2) * h * t[k + 1];
    }
    return lut;
  }
  /* Poziomy: czarny, gamma, biały (wejście) -> LUT */
  function levelsLut(lo, g, hi) { const l = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const x = Math.max(0, Math.min(1, (i - lo) / Math.max(1, hi - lo))); l[i] = 255 * Math.pow(x, 1 / (g || 1)); } return l; }
  /* Balans bieli: temperatura i odcień (-100..100) jako mnożniki kanałów */
  function wbGains(temp, tint) { const t = (temp || 0) / 100, g = (tint || 0) / 100; return [1 + 0.25 * t, 1 - 0.18 * g, 1 - 0.25 * t]; }
  function applyLuts(d, L, R, G, B, gains) {
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], gg = d[i + 1], b = d[i + 2];
      if (gains) { r = clamp(r * gains[0]); gg = clamp(gg * gains[1]); b = clamp(b * gains[2]); }
      d[i] = L[R[r | 0]]; d[i + 1] = L[G[gg | 0]]; d[i + 2] = L[B[b | 0]];
    }
  }
  /* Główne kolory zdjęcia (k-średnich) – [[r,g,b,udział],...] */
  function palette(d, k) {
    const px = []; for (let i = 0; i < d.length; i += 4 * 7) if (d[i + 3] > 128) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [];
    let c = []; for (let i = 0; i < k; i++) c.push(px[Math.floor((i + 0.5) * px.length / k)].slice());
    let asg = new Int32Array(px.length);
    for (let it = 0; it < 12; it++) {
      for (let j = 0; j < px.length; j++) { let bd = 1e9, bi = 0; for (let i = 0; i < k; i++) { const e = (px[j][0] - c[i][0]) ** 2 + (px[j][1] - c[i][1]) ** 2 + (px[j][2] - c[i][2]) ** 2; if (e < bd) { bd = e; bi = i; } } asg[j] = bi; }
      const s = Array.from({ length: k }, () => [0, 0, 0, 0]); for (let j = 0; j < px.length; j++) { const a = s[asg[j]]; a[0] += px[j][0]; a[1] += px[j][1]; a[2] += px[j][2]; a[3]++; }
      c = s.map((a, i) => (a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : c[i]));
    }
    const cnt = new Array(k).fill(0); for (let j = 0; j < px.length; j++) cnt[asg[j]]++;
    return c.map((x, i) => [Math.round(x[0]), Math.round(x[1]), Math.round(x[2]), cnt[i] / px.length]).filter((x) => x[3] > 0.005).sort((a, b) => b[3] - a[3]);
  }
  const hex = (r, g, b) => '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase();
  /* Odszumianie: filtr bilateralny (zachowuje krawędzie) */
  function denoise(img, strength) {
    const w = img.width, h = img.height, s = img.data, o = new Uint8ClampedArray(s.length), R = 2, sr = 8 + strength * 0.6, ss = 2 * sr * sr;
    const sw = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) sw.push(Math.exp(-(dx * dx + dy * dy) / 4.5));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4, r0 = s[p], g0 = s[p + 1], b0 = s[p + 2]; let r = 0, g = 0, b = 0, ws = 0, k = 0;
      for (let dy = -R; dy <= R; dy++) { const yy = Math.min(h - 1, Math.max(0, y + dy)); for (let dx = -R; dx <= R; dx++, k++) {
        const xx = Math.min(w - 1, Math.max(0, x + dx)), q = (yy * w + xx) * 4, dr = s[q] - r0, dg = s[q + 1] - g0, db = s[q + 2] - b0;
        const wt = sw[k] * Math.exp(-(dr * dr + dg * dg + db * db) / ss); r += s[q] * wt; g += s[q + 1] * wt; b += s[q + 2] * wt; ws += wt; } }
      o[p] = r / ws; o[p + 1] = g / ws; o[p + 2] = b / ws; o[p + 3] = s[p + 3];
    }
    s.set(o);
  }


  /* Przestrzeń Lab (D65) – kolorowanie czarno-białych zdjęć */
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  const fL = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), fLi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  function rgb2lab(r, g, b) {
    const R = lin(r / 255), G = lin(g / 255), B = lin(b / 255);
    const x = (0.412453 * R + 0.35758 * G + 0.180423 * B) / 0.950456, y = 0.212671 * R + 0.71516 * G + 0.072169 * B, z = (0.019334 * R + 0.119193 * G + 0.950227 * B) / 1.088754;
    const fx = fL(x), fy = fL(y), fz = fL(z);
    return [y > 0.008856 ? 116 * fy - 16 : 903.3 * y, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function lab2rgb(L, a, bb) {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - bb / 200;
    const x = fLi(fx) * 0.950456, y = fLi(fy), z = fLi(fz) * 1.088754;
    const R = 3.240479 * x - 1.53715 * y - 0.498535 * z, G = -0.969256 * x + 1.875992 * y + 0.041556 * z, B = 0.055648 * x - 0.204043 * y + 1.057311 * z;
    const c = (v) => Math.max(0, Math.min(255, Math.round(gam(Math.max(0, v)) * 255)));
    return [c(R), c(G), c(B)];
  }
  /* Nakłada kanały ab (mała siatka aw×ah, dwuliniowo) na jasność obrazu; sat – mnożnik nasycenia */
  function applyAb(d, w, h, ab, aw, ah, sat) {
    const plane = aw * ah;
    for (let y = 0; y < h; y++) {
      const fy = Math.min(ah - 1, Math.max(0, ((y + 0.5) * ah) / h - 0.5)), y0 = Math.floor(fy), y1 = Math.min(ah - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < w; x++) {
        const fx = Math.min(aw - 1, Math.max(0, ((x + 0.5) * aw) / w - 0.5)), x0 = Math.floor(fx), x1 = Math.min(aw - 1, x0 + 1), tx = fx - x0;
        const bil = (o) => { const a0 = ab[o + y0 * aw + x0] * (1 - tx) + ab[o + y0 * aw + x1] * tx, a1 = ab[o + y1 * aw + x0] * (1 - tx) + ab[o + y1 * aw + x1] * tx; return a0 * (1 - ty) + a1 * ty; };
        const p = (y * w + x) * 4, L = rgb2lab(d[p], d[p + 1], d[p + 2])[0], c = lab2rgb(L, bil(0) * sat, bil(plane) * sat);
        d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2];
      }
    }
  }


  /* ---------- 1.9.0: kalendarz ---------- */
  function easter(y) { // algorytm Meeusa/Jonesa/Butchera
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return [mo, da];
  }
  /* Polskie dni wolne od pracy: klucze "M-D" */
  function plHolidays(y) {
    const r = new Set(['1-1', '1-6', '5-1', '5-3', '8-15', '11-1', '11-11', '12-25', '12-26']); if (y >= 2025) r.add('12-24');
    const [m, d] = easter(y), e = Date.UTC(y, m - 1, d), add = (n) => { const t = new Date(e + n * 864e5); r.add(t.getUTCMonth() + 1 + '-' + t.getUTCDate()); };
    add(0); add(1); add(49); add(60); return r;
  }
  /* Siatka miesiąca od poniedziałku: tablica tygodni, puste pola = 0 */
  function monthGrid(y, m) {
    const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m, 0)).getUTCDate(), cells = [];
    for (let i = 0; i < first; i++) cells.push(0); for (let d = 1; d <= n; d++) cells.push(d); while (cells.length % 7) cells.push(0);
    const w = []; for (let i = 0; i < cells.length; i += 7) w.push(cells.slice(i, i + 7)); return w;
  }

  /* ---------- 1.9.0: panorama i HDR ---------- */
  /* Szara wersja obrazu RGBA, zmniejszona do szerokości tw */
  function grayDown(d, w, h, tw) {
    const k = Math.min(1, tw / w), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), g = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const x0 = Math.floor(x / k), y0 = Math.floor(y / k), x1 = Math.min(w, Math.floor((x + 1) / k)), y1 = Math.min(h, Math.floor((y + 1) / k)); let s = 0, n = 0;
      for (let yy = y0; yy < Math.max(y0 + 1, y1); yy++) for (let xx = x0; xx < Math.max(x0 + 1, x1); xx++) { const p = (yy * w + xx) * 4; s += 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]; n++; }
      g[y * W + x] = s / n;
    }
    return { g, w: W, h: H, k };
  }
  /* Znormalizowana korelacja (na gradientach) obrazu B przesuniętego o (dx,dy) względem A */
  function ncc(A, B, dx, dy) {
    const x0 = Math.max(0, dx), y0 = Math.max(0, dy), x1 = Math.min(A.w, B.w + dx), y1 = Math.min(A.h, B.h + dy);
    if (x1 - x0 < 8 || y1 - y0 < 8) return -2;
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, n = 0;
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const a = A.g[y * A.w + x], b = B.g[(y - dy) * B.w + (x - dx)]; sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b; n++; }
    const va = saa - (sa * sa) / n, vb = sbb - (sb * sb) / n; if (va <= 1e-6 || vb <= 1e-6) return -2;
    return (sab - (sa * sb) / n) / Math.sqrt(va * vb);
  }
  function grad(G) { const o = new Float32Array(G.w * G.h); for (let y = 1; y < G.h - 1; y++) for (let x = 1; x < G.w - 1; x++) { const i = y * G.w + x; o[i] = Math.abs(G.g[i + 1] - G.g[i - 1]) + Math.abs(G.g[i + G.w] - G.g[i - G.w]); } return { g: o, w: G.w, h: G.h, k: G.k }; }
  /* Przesunięcie zdjęcia B względem A (w pikselach A). mode 'pano': B na prawo z zakładką 10–80 %; 'align': małe przesunięcie */
  function findOffset(da, wa, ha, db, wb, hb, mode) {
    const best = (A, B, xs, ys) => { let bx = 0, by = 0, bs = -3; for (const dy of ys) for (const dx of xs) { const s = ncc(A, B, dx, dy); if (s > bs) { bs = s; bx = dx; by = dy; } } return [bx, by, bs]; };
    const range = (a, b, st) => { const r = []; for (let v = Math.round(a); v <= Math.round(b); v += st) r.push(v); return r; };
    const A0 = grad(grayDown(da, wa, ha, 160)), B0 = grad(grayDown(db, wb, hb, 160 * (wb / wa)));
    let r;
    if (mode === 'pano') r = best(A0, B0, range(A0.w * 0.2, A0.w * 0.9, 1), range(-A0.h * 0.12, A0.h * 0.12, 1));
    else r = best(A0, B0, range(-A0.w * 0.06, A0.w * 0.06, 1), range(-A0.h * 0.06, A0.h * 0.06, 1));
    const A1 = grad(grayDown(da, wa, ha, 640)), B1 = grad(grayDown(db, wb, hb, 640 * (wb / wa))), f = A1.w / A0.w;
    const r2 = best(A1, B1, range(r[0] * f - f - 1, r[0] * f + f + 1, 1), range(r[1] * f - f - 1, r[1] * f + f + 1, 1));
    return { dx: Math.round(r2[0] / A1.k), dy: Math.round(r2[1] / A1.k), score: r2[2] };
  }
  /* Piramidy do łączenia ekspozycji (Mertens i in.) */
  function down2(a, w, h, ch) {
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2), o = new Float32Array(W * H * ch), K = [1, 4, 6, 4, 1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < ch; c++) {
      let s = 0, n = 0; for (let j = -2; j <= 2; j++) { const yy = Math.min(h - 1, Math.max(0, 2 * y + j)); for (let i = -2; i <= 2; i++) { const xx = Math.min(w - 1, Math.max(0, 2 * x + i)), k = K[i + 2] * K[j + 2]; s += a[(yy * w + xx) * ch + c] * k; n += k; } }
      o[(y * W + x) * ch + c] = s / n;
    }
    return o;
  }
  function up2(a, W, H, w, h, ch) { // z (W,H) do (w,h), dwuliniowo
    const o = new Float32Array(w * h * ch);
    for (let y = 0; y < h; y++) { const fy = Math.min(H - 1, Math.max(0, (y - 0.5) / 2)), y0 = Math.floor(fy), y1 = Math.min(H - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < w; x++) { const fx = Math.min(W - 1, Math.max(0, (x - 0.5) / 2)), x0 = Math.floor(fx), x1 = Math.min(W - 1, x0 + 1), tx = fx - x0;
        for (let c = 0; c < ch; c++) o[(y * w + x) * ch + c] = (a[(y0 * W + x0) * ch + c] * (1 - tx) + a[(y0 * W + x1) * ch + c] * tx) * (1 - ty) + (a[(y1 * W + x0) * ch + c] * (1 - tx) + a[(y1 * W + x1) * ch + c] * tx) * ty; } }
    return o;
  }
  /* Łączy zdjęcia o różnej ekspozycji (RGBA, ten sam rozmiar) w jedno – exposure fusion */
  function fuse(imgs, w, h) {
    const N = imgs.length, wts = [], L = Math.max(1, Math.min(8, Math.floor(Math.log2(Math.min(w, h))) - 2));
    for (const d of imgs) {
      const g = new Float32Array(w * h), wt = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) g[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, r = d[i * 4] / 255, gg = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255, m = (r + gg + b) / 3;
        const lap = x > 0 && y > 0 && x < w - 1 && y < h - 1 ? Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]) : 0;
        const sat = Math.sqrt(((r - m) ** 2 + (gg - m) ** 2 + (b - m) ** 2) / 3);
        const ex = Math.exp(-((r - 0.5) ** 2) / 0.08) * Math.exp(-((gg - 0.5) ** 2) / 0.08) * Math.exp(-((b - 0.5) ** 2) / 0.08);
        wt[i] = (lap + 0.02) * (sat + 0.05) * (ex + 1e-4);
      }
      wts.push(wt);
    }
    for (let i = 0; i < w * h; i++) { let s = 0; for (let n = 0; n < N; n++) s += wts[n][i]; for (let n = 0; n < N; n++) wts[n][i] /= s || 1; }
    let res = null; const sizes = [[w, h]]; for (let l = 1; l < L; l++) { const [pw, ph] = sizes[l - 1]; sizes.push([Math.ceil(pw / 2), Math.ceil(ph / 2)]); }
    for (let n = 0; n < N; n++) {
      let im = new Float32Array(w * h * 3); for (let i = 0; i < w * h; i++) { im[i * 3] = imgs[n][i * 4]; im[i * 3 + 1] = imgs[n][i * 4 + 1]; im[i * 3 + 2] = imgs[n][i * 4 + 2]; }
      let wt = wts[n]; const gp = [im], wp = [wt];
      for (let l = 1; l < L; l++) { gp.push(down2(gp[l - 1], ...sizes[l - 1], 3)); wp.push(down2(wp[l - 1], ...sizes[l - 1], 1)); }
      if (!res) res = sizes.map(([a, b]) => new Float32Array(a * b * 3));
      for (let l = 0; l < L; l++) {
        const [a, b] = sizes[l], lap = l < L - 1 ? up2(gp[l + 1], ...sizes[l + 1], a, b, 3) : null, g = gp[l], ww = wp[l], R = res[l];
        for (let i = 0; i < a * b; i++) for (let c = 0; c < 3; c++) R[i * 3 + c] += ww[i] * (g[i * 3 + c] - (lap ? lap[i * 3 + c] : 0));
      }
    }
    let cur = res[L - 1];
    for (let l = L - 2; l >= 0; l--) { const u = up2(cur, ...sizes[l + 1], ...sizes[l], 3); for (let i = 0; i < u.length; i++) u[i] += res[l][i]; cur = u; }
    const out = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { out[i * 4] = cur[i * 3]; out[i * 4 + 1] = cur[i * 3 + 1]; out[i * 4 + 2] = cur[i * 3 + 2]; out[i * 4 + 3] = 255; }
    return out;
  }


  /* ---------- 2.0.0: skaner dokumentów ---------- */
  /* Szuka kartki (jasny, największy obszar) i zwraca 4 rogi [lg, pg, pd, ld] w pikselach obrazu */
  function findDoc(d, w, h) {
    const G = grayDown(d, w, h, 320), n = G.w * G.h, hist = new Float64Array(256);
    for (let i = 0; i < n; i++) hist[Math.min(255, Math.max(0, G.g[i] | 0))]++;
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let wb = 0, sb = 0, best = 0, th = 128; // próg Otsu
    for (let t = 0; t < 256; t++) { wb += hist[t]; if (!wb) continue; const wf = n - wb; if (!wf) break; sb += t * hist[t]; const mb = sb / wb, mf = (sum - sb) / wf, v = wb * wf * (mb - mf) ** 2; if (v > best) { best = v; th = t; } }
    const lab = new Int32Array(n).fill(-1); let bestC = -1, bestN = 0, bestPts = null;
    for (let s0 = 0; s0 < n; s0++) {
      if (lab[s0] >= 0 || G.g[s0] <= th) continue;
      const st = [s0]; lab[s0] = s0; let cnt = 0; const pts = [];
      while (st.length) { const i = st.pop(), x = i % G.w, y = (i / G.w) | 0; cnt++; pts.push(i); for (const j of [x > 0 ? i - 1 : -1, x < G.w - 1 ? i + 1 : -1, y > 0 ? i - G.w : -1, y < G.h - 1 ? i + G.w : -1]) if (j >= 0 && lab[j] < 0 && G.g[j] > th) { lab[j] = s0; st.push(j); } }
      if (cnt > bestN) { bestN = cnt; bestC = s0; bestPts = pts; }
    }
    if (!bestPts || bestN < n * 0.12 || bestN > n * 0.985) return [[0, 0], [w, 0], [w, h], [0, h]];
    let tl = [1e9, 0, 0], tr = [-1e9, 0, 0], br = [-1e9, 0, 0], bl = [1e9, 0, 0];
    for (const i of bestPts) { const x = i % G.w, y = (i / G.w) | 0; if (x + y < tl[0]) tl = [x + y, x, y]; if (x - y > tr[0]) tr = [x - y, x, y]; if (x + y > br[0]) br = [x + y, x, y]; if (x - y < bl[0]) bl = [x - y, x, y]; }
    const sc = (p) => [Math.min(w, Math.max(0, (p[1] + 0.5) / G.k)), Math.min(h, Math.max(0, (p[2] + 0.5) / G.k))];
    return [sc(tl), sc(tr), sc(br), sc(bl)];
  }
  /* Wybielenie tła kartki: mode 'color' | 'gray' | 'bw' (działa w miejscu na RGBA) */
  function docClean(d, w, h, mode) {
    const S = 16, bw = Math.ceil(w / S), bh = Math.ceil(h / S), bg = new Float32Array(bw * bh * 3);
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) { // jasne tło bloku: 90. percentyl przybliżony maksimum ze średnich
      const v = [0, 0, 0], hs = []; for (let y = by * S; y < Math.min(h, by * S + S); y += 2) for (let x = bx * S; x < Math.min(w, bx * S + S); x += 2) { const p = (y * w + x) * 4; hs.push(d[p] + d[p + 1] + d[p + 2]); }
      hs.sort((a, b) => a - b); const lim = hs[Math.floor(hs.length * 0.85)] || 0; let c = 0;
      for (let y = by * S; y < Math.min(h, by * S + S); y += 2) for (let x = bx * S; x < Math.min(w, bx * S + S); x += 2) { const p = (y * w + x) * 4; if (d[p] + d[p + 1] + d[p + 2] >= lim) { v[0] += d[p]; v[1] += d[p + 1]; v[2] += d[p + 2]; c++; } }
      for (let k = 0; k < 3; k++) bg[(by * bw + bx) * 3 + k] = c ? v[k] / c : 255;
    }
    const sm = down2(up2(bg, bw, bh, bw, bh, 3), bw, bh, 3), bgs = up2(sm, Math.ceil(bw / 2), Math.ceil(bh / 2), bw, bh, 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = Math.min(bw - 1, Math.max(0, (x + 0.5) / S - 0.5)), fy = Math.min(bh - 1, Math.max(0, (y + 0.5) / S - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(bw - 1, x0 + 1), y1 = Math.min(bh - 1, y0 + 1), tx = fx - x0, ty = fy - y0, p = (y * w + x) * 4;
      const o = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const b0 = bgs[(y0 * bw + x0) * 3 + k] * (1 - tx) + bgs[(y0 * bw + x1) * 3 + k] * tx, b1 = bgs[(y1 * bw + x0) * 3 + k] * (1 - tx) + bgs[(y1 * bw + x1) * 3 + k] * tx, b = Math.max(40, b0 * (1 - ty) + b1 * ty); o[k] = Math.min(255, (d[p + k] / b) * 255); }
      if (mode === 'color') { for (let k = 0; k < 3; k++) d[p + k] = Math.min(255, Math.max(0, (o[k] - 255) * 1.25 + 255)); }
      else { const g = 0.299 * o[0] + 0.587 * o[1] + 0.114 * o[2]; let v; if (mode === 'bw') v = g > 185 ? 255 : g < 120 ? 0 : ((g - 120) / 65) * 255; else v = Math.min(255, Math.max(0, (g - 255) * 1.3 + 255)); d[p] = d[p + 1] = d[p + 2] = v; }
    }
  }


  /* ---------- 2.0.0: grupowanie twarzy ---------- */
  /* Łączenie skupisk (średnie odległości), nigdy dwóch twarzy z tego samego zdjęcia; zwraca tablice indeksów */
  function clusterFaces(desc, img, T) {
    const n = desc.length, D = new Float32Array(n * n), dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) D[i * n + j] = D[j * n + i] = dist(desc[i], desc[j]);
    const alive = new Uint8Array(n).fill(1), size = new Int32Array(n).fill(1), mem = desc.map((_, i) => [i]), imgs = img.map((x) => new Set([x]));
    for (;;) {
      let bi = -1, bj = -1, bd = T;
      for (let i = 0; i < n; i++) if (alive[i]) for (let j = i + 1; j < n; j++) if (alive[j] && D[i * n + j] < bd) { let clash = false; for (const x of imgs[j]) if (imgs[i].has(x)) { clash = true; break; } if (!clash) { bd = D[i * n + j]; bi = i; bj = j; } }
      if (bi < 0) break;
      for (let k = 0; k < n; k++) if (alive[k] && k !== bi && k !== bj) { const v = (size[bi] * D[k * n + bi] + size[bj] * D[k * n + bj]) / (size[bi] + size[bj]); D[k * n + bi] = D[bi * n + k] = v; }
      size[bi] += size[bj]; alive[bj] = 0; mem[bi] = mem[bi].concat(mem[bj]); for (const x of imgs[bj]) imgs[bi].add(x);
    }
    const out = []; for (let i = 0; i < n; i++) if (alive[i]) out.push(mem[i]); return out;
  }

  /* Histogram jasności (256 wartości) */
  function histogram(d) { const h = new Uint32Array(256); for (let i = 0; i < d.length; i += 4) h[(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) | 0]++; return h; }

  return { clusterFaces, findDoc, docClean, easter, plHolidays, monthGrid, findOffset, fuse, rgb2lab, lab2rgb, applyAb, setExifText, exifText, stripMeta, datePattern, curveLut, levelsLut, wbGains, applyLuts, palette, hex, denoise, EXT, RAW, rawPreview, tiffInfo, MIME, ext, isImage, sniff, pdf, dhash, hamming, groups, inpaint, homography, warp, exifDate, parseExifDate, setJpegDate, exifSegment, fixExif, insertExif, hasGps, mimeOf, baseName, stem, natural, newer, fmtSize, pattern, fit, exif, exposure, bmp, ico, crc32, zip, adjust, gray, sepia, invert, autoLevels, convolve, KERNEL, noise, vignette, pixelate, redEye, histogram };
});
