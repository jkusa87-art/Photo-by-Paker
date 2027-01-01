// Testy bez zależności: funkcje obrazu, EXIF, BMP, ZIP, nazwy plików, tłumaczenia.
globalThis.self = globalThis;
const assert = require('assert');
const C = require('../shared/core.js');
const I = require('../shared/i18n.js');
assert.ok(C.isImage('A.JPG') && C.isImage('x.webp') && !C.isImage('x.txt'));
assert.strictEqual(C.stem('C:\\Zdjęcia\\wakacje.2024.jpg'), 'wakacje.2024');
assert.deepStrictEqual(['a10.jpg', 'a2.jpg', 'a1.jpg'].sort(C.natural), ['a1.jpg', 'a2.jpg', 'a10.jpg']);
assert.strictEqual(C.pattern('{name}_{nnn}', 'foto.png', 7), 'foto_007');
assert.strictEqual(C.pattern('a/b:{n}', 'x.jpg', 3), 'a_b_3');
assert.deepStrictEqual(C.fit(4000, 3000, { mode: 'max', max: 1000 }), { w: 1000, h: 750 });
assert.deepStrictEqual(C.fit(4000, 3000, { mode: 'pct', pct: 50 }), { w: 2000, h: 1500 });
assert.deepStrictEqual(C.fit(4000, 3000, { mode: 'px', w: 800, keep: true }), { w: 800, h: 600 });
assert.deepStrictEqual(C.fit(400, 300, { mode: 'max', max: 1000 }), { w: 400, h: 300 });
assert.strictEqual(C.fmtSize(1536), '1.50 KB');
assert.strictEqual(C.exposure(1 / 250), '1/250 s');
assert.ok(C.newer('1.0.10', '1.0.9') && !C.newer('1.0.0', '1.0.0'));
// BMP 2x1: nagłówek, wiersze od dołu, BGR
const b = C.bmp(2, 1, new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]));
assert.strictEqual(b[0], 0x42); assert.strictEqual(b.length, 54 + 8);
assert.deepStrictEqual(Array.from(b.slice(54, 60)), [0, 0, 255, 255, 0, 0]);
// ZIP: sygnatury i CRC
assert.strictEqual(C.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
const z = C.zip([{ name: 'a.txt', data: new TextEncoder().encode('abc') }]);
assert.strictEqual(new DataView(z.buffer).getUint32(0, true), 0x04034b50);
assert.strictEqual(new DataView(z.buffer).getUint32(z.length - 22, true), 0x06054b50);
// EXIF: minimalny JPEG z IFD (Make, Orientation)
const tiff = [0x49, 0x49, 0x2a, 0x00, 8, 0, 0, 0, 2, 0,
  0x0f, 0x01, 2, 0, 5, 0, 0, 0, 38, 0, 0, 0,
  0x12, 0x01, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0,
  0, 0, 0, 0, 0x41, 0x42, 0x43, 0x44, 0];
const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0].concat(tiff);
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, (app1.length + 2) >> 8, (app1.length + 2) & 255].concat(app1, [0xff, 0xd9]));
const ex = C.exif(jpg);
assert.strictEqual(ex.make, 'ABCD'); assert.strictEqual(ex.orientation, 6);
// filtry
const d = new Uint8ClampedArray([10, 20, 30, 255, 200, 100, 50, 255]);
C.invert(d); assert.deepStrictEqual(Array.from(d.slice(0, 3)), [245, 235, 225]);
const g = new Uint8ClampedArray([100, 100, 100, 255]); C.adjust(g, { brightness: 0, contrast: 0, saturation: 0, gamma: 1, hue: 0 }); assert.deepStrictEqual(Array.from(g.slice(0, 3)), [100, 100, 100]);
const h = new Uint8ClampedArray([100, 150, 200, 255]); C.gray(h); assert.ok(h[0] === h[1] && h[1] === h[2]);
// tłumaczenia
assert.strictEqual(I.pick('', ['cs-CZ']), 'cs');
assert.strictEqual(I.pick('', ['ja-JP']), 'en');
assert.strictEqual(I.translator('de')('Zapisz'), 'Speichern');
assert.strictEqual(I.translator('en')('Zapisano „{n}”.', { n: 'a.jpg' }), 'Saved “a.jpg”.');
for (const k of Object.keys(I.D)) assert.strictEqual(I.D[k].length, 13, k);
console.log('Testy OK');
// 1.2.0: PDF, dHash, perspektywa, data EXIF
const p1 = C.pdf([{ jpg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), w: 10, h: 20 }], { page: 'a4', margin: 10 });
const ps = new TextDecoder('latin1').decode(p1);
assert.ok(ps.startsWith('%PDF-1.4') && ps.includes('/Count 1') && ps.trimEnd().endsWith('%%EOF'));
const xo = +/startxref\n(\d+)/.exec(ps)[1]; assert.strictEqual(ps.slice(xo, xo + 4), 'xref');
assert.strictEqual(C.hamming(0b1011n, 0b0001n), 2);
assert.deepStrictEqual(C.groups([0n, 1n, 0xffffn, 3n], 2), [[0, 1, 3]]);
const Hm = C.homography([[0, 0], [10, 0], [10, 10], [0, 10]], [[0, 0], [20, 0], [20, 20], [0, 20]]);
assert.ok(Math.abs(Hm[0] - 2) < 1e-9 && Math.abs(Hm[4] - 2) < 1e-9 && Math.abs(Hm[6]) < 1e-9);
const dj = C.setJpegDate(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), '2020:01:02 03:04:05');
assert.strictEqual(C.exif(dj).taken, '2020:01:02 03:04:05');
const dj2 = C.setJpegDate(dj, '2021:05:06 07:08:09');
assert.strictEqual(dj2.length, dj.length); assert.strictEqual(C.exif(dj2).taken, '2021:05:06 07:08:09');
assert.strictEqual(C.exifDate(C.parseExifDate('2019:12:31 23:59:58')), '2019:12:31 23:59:58');
console.log('Testy 1.2.0 OK');
// 1.4.0
const lut = C.curveLut([[0, 0], [255, 255]]); assert.strictEqual(lut[100], 100);
const lut2 = C.curveLut([[0, 0], [128, 160], [255, 255]]); assert.ok(lut2[128] === 160 && lut2[64] > 64 && lut2[200] < 255);
assert.strictEqual(C.levelsLut(10, 1, 245)[10], 0); assert.strictEqual(C.levelsLut(10, 1, 245)[245], 255);
assert.strictEqual(C.hex(255, 128, 0), '#FF8000');
const pal = C.palette(new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255].concat(Array(400).fill(0).map((_, i) => [0, 0, 255, 255][i % 4]))), 3);
assert.ok(pal.length >= 1 && pal[0][2] === 255);
const fakeRaw = new Uint8Array([0x49, 0x49, 0x2a, 0, 1, 2, 3, 0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 4, 0, 6, 3, 1, 1, 0, 0xff, 0xda, 0, 2, 9, 9, 0xff, 0xd9, 7]);
const pv = C.rawPreview(fakeRaw); assert.ok(pv && pv[0] === 0xff && pv[pv.length - 1] === 0xd9);
console.log('Testy 1.4.0 OK');
// 1.6.0: tekst w EXIF, usuwanie metadanych, nazwy z daty
const base0 = C.setJpegDate(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 1, 2, 0xff, 0xd9]), '2020:01:02 03:04:05');
const tx = C.setExifText(base0, { desc: 'Wakacje nad morzem', artist: 'jkusa87-art', copyright: '(c) 2026' });
assert.deepStrictEqual(C.exifText(tx), { desc: 'Wakacje nad morzem', artist: 'jkusa87-art', copyright: '(c) 2026' });
assert.strictEqual(C.exif(tx).taken, '2020:01:02 03:04:05');
const tx2 = C.setExifText(tx, { desc: 'Nowy opis', artist: '' });
assert.strictEqual(C.exifText(tx2).desc, 'Nowy opis'); assert.strictEqual(C.exifText(tx2).artist, undefined); assert.strictEqual(C.exifText(tx2).copyright, '(c) 2026');
const st = C.stripMeta(tx2); assert.strictEqual(C.exifSegment(st), null); assert.strictEqual(st[st.length - 1], 0xd9);
assert.strictEqual(C.datePattern('RRRR-MM-DD_GGmmSS', new Date(2026, 6, 4, 9, 5, 7), 'a.jpg', 1), '2026-07-04_090507');
{
  const l = C.rgb2lab(255, 0, 0); assert(Math.abs(l[0] - 53.24) < 0.5 && Math.abs(l[1] - 80.09) < 1 && Math.abs(l[2] - 67.2) < 1, 'lab czerwony');
  for (const c of [[12, 200, 90], [250, 250, 250], [0, 0, 0], [128, 64, 200]]) { const r = C.lab2rgb(...C.rgb2lab(...c)); assert(r.every((v, i) => Math.abs(v - c[i]) <= 1), 'lab w obie strony ' + c); }
  const d = new Uint8ClampedArray([128, 128, 128, 255, 128, 128, 128, 255]); C.applyAb(d, 2, 1, new Float32Array([40, 40, 30, 30]), 1, 2 / 2 * 1, 1);
  assert(d[0] > d[2] && d[0] > 140, 'kolorowanie ab');
}
console.log('Testy 1.6.0 OK'); console.log('Testy 1.8.0 OK');
{
  assert.deepStrictEqual(C.easter(2026), [4, 5]); assert.deepStrictEqual(C.easter(2027), [3, 28]); assert.deepStrictEqual(C.easter(2024), [3, 31]);
  const h = C.plHolidays(2026); assert(h.has('4-6') && h.has('6-4') && h.has('5-24') && h.has('12-24') && h.has('11-11') && !h.has('4-7'), 'święta 2026');
  const g = C.monthGrid(2026, 2); assert.strictEqual(g[0][6], 1); assert.strictEqual(g.flat().filter(Boolean).length, 28);
  // panorama: dwa wycinki jednego szumu
  const W = 400, H = 200, big = new Uint8ClampedArray(W * H * 4); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const base = new Float32Array((W / 8) * (H / 8)).map(() => rnd() * 255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = base[Math.floor(y / 8) * (W / 8) + Math.floor(x / 8)], p = (y * W + x) * 4; big[p] = big[p + 1] = big[p + 2] = v; big[p + 3] = 255; }
  const crop = (x0, y0, w, h) => { const o = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) o.set(big.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4), y * w * 4); return o; };
  const A = crop(0, 10, 240, 160), B = crop(150, 4, 240, 160), r = C.findOffset(A, 240, 160, B, 240, 160, 'pano');
  assert(Math.abs(r.dx - 150) <= 1 && Math.abs(r.dy + 6) <= 1, 'panorama ' + JSON.stringify(r));
  const r2 = C.findOffset(A, 240, 160, crop(3, 12, 240, 160), 240, 160, 'align'); assert(Math.abs(r2.dx - 3) <= 1 && Math.abs(r2.dy - 2) <= 1, 'wyrównanie ' + JSON.stringify(r2));
  // HDR: ciemne + jasne → wynik pośredni
  const dk = new Uint8ClampedArray(64 * 64 * 4).fill(30), lt = new Uint8ClampedArray(64 * 64 * 4).fill(230), f = C.fuse([dk, lt], 64, 64);
  assert(f[0] > 60 && f[0] < 200 && f[3] === 255, 'hdr ' + f[0]);
}
console.log('Testy 1.9.0 OK');
{
  // ciemny stół, jasna kartka (czworokąt)
  const W = 400, H = 300, d = new Uint8ClampedArray(W * H * 4), quad = [[80, 40], [330, 60], [310, 270], [60, 250]];
  const inside = (x, y) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = quad[i], [xj, yj] = quad[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, v = inside(x, y) ? 225 : 50; d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255; }
  const q = C.findDoc(d, W, H); q.forEach((p, i) => assert(Math.hypot(p[0] - quad[i][0], p[1] - quad[i][1]) < 6, 'róg ' + i + ' ' + p));
  const g = new Uint8ClampedArray(64 * 64 * 4); for (let i = 0; i < 64 * 64; i++) { const x = i % 64, v = 150 + x; g[i * 4] = g[i * 4 + 1] = g[i * 4 + 2] = (x === 32 ? 40 : v); g[i * 4 + 3] = 255; }
  C.docClean(g, 64, 64, 'bw'); assert(g[(10 * 64 + 5) * 4] === 255 && g[(10 * 64 + 32) * 4] < 60, 'wybielenie ' + g[(10 * 64 + 5) * 4] + ' ' + g[(10 * 64 + 32) * 4]);
}
{
  const A = [0, 0], B = [1, 0], r = C.clusterFaces([A, [0.05, 0], [0.2, 0.1], B, [1.03, 0]], [1, 2, 1, 1, 2], 0.3);
  const s = r.map((c) => c.slice().sort().join(',')).sort(); assert.deepStrictEqual(s, ['0,1', '2', '3,4'], JSON.stringify(s));
}
// GIF: zapis i odczyt z powrotem (mały odczyt tylko do testów)
{
  const G = require('../shared/lib/paker-gif.js');
  const czytaj = (b) => {
    const s = (i) => b[i] | b[i + 1] << 8, W = s(6), H = s(8), ek = new Uint8Array(W * H * 3), kl = []; let p = 13, pusty = -1, czas = 0, petla = false;
    assert.strictEqual(String.fromCharCode(...b.slice(0, 6)), 'GIF89a');
    while (b[p] !== 0x3B) {
      if (b[p] === 0x21) { if (b[p + 1] === 0xF9) { pusty = b[p + 3] & 1 ? b[p + 6] : -1; czas = s(p + 4) * 10; } else petla = true; p += 2; while (b[p]) p += b[p] + 1; p++; continue; }
      assert.strictEqual(b[p], 0x2C); const x = s(p + 1), y = s(p + 3), w = s(p + 5), h = s(p + 7), n = 2 << (b[p + 9] & 7), pal = b.slice(p + 10, p + 10 + n * 3); p += 10 + n * 3;
      const m = b[p++], dane = []; while (b[p]) { dane.push(...b.slice(p + 1, p + 1 + b[p])); p += b[p] + 1; } p++;
      let bit = 0, sz = m + 1, t, st = null; const C0 = 1 << m, wy = [], zeruj = () => { t = []; for (let i = 0; i < C0 + 2; i++) t.push([i]); sz = m + 1; st = null; };
      zeruj();
      for (;;) {
        let k = 0; for (let i = 0; i < sz; i++, bit++) k |= (dane[bit >> 3] >> (bit & 7) & 1) << i;
        if (k === C0) { zeruj(); continue; } if (k === C0 + 1) break;
        assert.ok(k < t.length || k === t.length && st, 'kod LZW');
        const c = k < t.length ? t[k] : st.concat(st[0]); for (const v of c) wy.push(v);
        if (st && t.length < 4096) { t.push(st.concat(c[0])); } if (t.length === 1 << sz && sz < 12) sz++; st = c;
      }
      assert.strictEqual(wy.length, w * h);
      wy.forEach((v, i) => { if (v !== pusty) ek.set(pal.slice(v * 3, v * 3 + 3), ((y + (i / w | 0)) * W + x + i % w) * 3); });
      kl.push({ ek: ek.slice(), czas });
    }
    return { W, H, petla, kl };
  };
  const W = 61, H = 47, obraz = (f) => { const d = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { const c = f(i % W, i / W | 0); d.set([c[0], c[1], c[2], 255], i * 4); } return d; };
  const blad = (d, e) => { let s = 0; for (let i = 0; i < W * H; i++) for (let j = 0; j < 3; j++) s += (d[i * 4 + j] - e[i * 3 + j]) ** 2; return Math.sqrt(s / (W * H * 3)); };
  let los = 7; const rnd = () => (los = los * 16807 % 2147483647) & 255;
  const male = [0, 1, 2].map((k) => obraz((x, y) => [(x >> 3) * 30, (y >> 3) * 40, k && x === y + k ? 255 : 0]));
  const duze = [0, 1].map((k) => obraz((x, y) => [x * 4, y * 5, (x + y + k * 9) * 2])), szum = obraz(() => [rnd(), rnd(), rnd()]);
  for (const oszczednie of [false, true]) {
    const klatki = [...male, male[2], ...duze, szum], g = G.nowy({ powtarzaj: !oszczednie, oszczednie });
    klatki.forEach((d, i) => g.klatka(d, W, H, 80 + i * 10)); const o = czytaj(g.koniec());
    assert.deepStrictEqual([o.W, o.H, o.petla, o.kl.length], [W, H, !oszczednie, klatki.length]); assert.deepStrictEqual(o.kl.map((k) => k.czas), klatki.map((_, i) => 80 + i * 10));
    klatki.forEach((d, i) => { const r = blad(d, o.kl[i].ek); assert.ok(r <= (i < 4 ? 0 : i < 6 ? 8 : 25), `GIF ${oszczednie} klatka ${i}: ${r}`); });
  }
}
// dane „deflate” z plików TIFF
{
  const Z = require('zlib'), I2 = require('../shared/lib/paker-inflate.js'), t = Buffer.from('Ala ma kota, kot ma Alę. '.repeat(3000)), los = Buffer.from(Array.from({ length: 70000 }, (_, i) => Math.imul(i, 2654435761) >>> 24));
  for (const s of [Buffer.alloc(0), Buffer.from('x'), t, los, Buffer.alloc(200000)]) for (const level of [0, 1, 9]) for (const strategy of [0, 2, 3, 4]) assert.ok(s.equals(Buffer.from(I2(Z.deflateSync(s, { level, strategy })))));
  const d = Z.deflateSync(t), u = I2(d.subarray(0, d.length >> 1)); assert.ok(u.length > 0 && t.subarray(0, u.length).equals(Buffer.from(u)));
  d[d.length - 1] ^= 1; assert.throws(() => I2(d)); assert.throws(() => I2(Buffer.from('nie zlib')));
}
console.log('Testy 2.0.0 OK');
