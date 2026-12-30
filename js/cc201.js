/* CC201 (GE U18C) dan kereta ekonomi lokal Bandung Raya.
   Ukuran lok: panjang 14.134 m, lebar 2.642 m, tinggi 3.636 m, susunan roda Co'Co', satu kabin.
   Bentuk, warna, dan letak pintu mengikuti foto CC 201 92 12, 78 04, 77 18, dan 92 10 BD di Wikimedia Commons. */
'use strict';
const C201 = { white: '#e9ebe8', red: '#dc3b1e', green: '#667f77', dark: '#1a1c1d', navy: '#23367c', end: '#c4122b' };
/* bidang samping bertekstur. draw(P) menggambar dengan koordinat meter: z dari muka (-) ke belakang (+).
   side = 1 kanan, -1 kiri; di sisi kanan gambar dibalik supaya tulisan terbaca benar. */
function sidePaint(side, z0, z1, y0, y1, S, draw) {
  const L = z1 - z0; return tex2(Math.round(L * S), Math.round((y1 - y0) * S), (g, w, h) => {
    const X = z => side > 0 ? (z1 - z) * S : (z - z0) * S, Y = y => (y1 - y) * S, P = { g, S, X, Y, w, h, side, x: (z, W) => Math.min(X(z), X(z + W)), rect(z, y, W, H, c) { g.fillStyle = c; g.fillRect(P.x(z, W), Y(y + H), W * S, H * S); }, poly(pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(([z, y], i) => g[i ? 'lineTo' : 'moveTo'](X(z), Y(y))); g.fill(); }, glass(z, y, W, H, r = 8, f = 5, c) { glass(g, P.x(z, W), Y(y + H), W * S, H * S, r, c || '#17191a', f); }, louv(z, y, W, H, st = 11, a = .4) { louver(g, P.x(z, W), Y(y + H), W * S, H * S, st, a); }, vent(z, y, W, H, c = '#2b2d2c') { P.rect(z, y, W, H, c); g.strokeStyle = 'rgba(190,195,190,.5)'; g.lineWidth = Math.max(1.5, S * .008); for (let i = S * .02; i < W * S; i += S * .035) { g.beginPath(); g.moveTo(P.x(z, W) + i, Y(y + H)); g.lineTo(P.x(z, W) + i, Y(y)); g.stroke(); } }, seam(z, y, W, H) { seam(g, P.x(z, W), Y(y + H), W * S, H * S); }, kai(z, y, H, W, c) { kai(g, P.x(z, W), Y(y), H * S, c); }, txt(s, z, y, H, c, a, wt) { txt(g, s, X(z), Y(y), H * S, c, a || 'center', wt); } }; draw(P);
  });
}
function sideMesh(side, x, z0, z1, y0, y1, mat, pts) { // pts [z,y] opsional: poligon tidak persegi; x boleh fungsi tinggi
  const G = new Geo(['uv', 2]), L = z1 - z0, fx = typeof x === 'function' ? x : () => x, P = pts || [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]; shape(G, P.map(([z, y]) => [side * fx(y), y, z, side > 0 ? (z1 - z) / L : (z - z0) / L, (y - y0) / (y1 - y0)]), new V3(side, .05, 0)); return mesh(G, mat);
}
const phong = (t, sh = 34, kaca = true) => Pbr.bahan({ map: t, color: new THREE.Color(1.28, 1.28, 1.28), shininess: sh, specular: 0x33342f }, 'cat', { kaca });

