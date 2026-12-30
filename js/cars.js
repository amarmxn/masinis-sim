/* Model kereta berdasarkan foto dan ukuran resmi.
   CC206 (GE CM20EMP): panjang 15.849 m, lebar 2.743 m, tinggi 3.695 m, dua kabin, susunan roda Co'Co'.
   Kereta INKA: badan 20 m, lebar 2.99 m, jarak antarpusat bogie 14 m, tinggi atap + AC 3.815 m. Depan = -z. */
'use strict';
const COL = { white: '#eceeea', orange: '#ffa616', navy: '#1d2c6b', red: '#ea2a30', black: '#17181a', roof: '#6c706c', steel: '#b4babb', door: '#ff6e22' };
const lin = h => rgb(h), K_ = lin(COL.black), W_ = lin(COL.white), GR = [.16, .17, .17], IRON = [.075, .068, .062], RED = lin(COL.red);

/* ---- pembantu gambar ---- */
function kai(g, x, y, h, navy = COL.navy) { // tulisan KAI miring; x,y = kiri bawah
  const P = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], i) => { const X = x + (a + b * .14) * h, Y = y - b * h; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.fill(); };
  P([[0, 0], [.27, 0], [.27, 1], [0, 1]], navy); P([[.27, .42], [.63, 1], [.98, 1], [.58, .5], [.95, 0], [.6, 0], [.27, .5]], navy);
  P([[.96, 0], [1.24, 0], [1.55, .74], [1.86, 0], [2.14, 0], [1.72, 1], [1.38, 1]], COL.orange); P([[2.24, 0], [2.52, 0], [2.52, 1], [2.24, 1]], navy);
  P([[1.12, .1], [1.7, .22], [2.62, .72], [2.62, .82], [1.7, .4], [1.16, .26]], '#fff'); P([[1.12, .13], [1.7, .25], [2.62, .74], [2.6, .8], [1.7, .37], [1.16, .23]], COL.orange);
}
const txt = (g, s, x, y, px, c, a = 'center', w = 700) => { g.fillStyle = c; g.font = `${w} ${px}px "Barlow Condensed",Arial,sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(s, x, y); };
function grime(g, w, h, n, seed, a = .05) { const R = rngOf(seed); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, l = 10 + R() * h * .4; const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(40,32,22,${a * R()})`); q.addColorStop(1, 'rgba(40,32,22,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + R() * 9, l); } }
function tex2(w, h, d) { const t = canvasTex(w, h, d); t.anisotropy = 16; return t; }
const glass = (g, x, y, w, h, r = 8, frame = '#25282a', f = 5) => { g.fillStyle = frame; g.beginPath(); g.roundRect(x - f, y - f, w + 2 * f, h + 2 * f, r + f); g.fill(); const q = g.createLinearGradient(x, y, x + w * .5, y + h); q.addColorStop(0, '#6d8189'); q.addColorStop(.4, '#33434b'); q.addColorStop(.42, '#24313a'); q.addColorStop(1, '#141c22'); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const louver = (g, x, y, w, h, st = 9, a = .42) => { for (let i = 0; i < h; i += st) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x, y + i, w, st * .45); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y + i + st * .5, w, 1.5); } };
const seam = (g, x, y, w, h) => { g.strokeStyle = 'rgba(30,30,26,.55)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.strokeRect(x + 2, y + 2, w, h); };

/* ---- tekstur lokomotif ---- */
const LocoSkin = {
  front() { const S = 380; return tex2(1042, 780, (g, w, h) => { // x -1.371..1.371, y 1.55..3.6
    const X = m => (m + 1.371) * S, Y = m => h - (m - 1.55) * S; g.fillStyle = COL.white; g.fillRect(0, 0, w, h); g.fillStyle = COL.roof; g.fillRect(0, 0, w, Y(3.5));
    for (const s of [-1, 1]) { const a = s < 0 ? -1.13 : .13; glass(g, X(a), Y(3.43), 1.0 * S, .56 * S, 34, '#1b1d1e', 9); g.strokeStyle = '#0c0d0e'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(a + (s < 0 ? .82 : .18)), Y(3.5)); g.lineTo(X(a + (s < 0 ? .5 : .5)), Y(3.1)); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(X(a + .38), Y(3.24)); g.lineTo(X(a + .62), Y(2.97)); g.stroke(); }
    seam(g, X(-.78), Y(2.66), 1.56 * S, .98 * S); seam(g, X(-1.3), Y(1.86), .46 * S, .2 * S); seam(g, X(.84), Y(1.86), .46 * S, .2 * S); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, Y(2.73), w, 4);
    for (const s of [-1, 1]) { g.fillStyle = '#3a3c3c'; g.fillRect(X(s * 1.2 - .08), Y(2.62), .16 * S, .05 * S); g.strokeStyle = '#8c8f8c'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(s * .62), Y(2.5)); g.lineTo(X(s * .62), Y(2.18)); g.stroke(); }
    kai(g, X(-.52), Y(2.05), .4 * S); grime(g, w, h, 60, 4, .16);
  }); },
  side(flip, no) { const S = 340; return tex2(1000, 697, (g, w, h) => { // jarak 0 (muka) .. 2.94 m ke belakang, y 1.55..3.6
    const X = m => flip ? w - m * S : m * S, bx = (m, W) => flip ? w - (m + W) * S : m * S, Y = m => h - (m - 1.55) * S; g.fillStyle = COL.white; g.fillRect(0, 0, w, h); g.fillStyle = COL.roof; g.fillRect(0, 0, w, Y(3.47));
    glass(g, bx(.68, 1.0), Y(3.36), 1.0 * S, .48 * S, 8, '#1b1d1e', 7); g.fillStyle = '#c9cdca'; g.fillRect(bx(1.16, .04), Y(3.36), .04 * S, .48 * S);
    g.fillStyle = '#111'; g.fillRect(bx(.72, 1.0), Y(2.8), 1.0 * S, .2 * S); txt(g, no, bx(.72, 1.0) + .5 * S, Y(2.695), 62, '#f4f4f0'); kai(g, bx(.5, 1.3) + .02 * S, Y(2.02), .47 * S); txt(g, 'DEPO INDUK BD', bx(.72, 1.0) + .5 * S, Y(1.88), 32, '#23262b', 'center', 600);
    seam(g, bx(2.16, .64), Y(3.4), .64 * S, 1.8 * S); glass(g, bx(2.33, .3), Y(3.22), .3 * S, .52 * S, 48, '#1b1d1e', 7); louver(g, bx(2.3, .36), Y(2.0), .36 * S, .26 * S, 11, .3); g.fillStyle = '#6a6e6c'; g.fillRect(bx(2.22, .05), Y(2.55), .05 * S, .12 * S); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(bx(2.06, .01), 0, 4, h); grime(g, w, h, 50, 8, .15);
  }); },
  hood() { const S = 270; return tex2(2538, 475, (g, w, h) => { // z -4.7..4.7, y 1.55..3.31
    const X = z => (z + 4.7) * S, Y = m => h - (m - 1.55) * S, mid = Y(2.42); g.fillStyle = COL.white; g.fillRect(0, 0, w, h); g.fillStyle = COL.orange; g.fillRect(0, mid, w, h - mid);
    // ujung belakang: biru tua dengan sapuan putih
    g.fillStyle = COL.navy; g.beginPath(); g.moveTo(X(4.7), mid); g.lineTo(X(3.2), mid); g.quadraticCurveTo(X(2.7), Y(2.2), X(1.7), Y(1.9)); g.quadraticCurveTo(X(2.3), Y(1.7), X(2.2), Y(1.55)); g.lineTo(X(4.7), h); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 15; g.beginPath(); g.moveTo(X(1.55), Y(1.88)); g.quadraticCurveTo(X(2.4), Y(2.22), X(3.3), Y(2.27)); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(X(1.7), Y(1.84)); g.quadraticCurveTo(X(2.5), Y(2.1), X(3.3), Y(2.14)); g.stroke();
    // radiator + kipas
    g.fillStyle = '#1a1c1b'; g.fillRect(X(-4.35), Y(3.18), 1.15 * S, .72 * S); g.strokeStyle = '#4b4e4b'; g.lineWidth = 2; for (let i = 0; i < 1.15 * S; i += 11) { g.beginPath(); g.moveTo(X(-4.35) + i, Y(3.18)); g.lineTo(X(-4.35) + i, Y(2.46)); g.stroke(); } for (let i = 0; i < .72 * S; i += 11) { g.beginPath(); g.moveTo(X(-4.35), Y(3.18) + i); g.lineTo(X(-3.2), Y(3.18) + i); g.stroke(); } g.fillStyle = '#8f9390'; g.beginPath(); g.arc(X(-3.78), Y(2.82), 34, 0, 7); g.fill(); g.fillStyle = '#4c504e'; g.beginPath(); g.arc(X(-3.78), Y(2.82), 13, 0, 7); g.fill(); seam(g, X(-4.35), Y(2.4), .56 * S, .78 * S); seam(g, X(-3.76), Y(2.4), .56 * S, .78 * S);
    // pintu berkisi
    for (const z of [-2.95, -2.12]) { seam(g, X(z), Y(3.2), .76 * S, 1.55 * S); louver(g, X(z) + 18, Y(3.12), .76 * S - 36, 1.35 * S, 12, .36); }
    // pintu mesin
    for (let i = 0; i < 6; i++) { const z = -1.25 + i * .56; seam(g, X(z), Y(3.2), .53 * S, 1.58 * S); for (const y of [3.05, 2.65, 2.25, 1.8]) { g.fillStyle = 'rgba(40,40,36,.7)'; g.fillRect(X(z + .44), Y(y), 9, 20); } if (i % 5 === 0) louver(g, X(z) + 14, Y(2.55), .53 * S - 28, .34 * S, 11, .32); }
    seam(g, X(2.14), Y(3.2), .62 * S, .7 * S); g.fillStyle = '#20302f'; g.fillRect(X(2.26), Y(3.05), .36 * S, .36 * S); louver(g, X(2.26), Y(3.05), .36 * S, .36 * S, 9, .4);
    for (const [z, W] of [[2.92, .28], [3.26, .56], [3.88, .56]]) { g.fillStyle = '#1b1d1d'; g.fillRect(X(z), Y(3.02), W * S, 1.12 * S); g.strokeStyle = 'rgba(120,125,120,.5)'; g.lineWidth = 2; for (let i = 6; i < W * S; i += 9) { g.beginPath(); g.moveTo(X(z) + i, Y(3.02)); g.lineTo(X(z) + i, Y(1.9)); g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 8, w, 8); grime(g, w, h, 170, 5, .2);
  }); },
};

