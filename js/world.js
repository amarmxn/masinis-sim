/* Dunia 3D: rute, medan, bangunan, jalan, rel, stasiun. Semua posisi dalam meter:
   x = timur, z = selatan, y = ketinggian (mdpl). s = jarak dari Bandung di sepanjang rel. */
'use strict';
const TS = 1000, NP = 41;                       // ukuran petak medan 1 km, 41x41 titik
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function rngOf(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const V3 = THREE.Vector3;

async function unzip(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/* ---------------- Rute ---------------- */
const Route = {
  async load() {
    const b = await unzip(DATA.bin.route), n = DATA.n; this.n = n; this.len = DATA.len;
    this.x = Float64Array.from(new Int32Array(b, 0, n), v => v / 100);
    this.z = Float64Array.from(new Int32Array(b, 4 * n, n), v => v / 100);
    this.y = Float64Array.from(new Int32Array(b, 8 * n, n), v => v / 100);
    this.offL = Float32Array.from(new Int8Array(b, 12 * n, n), v => v / 10);
    this.offR = Float32Array.from(new Int8Array(b, 13 * n, n), v => v / 10);
    this.fl = new Uint8Array(b, 14 * n, n);
    this.grid = new Map();
    for (let i = 0; i < n; i++) { const k = this.key(this.x[i], this.z[i]); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(i); }
  },
  key: (x, z) => Math.floor(x / 60) * 100003 + Math.floor(z / 60),
  // posisi + arah pada jarak s, digeser off meter ke kanan
  at(s, off, o) {
    o = o || {}; const n = this.n, f = clamp(s / 10, 1, n - 3), i = Math.floor(f), t = f - i, X = this.x, Z = this.z, Y = this.y;
    const h = (A) => { const a = A[i - 1], b = A[i], c = A[i + 1], d = A[i + 2]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
    const g = (A) => { const a = A[i - 1], b = A[i], c = A[i + 1], d = A[i + 2]; return .5 * (c - a) + t * (2 * a - 5 * b + 4 * c - d) + 1.5 * t * t * (3 * (b - c) + d - a); };
    let tx = g(X), tz = g(Z); const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    // lewat ujung data: lanjut lurus
    const ex = s < 10 ? s - 10 : s > (n - 3) * 10 ? s - (n - 3) * 10 : 0;
    o.x = h(X) + tx * ex - tz * (off || 0); o.z = h(Z) + tz * ex + tx * (off || 0); o.y = h(Y); o.tx = tx; o.tz = tz; o.grade = g(Y) / 10;
    o.yaw = Math.atan2(-tx, -tz); return o;
  },
  near(x, z, max = 60) {       // titik rute terdekat; null jika jauh
    const c = Math.ceil(max / 60); let bd = max * max, bi = -1;
    const gx = Math.floor(x / 60), gz = Math.floor(z / 60);
    for (let a = -c; a <= c; a++) for (let b = -c; b <= c; b++) {
      const L = this.grid.get((gx + a) * 100003 + gz + b); if (!L) continue;
      for (const i of L) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    }
    if (bi < 0) return null;
    const i = clamp(bi, 1, this.n - 2); let tx = this.x[i + 1] - this.x[i - 1], tz = this.z[i + 1] - this.z[i - 1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    const vx = x - this.x[i], vz = z - this.z[i], al = vx * tx + vz * tz, la = -vx * tz + vz * tx;
    return { s: i * 10 + al, lat: la, d: Math.abs(al) < 12 ? Math.abs(la) : Math.sqrt(bd), y: this.y[i] };
  },
  flag(s) { return this.fl[clamp(Math.round(s / 10), 0, this.n - 1)]; },
  limit(s) { const L = DATA.lim; let v = L[0][1]; for (const a of L) { if (a[0] > s) break; v = a[1]; } return v; },
};

/* ---------------- Tekstur prosedural ---------------- */
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function speckle(g, w, h, n, cols, a, b, rnd) { for (let i = 0; i < n; i++) { g.fillStyle = cols[rnd() * cols.length | 0]; const r = a + rnd() * (b - a); g.fillRect(rnd() * w, rnd() * h, r, r); } }
const Tex = {
  init() {
    const R = rngOf(7);
    this.noise = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 2600; k++) { const v = 70 + R() * 120 | 0, r = 1 + R() * R() * 16, x = R() * w, y = R() * h; g.fillStyle = `rgba(${v},${v},${v},.16)`; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } }
      speckle(g, w, h, 9000, ['rgba(40,40,40,.22)', 'rgba(210,210,210,.2)'], 1, 2, R);
    }, { repeat: true }); this.noise.colorSpace = THREE.NoColorSpace;
    this.rumput = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9b9b0'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5200, ['#d6d8c4', '#8f9484', '#a59c88', '#e6e4d4', '#7d7a68', '#b0b59c'], 1, 6, R); }, { repeat: true });
    this.leaves = this.makeLeaves(R);
    this.facade = this.makeFacades(R);
  },
  makeLeaves(R) { // atlas 2x2: gumpalan daun | pelepah kelapa | daun pisang | batang
    return canvasTex(512, 512, (g) => {
      const S = 256;
      for (let i = 0; i < 900; i++) { // gumpalan daun
        const a = R() * 7, r = Math.sqrt(R()) * 108, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 26 + R() * 30 - r * .05 + (128 - y) * .06;
        g.save(); g.translate(x, y); g.rotate(R() * 7); g.fillStyle = `hsl(${78 + R() * 26},${26 + R() * 14}%,${30 + (l - 26) * .55}%)`; g.beginPath(); g.ellipse(0, 0, 8 + R() * 6, 4 + R() * 2.5, 0, 0, 7); g.fill(); g.restore();
      }
      g.save(); g.translate(S, 0); // pelepah: dari kiri ke kanan
      g.strokeStyle = '#7d8a3c'; g.lineWidth = 6; g.beginPath(); g.moveTo(2, 128); g.lineTo(250, 128); g.stroke();
      for (let x = 14; x < 250; x += 5) { const l = 96 * Math.sin(Math.min(1, x / 90) * 1.5) * (1 - Math.max(0, x - 130) / 170); for (const d of [-1, 1]) { g.strokeStyle = `hsl(${84 + R() * 16},45%,${27 + R() * 16}%)`; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 128); g.lineTo(Math.min(254, x + 34), 128 + d * l * (0.85 + R() * .2)); g.stroke(); } }
      g.restore(); g.save(); g.translate(0, S); // daun pisang
      g.fillStyle = '#6f9a35'; g.beginPath(); g.moveTo(2, 128); g.bezierCurveTo(50, 40, 190, 50, 254, 128); g.bezierCurveTo(190, 206, 50, 216, 2, 128); g.fill();
      g.strokeStyle = '#577f28'; g.lineWidth = 2; for (let x = 20; x < 240; x += 9) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 18, 60); g.moveTo(x, 128); g.lineTo(x + 18, 196); g.stroke(); }
      g.strokeStyle = '#b8c66a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 128); g.lineTo(250, 128); g.stroke(); g.restore();
      g.fillStyle = '#7a6650'; g.fillRect(S, S, S, S); for (let i = 0; i < 300; i++) { g.fillStyle = R() < .5 ? 'rgba(50,38,28,.35)' : 'rgba(170,150,125,.3)'; g.fillRect(S + R() * S, S + R() * S, 4 + R() * 30, 3); }
    });
  },
  makeFacades(R) {
    const S = 256, N = 18, Q = Pbr.S / S, W = S * Q, data = new Uint8Array(W * W * 4 * N), rel = new Uint8Array(W * W * 4 * N), c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(Q, Q); const plester = Pbr.derau(W, 5, 6, 90), halus = Pbr.derau(W, W / 8, 2, 91), H = new Float32Array(W * W);
    const dirt = (n = 700) => speckle(g, S, S, n, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.06)'], 2, 9, R);
    // kekasaran dasar tiap lapis; tinggi khusus: genteng, seng, bata; selain itu dari terang gelap gambarnya
    const KS = { 1: .7, 2: .5, 3: .5, 4: .8, 5: .42, 14: .7, 16: .75, 17: .55 }, tinggi = { 3: x => 5 * Q * Math.cos(x / 16 * 6.2832), 5: x => 6 * Q * Math.cos(x / 16 * 6.2832) };
    const lay = (i, draw, wins) => {
      g.globalAlpha = 1; draw(); const d = g.getImageData(0, 0, W, W).data, o = i * W * W * 4, th = tinggi[i], m = W - 1;
      for (let k = 0; k < W * W; k++) { const p = k * 4, l = (d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255, x = (k % W) / Q, y = (k / W | 0) / Q; H[k] = (th ? th(x, y) + l * Q : i === 4 ? 0 : (i === 13 ? -l * 3 : l * 5) * Q) + (plester[k] * 5 + halus[k] * .9) * Q * (i === 2 || i === 17 ? .15 : 1); }
      if (i === 4) genteng(H, d);
      // alpha = topeng jendela (menyala malam hari); relief: rg kemiringan, b kekasaran, a kaca
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, q = o + ((W - 1 - y) * W + x) * 4, u = x / Q, v = y / Q, jd = wins && wins.some(w => u > w[0] && u < w[0] + w[2] && v > w[1] && v < w[1] + w[3]), l = Math.max(d[p], d[p + 1], d[p + 2]), kc = jd && l < 150 && d[p + 2] >= d[p] ? 1 : 0, kt = th || i === 4 ? 1 : .9 + plester[y * W + x] * .2; data[q] = Math.min(255, d[p] * kt); data[q + 1] = Math.min(255, d[p + 1] * kt); data[q + 2] = Math.min(255, d[p + 2] * kt); data[q + 3] = jd ? 255 : 0;
        const dx = (H[y * W + (x + 1 & m)] - H[y * W + (x - 1 & m)]) * .5, dy = (H[(y - 1 & m) * W + x] - H[(y + 1 & m) * W + x]) * .5, n = (kc ? .12 : .55) / Math.sqrt(dx * dx * .3 + dy * dy * .3 + 1); rel[q] = 127.5 - dx * n * 127.5; rel[q + 1] = 127.5 - dy * n * 127.5; rel[q + 2] = (kc ? .07 : Math.min(1, (KS[i] || .86) * (.86 + plester[y * W + x] * .3))) * 255; rel[q + 3] = kc * 255; }
    };
    // genteng: alur lengkung, tiap baris menindih baris di bawahnya
    const genteng = (H, d) => { const kx = 16, ky = 12, ux = S / kx, uy = S / ky; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const k = y * W + x, p = k * 4, r = y / Q / uy, j = Math.floor(r), f = r - j, a = x / Q / ux, i = Math.floor(a) , u = a - i, v = Pbr.acak(i + j * kx, 7), w = Pbr.acak(i + j * kx, 13), lk = Math.cos((u - .5) * 6.2832); H[k] = (lk * 3.4 + f * 5 + v * .8 + halus[k] * .5) * Q; const t = (.72 + v * .26 + lk * .06) * (f > .93 ? .5 : f < .06 ? .72 : 1) * (.86 + plester[k] * .28) * (w > .93 ? .72 : 1); d[p] = 255 * Math.min(1, t * 1.02); d[p + 1] = 255 * Math.min(1, t * (w > .8 ? 1.02 : .98)); d[p + 2] = 255 * Math.min(1, t * .95); } };
    const win = (x, y, w, h, f = '#f2efe6') => { g.fillStyle = f; g.fillRect(x - 5, y - 5, w + 10, h + 10); const G = g.createLinearGradient(x, y, x + w, y + h); G.addColorStop(0, '#4a5c66'); G.addColorStop(1, '#222d34'); g.fillStyle = G; g.fillRect(x, y, w, h); g.fillStyle = f; g.fillRect(x + w / 2 - 2, y, 4, h); };
    lay(0, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); dirt(); g.fillStyle = 'rgba(90,70,50,.35)'; g.fillRect(0, 236, S, 20); win(28, 82, 66, 72); g.fillStyle = '#6b4a30'; g.fillRect(150, 86, 62, 158); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(180, 86, 3, 158); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, S, 22); }, [[28, 82, 66, 72]]);
    lay(1, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); dirt(); g.fillStyle = '#9aa3a8'; g.fillRect(14, 74, 228, 182); g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 78; y < 256; y += 9) g.fillRect(14, y, 228, 3); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(14, 30, 228, 36); g.fillStyle = 'rgba(150,40,30,.8)'; g.fillRect(24, 40, 120 + 40, 14); }, [[14, 30, 228, 36]]);
    lay(2, () => { g.fillStyle = '#dfe5e8'; g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 70 + R() * 60; g.fillStyle = `rgb(${v * .62 | 0},${v * .9 | 0},${v * 1.05 | 0})`; g.fillRect(i * 64 + 4, j * 64 + 10, 56, 46); } }, [0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].map(j => [i * 64 + 4, j * 64 + 10, 56, 46])));
    lay(3, () => { g.fillStyle = '#e8eaea'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 16) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, 0, 6, S); } g.fillStyle = 'rgba(80,100,110,.55)'; g.fillRect(0, 26, S, 26); g.fillStyle = 'rgba(120,90,60,.22)'; g.fillRect(0, 220, S, 36); dirt(300); }, [[0, 26, S, 26]]);
    lay(4, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 32) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 26, S, 6); for (let x = 0; x < S; x += 32) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,220,180'},${R() * .22})`; g.fillRect(x, y, 32, 26); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, y, 5, 26); } } speckle(g, S, S, 260, ['rgba(20,25,15,.25)'], 4, 16, R); });
    lay(5, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 16) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, 0, 5, S); } speckle(g, S, S, 120, ['rgba(130,70,30,.1)', 'rgba(0,0,0,.05)'], 4, 14, R); });
    lay(6, () => { g.fillStyle = '#f0eee8'; g.fillRect(0, 0, S, S); speckle(g, S, S, 900, ['rgba(40,40,35,.05)', 'rgba(255,255,255,.06)'], 3, 22, R); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 4; g.strokeRect(0, 0, S, S); });
    lay(7, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); dirt(400); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { win(i * 128 + 26, j * 128 + 28, 74, 62, '#cfcac0'); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(i * 128 + 10, j * 128 + 100, 108, 8); } }, [0, 1].flatMap(i => [0, 1].map(j => [i * 128 + 26, j * 128 + 28, 74, 62])));
    // --- khas Bandung: ruko, art deco, vila kolonial, rumah kampung, bata, warung ---
    const tl = (s, x, y, px, c, mw) => { g.fillStyle = c; g.font = `700 ${px}px "Barlow Condensed",Arial Narrow,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, mw); };
    const rol = (x, y, w, h) => { g.fillStyle = '#8f989c'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < h; i += 7) g.fillRect(x, y + i, w, 2.5); g.strokeStyle = 'rgba(40,40,40,.6)'; g.lineWidth = 3; g.strokeRect(x, y, w, h); };
    const ruko = (i, bg, fg, nm, up) => lay(i, () => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, S, S); dirt(500); for (const x of [0, 246]) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, 0, 10, S); } up(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 116, S, 5); g.fillStyle = bg; g.fillRect(12, 122, 232, 36); void tl; void nm; void fg; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(8, 158, 240, 8); rol(16, 168, 108, 88); g.fillStyle = '#20262a'; g.fillRect(132, 168, 108, 88); g.fillStyle = '#c9a25a'; g.fillRect(140, 206, 92, 5); for (let k = 0; k < 16; k++) { g.fillStyle = `hsl(${R() * 360},60%,55%)`; g.fillRect(140 + k * 5.8, 190 + R() * 6, 4.6, 14); g.fillRect(140 + k * 5.8, 214, 4.6, 14 + R() * 10); } }, [[132, 168, 108, 88], [12, 122, 232, 36]]);
    ruko(8, '#b5202a', '#ffffff', 'BATAGOR & SIOMAY', () => { win(26, 34, 84, 56, '#d9d6cc'); win(146, 34, 84, 56, '#d9d6cc'); g.fillStyle = '#e9e9e6'; g.fillRect(112, 92, 34, 20); g.strokeStyle = '#7a7f82'; g.lineWidth = 3; for (let x = 14; x < 244; x += 11) { g.beginPath(); g.moveTo(x, 92); g.lineTo(x, 115); g.stroke(); } g.beginPath(); g.moveTo(10, 92); g.lineTo(246, 92); g.stroke(); });
    ruko(9, '#1c4f9c', '#ffe14a', 'TOKO SUMBER REJEKI', () => { g.fillStyle = 'rgba(150,170,180,.35)'; for (let x = 12; x < 244; x += 16) for (let y = 4; y < 114; y += 14) g.fillRect(x, y, 14.5, 12.5); for (const x of [22, 96, 170]) win(x, 26, 58, 68, '#f0eee8'); });
    lay(10, () => { g.fillStyle = '#fdfcf6'; g.fillRect(0, 0, S, S); dirt(420); for (const y of [10, 22, 34]) { g.fillStyle = 'rgba(70,75,80,.45)'; g.fillRect(0, y, S, 4); } g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 60, S, 6); g.fillStyle = '#eceae2'; g.fillRect(0, 48, S, 13); win(10, 86, 236, 84, '#e6e3d8'); g.fillStyle = '#efece2'; for (let x = 50; x < 240; x += 40) g.fillRect(x, 86, 5, 84); g.fillRect(10, 112, 236, 4); g.fillStyle = '#d9d6cb'; g.fillRect(0, 174, S, 9); g.fillStyle = 'rgba(70,75,80,.35)'; for (const y of [198, 212, 226]) g.fillRect(0, y, S, 4); }, [[10, 86, 236, 84]]);
    lay(11, () => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, S, S); dirt(420); const kr = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 6; i < h - 6; i += 7) g.fillRect(x + 4, y + i, w - 8, 3); }; for (const x of [34, 150]) { win(x + 16, 66, 40, 104, '#f4f1e6'); kr(x - 12, 62, 24, 112, '#3e6a55'); kr(x + 60, 62, 24, 112, '#3e6a55'); } for (let k = 0; k < 70; k++) { const v = 70 + R() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v * .97 | 0})`; g.beginPath(); g.ellipse(R() * S, 206 + R() * 50, 12 + R() * 8, 8 + R() * 5, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, S, 14); }, [[50, 66, 40, 104], [166, 66, 40, 104]]);
    lay(12, () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); dirt(700); g.fillStyle = 'rgba(120,60,40,.75)'; g.fillRect(0, 206, S, 50); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let x = 0; x < S; x += 24) { g.beginPath(); g.moveTo(x, 206); g.lineTo(x, 256); g.stroke(); } win(16, 78, 82, 78, '#8a5a34'); g.fillStyle = '#5d3d28'; g.fillRect(122, 74, 56, 170); g.fillStyle = 'rgba(255,220,160,.25)'; g.fillRect(130, 84, 40, 60); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.fillStyle = '#2f2c28'; g.fillRect(196 + i * 13, 80 + j * 15, 9, 11); } g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, S, 26); }, [[16, 78, 82, 78]]);
    lay(13, () => { g.fillStyle = '#b06a48'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 9) for (let x = -10; x < S; x += 22) { const v = R(); g.fillStyle = `rgba(${v < .5 ? '60,20,5' : '255,190,140'},${.08 + R() * .16})`; g.fillRect(x + (y / 9 & 1) * 11, y, 20, 7); } g.fillStyle = 'rgba(200,190,175,.55)'; for (let y = 7; y < S; y += 9) g.fillRect(0, y, S, 2); g.fillStyle = '#b9b3a6'; for (const x of [0, 244]) g.fillRect(x, 0, 12, S); g.fillRect(0, 0, S, 16); win(80, 90, 90, 76, '#6b4a30'); }, [[80, 90, 90, 76]]);
    lay(14, () => { g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, S, S); g.fillStyle = '#17191a'; g.fillRect(10, 60, 236, 130); for (let k = 0; k < 34; k++) { g.fillStyle = `hsl(${R() * 360},75%,${45 + R() * 20}%)`; g.fillRect(16 + k * 6.7, 64, 5, 20 + R() * 26); } for (let k = 0; k < 26; k++) { g.fillStyle = `hsl(${R() * 360},55%,50%)`; g.fillRect(18 + k * 8.6, 160 + R() * 6, 7, 26); } g.fillStyle = '#c98f2f'; g.fillRect(6, 188, 244, 68); g.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 6; x < 250; x += 20) g.fillRect(x, 188, 3, 68); g.fillStyle = '#1d8a4a'; g.fillRect(4, 14, 248, 44); }, [[10, 60, 236, 130]]);
    // 15 tembok belakang ruko (polos, tambalan cat, rembesan, sedikit lubang AC), 16 menara apartemen, 17 dinding mal
    lay(15, () => { g.fillStyle = '#e4e2dc'; g.fillRect(0, 0, S, S); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${['120,118,112', '245,243,236', '160,150,135'][R() * 3 | 0]},.16)`; g.fillRect(R() * S - 20, R() * S - 20, 40 + R() * 90, 30 + R() * 80); } for (let i = 0; i < 26; i++) { const x = R() * S, h = 40 + R() * 150, G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, 'rgba(45,45,40,.3)'); G.addColorStop(1, 'rgba(45,45,40,0)'); g.fillStyle = G; g.fillRect(x, 0, 3 + R() * 14, h); } g.fillStyle = 'rgba(70,68,62,.3)'; for (const y of [84, 170]) g.fillRect(0, y, S, 2); win(40, 104, 34, 26, '#cfccc4'); g.fillStyle = '#d5d7d6'; g.fillRect(170, 112, 34, 24); g.fillStyle = '#6b6f70'; g.beginPath(); g.arc(187, 124, 9, 0, 7); g.fill(); dirt(500); }, [[40, 104, 34, 26]]);
    lay(16, () => { g.fillStyle = '#e9ebec'; g.fillRect(0, 0, S, S); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = i * 128, y = j * 128; g.fillStyle = '#59656e'; g.fillRect(x + 8, y + 22, 58, 78); g.fillStyle = '#2f3a42'; g.fillRect(x + 12, y + 26, 24, 70); g.fillRect(x + 40, y + 26, 22, 70); g.fillStyle = '#c9ced1'; g.fillRect(x + 4, y + 84, 66, 22); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 6; k < 68; k += 6) g.fillRect(x + k, y + 84, 2, 22); win(x + 86, y + 36, 30, 40, '#d4d8da'); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y + 118, 128, 5); } dirt(240); }, [0, 1].flatMap(i => [0, 1].flatMap(j => [[i * 128 + 12, j * 128 + 26, 50, 56], [i * 128 + 86, j * 128 + 36, 30, 40]])));
    lay(17, () => { g.fillStyle = '#efece5'; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(80,80,80,.28)'; g.lineWidth = 2; for (let x = 0; x < S; x += 64) for (let y = 0; y < S; y += 32) g.strokeRect(x, y, 64, 32); g.fillStyle = '#3b4a55'; g.fillRect(0, 176, S, 58); g.fillStyle = 'rgba(255,255,255,.3)'; for (let x = 0; x < S; x += 32) g.fillRect(x, 176, 3, 58); g.fillStyle = 'rgba(170,120,60,.5)'; g.fillRect(0, 60, S, 12); dirt(200); }, [[0, 176, S, 58]]);
    const jadi = D => { const t = new THREE.DataArrayTexture(D, W, W, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }; this.relief = jadi(rel); return jadi(data);
  },
};

/* ---------------- Material ---------------- */
const U = { night: { value: 0 }, time: { value: 0 }, wet: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, portA: { value: [new THREE.Vector4(), new THREE.Vector4()] }, portB: { value: [new THREE.Vector2(), new THREE.Vector2()] }, mask: { value: null }, org: { value: new THREE.Vector2() }, far0: { value: new THREE.Vector4() } };
const Mat = {
  init() {
    const L = o => new THREE.MeshLambertMaterial(o), B = (o, j, x) => Pbr.bahan(o, j, x), T = Pbr.T, PO = (a, b) => ({ polygonOffset: true, polygonOffsetFactor: a, polygonOffsetUnits: b });
    this.terrain = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .97 }); this.terrain.defines = { STANDARD: '', PANTUL: '.2' };
    this.terrain.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uN: { value: Tex.noise }, uPA: U.portA, uPB: U.portB, uWet: U.wet, uG: { value: T.tanah.map }, uGn: { value: T.tanah.normalMap }, uDet: Pbr.det });
      sh.vertexShader = 'attribute vec2 cls; varying vec2 vC; varying vec3 vL; varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=cls; vL=position; vW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uN, uG, uGn; uniform float uDet; uniform vec4 uPA[2]; uniform vec2 uPB[2]; uniform float uWet; varying vec2 vC; varying vec3 vL; varying vec3 vW;\nfloat h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}\n' + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', `for(int i=0;i<2;i++){vec3 d=vW-uPA[i].xyz;float al=d.x*uPB[i].x+d.z*uPB[i].y,la=-d.x*uPB[i].y+d.z*uPB[i].x;if(uPA[i].w>.5&&al>-6.&&al<70.&&abs(la)<5.2&&d.y<7.6)discard;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float n1=texture2D(uN,vL.xz/8.).r,n2=texture2D(uN,vL.xz/62.5).r,n3=texture2D(uN,vL.xz/500.).r;
          float n4=texture2D(uN,vL.xz/1.9).r;float nr=smoothstep(60.,8.,length(vViewPosition));
          vec3 g=diffuseColor.rgb*(.30+.65*n1+.72*n2+.35*n3)*mix(1.,.45+1.1*n4,nr);g=mix(g,g*vec3(1.35,1.08,.75),smoothstep(.45,.62,n3)*.6);
          { vec3 t1=texture2D(uG,vL.xz/2.7).rgb,t2=texture2D(uG,vL.zx/9.3+.37).rgb;float dk=smoothstep(140.,20.,length(vViewPosition));g*=mix(vec3(1.),t1*t2*vec3(6.6,6.8,7.2),.85*dk); }
          // sawah: petak-petak dengan pematang
          vec2 q=vL.xz/vec2(40.,25.);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);float h=h21(id+3.1);
          vec3 pad=h<.34?vec3(.12,.21,.035):h<.6?vec3(.19,.26,.05):h<.76?vec3(.33,.28,.09):h<.9?vec3(.15,.18,.15):vec3(.17,.12,.07);
          pad*=.72+.55*n1; float row=.5+.5*sin(vL.x*5.2);pad*=mix(1.,.88+.2*row,smoothstep(300.,40.,length(vViewPosition)));
          float e=min(min(f.x,1.-f.x)*40.,min(f.y,1.-f.y)*25.);pad=mix(vec3(.14,.15,.055)*(.6+.8*n1),pad,smoothstep(.35,.9,e));
          g=mix(g,pad,smoothstep(.35,.65,vC.x));
          diffuseColor.rgb=g*(1.-.28*uWet);`)
        .replace('#include <normal_fragment_maps>', `if(uDet>0.){vec2 a=texture2D(uGn,vL.xz/2.7).xy-.5,b=texture2D(uGn,vL.zx/9.3+.37).yx-.5;vec2 k=(a*1.3+b*1.5)*smoothstep(90.,12.,length(vViewPosition));normal=normalize(normal+(viewMatrix*vec4(k.x,0.,k.y,0.)).xyz);}
          roughnessFactor=mix(roughnessFactor,.3,uWet*smoothstep(.45,.62,texture2D(uN,vL.xz/31.).r));`);
    };
    this.far = L({ color: 0xffffff, vertexColors: true });
    this.far.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uM: U.mask, uO: U.org, uF: U.far0 });
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uM; uniform vec2 uO; uniform vec4 uF; varying vec3 vW;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(texture2D(uM,(vW.xz+uO-uF.xy)/uF.zw).r>.5)discard;');
    };
    this.build = B({ color: 0xffffff, vertexColors: true }, 'beton', { nama: 'gedung', kuat: .9, pantul: .3, shader: sh => {
      Object.assign(sh.uniforms, { uA: { value: Tex.facade }, uB: { value: Tex.relief }, uNight: U.night });
      sh.vertexShader = 'attribute vec3 fuv; varying vec3 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF=fuv;');
      sh.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray uA, uB; uniform float uNight; varying vec3 vF;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float ly=floor(vF.z+.01); vec4 fa=texture(uA,vec3(vF.xy,ly)); vec3 fc3=pow(fa.rgb,vec3(2.2)); diffuseColor.rgb*=fc3;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n vec4 rl = texture(uB, vec3(vF.xy, ly)); roughnessFactor = rl.b;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vF.xy), s1 = dFdy(vF.xy); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), Tx = q1p * s0.x + q0p * s1.x, By = q1p * s0.y + q0p * s1.y; float dt = max(dot(Tx, Tx), dot(By, By)), sc = dt == 0. ? 0. : inversesqrt(dt);
            normal = normalize(normal + (Tx * (rl.r * 2. - 1.) + By * (rl.g * 2. - 1.)) * sc * 1.5); gKaca = rl.a; }`)
        .replace('#include <emissivemap_fragment>', 'vec2 wc=floor(vF.xy*(ly==2.?4.:ly==7.||ly==16.?2.:1.));float wh=fract(sin(dot(wc,vec2(12.98,78.23)))*43758.5+fract(vF.z)*7.);totalEmissiveRadiance+=fa.a*uNight*step(.52,wh)*mix(vec3(1.,.72,.36),vec3(.85,.92,1.),step(.86,wh))*.85;');
    } });
    this.leaf = L({ map: Tex.leaves, alphaTest: .45, side: THREE.DoubleSide, vertexColors: true });
    this.duaMuka(this.leaf); Ins.angin(this.leaf, .0035, false);
    this.track = B({ ...T.rel, ...PO(-1, -1) }, 'beton', { nama: 'rel', kuat: 1, akhir: '{ float hj = uWet * .5; diffuseColor.rgb *= 1. - hj * .45; }' });
    // kepala rel mengilap karena roda, sisinya berkarat
    this.rail = B({ color: 0x6b5a4e, roughness: .8, metalness: .35 }, 'besi', { nama: 'kepala', akhir: 'float kr = smoothstep(.8, .95, vNo.y); metalnessFactor = mix(metalnessFactor, 1., kr); roughnessFactor = mix(roughnessFactor, .24, kr); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1., .88, .78), vec3(.6, .59, .57), kr);' });
    this.sleeper = B({ color: 0xa29c92, roughness: .85 }, 'beton');
    this.jalan = B({ ...T.aspal, vertexColors: true, ...PO(-2, -4), side: THREE.DoubleSide }, 'beton', { nama: 'aspal', kuat: 1.2, akhir: '{ float gn = smoothstep(.5, .66, texture2D(uT, vPo.xz / 23.).a) * uWet; roughnessFactor = mix(roughnessFactor, .05, gn); normal = normalize(mix(normal, nonPerturbedNormal, gn)); diffuseColor.rgb *= 1. - uWet * .35 - gn * .2; }' });
    this.marka = B({ vertexColors: true, roughness: .6, ...PO(-3, -12), side: THREE.DoubleSide }, 'beton', { kuat: .5 });
    this.white = B({ color: 0xeeeeea }, 'halus');
    this.dark = B({ color: 0x23272b }, 'halus');
    this.water = B({ color: 0x4f5a42, roughness: .1, transparent: true, opacity: .94, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, 'cat', { kuat: 1.6 });
    this.vc = B({ vertexColors: true, side: THREE.DoubleSide }, 'beton'); this.besi = B({ vertexColors: true, side: THREE.DoubleSide }, 'besi'); this.catV = B({ vertexColors: true, side: THREE.DoubleSide, roughness: .5 }, 'cat');
    this.tube = B({ color: 0x6f6a62, side: THREE.BackSide, emissive: 0x0c0b0a }, 'beton');
    this.rumput = B({ vertexColors: true, map: Tex.rumput, normalMap: T.tanah.normalMap, roughness: .95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, 'beton', { nama: 'rumput', kuat: 1, pantul: .15 });
    this.glow = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  },
  // daun: kedua muka diterangi sama supaya tidak ada sisi yang hitam
  duaMuka(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => 'dua'; return m; },
};

