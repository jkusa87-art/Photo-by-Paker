/* Przeglądarka i Edytor Zdjęć by Paker — funkcje bez interfejsu (EXIF, BMP, ZIP, filtry, nazwy plików).
   GPL-3.0, (C) 2026 jkusa87-art */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PakerPhoto = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* Formaty, które przeglądarka (Chromium) potrafi wyświetlić */
  const EXT = ['jpg', 'jpeg', 'jfif', 'pjpeg', 'png', 'apng', 'gif', 'webp', 'bmp', 'dib', 'ico', 'cur', 'avif', 'svg', 'heic', 'heif', 'hif', 'tif', 'tiff'];
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', pjpeg: 'image/jpeg', png: 'image/png', apng: 'image/apng', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', dib: 'image/bmp', ico: 'image/x-icon', cur: 'image/x-icon', avif: 'image/avif', svg: 'image/svg+xml', heic: 'image/heic', heif: 'image/heif', hif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff' };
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
  /* Histogram jasności (256 wartości) */
  function histogram(d) { const h = new Uint32Array(256); for (let i = 0; i < d.length; i += 4) h[(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) | 0]++; return h; }

  return { EXT, MIME, ext, isImage, sniff, exifSegment, fixExif, insertExif, hasGps, mimeOf, baseName, stem, natural, newer, fmtSize, pattern, fit, exif, exposure, bmp, ico, crc32, zip, adjust, gray, sepia, invert, autoLevels, convolve, KERNEL, noise, vignette, pixelate, redEye, histogram };
});