/* ---- bentuk umum ---- */
function shape(G, pts, n) { // poligon cembung datar; pts [x,y,z,u,v], n arah luar
  const a = new V3(...pts[0]), b = new V3(...pts[1]), c = new V3(...pts[2]), q = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); const f = q.dot(n) < 0; if (f) q.negate(); const k = pts.map(p => { if (G.uv) G.uv.push(p[3] || 0, p[4] || 0); return G.v(p[0], p[1], p[2], q.x, q.y, q.z); }); for (let i = 1; i < k.length - 1; i++) f ? G.i.push(k[0], k[i + 1], k[i]) : G.i.push(k[0], k[i], k[i + 1]);
}
function cyl(G, x, y, z, r, len, ax, col, n = 14, r2 = r) { // silinder sumbu x/y/z
  const P = (a, t, R) => { const c = Math.cos(a) * R, s = Math.sin(a) * R; return ax === 'x' ? [x + t, y + c, z + s] : ax === 'y' ? [x + c, y + t, z + s] : [x + c, y + s, z + t]; }, N = a => { const c = Math.cos(a), s = Math.sin(a); return ax === 'x' ? [0, c, s] : ax === 'y' ? [c, 0, s] : [c, s, 0]; }, h = len / 2; const o = new V3();
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, k = [[a, -h, r], [b, -h, r], [b, h, r2], [a, h, r2]].map(([t, u, R]) => { G.color.push(...col); return G.v(...P(t, u, R), ...N(t)); }); const p = j => new V3(G.p[j * 3], G.p[j * 3 + 1], G.p[j * 3 + 2]); const nn = p(k[1]).sub(p(k[0])).cross(p(k[2]).sub(p(k[0]))); o.set(...N(a)); nn.dot(o) > 0 ? G.quad(...k) : G.quad(k[3], k[2], k[1], k[0]); }
  for (const e of [-1, 1]) { const nn = ax === 'x' ? [e, 0, 0] : ax === 'y' ? [0, e, 0] : [0, 0, e], c = G.v(...P(0, e * h, 0), ...nn); G.color.push(...col); const ring = []; for (let i = 0; i <= n; i++) { ring.push(G.v(...P(i / n * 6.2832, e * h, e < 0 ? r : r2), ...nn)); G.color.push(...col); } const s = (ax === 'x' || ax === 'z') ? e > 0 : e < 0; for (let i = 0; i < n; i++) s ? G.i.push(c, ring[i], ring[i + 1]) : G.i.push(c, ring[i + 1], ring[i]); }
}
function tube(G, pts, t, col) { for (let i = 0; i < pts.length - 1; i++) beamTo(G, pts[i], pts[i + 1], t, col); }
const hoseP = (x, y0, z, d) => [[x, y0, z], [x, y0 - .22, z - d * .14], [x * .92, y0 - .4, z - d * .12], [x * .8, y0 - .34, z - d * .02]];
const mesh = (G, m, sh = true) => { const o = new THREE.Mesh(G.build(), m); o.castShadow = o.receiveShadow = sh; return o; };