const CC201 = {
  no: 'CC 201 92 10', H0: -2.42, H1: 5.98,
  mats() {
    if (this.m) return this.m; const { H0, H1, no } = this, C = C201, m = this.m = {};
    for (const s of [1, -1]) {
      m['h' + s] = phong(sidePaint(s, H0, H1, 1.55, 3.3, 250, P => { // kap mesin panjang
        const { g, w, h, S } = P, mid = 2.42; P.rect(H0, 1.55, H1 - H0, 1.8, C.white); P.rect(H0, 1.55, H1 - H0, mid - 1.55, C.red);
        P.poly([[H1, 1.55], [H1, 2.3], [5.2, 2.16], [4.1, 1.88], [3.3, 1.55]], C.navy); P.poly([[H1, 2.3], [H1, 2.5], [5.1, 2.26], [4.0, 1.98], [3.2, 1.72], [3.8, 1.78], [5.0, 2.08]], '#f4f4f0');
        for (const [z, W, y, H] of [[-2.2, .66, 1.62, 1.55], [-.32, .52, 1.62, 1.55]]) { P.seam(z, y, W, H); P.louv(z + .08, y + .08, W - .16, H - .3, 13, .38); }
        P.seam(-1.48, 2.32, 1.08, .86); P.vent(-1.08, 2.5, .42, .58, '#4a3c33'); P.seam(-1.48, 1.62, .4, .68); P.louv(-1.42, 1.72, .26, .3, 12, .34); P.seam(-1.02, 1.62, .62, .68); P.louv(-.94, 1.72, .46, .36, 12, .34);
        for (let i = 0; i < 7; i++) { const z = .26 + i * .5; P.seam(z, 1.62, .47, 1.55); for (const y of [2.95, 2.4, 1.85]) P.rect(z + .38, y, .035, .07, 'rgba(45,45,40,.75)'); }
        for (let i = 0; i < 4; i++) { const y = 1.85 + i * .38; g.strokeStyle = 'rgba(90,90,85,.9)'; g.lineWidth = S * .022; g.strokeRect(P.x(2.78, .22), P.Y(y), .22 * S, .09 * S); }
        P.seam(3.8, 2.28, .62, .82); P.vent(3.94, 2.5, .3, .42, '#6b5a48'); P.seam(4.46, 1.62, .5, 1.55); P.vent(4.62, 1.75, .28, .42, '#3b2c28'); P.vent(5.02, 1.72, .86, .62, '#33302f'); P.seam(5.0, 2.4, .9, .75);
        P.kai(1.18, 2.36, .56, 1.45, C.navy); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, h - 7, w, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, P.Y(3.24), w, S * .025); grime(g, w, h, 190, 12 + s, .24);
      }), 34, false);
      m['c' + s] = phong(sidePaint(s, -4.56, -2.4, 1.55, 3.5, 330, P => { // kabin
        const { g, w, h, S } = P; P.rect(-4.6, 1.55, 2.3, 2, C.white); P.glass(-3.98, 2.5, .3, .62, 6); P.glass(-3.6, 2.5, .62, .62, 6); P.glass(-2.9, 2.5, .27, .62, 6); P.rect(-3.62, 2.44, .66, .05, '#c9cdca'); P.rect(-3.3, 2.5, .025, .62, '#d5d8d6');
        P.rect(-3.92, 1.98, 1.22, .24, '#101112'); g.strokeStyle = '#d9d9d2'; g.lineWidth = 3; g.strokeRect(P.x(-3.9, 1.18), P.Y(2.2), 1.18 * S, .2 * S); P.txt(no, -3.31, 2.095, .2, '#f4f4f0'); P.txt('DEPO INDUK BD', -3.31, 1.86, .1, '#22252a', 'center', 600); P.rect(-4.54, 1.55, .02, 1.95, 'rgba(0,0,0,.28)'); P.rect(-2.44, 1.55, .02, 1.95, 'rgba(0,0,0,.3)'); P.txt('1A', -4.44, 1.64, .07, '#3a3d3d', 'center', 600); grime(g, w, h, 55, 31 + s, .17);
      }));
    }
    const face = (w0, w1, y0, y1, S, d) => phong(tex2((w1 - w0) * S | 0, (y1 - y0) * S | 0, (g, w, h) => { g.fillStyle = C.white; g.fillRect(0, 0, w, h); d(g, x => (x - w0) * S, y => (y1 - y) * S, S); grime(g, w, h, 40, w, .16); }));
    m.f = face(-1.29, 1.29, 1.55, 3.64, 360, (g, X, Y, S) => { // muka kabin: dua kaca tengah, pintu di kedua sisi
      for (const s of [-1, 1]) { const a = s < 0 ? -.73 : .07; glass(g, X(a), Y(3.27), .66 * S, .42 * S, 22, '#1b1d1e', 9); seam(g, X(s < 0 ? -1.22 : .82), Y(3.3), .4 * S, 1.72 * S); glass(g, X(s < 0 ? -1.17 : .87), Y(2.96), .3 * S, .72 * S, 34, '#1b1d1e', 8); g.fillStyle = '#5a5d5c'; g.fillRect(X(s < 0 ? -.88 : .84), Y(2.05), .05 * S, .13 * S); g.strokeStyle = '#0d0e0f'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(a + .5), Y(3.3)); g.lineTo(X(a + .26), Y(2.98)); g.stroke(); }
    });
    m.n = face(-.78, .78, 1.55, 2.78, 420, (g, X, Y, S) => { kai(g, X(-.52), Y(2.02), .4 * S, C.navy); g.strokeStyle = 'rgba(70,70,66,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(-.3), Y(1.6)); g.lineTo(X(-.24), Y(1.75)); g.lineTo(X(.24), Y(1.75)); g.lineTo(X(.3), Y(1.6)); g.closePath(); g.stroke(); });
    m.r = face(-1.13, 1.13, 1.55, 3.62, 340, (g, X, Y, S) => { seam(g, X(-.36), Y(3.18), .74 * S, 1.42 * S); kai(g, X(-.56), Y(2.52), .4 * S, C.navy); g.strokeStyle = '#cfd2cf'; g.lineWidth = 9; for (const x of [-.52, .5]) { g.beginPath(); g.moveTo(X(x), Y(3.0)); g.lineTo(X(x), Y(2.3)); g.stroke(); } });
    m.lampOff = Pbr.bahan({ color: 0xf2f2ea, shininess: 90 }, 'cat'); m.lamp = new THREE.MeshBasicMaterial({ color: 0xfff3cf }); m.red = Pbr.bahan({ color: 0x7a1010, emissive: 0x200000 }, 'cat'); return m;
  },
  build() {
    const g = new THREE.Group(), m = this.mats(), { H0, H1 } = this, GRN = lin(C201.green), GR2 = GRN.map(v => v * .8), WH = lin(C201.white), RD = lin(C201.end), DK = [.075, .073, .068], IR = [.12, .108, .095]; g.L = 14.13; g.bz = 3.84; g.lamps = []; g.eye = [.6, 2.97, -3.06]; g.lampZ = -6.9;
    const G = new Geo(['color', 3]), B = (x, y, z, w, h, l, c, r) => r ? rbox(G, x, y, z, w, h, l, r, c, 0, 2) : boxTo(G, x, y, z, w, h, l, 0, c), col = (n, c) => { for (let i = 0; i < n; i++) G.color.push(...c); };
    const hw = 1.13, cw = 1.29;
    for (const s of [1, -1]) { g.add(sideMesh(s, hw, H0, H1, 1.55, 3.3, m['h' + s])); }
    // atap kap: sudut miring hijau, kipas radiator, knalpot
    const pr = [[-hw, 3.3], [-.86, 3.53], [-.5, 3.58], [.5, 3.58], [.86, 3.53], [hw, 3.3]]; for (let i = 0; i < 5; i++) { const a = pr[i], b = pr[i + 1]; shape(G, [[a[0], a[1], H0], [a[0], a[1], H1], [b[0], b[1], H1], [b[0], b[1], H0]], new V3(-(b[1] - a[1]), b[0] - a[0], 0)); col(4, GRN); }
    for (let z = H0 + .5; z < H1; z += .92) { B(0, 3.585, z, 1.0, .02, .05, GR2); for (const s of [-1, 1]) beamTo(G, [s * .84, 3.545, z], [s * 1.14, 3.3, z], .035, GR2); }
    B(0, 3.63, 4.9, 1.5, .1, 1.5, GR2); for (const z of [4.55, 5.25]) cyl(G, 0, 3.69, z, .33, .03, 'y', [.06, .06, .06], 18); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) B(s * .98, 3.46, 4.2 + i * .18, .2, .02, .05, DK); B(0, 3.63, 1.7, .5, .14, .9, DK); B(0, 3.71, 1.7, .32, .04, .72, [.015, .015, .015]); B(.35, 3.62, -.6, .55, .1, .8, GR2); B(-.25, 3.62, -1.7, .7, .08, .6, GR2);
    { const R = new Geo(['uv', 2]), fy = y => (y - 1.55) / 2.07; shape(R, [[-hw, 1.55], [hw, 1.55], [hw, 3.3], [.86, 3.53], [.5, 3.58], [-.5, 3.58], [-.86, 3.53], [-hw, 3.3]].map(([x, y]) => [x, y, H1, (x + hw) / (2 * hw), fy(y)]), new V3(0, 0, 1)); g.add(mesh(R, m.r)); }
    // hidung pendek
    { const z0 = -5.86, z1 = -4.5, nw = .78, yt = 2.74, N = new Geo(['color', 3]); for (const s of [-1, 1]) { shape(N, [[s * nw, 1.55, z0 + .1], [s * nw, 1.55, z1], [s * nw, yt - .1, z1], [s * nw, yt - .1, z0 + .1]], new V3(s, 0, 0)); shape(N, [[s * nw, yt - .1, z0 + .1], [s * nw, yt - .1, z1], [s * (nw - .1), yt, z1], [s * (nw - .1), yt, z0 + .14]], new V3(s, 1, 0)); shape(N, [[s * nw, 1.55, z0 + .1], [s * nw, yt - .1, z0 + .1], [s * (nw - .1), yt - .1, z0], [s * (nw - .1), 1.55, z0]], new V3(s, 0, -1)); } shape(N, [[-(nw - .1), yt, z0 + .14], [nw - .1, yt, z0 + .14], [nw - .1, yt, z1], [-(nw - .1), yt, z1]], new V3(0, 1, 0)); shape(N, [[-(nw - .1), yt - .1, z0], [nw - .1, yt - .1, z0], [nw - .1, yt, z0 + .14], [-(nw - .1), yt, z0 + .14]], new V3(0, .4, -1)); for (let i = 0; i < N.c; i++) N.color.push(...WH); g.add(mesh(N, Mat.besi)); const F = new Geo(['uv', 2]); shape(F, [[-.68, 1.55], [.68, 1.55], [.68, 2.64], [-.68, 2.64]].map(([x, y]) => [x, y, z0 - .002, 1 - (x + .78) / 1.56, (y - 1.55) / 1.23]), new V3(0, 0, -1)); g.add(mesh(F, m.n)); }
    // geladak, balok, sasis, tangki
    B(0, 1.46, 0, 2.64, .17, 13.5, GRN); B(0, 1.25, 0, 1.7, .3, 13.3, DK); for (const s of [-1, 1]) { B(s * 1.0, .74, .05, .62, .62, 2.3, [.33, .36, .37]); B(s * 1.33, .74, .05, .02, .5, 2.1, [.38, .41, .42]); for (let i = 0; i < 7; i++) B(s * 1.335, .74, -1.02 + i * .05, .03, .5, .02, [.16, .17, .17]); cyl(G, s * 1.05, 1.14, .1, .1, 2.5, 'z', DK, 10); beamTo(G, [s * 1.28, 1.33, -6.4], [s * 1.28, 1.33, 6.4], .04, GR2); for (const z of [-3.3, 2.9]) { cyl(G, s * 1.18, 1.0, z, .13, .36, 'z', [.3, .29, .26], 12); tube(G, [[s * 1.18, 1.0, z - .18], [s * 1.2, 1.12, z - .45], [s * 1.2, 1.12, z - .9]], .035, [.3, .29, .26]); } }
    cyl(G, -1.05, 1.18, -5.0, .13, .2, 'y', [.45, .4, .25], 12, .08); // genta
    for (const e of [-1, 1]) {
      const z = e * 6.75, Q = [[-1.31, 1.4], [1.31, 1.4], [1.31, .72], [1.05, .58], [-1.05, .58], [-1.31, .72]]; shape(G, Q.map(q => [q[0], q[1], z + e * .02]), new V3(0, 0, e)); col(6, RD); shape(G, Q.map(q => [q[0], q[1], z - e * .14]), new V3(0, 0, -e)); col(6, DK); for (const s of [-1, 1]) B(s * 1.31, 1.06, z - e * .24, .04, .68, .5, RD);
      shape(G, [[-.86, .62, z + e * .03], [.86, .62, z + e * .03], [.98, .2, z + e * .2], [0, .16, z + e * .46], [-.98, .2, z + e * .2]], new V3(0, .3, e)); col(5, RD); shape(G, [[-.86, .62, z + e * .02], [.86, .62, z + e * .02], [.98, .2, z + e * .18], [0, .16, z + e * .44], [-.98, .2, z + e * .18]], new V3(0, -.3, -e)); col(5, RD.map(v => v * .5));
      B(0, .84, z + e * .12, .5, .42, .16, RD.map(v => v * .6)); B(0, .82, z + e * .26, .28, .28, .3, IR); B(e * -.06, .82, z + e * .42, .17, .32, .16, DK); B(e * .13, .82, z + e * .38, .1, .28, .1, IR); beamTo(G, [-1.15, 1.18, z + e * .07], [1.15, 1.18, z + e * .07], .035, RD.map(v => v * .8)); tube(G, [[.3, 1.05, z + e * .06], [.42, .7, z + e * .3], [.62, .55, z + e * .2]], .055, [.03, .03, .03]); for (const s of [-1, 1]) tube(G, [[s * .92, .98, z + e * .05], [s * .95, .55, z + e * .16], [s * .9, .3, z + e * .2]], .07, DK);
      B(0, 1.46, z + e * .03, 2.62, .18, .05, GR2); [[.7, .72, .68], [.05, .38, .2], [.45, .05, .05], [.45, .05, .05], [.05, .38, .2], [.7, .72, .68]].forEach((c, i) => { const x = (i - 2.5) * .2; cyl(G, x, 1.46, z + e * .07, .052, .03, 'z', [.8, .81, .78], 12); cyl(G, x, 1.46, z + e * .082, .038, .03, 'z', c, 12); });
      for (const s of [-1, 1]) { const hx = s * 1.25, a = e * 6.6, b = e * 6.12; tube(G, [[hx, 1.55, a], [hx, 2.42, a], [hx, 2.52, a - e * .1], [hx, 2.52, b + e * .1], [hx, 2.42, b], [hx, 1.55, b]], .045, GRN); tube(G, [[s * .82, 1.55, a], [s * .82, 2.4, a], [s * .9, 2.5, a], [s * 1.02, 2.5, a], [s * 1.1, 2.4, a], [s * 1.1, 1.55, a]], .04, GRN); for (let i = 0; i < 3; i++) B(s * 1.17, .45 + i * .32, e * 6.3, .3, .035, .44, [.3, .33, .32]); for (const zz of [6.08, 6.52]) beamTo(G, [s * 1.31, .4, e * zz], [s * 1.31, 1.4, e * zz], .045, [.3, .33, .32]); }
    }
    // lampu dan cakram di ujung kap panjang
    B(0, 3.46, H1 + .04, .56, .28, .1, WH); for (const s of [-1, 1]) cyl(G, s * .93, 3.42, H1 + .06, .15, .05, 'z', WH, 18); for (const s of [-1, 1]) for (const z of [-1.7, 1.6, 4.4]) beamTo(G, [s * 1.16, 3.18, z], [s * 1.16, 3.18, z + .9], .025, WH);
    g.add(mesh(G, Mat.besi));
    /* kabin: bagian ini disembunyikan saat kamera berada di dalamnya */
    const K = g.cab = new THREE.Group(); g.add(K); const top = [[-cw, 3.0], [-.78, 3.57], [.78, 3.57], [cw, 3.0]]; for (const s of [1, -1]) K.add(sideMesh(s, y => y < 3.0 ? cw : lerp(cw, 1.02, (y - 3) / .27), -4.56, -2.4, 1.55, 3.5, m['c' + s], [[-4.56, 1.55], [-2.4, 1.55], [-2.4, 3.18], [-4.56, 3.18]]));
    { const F = new Geo(['uv', 2]), pts = [[-cw, 1.55], [cw, 1.55], [cw, 3.0], [.82, 3.6], [-.82, 3.6], [-cw, 3.0]]; shape(F, pts.map(([x, y]) => [x, y, -4.56, 1 - (x + cw) / (2 * cw), (y - 1.55) / 2.09]), new V3(0, 0, -1)); K.add(mesh(F, m.f)); const H = new Geo(['color', 3]), H2 = H; shape(H, pts.map(([x, y]) => [x, y, -2.4]), new V3(0, 0, 1)); for (let i = 0; i < 6; i++) H.color.push(...WH); for (let i = 0; i < 3; i++) { const a = [[-cw - .02, 3.13], [-.8, 3.62], [.8, 3.62], [cw + .02, 3.13]], p = a[i], q = a[i + 1]; shape(H, [[p[0], p[1], -4.62], [p[0], p[1], -2.36], [q[0], q[1], -2.36], [q[0], q[1], -4.62]], new V3(-(q[1] - p[1]), q[0] - p[0], 0)); for (let k = 0; k < 4; k++) H.color.push(...GRN); }
      boxTo(H, 0, 3.5, -4.62, .62, .3, .16, 0, WH); for (const s of [-1, 1]) { cyl(H, s * .56, 3.47, -4.66, .13, .05, 'z', WH, 18); boxTo(H, s * 1.0, 3.3, -4.6, .14, .1, .1, 0, WH); boxTo(H, s * 1.4, 2.85, -4.2, .05, .32, .2, 0, DK); beamTo(H, [s * 1.29, 2.95, -4.2], [s * 1.4, 2.95, -4.2], .03, DK); cyl(H, s * (cw + .03), 2.55, -2.62, .02, .8, 'y', GRN, 8); }
      cyl(H, -.55, 3.78, -3.9, .06, .5, 'z', [.42, .45, .42], 12, .12); cyl(H, -.38, 3.78, -3.95, .05, .4, 'z', [.42, .45, .42], 12, .1); boxTo(H, -.46, 3.68, -3.75, .3, .1, .14, 0, GR2); cyl(H, .5, 3.85, -3.2, .012, .5, 'y', DK, 5); K.add(mesh(H, Mat.besi)); }
    const LP = (x, y, z, r, mt, to = K) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), mt); q.scale.z = .35; q.position.set(x, y, z); to.add(q); return q; }; for (const x of [-.15, .15]) { g.lamps.push(LP(x, 3.5, -4.71, .115, m.lamp)); LP(x, 3.46, H1 + .1, .11, m.lampOff, g); } for (const s of [-1, 1]) { LP(s * .86, 1.46, -6.83, .085, m.lamp, g); LP(s * .86, 1.46, 6.83, .085, m.red, g); }
    for (const z of [-3.84, 3.84]) { const b = bogieX([-1.7, 0, 1.7], .457, 'loco'); b.position.z = z; g.add(b); } g.axles = g.children.flatMap(c => c.axles || []); TrainKit.cab201(g); return g;
  },
};