/* ---------------- Pembentuk geometri ---------------- */
class Geo { // penampung segitiga dengan atribut opsional
  constructor(...ex) { this.p = []; this.n = []; this.i = []; this.ex = ex; for (const e of ex) this[e[0]] = []; }
  get c() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz) { this.p.push(x, y, z); this.n.push(nx, ny, nz); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    for (const [k, s] of this.ex) g.setAttribute(k, new THREE.Float32BufferAttribute(this[k], s));
    g.setIndex(this.c > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); return g;
  }
}
// kotak berwarna ke Geo ['color',3]; pusat (x,y,z), ukuran, putaran yaw
function boxTo(G, x, y, z, w, h, d, yaw, col, tiltTop) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c];
  const F = [[[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, 0, 0]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, 0, 0]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], [0, 1, 0]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, -1, 0]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]]];
  for (const f of F) { const n = f[4], k = []; for (let j = 0; j < 4; j++) { const q = P(f[j][0] * w / 2, f[j][1] * h / 2, f[j][2] * d / 2); k.push(G.v(q[0], q[1], q[2], n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c)); G.color.push(col[0], col[1], col[2]); } G.quad(k[0], k[1], k[2], k[3]); }
}
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// batang miring dari A ke B
function beamTo(G, a, b, t, col) {
  const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < .01) return; d.divideScalar(L);
  const u = new V3(-d.z, 0, d.x); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const w = new V3().crossVectors(d, u), h = t / 2;
  for (const [p, q] of [[u, w], [w, u.clone().negate()], [u.clone().negate(), w.clone().negate()], [w.clone().negate(), u]]) { const k = []; for (const [e, f] of [[a, -1], [b, -1], [b, 1], [a, 1]]) { k.push(G.v(e[0] + p.x * h + q.x * h * f, e[1] + p.y * h + q.y * h * f, e[2] + p.z * h + q.z * h * f, p.x, p.y, p.z)); G.color.push(...col); } G.i.push(k[0], k[2], k[1], k[0], k[3], k[2]); }
}