/* ---- bogie: rangka satu mesh, tiap gandar satu mesh berputar ---- */
let wheelCache = {};
function wheelset(r) { if (wheelCache[r]) return wheelCache[r]; const G = new Geo(['color', 3]); for (const s of [-1, 1]) { cyl(G, s * .585, 0, 0, r, .11, 'x', [.26, .24, .22], 26); cyl(G, s * .525, 0, 0, r + .03, .03, 'x', [.3, .28, .26], 26); cyl(G, s * .646, 0, 0, r * .84, .014, 'x', [.09, .08, .075], 22); cyl(G, s * .656, 0, 0, r * .34, .02, 'x', [.14, .13, .12], 14); for (let i = 0; i < 3; i++) { const a = i * 2.094; cyl(G, s * .655, Math.cos(a) * r * .58, Math.sin(a) * r * .58, r * .12, .008, 'x', [.02, .02, .02], 8); } } cyl(G, 0, 0, 0, .08, 1.15, 'x', IRON, 10); return wheelCache[r] = G.build(); }
function bogieX(axles, r, kind) {
  const g = new THREE.Group(), G = new Geo(['color', 3]), n = axles.length, a0 = axles[0], a1 = axles[n - 1], c = IRON, d = [.11, .10, .09], B = (x, y, z, w, h, l, q = c) => boxTo(G, x, y, z, w, h, l, 0, q);
  for (const s of [-1, 1]) {
    const x = s * .93; if (kind === 'loco') { // rangka las dengan lengan turun ke gandar
      B(x, .86, 0, .15, .2, a1 - a0 + 1.0); for (let i = 0; i < n; i++) { const z = axles[i]; B(x + s * .05, r, z, .24, .3, .36, d); cyl(G, x + s * .18, r, z, .13, .05, 'x', [.17, .16, .15], 14); for (const e of [-1, 1]) { cyl(G, x + s * .03, r + .27, z + e * .27, .085, .3, 'y', [.14, .13, .12], 10); B(x + s * .03, r + .08, z + e * .27, .18, .05, .2); } B(x + s * .13, r + .34, z - .02, .07, .1, .5, d); }
      for (let i = 0; i < n - 1; i++) { const z = (axles[i] + axles[i + 1]) / 2; B(x, .72, z, .2, .28, .34, d); cyl(G, x + s * .16, .8, z + .12, .1, .34, 'z', [.18, .17, .15], 12); B(x + s * .1, .4, z, .06, .3, .08); beamTo(G, [x + s * .1, .55, z - .5], [x + s * .1, .42, z + .5], .05, d); } for (const z of [a0 - .52, a1 + .52]) { tube(G, [[x + s * .1, .95, z], [x + s * .08, .5, z], [s * .62, .12, z + (z < 0 ? .1 : -.1)]], .045, [.2, .19, .17]); B(x, .78, z, .16, .3, .1); }
    } else { B(x, .62, 0, .13, .17, a1 - a0 + .75); B(x, .53, 0, .15, .2, .95); for (const z of axles) { B(x + s * .03, r, z, .2, .22, .3, d); cyl(G, x + s * .14, r, z, .095, .05, 'x', [.2, .19, .18], 12); for (const e of [-1, 1]) cyl(G, x, r + .17, z + e * .2, .07, .2, 'y', d, 8); } cyl(G, x, .82, -.02, .24, .22, 'y', [.05, .05, .05], 16); beamTo(G, [x + s * .12, .95, .35], [x + s * .12, .6, .62], .07, d); }
  }
  B(0, kind === 'loco' ? .72 : .66, 0, 1.75, .22, .5); for (const z of [a0 - .35, a1 + .35]) B(0, .62, z, 1.8, .12, .1); g.add(mesh(G, Mat.besi)); g.axles = axles.map(z => { const w = new THREE.Mesh(wheelset(r), Mat.wheelV || (Mat.wheelV = Pbr.bahan({ vertexColors: true, shininess: 45, specular: 0x555555 }, 'besi'))); w.castShadow = true; w.position.set(0, r, z); w.R = r; g.add(w); return w; }); return g;
}