/* ---- kereta ekonomi K3/KP3: badan putih, garis oranye dan abu-abu, pintu oranye ---- */
const LOKSKIN = {
  side(kind, no, s, W) { const S = W / 20.2; return sidePaint(s, -10.1, 10.1, .85, 3.2, S, P => {
    const { g, w, h } = P, gen = kind === 'G'; const q = g.createLinearGradient(0, 0, 0, h); [[0, '#eef0ef'], [.3, '#e2e5e5'], [.7, '#d9dddd'], [1, '#b9bebd']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const B = (a, b, y, H, c, sl) => P.poly([[a, y], [b, y], [b + (sl || 0), y + H], [a - (sl || 0) * 0, y + H]], c); // garis tepi miring
    P.rect(-10.1, 1.02, 20.2, .02, 'rgba(60,65,65,.4)'); P.rect(-10.1, 3.08, 20.2, .025, 'rgba(60,65,65,.35)');
    B(-10.1, -7.6, 1.62, .15, '#7c8a92', .25); P.poly([[-7.9, 1.62], [-6.6, 1.78], [6.7, 1.78], [7.4, 1.62]], '#f0681c'); B(7.4, 10.1, 1.62, .15, '#7c8a92'); P.poly([[6.9, 1.78], [7.55, 1.62], [10.1, 1.62], [10.1, 1.78]], '#7c8a92'); P.kai(5.5, 1.84, .16, .43);
    if (!gen) { P.glass(-7.75, 2.1, .95, .52, 7, 5); P.rect(-7.75, 2.36, .95, .03, '#aab0b0'); for (let i = 0; i < 10; i++) P.glass(-6.4 + i * 1.33, 2.02, .92, .62, 9, 6, '#3b4042'); P.glass(6.95, 2.1, .95, .52, 7, 5); P.rect(6.95, 2.36, .95, .03, '#aab0b0'); }
    else { for (let i = 0; i < 6; i++) P.glass(-6.6 + i * 1.33, 2.02, .92, .62, 9, 6, '#3b4042'); P.glass(1.5, 2.1, 1.2, .5, 7, 5); for (const z of [3.5, 5.0]) { P.rect(z, 1.28, 1.3, 1.5, '#c4c9c9'); P.louv(z + .06, 1.33, 1.18, 1.4, S * .085, .45); } g.fillStyle = '#f0681c'; g.beginPath(); g.arc(P.X(2.9), P.Y(2.82), .16 * S, 0, 7); g.fill(); }
    for (const e of [-1, 1]) { const z = e > 0 ? 8.7 : -9.48; P.rect(z - .06, 1.02, .9, 2.0, '#8b9293'); P.rect(z, 1.08, .78, 1.84, '#f05a1a'); P.glass(z + .2, 2.02, .38, .72, 14, 4); P.rect(z - .16, 1.35, .04, .95, '#f3f4f2'); P.rect(z + .9, 1.35, .04, .95, '#f3f4f2'); }
    P.rect(-1.0, 1.2, 1.5, .16, '#1a1d1f'); P.txt(no, -.25, 1.28, .13, '#f3f3ee'); P.rect(8.05, 2.55, .28, .28, '#c5202a'); P.txt('3', 8.19, 2.69, .24, '#fff'); P.rect(-8.35, 2.6, .24, .24, '#cfd4d4'); grime(g, w, h, 120, kind.charCodeAt(0) + s + no.length, .15);
  }); },
};
function coachLok(kind, no) {
  const M = TrainKit.mats(), W = matchMedia('(pointer:coarse)').matches ? 1536 : 3072, key = 'lok' + kind + no, sm = s => M[key + s] || (M[key + s] = phong(LOKSKIN.side(kind, no, s, W), 45)); const g = new THREE.Group();
  const roof = M.lokRoof || (M.lokRoof = Pbr.bahan({ color: 0xa3a8a7, shininess: 20 }, 'cat')), body = carBody(20.2, [sm(1), sm(-1)], roof, M.end, COACHP, 4); g.add(body);
  const G = new Geo(['color', 3]), B = (x, y, z, w, h, l, c) => boxTo(G, x, y, z, w, h, l, 0, c), dk = [.055, .055, .055], gy = [.36, .38, .38]; for (const z of kind === 'G' ? [4.6, 6.4] : [-7.4, 7.4]) { B(0, 3.63, z, 1.15, .18, 1.1, gy); cyl(G, 0, 3.73, z, .32, .03, 'y', dk, 16); } if (kind === 'G') cyl(G, .5, 3.7, 3.2, .1, .3, 'y', dk, 10); for (let z = -8.4; z < 8.6; z += 2.4) cyl(G, 0, 3.6, z, .13, .1, 'y', gy, 10);
  B(0, .82, 0, 2.3, .18, 20, dk); for (const [x, z, w, l] of [[-.72, -2.4, .8, 1.8], [.75, -1.2, .7, 2.2], [-.7, 1.6, .85, 2.0], [.72, 2.6, .8, 1.3]]) B(x, .57, z, w, .42, l, [.12, .115, .11]); cyl(G, 0, .55, 0, .17, 2.2, 'z', [.1, .1, .1], 12); for (const s of [-1, 1]) for (const e of [-1, 1]) { B(s * 1.25, .55, e * 9.0, .4, .04, .72, [.25, .25, .24]); B(s * 1.28, .75, e * 9.0, .04, .4, .7, dk); }
  coachEnds(G); g.add(mesh(G, Mat.besi)); for (const z of [-7, 7]) { const b = bogieX([-1.1, 1.1], .39, 'coach'); b.position.z = z; g.add(b); } g.axles = g.children.flatMap(c => c.axles || []); g.L = 20.92; g.bz = 7; addDoors(g, 9.09, '#f05a1a'); return g;
}
function coachEnds(G, ends = [-1, 1]) { const dk = [.055, .055, .055], B = (x, y, z, w, h, l, c) => boxTo(G, x, y, z, w, h, l, 0, c); for (const e of ends) { const z = e * 10.1; for (let i = 0; i < 3; i++) { const o = z + e * (.06 + i * .11); B(-.62, 2.1, o, .12, 2.15, .06, dk); B(.62, 2.1, o, .12, 2.15, .06, dk); B(0, 3.14, o, 1.36, .12, .06, dk); } B(0, 1.0, z + e * .16, 1.3, .1, .34, dk); B(0, 2.05, z + e * .01, 1.1, 2.1, .03, [.33, .35, .35]); B(0, .78, z + e * .22, .22, .24, .44, IRON); for (const x of [-.5, .5]) tube(G, [[x, .85, z], [x, .42, z + e * .2], [x, .4, z + e * .36]], .055, dk); } }