/* ---------------- Medan & petak ---------------- */
const Tiles = {
  map: new Map(), live: new Map(), queue: [],
  async load(prog) {
    const B = DATA.bin, dec = async (k, n) => { const r = await unzip(B[k]); B[k] = null; prog(n); return r; };
    const [h, c, b, r, o, w, fh, fc] = await Promise.all([dec('h', 'Medan'), dec('c', 'Tutupan lahan'), dec('b', 'Bangunan'), dec('r', 'Jalan'), dec('o', 'Rel'), dec('w', 'Sungai'), dec('fh', 'Pegunungan'), dec('fc', 'Pegunungan')]);
    const H = new Int16Array(h), C = new Uint8Array(c); let pb = 0, pr = 0, po = 0, pw = 0; const dr = new DataView(r), dO = new DataView(o), dw = new DataView(w), ub = new Uint8Array(b);
    DATA.tiles.forEach((m, k) => {
      const [tx, tz, nb, nr, no, nw] = m, H2 = new Float32Array(NP * NP); let i = k * NP * NP;
      for (let y = 0, row = 0; y < NP; y++) { let a = row += H[i + y * NP]; H2[y * NP] = a / 5; for (let x = 1; x < NP; x++) { a += H[i + y * NP + x]; H2[y * NP + x] = a / 5; } }
      const t = { tx, tz, x: tx * TS, z: tz * TS, h: H2, c: C.subarray(i, i + NP * NP), nb, nr, no, nw, pb, pr, po, pw };
      pb += nb * 11;
      for (let j = 0; j < nr; j++) { const n = dr.getUint16(pr + 2, true); pr += dr.getUint8(pr) >= 200 ? 6 + n * 4 : 14 + n * 8; }
      for (let j = 0; j < no; j++) po += 2 + dO.getUint16(po, true) * 13;
      for (let j = 0; j < nw; j++) pw += 4 + dw.getUint16(pw, true) * 6 + dw.getUint16(pw + 2, true) * 2;
      this.map.set(tx + ',' + tz, t);
    });
    Object.assign(this, { ub, dr, dO, dw, bufB: b, fh: new Int16Array(fh), fc: new Uint8Array(fc) });
  },
  ground(x, z) {
    const t = this.map.get(Math.floor(x / TS) + ',' + Math.floor(z / TS)); if (!t) return 0;
    const u = (x - t.x) / 25, v = (z - t.z) / 25, i = Math.min(39, u | 0), j = Math.min(39, v | 0), a = u - i, b = v - j, h = t.h, k = j * NP + i;
    return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + NP] - h[k]) * b : h[k + NP + 1] + (h[k + NP] - h[k + NP + 1]) * (1 - a) + (h[k + 1] - h[k + NP + 1]) * (1 - b);
  },
  cls(x, z) { const t = this.map.get(Math.floor(x / TS) + ',' + Math.floor(z / TS)); if (!t) return 1; return t.c[Math.round((z - t.z) / 25) * NP + Math.round((x - t.x) / 25)]; },
};
//            hutan          rumput          sawah          kota           tanah          air
const CLSCOL = [[.085, .13, .035], [.15, .19, .055], [.17, .21, .06], [.165, .155, .12], [.2, .165, .11], [.13, .13, .08]];
const HOUSE = ['#e9e2d0', '#d9c9a8', '#c8d6cf', '#e6d3bb', '#b9cbd6', '#dcdcd6', '#cfa98a', '#a9c2a0', '#e8c98f', '#d7a9a0', '#f1eee6', '#93b3bd'].map(rgb);
const KAMPUNG = ['#f3efe2', '#e7d8b8', '#cfe0d2', '#f0c9a4', '#a9cfd6', '#f2f0ea', '#e6b98f', '#b9d3a3', '#f1da9a', '#e3b3ab', '#9cc3b2', '#d7c3dd'].map(rgb), PLESTER = ['#f0e6da', '#e2cdbb', '#ffffff'].map(rgb), PUTIH = ['#f6f3ea', '#f3ecd6', '#ffffff', '#efe9dd'].map(rgb), PASTEL = ['#ffffff', '#fbeed3', '#e3f0ea', '#fde3cf', '#e4ecf5', '#f7f3e6', '#fbe0de', '#eef3d8'].map(rgb), GENTENG = ['#9a5c44', '#8a5440', '#74493b', '#a5674d', '#6a4c40'].map(rgb);
const TILEROOF = ['#955a45', '#84503f', '#a3694f', '#74493c', '#8f6350', '#694d42', '#9b7058'].map(rgb), METAL = ['#8d9aa0', '#6f8794', '#9a8f80', '#5f7d6a', '#a3a7a8', '#7b5a4c'].map(rgb);