/* ---- CC206 ---- */
const CC206 = {
  mats() { if (this.m) return this.m; const P = (t, kaca) => Pbr.bahan({ map: t, color: new THREE.Color(1.3, 1.3, 1.3), shininess: 34 }, 'cat', { kaca }); return this.m = { f: P(LocoSkin.front(), true), sR: P(LocoSkin.side(true, 'CC 206 13 18')), sL: P(LocoSkin.side(false, 'CC 206 13 18')), h: P(LocoSkin.hood()), lampOff: Pbr.bahan({ color: 0xf2f2ea, shininess: 90 }, 'cat'), lamp: new THREE.MeshBasicMaterial({ color: 0xfff3cf }), red: Pbr.bahan({ color: 0x7a1010, emissive: 0x200000 }, 'cat') }; },
  build() {
    const g = new THREE.Group(), m = this.mats(); g.L = 15.85; g.bz = 4.55; g.lamps = [];
    // badan tengah
    const H = new Geo(['uv', 2]), hw = 1.19, zz = 4.7; for (const s of [-1, 1]) { const q = [[-zz, 1.55], [zz, 1.55], [zz, 3.31], [-zz, 3.31]].map(([z, y]) => [s * hw, y, z, (z + zz) / (2 * zz), (y - 1.55) / 1.76]); shape(H, q, new V3(s, 0, 0)); } g.add(mesh(H, m.h));
    const G = new Geo(['color', 3]), B = (x, y, z, w, h, l, c) => boxTo(G, x, y, z, w, h, l, 0, c), rf = lin(COL.roof), rd = [.10, .11, .105];
    { const C = new Geo(['color', 3]); const pr = [[-hw, 3.31], [-.92, 3.55], [-.6, 3.63], [.6, 3.63], [.92, 3.55], [hw, 3.31]]; for (let i = 0; i < 5; i++) { const a = pr[i], b = pr[i + 1], n = new V3(-(b[1] - a[1]), b[0] - a[0], 0); shape(C, [[a[0], a[1], -zz], [a[0], a[1], zz], [b[0], b[1], zz], [b[0], b[1], -zz]], n); for (let k = 0; k < 4; k++) C.color.push(...rf); } g.add(mesh(C, Mat.besi)); }
    for (let z = -4.1; z < 4.6; z += 1.18) { B(0, 3.645, z, 1.5, .03, .06, rd); for (const s of [-1, 1]) beamTo(G, [s * .75, 3.6, z], [s * 1.2, 3.31, z], .04, rd); }
    B(0, 3.66, -3.75, 1.35, .07, 1.3, [.05, .05, .05]); for (const z of [-4.05, -3.45]) cyl(G, 0, 3.7, z, .28, .03, 'y', [.2, .21, .2], 18); B(0, 3.69, -.3, .5, .14, .95, rd); B(0, 3.77, -.3, .34, .05, .78, [.02, .02, .02]); B(.4, 3.66, 1.9, .6, .1, .8, rd); B(-.3, 3.68, 3.6, .9, .1, 1.1, rd);
    // sasis hitam, tangki, tangga, pagar
    B(0, 1.38, 0, 2.62, .34, 14.6, K_); B(0, 1.2, 0, 1.9, .2, 14.4, IRON); B(0, .74, .1, 2.35, .74, 3.05, [.085, .075, .065]); for (const s of [-1, 1]) { B(s * 1.19, .78, .1, .04, .52, 2.7, [.13, .11, .09]); B(s * 1.0, 1.1, 2.0, .42, .3, .7, IRON); B(s * 1.0, 1.1, -2.0, .42, .3, .7, IRON); cyl(G, s * 1.02, 1.02, 0, .13, 2.6, 'z', [.12, .11, .1], 12); beamTo(G, [s * 1.3, 1.27, -7], [s * 1.3, 1.27, 7], .05, [.2, .19, .18]); }
    const hr = [.84, .85, .82]; for (const s of [-1, 1]) for (const e of [-1, 1]) for (const z of [4.5, 3.75]) { const a = e * z, b = e * (z - .62); tube(G, [[s * 1.33, 1.5, a], [s * 1.33, 2.5, a], [s * 1.33, 2.56, a - e * .07], [s * 1.33, 2.56, b + e * .07], [s * 1.33, 2.5, b], [s * 1.33, 1.5, b]], .042, hr); }
    for (const s of [-1, 1]) for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) B(s * 1.2, .5 + i * .32, e * 4.05, .3, .04, .52, [.18, .17, .16]); for (const z of [3.78, 4.32]) beamTo(G, [s * 1.33, .42, e * z], [s * 1.33, 1.5, e * z], .05, K_); }
    g.add(mesh(G, Mat.besi)); g.cab = new THREE.Group(); g.add(g.cab);
    const end = this.end(m), rear = this.end(m, true); rear.rotation.y = Math.PI; g.cab.add(end); g.add(rear); g.lamps = end.lamps; g.rearLamps = rear.lamps;
    for (const z of [-4.55, 4.55]) { const b = bogieX([-1.78, 0, 1.78], .485, 'loco'); b.position.z = z; g.add(b); } g.axles = g.children.flatMap(c => c.axles || []);
    g.eye = [.58, 3.13, -5.86]; g.lampZ = -7.7; TrainKit.cabIn(g); return g;
  },
  end(m, rear) { // satu ujung: kabin, muka, balok merah, alat perangkai
    const g = new THREE.Group(), F = new Geo(['uv', 2]), hw = 1.371, bk = -4.7, uF = (x, y) => [(x + hw) / (2 * hw), (y - 1.55) / 2.05], P = [[1.55, hw, -7.5], [2.2, hw, -7.55], [2.72, hw, -7.5], [2.84, hw * .985, -7.4], [3.47, 1.15, -7.02]];
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; shape(F, [[-a[1], a[0], a[2], ...uF(-a[1], a[0])], [a[1], a[0], a[2], ...uF(a[1], a[0])], [b[1], b[0], b[2], ...uF(b[1], b[0])], [-b[1], b[0], b[2], ...uF(-b[1], b[0])]].map(q => [q[0], q[1], q[2], 1 - q[3], q[4]]), new V3(0, .2, -1)); } g.add(mesh(F, m.f));
    for (const s of [-1, 1]) { const S = new Geo(['uv', 2]); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], uv = (z, y) => { const d = (z + 7.55) / 2.94; return [s > 0 ? 1 - d : d, (y - 1.55) / 2.05]; }; shape(S, [[s * a[1], a[0], a[2], ...uv(a[2], a[0])], [s * a[1], a[0], bk, ...uv(bk, a[0])], [s * b[1], b[0], bk, ...uv(bk, b[0])], [s * b[1], b[0], b[2], ...uv(b[2], b[0])]], new V3(s, .1, 0)); } g.add(mesh(S, s > 0 ? m.sR : m.sL)); }
    const G = new Geo(['color', 3]), B = (x, y, z, w, h, l, c) => boxTo(G, x, y, z, w, h, l, 0, c), rf = lin(COL.roof);
    const R = [[-1.15, 3.47, -7.02], [-.85, 3.66, -6.72], [.85, 3.66, -6.72], [1.15, 3.47, -7.02]]; const col = (n, c = rf) => { for (let i = 0; i < n; i++) G.color.push(...c); };
    shape(G, R, new V3(0, 1, -1)); col(4); shape(G, [[-.85, 3.66, -6.72], [.85, 3.66, -6.72], [.85, 3.66, bk], [-.85, 3.66, bk]], new V3(0, 1, 0)); col(4); for (const s of [-1, 1]) { shape(G, [[s * 1.15, 3.47, -7.02], [s * .85, 3.66, -6.72], [s * .85, 3.66, bk], [s * 1.15, 3.47, bk]], new V3(s, 1, 0)); col(4); }
    shape(G, [[-hw, 1.55, bk], [hw, 1.55, bk], [hw, 2.8, bk], [1.15, 3.47, bk], [.85, 3.66, bk], [-.85, 3.66, bk], [-1.15, 3.47, bk], [-hw, 2.8, bk]], new V3(0, 0, 1)); col(8, W_);
    // kotak lampu atas
    B(0, 3.66, -6.88, .78, .25, .34, [.13, .14, .135]); cyl(G, -.3, 3.76, -5.6, .055, .5, 'z', [.45, .4, .25], 10, .09); cyl(G, -.1, 3.76, -5.55, .05, .42, 'z', [.45, .4, .25], 10, .08); B(-.2, 3.7, -5.4, .4, .08, .12, rf); B(.55, 3.72, -5.6, .3, .12, .5, rf); cyl(G, .15, 3.86, -5.1, .012, .45, 'y', K_, 5);
    // pita hitam lampu + balok merah
    B(0, 1.45, -7.5, 2.7, .2, .2, K_); { const Q = [[-1.33, 1.36], [1.33, 1.36], [1.33, .78], [1.05, .62], [1.0, .24], [-1.0, .24], [-1.05, .62], [-1.33, .78]]; shape(G, Q.map(q => [q[0], q[1], -7.58 + (q[1] < .5 ? -.12 : 0)]), new V3(0, 0, -1)); col(8, RED); shape(G, Q.map(q => [q[0], q[1], -7.38]), new V3(0, 0, 1)); col(8, K_); for (const s of [-1, 1]) { B(s * 1.33, 1.07, -7.3, .05, .58, .56, RED); } }
    B(0, .84, -7.62, .52, .5, .1, [.3, .04, .045]); B(0, .8, -7.72, .3, .3, .3, IRON); B(-.07, .8, -7.88, .17, .34, .16, [.1, .09, .085]); B(.13, .8, -7.84, .1, .3, .1, IRON); for (const x of [-.72, -.55, -.38, .38, .55, .72]) { tube(G, hoseP(x, 1.02, -7.62, 1), .05, [.03, .03, .03]); cyl(G, x, 1.05, -7.62, .045, .06, 'z', x < 0 ? [.45, .3, .05] : [.35, .35, .33], 8); } for (const x of [-.95, .95]) tube(G, [[x, 1.1, -7.62], [x * .98, .75, -7.68], [x * .8, .5, -7.66]], .06, [.12, .1, .09]); beamTo(G, [-1.2, 1.18, -7.66], [1.2, 1.18, -7.66], .035, RED);
    const mk = [[.5, .06, .05], [.7, .72, .68], [.05, .4, .2], [.5, .06, .05], [.05, .4, .2], [.7, .72, .68], [.5, .06, .05]]; mk.forEach((c, i) => cyl(G, (i - 3) * .155, 1.46, -7.605, .05, .03, 'z', c, 12));
    for (const s of [-1, 1]) { tube(G, [[s * 1.42, 1.65, -4.86], [s * 1.42, 2.9, -4.86]], .035, [.7, .71, .69]); B(s * 1.5, 3.1, -6.62, .05, .3, .2, K_); }
    g.add(mesh(G, Mat.besi)); g.lamps = []; const L = (x, y, z, r, mt) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), mt); q.scale.z = .35; q.position.set(x, y, z); g.add(q); return q; }; for (const x of [-.17, .17]) g.lamps.push(L(x, 3.67, -7.05, .095, rear ? m.lampOff : m.lamp)); for (const s of [-1, 1]) { L(s * .62, 3.62, -7.0, .135, m.lampOff); L(s * 1.0, 1.46, -7.6, .105, rear ? m.red : m.lamp); } return g;
  },
};