const World = {
  view: 2200, trees: 1, shadows: true,
  init(renderer) {
    this.scene = new THREE.Scene(); this.farScene = new THREE.Scene(); this.W = new THREE.Group(); this.FW = new THREE.Group(); this.scene.add(this.W); this.farScene.add(this.FW);
    this.org = { x: 0, z: 0 };
    this.scene.fog = new THREE.FogExp2(0xbfd0d8, 7e-5); this.farScene.fog = this.scene.fog;
    this.sun = new THREE.DirectionalLight(0xfff2dc, 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const c = this.sun.shadow.camera; c.left = c.bottom = -110; c.right = c.top = 110; c.near = 10; c.far = 620; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .12;
    this.hemi = new THREE.HemisphereLight(0xcfe3f2, 0x6d6a4c, 1.35); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.farSun = this.sun.clone(); this.farSun.castShadow = false; this.farHemi = this.hemi.clone(); this.farScene.add(this.farSun, this.farSun.target, this.farHemi);
    this.makeSky(); this.makeTrees();
  },
  // pasang dan lepas satu peta
  load() { this.lastC = null; this.makeFar(); this.setOrigin(Route.x[0], Route.z[0]); },
  clear() { for (const [, t] of Tiles.live) { t.job = null; if (t.g) this.dispose(t.g); t.g = null; } Tiles.live.clear(); Tiles.map.clear(); Tiles.queue = []; for (const c of [...this.FW.children]) this.dispose(c); if (this.lm) this.dispose(this.lm); this.lm = null; if (this.maskT) this.maskT.dispose(); this.lastC = null; },
  setOrigin(x, z) {
    this.org.x = Math.round(x / 500) * 500; this.org.z = Math.round(z / 500) * 500;
    this.W.position.set(-this.org.x, 0, -this.org.z); this.FW.position.copy(this.W.position); U.org.value.set(this.org.x, this.org.z);
    this.tunnelUniforms();
  },
  tunnelUniforms() {
    const T = DATA.tn[0], q = {}; if (!T) { U.portA.value.forEach(p => p.set(0, 0, 0, 0)); return; }
    [[T[0], 1], [T[1], -1]].forEach(([s, d], i) => { Route.at(s, 0, q); U.portA.value[i].set(q.x - this.org.x, q.y, q.z - this.org.z, 1); U.portB.value[i].set(q.tx * d, q.tz * d); });
  },
  makeSky() {
    this.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: new V3(0, 1, 0) }, t: U.time, cloud: { value: .45 }, night: U.night };
    const m = new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 v;uniform vec3 top,hor,sunC,dir;uniform float t,cloud,night;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(hor,top,pow(1.-pow(1.-y,3.),.8));float sd=max(dot(d,dir),0.);
      c+=sunC*(pow(sd,900.)*6.*(1.-night)+pow(sd,24.)*.22+pow(sd,5.)*.12);
      if(d.y>.015){vec2 p=d.xz/(d.y+.09)*1.35+t*.004;float f=fb(p),g=fb(p+dir.xz*.18);float k=smoothstep(1.-cloud,1.28-cloud*.62,f*1.18);vec3 cc=mix(hor*1.02+sunC*.24,hor*.62,clamp((g-.32)*1.5,0.,1.)*.75);c=mix(c,cc,k*smoothstep(.015,.16,d.y)*.92);}
      if(night>.3){vec2 q=floor(d.xz/(d.y+.4)*190.);c+=step(.9975,h(q))*smoothstep(.05,.4,d.y)*(night-.3)*.9*(1.-cloud);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.farScene.add(this.sky);
  },
  makeFar() {
    const [x0, z0, st, nx, nz] = DATA.far, H = new Float32Array(nx * nz);
    for (let y = 0, row = 0, k = 0; y < nz; y++) { let a = row += Tiles.fh[k]; H[k++] = a; for (let x = 1; x < nx; x++) { a += Tiles.fh[k]; H[k++] = a; } }
    const D = 2, CH = 40; const hat = (x, z) => H[clamp(z, 0, nz - 1) * nx + clamp(x, 0, nx - 1)];
    for (let cz = 0; cz < nz - 1; cz += CH) for (let cx = 0; cx < nx - 1; cx += CH) {
      const p = [], n = [], co = [], id = [], w = CH / D + 1;
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
        const x = Math.min(nx - 1, cx + i * D), z = Math.min(nz - 1, cz + j * D), h = hat(x, z); p.push((x - cx) * st, h - 5, (z - cz) * st);
        const a = hat(x - 1, z) - hat(x + 1, z), b = hat(x, z - 1) - hat(x, z + 1), l = Math.hypot(a, 2 * st / 1.5, b); n.push(a / l, 2 * st / 1.5 / l, b / l);
        const c = CLSCOL[h < 1 ? 5 : Tiles.fc[z * nx + x]], v = .8 + hash(x, z) * .35; co.push(c[0] * v, c[1] * v, c[2] * v);
        if (i < w - 1 && j < w - 1) { const k = j * w + i; id.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); g.setIndex(id);
      const m = new THREE.Mesh(g, Mat.far); m.position.set(x0 + cx * st, 0, z0 + cz * st); this.FW.add(m);
    }
    const tx = DATA.tiles.map(t => t[0]), tz = DATA.tiles.map(t => t[1]), mx = this.maskX = Math.min(...tx) - 1, mz = this.maskZ = Math.min(...tz) - 1, mw = Math.max(...tx) - mx + 2, mh = Math.max(...tz) - mz + 2; this.maskD = new Uint8Array(mw * mh); this.maskT = new THREE.DataTexture(this.maskD, mw, mh, THREE.RedFormat); this.maskT.unpackAlignment = 1; this.maskT.needsUpdate = true; U.mask.value = this.maskT; U.far0.value.set(mx * 1000, mz * 1000, mw * 1000, mh * 1000); this.maskW = mw;
    // gedung tinggi nyata di luar petak dekat
    const G = new Geo(['color', 3], ['fuv', 3]);
    for (const [x, z, w, h, y] of DATA.sky) bldTo(G, x, y - 6, z, w, w * .8, h + 6, hash(x, z) * 3, 2, rgb('#b9c6cc'), 0, 0, rgb('#999'));
    this.FW.add(new THREE.Mesh(G.build(), Mat.build));
    this.landmarks();
  },
  landmarks() {
    const P = (lon, lat) => [(lon - DATA.lon0) * DATA.kx, -(lat - DATA.lat0) * DATA.ky], K = this.lm = new THREE.Group(); this.W.add(K); Kcic.build(K); if (G.peta === 'raya') return this.jabbar(K, P(107.7035, -6.9476));
    const [mx, mz] = P(106.82715, -6.17539), g = new THREE.Group(); // Monas, 132 m
    const mar = Pbr.bahan({ color: 0xe9e6dd }, 'halus'), gold = Pbr.bahan({ color: 0xe0a92e, specular: 0xffe9a0, shininess: 60, emissive: 0x4a3000 }, 'cat');
    const pr = [[7, 0], [5.2, 14], [3.4, 45], [2.2, 85], [1.7, 112], [3.6, 115], [3.6, 117], [0, 117]].map(a => new THREE.Vector2(a[0], a[1])); const ob = new THREE.Mesh(new THREE.LatheGeometry(pr, 4), mar);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(32, 13, 8, 4), mar); cup.position.y = 14; const base = new THREE.Mesh(new THREE.CylinderGeometry(42, 46, 4, 4), mar); base.position.y = 1;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 10), gold); fl.scale.set(.8, 1.7, .8); fl.position.y = 124; g.add(ob, cup, base, fl); g.position.set(mx, 3, mz); g.rotation.y = .78; K.add(g);
    const [ix, iz] = P(106.83137, -6.17014), i = new THREE.Group(); // Istiqlal
    const dome = new THREE.Mesh(new THREE.SphereGeometry(23, 24, 12, 0, 7, 0, 1.57), Pbr.bahan({ color: 0xdfe5e6, shininess: 60 }, 'cat')); dome.position.y = 28; const bl = new THREE.Mesh(new THREE.BoxGeometry(100, 28, 90), mar); bl.position.y = 14; const mi = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 66, 10), mar); mi.position.set(62, 33, 30); const tip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 30, 8), Mat.steel); tip.position.set(62, 81, 30); i.add(dome, bl, mi, tip); i.position.set(ix, 3, iz); K.add(i);
  },
  jabbar(K, [x, z]) { this.lmp = [x, z]; // Masjid Raya Al Jabbar, Gedebage: kubah sirip bertingkat dan empat menara
    const g = new THREE.Group(), gl = Pbr.bahan({ color: 0x4f8f9a, specular: 0xcfe6ea, shininess: 70, flatShading: true }, 'cat'), wh = Pbr.bahan({ color: 0xe6e4da }, 'beton'), wt = new THREE.Mesh(new THREE.CylinderGeometry(165, 165, .6, 40), Mat.water); wt.position.y = .3; const ps = new THREE.Mesh(new THREE.BoxGeometry(112, 5, 112), wh); ps.position.y = 2.5; g.add(wt, ps);
    for (let i = 0; i < 6; i++) { const r = 47 - i * 7.6, h = 9.5, pr = [[r, 0], [r * .97, h * .45], [r - 6.4, h]].map(a => new THREE.Vector2(a[0], a[1])), m = new THREE.Mesh(new THREE.LatheGeometry(pr, 20), i % 2 ? gl : Pbr.bahan({ color: 0x6aa7a4, shininess: 60, flatShading: true }, 'cat')); m.position.y = 5 + i * 6.6; g.add(m); } const tp = new THREE.Mesh(new THREE.ConeGeometry(4, 12, 12), gl); tp.position.y = 51; g.add(tp);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.6, 92, 8), wh), c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 13, 8), gl); m.position.set(a * 68, 46, b * 68); c.position.set(a * 68, 98, b * 68); g.add(m, c); } g.position.set(x, Tiles.ground(x, z) || 667, z); g.rotation.y = .3; K.add(g);
  },
  makeTrees() {
    const uvq = [[0, .5], [.5, .5], [0, 0], [.5, 0]]; // daun, pelepah, pisang, batang (asal kiri bawah)
    const mk = () => new Geo(['uv', 2], ['color', 3]);
    const card = (G, c, u, v, a, nOut, col) => { const [ox, oy] = uvq[a], k = []; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = c[0] + u[0] * p + v[0] * q, y = c[1] + u[1] * p + v[1] * q, z = c[2] + u[2] * p + v[2] * q; let n = nOut ? [x - nOut[0], y - nOut[1], z - nOut[2]] : [0, 1, 0]; const l = Math.hypot(...n) || 1; k.push(G.v(x, y, z, n[0] / l, n[1] / l, n[2] / l)); G.uv.push(ox + (p + 1) * .25 * .98 + .005, oy + (q + 1) * .25 * .98 + .005); const d = nOut ? .7 + .42 * smooth(nOut[1] - 1.5, nOut[1] + 2.6, y) : 1; G.color.push(col[0] * d, col[1] * d, col[2] * d); } G.quad(k[0], k[1], k[2], k[3]); };
    const trunk = (G, r0, r1, h, bend = 0) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = (i + 1) / 5 * 6.283, k = []; for (const [t, y, r] of [[a, 0, r0], [b, 0, r0], [b, h, r1], [a, h, r1]]) { k.push(G.v(Math.cos(t) * r + (y ? bend : 0), y, -Math.sin(t) * r, Math.cos(t), 0, -Math.sin(t))); G.uv.push(.55 + (t === a ? 0 : .1), .05 + (y ? .35 : 0)); G.color.push(1, 1, 1); } G.quad(k[0], k[1], k[2], k[3]); } };
    const R = rngOf(3);
    const Q = [2.2, 1, .45], ranting = (G, y0, y1, a, r, tb) => { const c = Math.cos(a), s = Math.sin(a), k = []; for (const [u, y, w] of [[0, y0, tb], [r, y1, tb * .4]]) for (const e of [-1, 1]) { k.push(G.v(c * u - s * w * e, y, s * u + c * w * e, 0, .6, 0)); G.uv.push(.6 + e * .04, .05 + (y - y0) * .05); G.color.push(.9, .9, .9); } G.quad(k[0], k[1], k[3], k[2]); };
    // l = tingkat detail: 0 dekat (banyak gerombol daun kecil dan ranting), 1 sedang, 2 jauh
    const broad = (h, w, n, l, o = {}) => { const R = rngOf(h * 7 + w | 0), G = mk(), m = Math.max(4, Math.round(n * Q[l])), pj = o.pipih || 1, hb = o.batang || .55; trunk(G, w * .04, w * .022, h * hb); const C = [0, h * (o.pusat || .66), 0]; if (l === 0) for (let i = 0; i < 6; i++) ranting(G, h * hb * (.62 + R() * .3), h * (.62 + R() * .16), i * 1.05 + R(), w * (.25 + R() * .14), .09);
      for (let i = 0; i < m; i++) { const a = i / m * 6.283 * 2.4 * (l ? 1 : 1.7), e = (i / m) * 2 - 1, r = Math.sqrt(1 - e * e * .7) * w * .42 * (l ? 1 : .8 + R() * .35), c = [Math.cos(a) * r, C[1] + e * h * .26 * pj, Math.sin(a) * r], s = w * (.36 + R() * .1) * [.66, 1, 1.42][l], y = R() * 3.1, t = (R() - .5) * (l ? .9 : 1.5), q = .92 + R() * .16; card(G, c, [Math.cos(y) * s, 0, Math.sin(y) * s], [-Math.sin(y) * Math.sin(t) * s, Math.cos(t) * s * (pj < 1 ? .7 : 1), Math.cos(y) * Math.sin(t) * s], 0, C, [q, q, q * .96]); }
      if (l < 2) card(G, [0, h * (o.pusat || .66) + h * .18 * pj, 0], [w * .42, 0, 0], [0, .1, w * .42], 0, C, [1, 1, 1]); return G.build(); };
    const palm = l => { const R = rngOf(41), G = mk(), n = [13, 9, 6][l]; trunk(G, .2, .13, 9, .5); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .3, c = Math.cos(a), s = Math.sin(a), d = .1 + R() * .5; let px = .5, py = 9, up = .75; for (let j = 0; j < 2; j++) { const L = 1.1, dy = (up - j * 1.15 - d) * L; card(G, [px + c * (L + j * 2.1), py + dy * .8, s * (L + j * 2.1)], [c * L, dy, s * L], [-s * .85, .12, c * .85], 1, null, [1, 1, 1]); py += dy * 1.7; } } return G.build(); };
    const banana = l => { const R = rngOf(43), G = mk(); for (const [bx, bz, sc] of [[0, 0, 1], [.7, .4, .72], [-.5, .6, .6]].slice(0, l > 1 ? 1 : 3)) { const o = G.p.length, n = [9, 7, 6][l]; trunk(G, .15, .11, 2.2); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .4, c = Math.cos(a), s = Math.sin(a), up = .5 + R() * .8, L = .8; card(G, [c * L * .9, 2.15 + up * .75, s * L * .9], [c * L * .9, up * .75, s * L * .9], [-s * .4, 0, c * .4], 2, null, [1.05, 1.1, .95]); if (l < 2) card(G, [c * L * 2.4, 2.15 + up * 1.25, s * L * 2.4], [c * L * .65, -.28, s * L * .65], [-s * .36, 0, c * .36], 2, null, [.95, 1.05, .8]); } for (let q = o; q < G.p.length; q += 3) { G.p[q] = G.p[q] * sc + bx; G.p[q + 1] *= sc; G.p[q + 2] = G.p[q + 2] * sc + bz; } } return G.build(); };
    const bush = l => { const G = mk(), C = [0, .5, 0], n = [8, 4, 2][l]; for (let i = 0; i < n; i++) { const y = i * (l ? .8 : 2.4), s = l ? 1 : .62 + (i % 3) * .1, r = l ? .35 : .55; card(G, [Math.cos(y * 3) * r, l ? .7 : .45 + (i % 4) * .16, Math.sin(y * 3) * r], [Math.cos(y) * s, 0, Math.sin(y) * s], [0, s * .8, 0], 0, C, [1.1, 1.08, .8]); } return G.build(); };
    // rumpun bambu: batang ramping melengkung keluar, daun menggantung di ujung
    const bambu = l => { const R = rngOf(47), G = mk(), n = [15, 8, 4][l]; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, c = Math.cos(a), s = Math.sin(a), r = .25 + R() * .5, H = 7.5 + R() * 3.5, q = 1.4 + R() * 1.9, tb = l > 1 ? .1 : .05; let o = [c * r, 0, s * r]; const S = l ? 2 : 4; for (let j = 1; j <= S; j++) { const t = j / S, b = [c * (r + q * t * t * t), H * (t - t * t * .12), s * (r + q * t * t * t)], k = []; for (const v of [o, b]) for (const e of [-1, 1]) { k.push(G.v(v[0] - s * tb * e, v[1], v[2] + c * tb * e, c, .3, s)); G.uv.push(.6 + e * .04, .05 + v[1] * .03); G.color.push(.75, 1.15, .4); } G.quad(k[0], k[1], k[3], k[2]); o = b; }
      for (let j = 0, m = [9, 6, 4][l]; j < m; j++) { const t = .34 + .66 * (j + R() * .7) / m, z = [.5, .8, 1.25][l] * (1.15 - t * .35), b = R() * 6.28, u = .3 + R() * .5, cb = Math.cos(b), sb = Math.sin(b); card(G, [c * (r + q * t * t * t) + cb * u, H * (t - t * t * .12) - .1, s * (r + q * t * t * t) + sb * u], [-sb * z * .5, 0, cb * z * .5], [cb * z * .8, -z * .75, sb * z * .8], 1, [0, H * .5, 0], [1.15, 1.2, .8]); } } return G.build(); };
    const D = [55, 170, 1e9], lod = (f, cast = true) => D.map((d, l) => ({ geo: f(l), d, cast: cast && l < 2 })), J = (n, f, tinggi, cast, x) => Ins.jenis('p' + n, Object.assign({ lod: lod(f, cast), mat: Mat.leaf, tinggi, miring: .1 }, x));
    J(0, l => broad(9, 7.5, 13, l), 11); J(1, l => broad(13, 9, 16, l), 16); J(2, palm, 13); J(3, banana, 5); J(4, bush, 3, false); J(5, bambu, 12); J(6, l => broad(12, 15, 18, l, { pipih: .42, batang: .6, pusat: .74 }), 16);
  },
  /* ---- satu petak 1 km ---- */
  buildTile(t) {
    const g = new THREE.Group(); g.position.set(t.x, 0, t.z); t.g = g;
    const steps = [() => this.tTerrain(t), () => this.tWater(t), () => this.tRails(t), () => this.tRoads(t), () => this.tBuildings(t), () => Kota.petak(t, 0), () => Kota.petak(t, 1), () => this.tTrees(t)];
    t.occ = new Uint8Array(125 * 125); return { t, g, steps, k: 0 };
  },
  occ(t, x, z, r) { const a = Math.max(0, (x - r) / 8 | 0), b = Math.min(124, (x + r) / 8 | 0), c = Math.max(0, (z - r) / 8 | 0), d = Math.min(124, (z + r) / 8 | 0); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) t.occ[j * 125 + i] = 1; },
  tTerrain(t) {
    const p = new Float32Array((NP * NP + NP * 4) * 3), n = new Float32Array(p.length), co = new Float32Array(p.length), cl = new Float32Array(p.length / 3 * 2), id = []; const h = t.h;
    const H = (i, j) => { if (i >= 0 && j >= 0 && i < NP && j < NP) return h[j * NP + i]; const x = t.x + i * 25, z = t.z + j * 25; return Tiles.map.has(Math.floor(x / TS) + ',' + Math.floor(z / TS)) ? Tiles.ground(x, z) : h[clamp(j, 0, NP - 1) * NP + clamp(i, 0, NP - 1)]; };
    const put = (k, i, j, dy) => {
      const y = h[j * NP + i]; p[k * 3] = i * 25; p[k * 3 + 1] = y + dy; p[k * 3 + 2] = j * 25;
      const a = H(i - 1, j) - H(i + 1, j), b = H(i, j - 1) - H(i, j + 1), l = Math.hypot(a, 50, b); n[k * 3] = a / l; n[k * 3 + 1] = 50 / l; n[k * 3 + 2] = b / l;
      let r = 0, gg = 0, bb = 0, w = 0, cr = 0; for (let q = -1; q <= 1; q++) for (let s = -1; s <= 1; s++) { const c = t.c[clamp(j + q, 0, NP - 1) * NP + clamp(i + s, 0, NP - 1)], C = CLSCOL[c], f = q || s ? 1 : 3; r += C[0] * f; gg += C[1] * f; bb += C[2] * f; w += f; if (c === 2) cr += f; }
      const steep = smooth(.75, .5, n[k * 3 + 1]) * .5; co[k * 3] = lerp(r / w, .16, steep); co[k * 3 + 1] = lerp(gg / w, .12, steep); co[k * 3 + 2] = lerp(bb / w, .065, steep); cl[k * 2] = cr / w * (n[k * 3 + 1] > .9 ? 1 : 0);
    };
    for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) { put(j * NP + i, i, j, 0); if (i < NP - 1 && j < NP - 1) { const k = j * NP + i; id.push(k, k + NP, k + 1, k + 1, k + NP, k + NP + 1); } }
    let k = NP * NP; const skirt = (f, rev) => { const s = k; for (let q = 0; q < NP; q++) { const [i, j] = f(q); put(k++, i, j, -30); } for (let q = 0; q < NP - 1; q++) { const [i, j] = f(q), [i2, j2] = f(q + 1), a = j * NP + i, b = j2 * NP + i2, c = s + q, d = c + 1; rev ? id.push(a, b, c, b, d, c) : id.push(a, c, b, b, c, d); } };
    skirt(q => [q, 0], true); skirt(q => [q, NP - 1], false); skirt(q => [0, q], false); skirt(q => [NP - 1, q], true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setAttribute('cls', new THREE.BufferAttribute(cl, 2)); g.setIndex(id);
    const m = new THREE.Mesh(g, Mat.terrain); m.receiveShadow = true; t.g.add(m);
  },
  tWater(t) {
    if (!t.nw) return; const d = Tiles.dw, G = new Geo(); let p = t.pw;
    for (let j = 0; j < t.nw; j++) { const nv = d.getUint16(p, true), nt = d.getUint16(p + 2, true), b = G.c; p += 4; for (let i = 0; i < nv; i++) { const x = d.getInt16(p + i * 4, true) / 10, z = d.getInt16(p + i * 4 + 2, true) / 10, y = d.getInt16(p + nv * 4 + i * 2, true) / 5; G.v(x, y, z, 0, 1, 0); this.occ(t, x, z, 5); } p += nv * 6; for (let i = 0; i < nt; i += 3) { const a = d.getUint16(p + i * 2, true) + b, c = d.getUint16(p + i * 2 + 2, true) + b, e = d.getUint16(p + i * 2 + 4, true) + b; const P = G.p, cr = (P[c * 3] - P[a * 3]) * (P[e * 3 + 2] - P[a * 3 + 2]) - (P[c * 3 + 2] - P[a * 3 + 2]) * (P[e * 3] - P[a * 3]); cr < 0 ? G.i.push(a, c, e) : G.i.push(a, e, c); } p += nt * 2; }
    t.g.add(new THREE.Mesh(G.build(), Mat.water));
  },
  tRails(t) {
    if (!t.no) return; const d = Tiles.dO; let p = t.po; const bed = new Geo(['uv', 2]), rail = new Geo(), st = new Geo(['color', 3]);
    for (let j = 0; j < t.no; j++) {
      const n = d.getUint16(p, true), pt = []; p += 2;
      for (let i = 0; i < n; i++) pt.push([d.getInt32(p + i * 8, true) / 50, d.getInt32(p + n * 8 + i * 4, true) / 50, d.getInt32(p + i * 8 + 4, true) / 50, d.getUint8(p + n * 12 + i)]); p += n * 13;
      for (const q of pt) this.occ(t, q[0], q[2], 6); trackTo(bed, rail, pt);
      for (const [i, k] of [[0, 1], [n - 1, n - 2]]) if (pt[i][3] & 4) { const a = pt[i], b = pt[k], l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, x = (a[0] - b[0]) / l, z = (a[2] - b[2]) / l, yaw = Math.atan2(-x, -z), P = (u, h, v) => [a[0] - x * u - z * v, a[1] + h, a[2] - z * u + x * v]; for (const e of [-.6, .6]) { beamTo(st, P(.2, -.1, e), P(.9, 1, e), .14, [.3, .12, .08]); beamTo(st, P(2.3, -.1, e), P(.9, 1, e), .12, [.3, .12, .08]); } for (let j = 0; j < 5; j++) { const q = P(1, 1, (j - 2) * .46); boxTo(st, q[0], q[1], q[2], .46, .34, .2, yaw, j % 2 ? [.8, .8, .78] : [.6, .03, .03]); } } // ujung buntu: sepur badug
      // geladak untuk rel lain di atas jembatan
      for (let i = 0; i < n - 1; i++) if (pt[i][3] & 1) {
        const a = pt[i], b = pt[i + 1], yaw = Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])), L = Math.hypot(b[0] - a[0], b[2] - a[2]); boxTo(st, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.15, (a[2] + b[2]) / 2, 3.7, 1.5, L + .3, yaw, [.36, .37, .36]);
        if (i % 3 === 1) { const gy = Tiles.ground(a[0] + t.x, a[2] + t.z), h = a[1] - 1.9 - gy; if (h > 1.5) boxTo(st, a[0], gy + h / 2 - 1, a[2], 2.4, h + 2, 1.6, yaw, [.44, .44, .42]); }
      }
    }
    const A = new THREE.Mesh(bed.build(), Mat.track); A.receiveShadow = true; t.g.add(A, new THREE.Mesh(rail.build(), Mat.rail)); if (st.c) { const m = new THREE.Mesh(st.build(), Mat.vc); t.g.add(m); }
  },
  // petak 8 m yang berisi rumah, dan titik yang berada di atas jalan
  rmh(t, x, z) { if (x < 0 || z < 0 || x >= 1000 || z >= 1000) return; (t.rmh || (t.rmh = new Uint8Array(15625)))[(z / 8 | 0) * 125 + (x / 8 | 0)] = 1; },
  jalanDi(X, Z) { const t = Tiles.map.get(Math.floor(X / TS) + ',' + Math.floor(Z / TS)); if (!t || !t.nr) return false; if (!t.jl) this.petaJalan(t); const u = (X - t.x) / 2 | 0, v = (Z - t.z) / 2 | 0; return !!(t.jl[(v * 500 + u) >> 3] & 1 << (v * 500 + u & 7)); },
  petaLayang(t) { // letak pilar jalan layang
    const J = t.jb = [], d = Tiles.dr; let p = t.pr; for (let j = 0; j < t.nr; j++) { const c = d.getUint8(p), n = d.getUint16(p + 2, true); p += 4; if (c >= 200) { p += n * 4 + 2; continue; } const h = p + (n + 2) * 4; for (let i = 0; i < n; i++) if (d.getUint8(h + n * 3 + i) || d.getUint16(h + i * 2, true) > 300) J.push([d.getInt16(p + i * 4 + 4, true) / 20 + t.x, d.getInt16(p + i * 4 + 6, true) / 20 + t.z, Math.min(2.4, d.getUint8(h + n * 2 + i) / 20 * .6)]); p += n * 8 + 10; } },
  petaJalan(t) { // peta bit 2 m; dibuat sekali dari data jalan
    const J = t.jl = new Uint8Array(31250), d = Tiles.dr, set = (x, z) => { const u = x / 2 | 0, v = z / 2 | 0; if (x >= 0 && z >= 0 && u < 500 && v < 500) J[(v * 500 + u) >> 3] |= 1 << (v * 500 + u & 7); }; let p = t.pr;
    for (let j = 0; j < t.nr; j++) { const c = d.getUint8(p), n = d.getUint16(p + 2, true); p += 4; const P = i => [d.getInt16(p + i * 4, true) / 20, d.getInt16(p + i * 4 + 2, true) / 20]; if (c >= 200) { const a = P(0); for (let i = 1; i < n; i++) { const b = P(i), L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k <= L; k += 1.4) set(lerp(a[0], b[0], k / L), lerp(a[1], b[1], k / L)); } p += n * 4 + 2; continue; }
      for (let i = 1; i < n; i++) { const a = P(i), b = P(i + 1), w = d.getUint8(p + (n + 2) * 4 + n * 2 + i) / 20 + .9, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; for (let k = 0; k <= L; k += 1.6) for (let o = -w; o <= w; o += 1.3) set(a[0] + tx * k - tz * o, a[1] + tz * k + tx * o); } p += n * 8 + 10; } },
  // tinggi permukaan jalan; dekat rel sebidang naik mengikuti kepala rel
  yJalan(x, z) { let y = Tiles.ground(x, z) + .14; const r = Route.near(x, z, 30); if (r && r.d < 14 && !(Route.flag(r.s) & 3)) { let k = 0; for (const c of DATA.x) { const e = Math.abs(c[0] - r.s); if (e < 50) k = Math.max(k, smooth(50, 28, e)); } if (k) y = Math.max(y, lerp(y, lerp(r.y - .015, r.y - .62, smooth(2.6, 14, r.d)), k)); } return y; },
  tRoads(t) {
    if (!t.nr) return; const d = Tiles.dr; let p = t.pr; const A = new Geo(['uv', 2], ['color', 3]), M = new Geo(['color', 3]), S = new Geo(['color', 3]), K = new Geo(['color', 3]);
    const V = (x, y, z, c) => { const i = A.v(x, y, z, 0, 1, 0); A.uv.push((x + t.x) / 7, (z + t.z) / 7); A.color.push(c, c, c * (c > .9 ? .96 : 1.02)); return i; };
    const muka = (G, a, b, c, e, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; const k = [a, b, c, e].map(q => { G.color.push(...col); return G.v(q[0], q[1], q[2], n[0] / l, n[1] / l, n[2] / l); }); G.quad(...k); };
    const datar = (G, a, b, c, e, col) => { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, e] = [e, b]; const k = [a, b, c, e].map(q => { G.color.push(...col); return G.v(q[0], q[1], q[2], 0, 1, 0); }); G.quad(...k); };
    const TONE = [.62, .64, .66, .7, .74, .92, 1.02, 1.5], PUT = [.78, .78, .75], BT = [.5, .5, .48], TR = [.46, .43, .4];
    for (let j = 0; j < t.nr; j++) {
      const c = d.getUint8(p), f = d.getUint8(p + 1), n = d.getUint16(p + 2, true); p += 4; const XZ = i => [d.getInt16(p + i * 4, true) / 20, d.getInt16(p + i * 4 + 2, true) / 20];
      if (c >= 200) { // bidang persimpangan
        const P = []; for (let i = 0; i < n; i++) P.push(XZ(i)); p += n * 4; const h = d.getUint16(p, true) / 100; p += 2; const g = TONE[c - 200], C = P[0], hc = Tiles.ground(C[0] + t.x, C[1] + t.z), Y = (x, z) => h > .1 ? hc + h + .14 : this.yJalan(x + t.x, z + t.z) - .004, k0 = V(C[0], Y(...C), C[1], g); let a = [], b = [];
        for (let i = 1; i < n; i++) { const mx = (P[i][0] + C[0]) / 2, mz = (P[i][1] + C[1]) / 2; a.push(V(mx, Y(mx, mz), mz, g)); b.push(V(P[i][0], Y(...P[i]), P[i][1], g)); this.occ(t, P[i][0], P[i][1], 1); this.occ(t, mx, mz, 1); }
        const m = n - 1; for (let i = 0; i < m; i++) { const e = (i + 1) % m; A.i.push(k0, a[e], a[i]); A.quad(a[i], a[e], b[e], b[i]); } continue;
      }
      const G0 = XZ(0), pt = [], G1 = XZ(n + 1); for (let i = 1; i <= n; i++) pt.push(XZ(i)); p += (n + 2) * 4; const H = [], W = [], B = []; for (let i = 0; i < n; i++) { H.push(d.getUint16(p + i * 2, true) / 100); W.push(d.getUint8(p + n * 2 + i) / 20); B.push(d.getUint8(p + n * 3 + i)); } p += n * 4; const u0 = d.getUint16(p, true) / 10; p += 2;
      const base = pt.map(q => Tiles.ground(q[0] + t.x, q[1] + t.z)); // geladak jembatan lurus antar kedua ujung
      for (let i = 0; i < n; i++) if (B[i]) { let e = i; while (e < n - 1 && B[e + 1]) e++; const a = Math.max(0, i - 1), b = Math.min(n - 1, e + 1), ya = base[a], yb = base[b]; for (let q = i; q <= e; q++) base[q] = Math.max(base[q], lerp(ya, yb, b > a ? (q - a) / (b - a) : 0)); i = e; }
      const g = TONE[c], st = []; let u = 0, pv = null;
      for (let i = 0; i < n; i++) {
        const a = i ? pt[i - 1] : G0, b = i < n - 1 ? pt[i + 1] : G1, q = pt[i]; let ax = q[0] - a[0], az = q[1] - a[1], bx = b[0] - q[0], bz = b[1] - q[1]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; let tx = ax / la + bx / lb, tz = az / la + bz / lb; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (i) u += la;
        const w = W[i], up = H[i] > .1 || B[i], yy = up ? base[i] + H[i] + .16 : 0, Y = o => up ? yy : this.yJalan(q[0] - tz * o + t.x, q[1] + tx * o + t.z), y = [Y(-w), Y(0), Y(w)]; if (!up) y[1] = Math.max(y[1], (y[0] + y[2]) / 2 + .02);
        const s = { x: q[0], z: q[1], tx, tz, w, y, u, up, B: B[i], g: base[i], rel: !up && c <= 6 && (() => { const r = Route.near(q[0] + t.x, q[1] + t.z, 30); return r && r.d < 9; })() }; st.push(s);
        s.k = [-1, 0, 1].map(e => V(q[0] - tz * w * e, y[e + 1], q[1] + tx * w * e, g)); s.P = (o, dy = 0) => [q[0] - tz * o, (o < 0 ? lerp(y[1], y[0], -o / w) : lerp(y[1], y[2], o / w)) + dy, q[1] + tx * o];
        if (pv) { A.quad(pv.k[0], pv.k[1], s.k[1], s.k[0]); A.quad(pv.k[1], pv.k[2], s.k[2], s.k[1]); if (q[0] > -2 && q[0] < 1002) this.occ(t, (q[0] + pv.x) / 2, (q[1] + pv.z) / 2, w + 1); }
        this.occ(t, q[0], q[1], w + 1.2); pv = s;
      }
      for (let i = 1; i < n; i++) { // bahu tanah, dinding tanjakan, geladak
        const a = st[i - 1], b = st[i], el = a.up && b.up && (a.y[1] - a.g > .5 || b.y[1] - b.g > .5 || a.B && b.B);
        for (const e of [-1, 1]) {
          if (!el) { if (c < 7) { const q = [a.P(e * a.w), b.P(e * b.w), b.P(e * b.w), a.P(e * a.w)]; for (const [v, s] of [[q[2], b], [q[3], a]]) { const g0 = s.up ? -1e9 : Tiles.ground(v[0] - s.tz * e + t.x, v[2] + s.tx * e + t.z), h = v[1] - g0, o = h > .4 && h < 5 ? .45 + (h - .3) * 1.4 : .45; v[0] += -s.tz * o * e; v[2] += s.tx * o * e; v[1] = o > .46 ? g0 - .08 : v[1] - .32; } e < 0 ? datar(S, q[0], q[3], q[2], q[1], TR) : datar(S, q[0], q[1], q[2], q[3], TR); } continue; }
          const pr = a.B && b.B || [0, .25, .5, .75, 1].some(k => RailIx.dist(lerp(a.x, b.x, k) - lerp(a.tz * a.w, b.tz * b.w, k) * e + t.x, lerp(a.z, b.z, k) + lerp(a.tx * a.w, b.tx * b.w, k) * e + t.z) < 3.5) ? 1.1 : 0, A0 = a.P(e * (a.w + .02)), B0 = b.P(e * (b.w + .02)), dn = (q, s) => [q[0], pr ? q[1] - 1.15 : s.g - .6, q[2]]; muka(S, ...(e > 0 ? [A0, B0, dn(B0, b), dn(A0, a)] : [B0, A0, dn(A0, a), dn(B0, b)]), BT);
          const L = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)), m = [(A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2, (A0[2] + B0[2]) / 2]; beamTo(S, [A0[0], A0[1] + .42, A0[2]], [B0[0], B0[1] + .42, B0[2]], .24, [.66, .66, .63]); beamTo(S, [A0[0], A0[1] + .2, A0[2]], [B0[0], B0[1] + .2, B0[2]], .24, [.6, .6, .57]); beamTo(S, [A0[0], A0[1] + .95, A0[2]], [B0[0], B0[1] + .95, B0[2]], .09, [.72, .6, .12]); if (i % 2) boxTo(S, m[0], m[1] + .7, m[2], .09, .5, .09, yaw, [.72, .6, .12]);
        }
        if (a.B && b.B) { const q = (s, e) => { const v = s.P(e * s.w); v[1] -= 1.15; return v; }; muka(S, q(a, -1), q(b, -1), q(b, 1), q(a, 1), [.36, .36, .35]);
          if (i % 3 === 0 && b.y[1] - b.g > 3.2 && RailIx.dist(b.x + t.x, b.z + t.z) > 6.5) { const yaw = Math.atan2(-b.tx, -b.tz), gy = Tiles.ground(b.x + t.x, b.z + t.z), hp = b.y[1] - 1.1 - gy; boxTo(S, b.x, gy + hp / 2 - .5, b.z, Math.min(b.w * 1.1, 4.5), hp + 1, 1.3, yaw, BT); boxTo(S, b.x, b.y[1] - 1.7, b.z, b.w * 1.9, 1.1, 1.7, yaw, BT); } }
      }
      if (c > 4 || u < 4) continue;
      // marka: garis tepi menerus, garis tengah putus-putus, garis henti dan zebra di simpang besar
      const one = f & 1, e0 = f >> 3 & 3, e1 = f >> 5 & 3, L = u, at = (v, o, dy = .025) => { let i = 1; while (i < n - 1 && st[i].u < v) i++; const a = st[i - 1], b = st[i], k = clamp((v - a.u) / (b.u - a.u || 1), 0, 1), A1 = a.P(clamp(o(a), -a.w, a.w), dy), B1 = b.P(clamp(o(b), -b.w, b.w), dy); return [lerp(A1[0], B1[0], k), lerp(A1[1], B1[1], k), lerp(A1[2], B1[2], k)]; };
      const wm = st.reduce((a, s) => a + s.w, 0) / n, z0 = e0 === 2 && L > 22 ? 6 : 0, z1 = e1 === 2 && L > 22 ? 6 : 0, rel = v => { let i = 1; while (i < n - 1 && st[i].u < v) i++; return st[i].rel || st[i - 1].rel; };
      const garis = (v0, v1, o, hw, col = PUT) => { if (v1 - v0 > .2) datar(M, at(v0, s => o(s) - hw), at(v0, s => o(s) + hw), at(v1, s => o(s) + hw), at(v1, s => o(s) - hw), col); };
      if (c <= 3 || wm > 3.2) for (const e of [-1, 1]) for (let i = 1; i < n; i++) { const a = Math.max(st[i - 1].u, z0), b = Math.min(st[i].u, L - z1); if (b > a && !st[i].rel && !st[i - 1].rel) garis(a, b, s => e * (s.w - .28), .06); }
      const jl = one ? Math.max(1, Math.round(wm * 2 / 3.3)) : wm > 6.2 ? 4 : 2, off = []; for (let k = 1; k < jl; k++) off.push(k / jl * 2 - 1);
      for (const o of off) { const tengah = !one && Math.abs(o) < .01; if (tengah && jl === 4) { for (let i = 1; i < n; i++) { const a = Math.max(st[i - 1].u, z0), b = Math.min(st[i].u, L - z1); if (b > a && !st[i].rel && !st[i - 1].rel) for (const q of [-.14, .14]) garis(a, b, () => q, .05); } continue; } for (let v = Math.ceil((u0 + z0) / 8) * 8 - u0; v < L - z1 - 1; v += 8) if (!rel(v + 1.5)) garis(Math.max(v, z0), Math.min(v + 3, L - z1), s => o * s.w, .06); }
      for (const [z, e] of [[z0, 0], [z1, 1]]) if (z) { const V0 = e ? v => L - v : v => v; for (let o = -wm + .5; o < wm - .4; o += 1) { const a = V0(.9), b = V0(3.6); garis(Math.min(a, b), Math.max(a, b), s => (o + .25) * s.w / wm, .25); } if (one ? e : 1) { const a = V0(4.8), b = V0(5.15), lo = one ? [0, 1] : e ? [-.5, .5] : [.5, .5]; garis(Math.min(a, b), Math.max(a, b), s => lo[0] * s.w, (wm - .3) * lo[1]); } }
      // lalu lintas: angkot, motor, mobil, truk di lajur kiri
      if (c >= 1 && !(st[0].B && c < 2)) for (let v = 6 + hash(t.tx * 91 + j, t.tz) * 14; v < L - 7; v += 11 + hash(v * 7 | 0, j) * 26) for (const e of one ? [1] : [1, -1]) {
        const r = hash(v * 13 | 0, j * 3 + e), r4 = hash(j, v * 5 | 0); if (r > .62) continue; const o = one ? (r4 - .5) * wm : -e * wm * (.42 + r4 * .22), p = at(v, () => o, 0), q = at(v + 1, () => o, 0), rt = Route.near(p[0] + t.x, p[2] + t.z, 170); if (!rt || rel(v) || rt.d < 11) continue; if (DATA.x.some(a => Math.abs(a[0] - rt.s) < 45) && rt.d < 75) continue;
        const kd = r < .3 ? 0 : r < .44 ? 1 : r < .56 ? 2 : 3, yaw = Math.atan2(-(q[0] - p[0]) * e, -(q[2] - p[2]) * e); vehicle(K, p[0], p[1], p[2], yaw, wm < 2.6 && kd === 3 ? 1 : kd, kd === 2 ? angkot(p[0] + t.x, r4) : CARCOL[r4 * 8 | 0]);
      }
      // trotoar dengan kanstin belang
      for (const [bit, e] of [[2, -1], [4, 1]]) if (f & bit) for (let i = 1; i < n; i++) {
        const a = st[i - 1], b = st[i], q = (s, o, dy) => { const v = s.P(e * s.w, dy); v[0] += -s.tz * e * o; v[2] += s.tx * e * o; return v; }; if (a.rel || b.rel) continue; const up = .17, T = [[a, b]]; void T;
        const F = (x, y, z, w, col, n1) => e > 0 ? (n1 ? muka : datar)(S, x, y, z, w, col) : (n1 ? muka : datar)(S, y, x, w, z, col); const m = Math.max(1, Math.round((b.u - a.u) / 1.2)), P2 = (k, o, dy) => { const u = q(a, o, dy), v = q(b, o, dy); return [lerp(u[0], v[0], k), lerp(u[1], v[1], k), lerp(u[2], v[2], k)]; };
        if (c <= 3) for (let k = 0; k < m; k++) { const col = (Math.round((u0 + a.u) / 1.2) + k) % 2 ? [.07, .07, .07] : [.72, .72, .69]; F(P2(k / m, 0, up), P2((k + 1) / m, 0, up), P2((k + 1) / m, 0, -.05), P2(k / m, 0, -.05), col, 1); F(P2(k / m, .22, up), P2((k + 1) / m, .22, up), P2((k + 1) / m, 0, up), P2(k / m, 0, up), col); } else { F(P2(0, 0, up), P2(1, 0, up), P2(1, 0, -.05), P2(0, 0, -.05), [.5, .5, .48], 1); F(P2(0, .22, up), P2(1, .22, up), P2(1, 0, up), P2(0, 0, up), [.55, .55, .53]); }
        F(P2(0, 1.7, up), P2(1, 1.7, up), P2(1, .22, up), P2(0, .22, up), [.44, .41, .39]); F(P2(1, 1.7, up), P2(0, 1.7, up), P2(0, 1.75, -.5), P2(1, 1.75, -.5), [.4, .38, .36], 1);
      }
    }
    if (A.c) { const m = new THREE.Mesh(A.build(), Mat.jalan); m.receiveShadow = true; t.g.add(m); } if (M.c) { const m = new THREE.Mesh(M.build(), Mat.marka); m.receiveShadow = true; m.renderOrder = 1; t.g.add(m); } for (const G of [S, K]) if (G.c) { const m = new THREE.Mesh(G.build(), Mat.vc); m.castShadow = m.receiveShadow = true; t.g.add(m); }
  },
  tBuildings(t) {
    const bdg = t.x > 27000, n = t.nb; if (!n) return; const d = new DataView(Tiles.bufB, t.pb, n * 11), G = new Geo(['color', 3], ['fuv', 3]);
    for (let i = 0; i < n; i++) {
      let w = d.getUint16((2 * n + i) * 2, true) / 10, l = d.getUint16((3 * n + i) * 2, true) / 10; const x = d.getUint16(i * 2, true) / 50, z = d.getUint16((n + i) * 2, true) / 50, h = d.getUint16((4 * n + i) * 2, true) / 4, a = d.getUint8(n * 10 + i) / 255 * Math.PI, r = hash(t.x + x * 9 | 0, t.z + z * 9 | 0), r2 = hash(x * 31 | 0, z * 17 | 0);
      if (this.lmp && G.peta === 'raya' && Math.hypot(t.x + x - this.lmp[0], t.z + z - this.lmp[1]) < 165) continue; // digantikan model masjid
      { const q = Route.near(t.x + x, t.z + z, 130); if (q) { // sisakan ruang bebas di sisi rel, termasuk tritisan
        const o = Route.at(q.s, 0, {}), e = Route.at(Math.min(q.s + 5, DATA.len), 0, {}), f = Math.atan2(e.z - o.z, e.x - o.x) - a, half = Math.abs(Math.sin(f)) * w / 2 + Math.abs(Math.cos(f)) * l / 2 + 1.2, ada = q.d - 3.4;
        if (half > ada) { const k = ada / half; if (k < .35) continue; w *= k; l *= k; } } }
      const y = Math.min(Tiles.ground(t.x + x, t.z + z), Tiles.ground(t.x + clamp(x + w / 2, 0, 999), t.z + z), Tiles.ground(t.x + x, t.z + clamp(z + w / 2, 0, 999))) - .3; this.occ(t, x, z, Math.max(w, l) * .5 + 1);
      if (Stasiun.kena(t.x + x, t.z + z, Math.min(w, l) * .3)) continue; // sudah ada model stasiunnya
      const ar = w * l;
      let k = r2 < .3 ? 0 : r2 < .74 ? 12 : 13, roof = 1, col = k === 13 ? PLESTER[r * 3 | 0] : r < .62 ? KAMPUNG[r * 16 | 0] : HOUSE[r * 12 | 0], rc = TILEROOF[r2 * 97 % 7 | 0], H = h + .3; const near = Route.near(t.x + x, t.z + z, 240), r3 = hash(z * 13 | 0, x * 7 | 0);
      if (h > 16) { k = r < .5 ? 2 : 7; roof = 0; rc = [.5, .5, .48]; col = HOUSE[r * 12 | 0]; } else if (ar > 900) { k = r < .7 ? 3 : bdg ? 10 : 7; roof = r < .7 ? 2 : 0; rc = METAL[r2 * 6 | 0]; col = r < .4 ? rgb('#c9d3d6') : PUTIH[r2 * 4 | 0]; }
      else if (ar > 80 && ar < 420 && near && r3 < .014) { this.masjid(G, x, y, z, w, l, -a, r); continue; }
      else if (bdg && ar > 130 && ar < 460 && h < 8.5 && r3 < .24) { // vila kolonial: atap limas curam bertingkat, jendela krepyak, kaki batu kali
        const W = Math.max(w, l), L = Math.min(w, l), ya = w >= l ? -a : -a + Math.PI / 2, hh = Math.max(4.2, H), c = PUTIH[r2 * 4 | 0], cy = Math.cos(ya), sy = Math.sin(ya); rc = GENTENG[r * 5 | 0]; bldTo(G, x, y, z, W, L, hh, ya, 11, c, 3, .9, rc); const e = r < .5 ? 1 : -1, u = W * .24, v = e * L * .28; bldTo(G, x + u * cy + v * sy, y, z - u * sy + v * cy, L * .62, W * .3, hh + .5, ya + Math.PI / 2, 11, c, 3, .1, rc); if (near) bldTo(G, x - u * cy, y + hh, z + u * sy, .9, .9, 4.6, ya, 13, PLESTER[0], 0, 0, [.3, .28, .26]); continue;
      }
      else if (bdg && (ar > 170 || h > 7.5) && r3 > .62) { // art deco: sudut berundak, garis mendatar, pelat tipis di tiap lantai
        const c = PUTIH[r2 * 4 | 0], hh = Math.max(4.6, H), n = Math.max(1, Math.round(hh / 3.8)), W = Math.max(w, l), L = Math.min(w, l), ya = w >= l ? -a : -a + Math.PI / 2, cy = Math.cos(ya), sy = Math.sin(ya); bldTo(G, x, y, z, W, L, hh, ya, 10, c, 0, r, [.5, .5, .48]); for (let i = 1; i <= n; i++) bldTo(G, x, y + hh * i / n - .3, z, W + 1.1, L + 1.1, .28, ya, 6, c, 0, 0, c); const u = r < .4 ? 0 : (r < .7 ? 1 : -1) * W * .36, tw = Math.min(W * .26, 6); bldTo(G, x + u * cy, y, z - u * sy, tw, L + .9, hh + 2.6, ya, 10, c, 0, r, [.5, .5, .48]); bldTo(G, x + u * cy, y + hh + 2.6, z - u * sy, tw * .6, L * .6, 1.1, ya, 6, c, 0, 0, c); continue;
      }
      else if (ar > 220 && r < .45 || h > 7.5 || ar > 60 && ar < 260 && near && r3 > .9) { k = r2 < .42 ? 8 : r2 < .84 ? 9 : 7; H = Math.max(H, 7.2); roof = r < .35 ? 0 : 2; rc = roof ? METAL[r2 * 6 | 0] : [.55, .53, .5]; col = PASTEL[r * 8 | 0]; } else if (r2 > .86) { roof = 2; rc = METAL[r * 6 | 0]; if (ar < 60 && r < .5) { k = 14; col = [1, 1, 1]; H = Math.min(H, 3.6); } }
      if (near && near.d < 200 && roof === 1 && r3 > .5 && r3 < .62) { const b = Math.min(w, l) * .32; this.toren(G, x + Math.cos(a) * w * .56, y, z + Math.sin(a) * w * .56, H + 1.6, r); void b; }
      bldTo(G, x, y, z, w, l, H, -a, k, col, roof, r, rc);
    }
    const m = new THREE.Mesh(G.build(), Mat.build); m.castShadow = m.receiveShadow = true; t.g.add(m);
  },
  toren(G, x, y, z, h, r) { // tangki air di menara besi, pemandangan umum di atap rumah Bandung
    const c = r < .6 ? [.85, .26, .03] : r < .85 ? [.05, .2, .55] : [.75, .76, .78]; for (const e of [-.45, .45]) bldTo(G, x + e, y, z + e, .12, .12, h, 0, 6, [.4, .4, .4], 0, 0, [.4, .4, .4]); const N = 8, R = .62, H = 1.35; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, k = [[a, 0, R], [b, 0, R], [b, H, R], [a, H, R]].map(([t, e, q]) => { const v = G.v(x + Math.cos(t) * q, y + h + e, z - Math.sin(t) * q, Math.cos(t), 0, -Math.sin(t)); G.color.push(...c); G.fuv.push(.2, .2, 6.01); return v; }); G.quad(...k); const m = [[a, H, R], [b, H, R], [0, H + .22, 0]].map(([t, e, q]) => { const v = G.v(x + Math.cos(t) * q, y + h + e, z - Math.sin(t) * q, 0, 1, 0); G.color.push(...c); G.fuv.push(.2, .2, 6.01); return v; }); G.i.push(m[0], m[1], m[2]); }
  },
  masjid(G, x, y, z, w, l, ya, r) { // musala kampung: badan putih, kubah, satu menara
    const c = r < .5 ? [.86, .87, .84] : [.72, .84, .76], kc = r < .4 ? [.75, .78, .8] : r < .75 ? [.1, .42, .24] : [.75, .55, .12], h = 5.2, cy = Math.cos(ya), sy = Math.sin(ya), s = Math.min(w, l); bldTo(G, x, y, z, w, l, h, ya, 11, c, 0, r, [.6, .6, .58]); bldTo(G, x, y + h, z, s * .55, s * .55, 1.3, ya, 6, c, 0, 0, c); const R = s * .26, N = 10, M = 5, Y = y + h + 1.3; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const P = (u, v) => { const a = u / N * 6.2832, b = v / M * 1.5708; return [Math.cos(a) * Math.cos(b), Math.sin(b), -Math.sin(a) * Math.cos(b)]; }; const k = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)].map(n => { const v = G.v(x + n[0] * R * 1.08, Y + n[1] * R * 1.15, z + n[2] * R * 1.08, n[0], n[1], n[2]); G.color.push(...kc); G.fuv.push(.2, .2, 6.01); return v; }); G.quad(...k); }
    bldTo(G, x, Y + R * 1.1, z, .14, .14, 1.4, ya, 6, kc, 0, 0, kc); const mx = x + (w / 2 + 1.2) * cy, mz = z - (w / 2 + 1.2) * sy; bldTo(G, mx, y, mz, 1.7, 1.7, 13, ya, 6, c, 0, 0, c); bldTo(G, mx, y + 11, mz, 2.7, 2.7, .3, ya, 6, c, 0, 0, c); bldTo(G, mx, y + 13, mz, 1.9, 1.9, .1, ya, 6, kc, 3, .9, kc);
  },
  tTrees(t) {
    const R = rngOf(t.tx * 7919 + t.tz * 104729), L = [[], [], [], [], [], [], []], N = (this.trees < .5 ? 5200 : 6600) * this.trees | 0;
    for (let i = 0; i < N; i++) {
      const x = R() * 999, z = R() * 999, q = R(), wx = t.x + x, wz = t.z + z, r = Route.near(wx, wz, 180);
      const c = t.c[Math.round(z / 25) * NP + Math.round(x / 25)]; if (c === 5) continue; const nd = r ? r.d : 400; if (nd > 170 && q > .42) continue;
      if (r && (r.d < 7.5 || Stasiun.kena(wx, wz, 2))) continue; if (t.occ[(z / 8 | 0) * 125 + (x / 8 | 0)] && c !== 0) continue; if (t.occ[(z / 8 | 0) * 125 + (x / 8 | 0)] && R() < .85) continue;
      const pr = [.95, .42, .055, .5, .12][c]; if (R() > pr) continue;
      const u = R(); let k = c === 0 ? (u < .4 ? 0 : u < .8 ? 1 : u < .9 ? 2 : u < .95 ? 3 : 4) : c === 3 ? (u < .5 ? 0 : u < .66 ? 2 : u < .85 ? 3 : 4) : c === 2 ? (u < .35 ? 2 : u < .7 ? 3 : 0) : (u < .3 ? 0 : u < .42 ? 2 : u < .55 ? 3 : 4);
      const w = R(); if (k === 1 && w < .22) k = 6; else if (k < 2 && w > (c === 0 ? .8 : .9)) k = 5; if (r && r.d < 11 && (k < 3 || k > 4) || k === 6 && r && r.d < 16) k = 4; if (this.jalanDi(wx, wz) || Kcic.on && wx > 28700 && wx < 32100 && Kcic.near(wx, wz, 9) || r && r.d < 60 && RailIx.dist(wx, wz) < 5) continue; L[k].push(x, Tiles.ground(wx, wz) - .15, z, .65 + R() * .65, R() * 6.28, R());
    }
    L.forEach((a, k) => a.length && Ins.tanam(t.g, 'p' + k, t.x, t.z, a, (c, v, w) => { const q = w > .93 ? .3 : 0; c[0] = .72 + v * .5 + q; c[1] = .82 + v * .32 + w * .1; c[2] = .6 + v * .4 - q * .5; }));
    t.occ = null;
  },
  dispose(g) { Ins.buang(g); g.traverse(o => { if (o.isInstancedMesh) { o.dispose(); if (o.userData.own) o.geometry.dispose(); } else if (o.isMesh) o.geometry.dispose(); }); g.removeFromParent(); },
  // atur petak yang aktif; budget dalam ms
  update(cx, cz, budget) {
    if (Math.abs(cx - this.org.x) > 700 || Math.abs(cz - this.org.z) > 700) this.setOrigin(cx, cz);
    const T0 = performance.now(), V = this.view; if (!this.lastC || Math.hypot(cx - this.lastC[0], cz - this.lastC[1]) > 60) {
      this.lastC = [cx, cz]; const dist = t => Math.hypot(Math.max(t.x - cx, 0, cx - t.x - TS), Math.max(t.z - cz, 0, cz - t.z - TS));
      for (const [k, t] of Tiles.live) if (dist(t) > V + 350) { if (t.job) t.job = null; if (t.g) this.dispose(t.g); t.g = null; this.maskSet(t, 0); Tiles.live.delete(k); }
      Tiles.queue = Tiles.queue.filter(t => Tiles.live.has(t.tx + ',' + t.tz) && t.job);
      const r = Math.ceil(V / TS); const bx = Math.floor(cx / TS), bz = Math.floor(cz / TS);
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const k = (bx + a) + ',' + (bz + b), t = Tiles.map.get(k); if (t && !Tiles.live.has(k) && dist(t) < V) { Tiles.live.set(k, t); t.job = this.buildTile(t); Tiles.queue.push(t); } }
      Tiles.queue.sort((a, b) => dist(a) - dist(b));
    }
    while (Tiles.queue.length && performance.now() - T0 < budget) { const t = Tiles.queue[0], j = t.job; if (!j) { Tiles.queue.shift(); continue; } if (j.k < j.steps.length) j.steps[j.k++](); else { Tiles.queue.shift(); t.job = null; t.g.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); this.W.add(t.g); this.maskSet(t, 255); } }
    return Tiles.queue.length;
  },
  maskSet(t, v) { this.maskD[(t.tz - this.maskZ) * this.maskW + t.tx - this.maskX] = v; this.maskT.needsUpdate = true; },
};