/* ---- kereta penumpang ---- */
const CoachSkin = {
  // liv: 'oranye' = rangkaian Parahyangan reguler, 'magenta' = New Generation
  side(kind, liv, W = 4096) { const S = W / 20.2, H = Math.round(2.35 * S); return tex2(W, H, (g, w, h) => { // sisi kanan: z naik ke kanan gambar; y .85..3.2
    const X = m => m * S, Y = m => h - (m - .85) * S, k = S / 200, D = liv === 'magenta' ? '#d6226c' : COL.door, D2 = liv === 'magenta' ? '#8f1247' : '#e0591a', st = liv === 'magenta' ? '#e0427f' : '#ff7a22', R = rngOf(kind.charCodeAt(0) + 3);
    const q = g.createLinearGradient(0, 0, 0, h); [[0, '#d9dddd'], [.18, '#b9c0c0'], [.42, '#a8afae'], [.62, '#c3c9c8'], [.8, '#8f9894'], [1, '#757d78']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = R() * w, W2 = (20 + R() * 160) * k; g.fillStyle = R() < .5 ? `rgba(255,255,255,${R() * .05})` : `rgba(45,60,60,${R() * .035})`; g.fillRect(x, 0, W2, h); } // pantulan baja nirkarat
    g.fillStyle = 'rgba(50,58,58,.45)'; for (const y of [3.06, 1.98, 1.08]) g.fillRect(0, Y(y), w, 2 * k); for (let x = 1.6; x < 19; x += .16) { g.fillStyle = 'rgba(40,48,48,.35)'; g.fillRect(X(x), Y(1.05), 3 * k, 3 * k); }
    const door = x => { g.fillStyle = '#7d8684'; g.fillRect(X(x - .1), Y(3.0), X(.98), Y(1.0) - Y(3.0)); g.fillStyle = D; g.fillRect(X(x), Y(2.92), X(.78), Y(1.08) - Y(2.92)); if (liv === 'magenta') { g.fillStyle = D2; g.beginPath(); g.moveTo(X(x), Y(1.5)); g.lineTo(X(x + .78), Y(1.95)); g.lineTo(X(x + .78), Y(1.08)); g.lineTo(X(x), Y(1.08)); g.fill(); } glass(g, X(x + .2), Y(2.74), X(.38), Y(1.98) - Y(2.74), 26 * k, '#20262a', 4 * k); g.fillStyle = '#e9ecea'; for (const e of [x - .17, x + .88]) g.fillRect(X(e), Y(2.3), 9 * k, Y(1.35) - Y(2.3)); };
    const sw = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(a), Y(1.84)); g.lineTo(X(b), Y(1.84)); g.quadraticCurveTo(X(b + .5), Y(1.82), X(b + .75), Y(1.62)); g.lineTo(X(a + .9), Y(1.62)); g.quadraticCurveTo(X(a + .4), Y(1.63), X(a), Y(1.84)); g.fill(); };
    const eks = kind === 'E', ek = kind === 'K'; if (liv === 'magenta') { g.fillStyle = st; g.fillRect(X(1.5), Y(2.86), X(17.2), 12 * k); g.fillRect(X(1.5), Y(1.92), X(17.2), 38 * k); } else { sw(1.6, 3.6, '#5d7480'); sw(4.4, 15.6, st); sw(16.2, 17.8, '#5d7480'); }
    if (eks || ek) { const n = eks ? 12 : 14, a = 1.95, b = 17.6, p = (b - a) / n; g.fillStyle = '#0c0f11'; g.fillRect(X(a - .1), Y(2.82), X(b - a + .95), Y(2.0) - Y(2.82)); for (let i = 0; i < n; i++) { const x = X(a + i * p + .05); glass(g, x, Y(2.76), X(p - .1), Y(2.06) - Y(2.76), 5 * k, '#07090a', 1); g.fillStyle = 'rgba(205,205,190,.32)'; g.fillRect(x + 3 * k, Y(2.76), X(p - .1) - 6 * k, (6 + R() * 50) * k); } kai(g, X(b + .12), Y(2.4), 46 * k, '#fff'); txt(g, eks ? 'Eksekutif' : 'Ekonomi', X(b + .42), Y(2.24), 30 * k, '#fff', 'center', 500); g.fillStyle = 'rgba(255,255,255,.95)'; }
    if (kind === 'M') { for (const [x, W2] of [[3.6, .8], [4.8, 1.9], [6.95, .95], [13.6, .8]]) { glass(g, X(x), Y(2.72), X(W2), Y(2.14) - Y(2.72), 8 * k, '#23282a', 5 * k); } g.fillStyle = st; g.beginPath(); g.arc(X(15.4), Y(2.45), 38 * k, 0, 7); g.fill(); txt(g, 'M', X(15.4), Y(2.44), 52 * k, '#fff'); txt(g, 'KERETA MAKAN', X(10.6), Y(2.45), 48 * k, '#4b5557', 'center', 600); }
    if (kind === 'P') { for (const [x, W2] of [[6.6, 1.2], [8.1, 1.2], [11.2, 1.5], [13, 1.5]]) { seam(g, X(x), Y(2.88), X(W2), Y(1.98) - Y(2.88)); louver(g, X(x + .08), Y(2.8), X(W2 - .16), Y(2.06) - Y(2.8), 13 * k, .5); } glass(g, X(16.2), Y(2.72), X(.6), Y(2.2) - Y(2.72), 6 * k, '#23282a', 5 * k); g.fillStyle = st; g.beginPath(); g.arc(X(4.9), Y(2.45), 38 * k, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); [[-.03, .15], [.06, .15], [.02, .03], [.09, .03], [-.05, -.16], [-.01, -.02], [-.08, -.02]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(4.9 + a), Y(2.45 + b))); g.fill(); }
    door(.62); door(18.8); const no = { E: 'K1 0 18 24', K: 'K3 0 18 31', M: 'M1 0 18 05', P: 'P 0 18 03' }[kind]; g.fillStyle = '#15181a'; g.fillRect(X(12.2), Y(1.42), X(1.15), X(.17)); txt(g, no, X(12.77), Y(1.33), 32 * k, '#f3f3ee'); g.fillStyle = '#10151b'; g.fillRect(X(9.2), Y(3.02), X(1.5), X(.17)); txt(g, 'PARAHYANGAN', X(9.95), Y(2.93), 30 * k, '#ffb23d', 'center', 600); grime(g, w, h, 70, kind.charCodeAt(0), .07);
  }); },
};
const COACHP = [[-1.36, .85], [-1.485, 1.1], [-1.495, 2.1], [-1.46, 2.86], [-1.36, 3.2], [-1.05, 3.45], [-.55, 3.56], [0, 3.58], [.55, 3.56], [1.05, 3.45], [1.36, 3.2], [1.46, 2.86], [1.495, 2.1], [1.485, 1.1], [1.36, .85]];
function coachX(kind, liv = 'oranye') {
  const M = TrainKit.mats(), key = kind + liv, side = M[key] || (M[key] = Pbr.bahan({ map: CoachSkin.side(kind, liv, matchMedia('(pointer:coarse)').matches || liv !== 'oranye' ? 2048 : 4096), color: new THREE.Color(1.22, 1.22, 1.22), shininess: 70, specular: 0x6a7070 }, 'cat', { kaca: true })); const g = new THREE.Group(); g.add(carBody(20.2, side, M.roof, M.end, COACHP, 4));
  const G = new Geo(['color', 3]), B = (x, y, z, w, h, l, c) => boxTo(G, x, y, z, w, h, l, 0, c), s1 = [.52, .55, .55], dk = [.055, .055, .055];
  // atap: dua unit AC dengan kipas, pipa, sekat
  for (const z of kind === 'P' ? [6] : [-5.4, 5.4]) { B(0, 3.66, z, 1.95, .24, 3.5, s1); B(0, 3.79, z, 1.6, .035, 3.2, [.42, .45, .45]); for (const x of [-.45, .45]) for (const e of [-.95, 0, .95]) { cyl(G, x, 3.815, z + e, .3, .02, 'y', dk, 16); cyl(G, x, 3.82, z + e, .08, .02, 'y', s1, 8); } for (const s of [-1, 1]) for (let i = 0; i < 8; i++) B(s * .985, 3.65, z - 1.5 + i * .43, .02, .14, .3, dk); }
  if (kind === 'P') { B(0, 3.66, -3, 1.6, .2, 5.2, [.4, .43, .43]); for (let i = 0; i < 4; i++) cyl(G, 0, 3.78, -5 + i * 1.3, .5, .03, 'y', dk, 18); cyl(G, .6, 3.78, 1, .11, .36, 'y', [.12, .11, .1], 10); }
  for (const s of [-1, 1]) { tube(G, [[s * .98, 3.56, -9.6], [s * .98, 3.56, 9.6]], .04, [.4, .42, .42]); for (let z = -8.6; z < 9; z += 2.15) B(s * .72, 3.55, z, .7, .025, .05, [.42, .44, .44]); }
  // kolong
  B(0, .82, 0, 2.3, .18, 20, dk); for (const [x, z, w, l] of [[-.72, -2.4, .8, 1.8], [.75, -1.2, .7, 2.6], [-.7, 1.4, .85, 2.4], [.72, 2.6, .8, 1.6]]) B(x, .57, z, w, .42, l, [.13, .13, .125]); cyl(G, 0, .55, 0, .17, 2.2, 'z', [.1, .1, .1], 12); for (const s of [-1, 1]) for (const e of [-1, 1]) { B(s * 1.25, .55, e * 9.0, .4, .04, .72, [.25, .25, .24]); B(s * 1.28, .75, e * 9.0, .04, .4, .7, dk); }
  // ujung: karet penghubung, pintu, perangkai, selang
  for (const e of [-1, 1]) { const z = e * 10.1; for (let i = 0; i < 3; i++) { const o = z + e * (.06 + i * .11); B(-.62, 2.1, o, .12, 2.15, .06, dk); B(.62, 2.1, o, .12, 2.15, .06, dk); B(0, 3.14, o, 1.36, .12, .06, dk); } B(0, 1.0, z + e * .16, 1.3, .1, .34, dk); B(0, 2.05, z + e * .01, 1.1, 2.1, .03, [.33, .35, .35]); B(0, .78, z + e * .22, .22, .24, .44, IRON); for (const x of [-.5, .5]) tube(G, [[x, .85, z], [x, .42, z + e * .2], [x, .4, z + e * .36]], .055, dk); }
  g.add(mesh(G, Mat.besi)); for (const z of [-7, 7]) { const b = bogieX([-1.1, 1.1], .39, 'coach'); b.position.z = z; g.add(b); } g.axles = g.children.flatMap(c => c.axles || []); g.L = 20.92; g.bz = 7; if (kind !== 'P') addDoors(g, 9.09, liv === 'magenta' ? '#d6226c' : COL.door); return g;
}