// bangunan: dinding + atap (0 datar, 1 limasan/pelana genteng, 2 pelana seng)
function bldTo(G, x, y, z, w, d, h, yaw, k, col, roof, r, rc) {
  const c = Math.cos(yaw), s = Math.sin(yaw), T = [[4, 3.4], [4, 3.6], [13, 13], [6, 8], [3, 3], [4, 4], [12, 12], [7, 6.4], [4.8, 7], [4.8, 7], [5, 3.8], [5, 4.3], [5, 3.4], [4.5, 3.4], [4, 3.2], [9, 9], [7.2, 6.4], [16, 9]][k], fr = k + clamp(r, 0, .97) * .9;
  const V = (a, b, e, nx, ny, nz, u, v, l, C) => { const i = G.v(x + a * c + e * s, y + b, z - a * s + e * c, nx * c + nz * s, ny, -nx * s + nz * c); G.color.push(C[0], C[1], C[2]); G.fuv.push(u, v, l); return i; };
  const a = w / 2, b = d / 2, nu = Math.max(1, Math.round(w / T[0])), nv = Math.max(1, Math.round(d / T[0])), hv = k === 3 ? h / T[1] : Math.max(1, Math.round(h / T[1]));
  const wall = (x0, z0, x1, z1, nx, nz, u) => { const q = V(x0, 0, z0, nx, 0, nz, 0, 0, fr, col), e = V(x1, 0, z1, nx, 0, nz, u, 0, fr, col), f = V(x1, h, z1, nx, 0, nz, u, hv, fr, col), g = V(x0, h, z0, nx, 0, nz, 0, hv, fr, col); G.quad(q, e, f, g); };
  wall(-a, b, a, b, 0, 1, nu); wall(a, -b, -a, -b, 0, -1, nu); wall(a, b, a, -b, 1, 0, nv); wall(-a, -b, -a, b, -1, 0, nv);
  if (!roof) { const q = V(-a, h, b, 0, 1, 0, 0, 0, 6, rc), e = V(a, h, b, 0, 1, 0, w / 12, 0, 6, rc), f = V(a, h, -b, 0, 1, 0, w / 12, d / 12, 6, rc), g = V(-a, h, -b, 0, 1, 0, 0, d / 12, 6, rc); G.quad(q, e, f, g); return; }
  const cur = roof === 3; if (cur) roof = 1; const o = cur ? 1.1 : roof === 1 ? .6 : .3, A = a + o, B = b + o, rh = cur ? Math.min(B * .95, 5.6) : roof === 1 ? Math.min(B * .72, 3.4) : Math.min(B * .28, 4), hip = roof === 1 && r > .35 ? Math.min(A * .75, B * .9) : 0, l = roof === 1 ? 4 : 5, ts = roof === 1 ? 2.2 : 4, sl = Math.hypot(B, rh), ny = B / sl, nz = rh / sl, y0 = h - .12;
  for (const e of [1, -1]) { const q = V(-A * e, y0, B * e, 0, ny, nz * e, 0, 0, l, rc), f = V(A * e, y0, B * e, 0, ny, nz * e, 2 * A / ts, 0, l, rc), g = V((A - hip) * e, y0 + rh, 0, 0, ny, nz * e, (2 * A - hip) / ts, sl / ts, l, rc), i = V(-(A - hip) * e, y0 + rh, 0, 0, ny, nz * e, hip / ts, sl / ts, l, rc); G.quad(q, f, g, i); }
  for (const e of [1, -1]) { const hh = hip ? Math.hypot(hip, rh) : 1, q = V(A * e, y0, B * e, hip ? rh / hh * e : e, hip ? hip / hh : 0, 0, 0, 0, hip ? l : 6, hip ? rc : col), f = V(A * e, y0, -B * e, hip ? rh / hh * e : e, hip ? hip / hh : 0, 0, 2 * B / ts, 0, hip ? l : 6, hip ? rc : col), g = V((A - hip) * e, y0 + rh, 0, hip ? rh / hh * e : e, hip ? hip / hh : 0, 0, B / ts, hh / ts, hip ? l : 6, hip ? rc : col); G.i.push(q, f, g); }
}
// pita balas bertekstur + dua batang rel; pt = [x,y(rel),z]
function trackTo(bed, rail, pt, gauge = .57, ds = 0) {
  let v = 0, pb = -1, pr = null; const n = pt.length;
  for (let i = 0; i < n; i++) {
    const a = pt[Math.max(0, i - 1)], b = pt[Math.min(n - 1, i + 1)], q = pt[i]; let tx = b[0] - a[0], tz = b[2] - a[2]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (i) v += ds || Math.hypot(q[0] - pt[i - 1][0], q[2] - pt[i - 1][2]);
    const X = o => q[0] - tz * o, Z = o => q[2] + tx * o;
    const k = bed.v(X(-2.6), q[1] - .72, Z(-2.6), tz * .6, .8, -tx * .6); bed.uv.push(-.35, v / 2.4); bed.v(X(-1.7), q[1] - .16, Z(-1.7), 0, 1, 0); bed.uv.push(0, v / 2.4); bed.v(X(1.7), q[1] - .16, Z(1.7), 0, 1, 0); bed.uv.push(1, v / 2.4); bed.v(X(2.6), q[1] - .72, Z(2.6), -tz * .6, .8, tx * .6); bed.uv.push(1.35, v / 2.4);
    if (pb >= 0) for (let e = 0; e < 3; e++) bed.quad(pb + e, pb + e + 1, k + e + 1, k + e); pb = k;
    const rr = []; for (const o of [-gauge, gauge]) { const w = .036; const s = rail.v(X(o - w), q[1] - .16, Z(o - w), tz, 0, -tx); rail.v(X(o - w), q[1], Z(o - w), tz, .3, -tx); rail.v(X(o - w), q[1], Z(o - w), 0, 1, 0); rail.v(X(o + w), q[1], Z(o + w), 0, 1, 0); rail.v(X(o + w), q[1], Z(o + w), -tz, .3, tx); rail.v(X(o + w), q[1] - .16, Z(o + w), -tz, 0, tx); rr.push(s); }
    if (pr) for (let e = 0; e < 2; e++) for (const f of [0, 2, 4]) rail.quad(pr[e] + f, pr[e] + f + 1, rr[e] + f + 1, rr[e] + f); pr = rr;
  }
}
