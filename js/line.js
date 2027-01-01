/* Benda di sepanjang rel utama: rel, jembatan, terowongan, stasiun, sinyal, perlintasan, listrik aliran atas. */
'use strict';
const SEG = 250;
// indeks rel lain, supaya tiang tidak berdiri di atas rel
const RailIx = {
  m: new Map(),
  init() { const d = Tiles.dO; for (const t of DATA.tiles) { const T = Tiles.map.get(t[0] + ',' + t[1]); let p = T.po; for (let j = 0; j < T.no; j++) { const n = d.getUint16(p, true); p += 2; for (let i = 0; i < n - 1; i++) { const a = [T.x + d.getInt32(p + i * 8, true) / 50, T.z + d.getInt32(p + i * 8 + 4, true) / 50, T.x + d.getInt32(p + i * 8 + 8, true) / 50, T.z + d.getInt32(p + i * 8 + 12, true) / 50]; const k = Math.floor(a[0] / 25) * 100003 + Math.floor(a[1] / 25); (this.m.get(k) || this.m.set(k, []).get(k)).push(a); } p += n * 13; } } if (Kcic.on) for (const L of Kcic.seg.values()) for (const a of L) if (!a[5]) { const k = Math.floor(a[0] / 25) * 100003 + Math.floor(a[1] / 25); (this.m.get(k) || this.m.set(k, []).get(k)).push(a); } },
  dist(x, z) { let b = 99; const gx = Math.floor(x / 25), gz = Math.floor(z / 25); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const a of this.m.get((gx + i) * 100003 + gz + j) || []) { const dx = a[2] - a[0], dz = a[3] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); b = Math.min(b, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } const r = Route.near(x, z, 60); return r ? Math.min(b, r.d) : b; },
};
function surfaceY(x, z) { let y = Tiles.ground(x, z) + .12; const r = Route.near(x, z, 30); if (r && r.d < 14 && !(Route.flag(r.s) & 3)) y = Math.max(y, lerp(r.y - .015, r.y - .62, smooth(2.6, 14, r.d))); return y; }

const Signs = {
  cache: new Map(),
  board(key, w, h, draw) { let m = this.cache.get(key); if (!m) { const t = canvasTex(w, h, draw); m = Pbr.bahan({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, roughness: .45 }, 'halus'); this.cache.set(key, m); } return m; },
  // papan nama gaya KAI: putih, huruf biru tua, garis miring di kanan
  station(n, e) { return this.board('st' + n, 1024, 288, (g, w, h) => { g.fillStyle = '#f7f8f6'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); for (const [x, b, c] of [[812, 26, '#1d2f6f'], [858, 60, '#1d2f6f'], [936, 22, '#ee6b1f'], [976, 90, '#1d2f6f']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, h); g.lineTo(x + b, h); g.lineTo(x + b + 110, 0); g.lineTo(x + 110, 0); g.fill(); } g.restore(); g.fillStyle = '#1d2f6f'; g.textAlign = 'left'; g.textBaseline = 'middle'; let f = 158; do { g.font = `700 ${f}px "Barlow Condensed",Arial Narrow,Arial,sans-serif`; f -= 6; } while (g.measureText(n.toUpperCase()).width > 790); g.fillText(n.toUpperCase(), 34, 112); g.font = '600 62px "Barlow Condensed",Arial,sans-serif'; g.fillText('+ ' + e + ' M', 38, 222); }); },
  limit(v) { return this.board('v' + v, 128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(6, 6, 116, 116); g.fillStyle = '#111'; g.font = '700 82px "Barlow Condensed",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, 64, 70); }); },
  text(s, bg, fg, w = 512, h = 128, px = 84) { return this.board(s + bg, w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `700 ${px}px "Barlow Condensed",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + 4, w - 20); }); },
};
const boxG = new THREE.BoxGeometry(1, 1, 1);
function mbox(p, mat, x, y, z, w, h, d, yaw = 0) { const m = new THREE.Mesh(boxG, mat); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.y = yaw; p.add(m); return m; }
function sign(p, mat, x, y, z, w, h, yaw, both) { const g = new THREE.PlaneGeometry(w, h), m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = yaw; p.add(m); const b = new THREE.Mesh(g, both ? mat : Mat.dark); b.position.set(x, y, z); b.rotation.y = yaw + Math.PI; p.add(b); }

const CARCOL = ['#d8d8d6', '#24272b', '#a01f22', '#e9e9e7', '#6b7278', '#1e3f7a', '#c7a13a', '#3b6b4a'].map(rgb);
function vehicle(G, x, y, z, yaw, kind, col) { // hadap -z lokal: 0 sepeda motor, 1 mobil keluarga, 2 angkot, 3 truk
  const c = Math.cos(yaw), s = Math.sin(yaw), T = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], at = (a, b, e, w, h, d, C) => boxTo(G, x + a * c + e * s, y + b, z - a * s + e * c, w, h, d, yaw, C), K = [.04, .04, .045], W = [.09, .12, .145], PK = [.75, .75, .74];
  // roda: silinder poros melintang
  const roda = (a, b, e, r, w, C = K) => { const N = 10; for (const q of [-1, 1]) { const m = G.v(...T(a + q * w / 2, b, e), q * c, 0, -q * s); G.color.push(...PK.map(v => v * .55)); const g = []; for (let i = 0; i <= N; i++) { const t = i / N * 6.2832; g.push(G.v(...T(a + q * w / 2, b + Math.sin(t) * r, e + Math.cos(t) * r), q * c, 0, -q * s)); G.color.push(...C); } for (let i = 0; i < N; i++) q > 0 ? G.i.push(m, g[i + 1], g[i]) : G.i.push(m, g[i], g[i + 1]); } for (let i = 0; i < N; i++) { const t = i / N * 6.2832, u = (i + 1) / N * 6.2832, k = [[-1, t], [1, t], [1, u], [-1, u]].map(([q, v]) => { G.color.push(...C); return G.v(...T(a + q * w / 2, b + Math.sin(v) * r, e + Math.cos(v) * r), Math.cos(v) * s, Math.sin(v), Math.cos(v) * c); }); G.quad(...k); } };
  // badan: profil samping [z, y] cembung ditarik selebar w, w2 = lebar di atas
  const badan = (P, w, C, w2 = w) => { const ys = P.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), wd = v => lerp(w, w2, (v - y0) / (y1 - y0 || 1)) / 2, put = V => { const a = new V3(...V[0]), n = new V3(...V[1]).sub(a).cross(new V3(...V[2]).sub(a)).normalize(), k = V.map(v => { G.color.push(...C); return G.v(...v, n.x, n.y, n.z); }); for (let i = 1; i < k.length - 1; i++) G.i.push(k[0], k[i], k[i + 1]); }; put(P.map(p => T(wd(p[1]), p[1], p[0]))); put(P.map(p => T(-wd(p[1]), p[1], p[0])).reverse()); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; put([T(-wd(p[1]), p[1], p[0]), T(-wd(q[1]), q[1], q[0]), T(wd(q[1]), q[1], q[0]), T(wd(p[1]), p[1], p[0])]); }); };
  if (kind === 0) {
    const j = CARCOL[(col[0] * 97 + x * 13 | 0) % 8 & 7] || col, sk = [.42, .2, .1]; roda(0, .28, -.62, .28, .1); roda(0, .28, .6, .28, .12); badan([[-.42, .3], [.45, .3], [.86, .72], [.1, .72], [-.3, .55]], .26, col); badan([[.86, .74], [-.05, .74], [0, .82], [.8, .84]], .27, K); beamTo(G, T(0, .3, -.62), T(0, 1.02, -.36), .13, col); beamTo(G, T(-.33, 1.03, -.36), T(.33, 1.03, -.36), .05, K); at(0, .86, -.52, .2, .18, .14, [.7, .7, .62]);
    const h = G.p.length; void h; { const q = T(0, 1.08, .2); cyl(G, q[0], q[1], q[2], .2, .56, 'y', j, 8, .17); const m = T(0, 1.55, .14); cyl(G, m[0], m[1] - .04, m[2], .15, .2, 'y', col, 8, .145); cyl(G, m[0], m[1] + .1, m[2], .145, .09, 'y', col, 8, .07); at(0, 1.53, 0, .22, .1, .06, W); } for (const e of [-1, 1]) { beamTo(G, T(e * .2, 1.28, .16), T(e * .29, 1.05, -.3), .09, j); beamTo(G, T(e * .12, .82, .24), T(e * .2, .7, -.18), .14, [.05, .06, .1]); beamTo(G, T(e * .2, .7, -.18), T(e * .19, .32, -.02), .12, [.05, .06, .1]); at(e * .29, 1.05, -.32, .08, .08, .08, sk); } return;
  }
  const roof = (w, y1, a, b, d) => at(0, y1, (a + b) / 2, w, .06, b - a, d);
  if (kind === 1) { badan([[-2.1, .38], [2.05, .38], [2.12, .95], [1.95, 1.02], [-1.15, 1.02], [-2.05, .82]], 1.7, col); badan([[-1.2, 1], [1.98, 1], [1.72, 1.6], [-.4, 1.6]], 1.62, W, 1.36); badan([[-.42, 1.58], [1.74, 1.58], [1.55, 1.68], [-.2, 1.68]], 1.4, col, 1.3); for (const e of [.55, 1.62]) for (const a of [-1, 1]) beamTo(G, T(a * .815, 1, e), T(a * .7, 1.6, e - .1), .08, col); for (const a of [-1, 1]) { at(a * .62, .78, -2.06, .34, .14, .1, [.85, .85, .8]); at(a * .72, .85, 2.09, .18, .26, .06, [.55, .02, .02]); } at(0, .5, -2.1, 1.6, .16, .1, K); at(0, .5, 2.12, .5, .13, .04, [.85, .85, .85]); }
  if (kind === 2) { const k2 = col.b || col; badan([[-1.95, .42], [1.95, .42], [1.95, 1.15], [-1.85, 1.15], [-1.98, .8]], 1.52, col); badan([[-1.97, .4], [1.96, .4], [1.96, .74], [-1.99, .74]], 1.545, k2); badan([[-1.86, 1.13], [1.95, 1.13], [1.88, 1.78], [-1.35, 1.78]], 1.5, W, 1.36); badan([[-1.38, 1.76], [1.9, 1.76], [1.82, 1.9], [-1.2, 1.9]], 1.4, col, 1.3); for (const e of [-.95, -.05, .95, 1.88]) for (const a of [-1, 1]) beamTo(G, T(a * .755, 1.13, e), T(a * .69, 1.78, e), .09, col); for (const a of [-1, 1]) { at(a * .55, .88, -1.96, .3, .17, .08, [.85, .85, .8]); at(a * .66, .92, 1.97, .14, .3, .04, [.6, .02, .02]); } at(0, .45, -1.98, 1.45, .14, .08, K); at(.77, .98, -.45, .02, .95, 1.05, [.02, .025, .03]); }
  if (kind === 3) { badan([[-3.15, .55], [-1.5, .55], [-1.5, 1.5], [-3.1, 1.5]], 2.0, col); badan([[-3.12, 1.48], [-1.5, 1.48], [-1.5, 2.25], [-2.85, 2.25]], 1.98, W, 1.8); badan([[-2.88, 2.22], [-1.5, 2.22], [-1.5, 2.36], [-2.7, 2.36]], 1.86, col); at(0, .72, .9, .9, .25, 5, K); const b = [.42, .22, .07]; at(0, 1.0, .95, 2.15, .12, 4.5, b); for (const a of [-1, 1]) at(a * 1.05, 1.6, .95, .07, 1.15, 4.5, b); for (const e of [-1.28, 3.18]) at(0, 1.6, e, 2.15, 1.15, .07, b); at(0, 1.75, .95, 2.0, .7, 4.3, [.35, .3, .22]); for (const a of [-1, 1]) { at(a * .75, .95, -3.14, .32, .2, .08, [.85, .85, .8]); at(a * .85, .8, 3.24, .25, .12, .05, [.6, .02, .02]); } }
  void roof; const l = kind === 3 ? 2.25 : 1.28, w = kind === 3 ? .92 : .72, r = kind === 3 ? .42 : .3; for (const a of [-1, 1]) for (const b of [-1, 1]) roda(a * w, r, b * l, r, kind === 3 && b > 0 ? .42 : .2);
}
// angkot: hijau-jingga dan biru di Bandung, merah jingga di Padalarang, biru muda di luar Bandung
const ANGKOT = [[.02, .3, .2], [.02, .3, .2], [.03, .09, .42], [.62, .1, .02], [.05, .27, .45]]; ANGKOT[0].b = [.8, .33, .06]; ANGKOT[1].b = [.8, .6, .05];
const angkot = (x, r) => x < 27000 ? ANGKOT[4] : x < 31500 ? ANGKOT[3] : ANGKOT[r * 3 | 0];
const Line = {
  segs: new Map(), gates: [], signals: [], people: [],
  init() {
    for (const [, g] of this.segs) World.dispose(g); this.segs.clear(); this.gates = []; this.signals = []; this.people = []; RailIx.m.clear(); this.P = PETA[G.peta]; RailIx.init();
    // sinyal
    const st = DATA.st, marks = [];
    for (const q of st) { if (q.s < 100) continue; if (q.a > 1500) marks.push([q.a - 380, 'masuk', q.n]); marks.push([q.b + 14, 'keluar', q.n]); }
    marks.sort((a, b) => a[0] - b[0]); const o = []; for (const m of marks) { if (o.length && m[0] - o[o.length - 1][0] < 260 && !(m[1] === 'keluar')) continue; if (m[0] < DATA.len - 40) o.push(m); }
    for (let i = 0; i < o.length; i++) { this.signals.push({ s: o[i][0], k: o[i][1], st: o[i][2], a: 'G' }); const nx = o[i + 1]; if (nx) { const d = nx[0] - o[i][0], n = Math.floor(d / 1700); for (let j = 1; j <= n; j++) this.signals.push({ s: o[i][0] + d * j / (n + 1), k: 'blok', a: 'G' }); } }
    this.signals.sort((a, b) => a.s - b.s); this.signals.forEach((q, i) => q.i = i);
    this.cross = DATA.x.map(a => ({ s: a[0], ang: a[1], w: Math.min(a[2], 9), c: a[3], arm: 0, horn: false }));
    this.lampM = { R: Mat.glow(0xff2a1a), Y: Mat.glow(0xffc21a), G: Mat.glow(0x25ff7a), off: Mat.glow(0x101312) };
    this.lampG = new THREE.SphereGeometry(.11, 10, 8);
    this.slab = Pbr.bahan({ color: 0xc9b98a }, 'beton');
    for (const p of DATA.pl) { let b = null; for (const q of st) if (!b || Math.abs(q.s - p.s) < Math.abs(b.s - p.s)) b = q; p.n = b.n; }
  },
  update(s, view) {
    const a = Math.floor((s - view) / SEG), b = Math.floor((s + view) / SEG); let made = 0;
    for (const [k, g] of this.segs) if (k < a - 1 || k > b + 1) { World.dispose(g); this.segs.delete(k); this.gates = this.gates.filter(q => q.seg !== k); this.people = this.people.filter(q => q.seg !== k); for (const q of this.signals) if (q.seg === k) q.lamps = null; }
    for (let d = 0; d <= b - a + 1 && made < 1; d++) for (const k of [Math.floor(s / SEG) + d, Math.floor(s / SEG) - d]) if (k >= 0 && k * SEG < DATA.len && k >= a && k <= b && !this.segs.has(k)) { this.build(k); made++; break; }
    return made;
  },
  build(k) {
    const s0 = k * SEG, s1 = Math.min(DATA.len, s0 + SEG), O = Route.at(s0, 0), g = new THREE.Group(); g.position.set(O.x, 0, O.z); this.segs.set(k, g); World.W.add(g);
    const has = (s) => s >= s0 && s < s1, loc = (s, off, y = 0) => { const q = Route.at(s, off, {}); return { x: q.x - O.x, y: q.y + y, z: q.z - O.z, yaw: q.yaw, tx: q.tx, tz: q.tz, X: q.x, Z: q.z }; };
    // rel utama
    const bed = new Geo(['uv', 2]), rail = new Geo(), pt = []; for (let s = s0; s <= s1 + .01; s += 5) { const q = loc(s, 0); pt.push([q.x, q.y, q.z]); } trackTo(bed, rail, pt, .57, 5);
    const m = new THREE.Mesh(bed.build(), Mat.track); m.receiveShadow = true; g.add(m, new THREE.Mesh(rail.build(), Mat.rail));
    const C = new Geo(['color', 3]);
    this.bridges(C, s0, s1, loc); this.tunnel(g, C, s0, s1, loc);
    if (s1 > this.P.listrik) this.catenary(g, C, s0, s1, loc);
    for (const q of this.signals) if (has(q.s)) this.signal(g, C, q, loc, k);
    DATA.lim.forEach((l, i) => { if (i && has(l[0])) { const o = this.side(l[0], 3.0), q = loc(l[0], o); boxTo(C, q.x, q.y + .9, q.z, .1, 3.2, .1, 0, [.3, .3, .3]); sign(g, Signs.limit(l[1]), q.x - q.tx * .08, q.y + 2.8, q.z - q.tz * .08, .95, .95, q.yaw); } });
    for (const c of this.cross) if (has(c.s)) this.crossing(g, C, c, loc, k);
    for (const p of DATA.pl) if (has(clamp(p.s, 0, DATA.len - 1)) && !(Kcic.on && Kcic.peron(p))) this.platform(g, C, p, O, k);
    for (const st of DATA.st) if (has(st.s)) this.station(g, C, st, loc);
    if (window.KOTA) Kota.tepi(g, C, s0, s1, loc);
    // tiang telepon tua di jalur pegunungan
    if (s1 < this.P.tiang) for (let s = s0 + 20; s < s1; s += 50) { if (Route.flag(s)) continue; const q = loc(s, this.side(s, 5.4)); if (RailIx.dist(q.X, q.Z) < 3 || Stasiun.kena(q.X, q.Z, 1)) continue; const y = Tiles.ground(q.X, q.Z); boxTo(C, q.x, y + 3, q.z, .16, 6.4, .16, 0, [.32, .27, .21]); boxTo(C, q.x, y + 5.7, q.z, 1.3, .1, .1, q.yaw, [.32, .27, .21]); }
    if (C.c) { const m = new THREE.Mesh(C.build(), Mat.vc); m.castShadow = m.receiveShadow = true; g.add(m); }
    g.traverse(o => { if (!o.userData.dyn) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
  },
  side(s, d) { const r = Route.offR[clamp(Math.round(s / 10), 0, Route.n - 1)]; return r && r < 6 ? r + d : d; },
  bridges(G, s0, s1, loc) {
    const grey = [.38, .40, .40], red = [.42, .20, .15], con = [.56, .55, .52];
    for (const [a, b, nm] of DATA.br) {
      if (b < s0 || a > s1) continue; const L = b - a, via = L > 1000, hill = a < this.P.gunung && L > 80, thru = !hill && !via && L > 60, deep = nm.includes('Ci') && hill, col = hill ? (deep ? grey : red) : grey;
      const st = 10; for (let s = Math.max(s0, a - (a % 1)); s < Math.min(s1, b); s += st) {
        const e = Math.min(s + st, b), p = loc(s, 0), q = loc(e, 0), mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, y = (p.y + q.y) / 2, l = Math.hypot(q.x - p.x, q.z - p.z) + .06, i = Math.round((s - a) / st);
        const sd = (o, h, w, hh, c2) => { const n = loc((s + e) / 2, o); boxTo(G, n.x, y + h, n.z, w, hh, l, p.yaw, c2 || col); };
        if (via) { boxTo(G, mx, y - 1.35, mz, 5.2, 1.3, l, p.yaw, con); sd(2.55, .1, .22, 1.5, con); sd(-2.55, .1, .22, 1.5, con); }
        else if (hill) {
          boxTo(G, mx, y - .85, mz, 5, .2, l, p.yaw, grey); for (const o of [-1.4, 1.4]) deep ? null : sd(o, -1.9, .3, 2.0);
          if (deep) { const h = 5; for (const o of [-1.7, 1.7]) { const A = loc(s, o), B = loc(e, o), M = loc((s + e) / 2, o); beamTo(G, [A.x, A.y - 1.2, A.z], [B.x, B.y - 1.2, B.z], .4, col); beamTo(G, [A.x, A.y - 1 - h, A.z], [B.x, B.y - 1 - h, B.z], .4, col); beamTo(G, [A.x, A.y - 1.2, A.z], [M.x, M.y - 1 - h, M.z], .24, col); beamTo(G, [M.x, M.y - 1 - h, M.z], [B.x, B.y - 1.2, B.z], .24, col); beamTo(G, [A.x, A.y - 1.2, A.z], [A.x, A.y - 1 - h, A.z], .22, col); } const A = loc(s, -1.7), B = loc(s, 1.7); beamTo(G, [A.x, A.y - 1 - h, A.z], [B.x, B.y - 1.2, B.z], .16, col); beamTo(G, [B.x, B.y - 1 - h, B.z], [A.x, A.y - 1.2, A.z], .16, col); }
          for (const o of [-2.45, 2.45]) { sd(o, .45, .06, .06, [.5, .5, .46]); sd(o, .0, .05, .05, [.5, .5, .46]); const A = loc(s, o); boxTo(G, A.x, A.y - .1, A.z, .06, 1.2, .06, 0, [.5, .5, .46]); }
        } else if (thru) {
          boxTo(G, mx, y - .95, mz, 5.6, .4, l, p.yaw, col); const h = 6.1; for (const o of [-2.75, 2.75]) { const A = loc(s, o), B = loc(e, o), M = loc((s + e) / 2, o); const end0 = s - a < 5, end1 = b - e < 5; beamTo(G, [A.x, A.y - .6, A.z], [B.x, B.y - .6, B.z], .45, col); if (!end0 && !end1) beamTo(G, [A.x, A.y + h, A.z], [B.x, B.y + h, B.z], .4, col); beamTo(G, [A.x, A.y - .5, A.z], end0 ? [B.x, B.y + h, B.z] : [M.x, M.y + h, M.z], .3, col); if (!end0) beamTo(G, [end1 ? A.x : M.x, y + h, end1 ? A.z : M.z], [B.x, B.y - .5, B.z], .3, col); }
          if (s - a > 5) { const A = loc(s, -2.75), B = loc(s, 2.75); beamTo(G, [A.x, A.y + h, A.z], [B.x, B.y + h, B.z], .25, col); }
        } else { boxTo(G, mx, y - 1.05, mz, 4.6, .7, l, p.yaw, L > 25 ? con : grey); for (const o of [-2.2, 2.2]) sd(o, -.3, .2, .8, L > 25 ? con : grey); }
        // pilar
        const ev = via ? 3 : hill ? 4 : 4; if (i % ev === (via ? 0 : 2) && s > a + 6 && s < b - 6 || via && i % ev === 0) {
          const gy = Tiles.ground(p.X, p.Z), top = p.y - (deep ? 6 : via ? 1.9 : hill ? 2.8 : 1.3), h = top - gy; if (h > 1) {
            if (hill && h > 7) { const P = (o, al, y2) => { const n = loc(s + al, o); return [n.x, y2, n.z]; }; const n = Math.max(2, Math.round(h / 7)), w = f => 1.6 + f * h * .06, d2 = f => 1.2 + f * h * .05; for (let j = 0; j < n; j++) { const f0 = j / n, f1 = (j + 1) / n, y0 = top - h * f0, y1 = top - h * f1 - (j === n - 1 ? 1 : 0); const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; K.forEach((c, u) => { const e2 = K[(u + 1) % 4]; beamTo(G, P(c[0] * w(f0), c[1] * d2(f0), y0), P(c[0] * w(f1), c[1] * d2(f1), y1), .38, col); beamTo(G, P(c[0] * w(f1), c[1] * d2(f1), y1), P(e2[0] * w(f1), e2[1] * d2(f1), y1), .22, col); beamTo(G, P(c[0] * w(f0), c[1] * d2(f0), y0), P(e2[0] * w(f1), e2[1] * d2(f1), y1), .16, col); }); } const Q = loc(s, 0); boxTo(G, Q.x, gy + .2, Q.z, w(1) * 2 + 2, 2.4, d2(1) * 2 + 2, p.yaw, con); }
            else { boxTo(G, p.x, gy + h / 2 - .5, p.z, via ? 2.6 : 3.6, h + 1, via ? 1.8 : 1.5, p.yaw, con); if (via) boxTo(G, p.x, top - .5, p.z, 4.8, 1, 2, p.yaw, con); }
          }
        }
      }
    }
  },
  tunnel(g, C, s0, s1, loc) {
    for (const [a, b] of DATA.tn) {
      if (b < s0 || a > s1) continue; const pr = [[-2.7, -.75], [-2.8, 1.5], [-2.7, 3.2], [-2.1, 4.7], [-1.1, 5.6], [0, 5.9], [1.1, 5.6], [2.1, 4.7], [2.7, 3.2], [2.8, 1.5], [2.7, -.75], [-2.7, -.75]], G = new Geo(); let pv = -1;
      const e0 = Math.max(a - .5, s0), e1 = Math.min(b + .5, s1), nn = Math.max(1, Math.ceil((e1 - e0) / 10));
      for (let i = 0; i <= nn; i++) { const s = lerp(e0, e1, i / nn); let f = -1; for (const [o, h] of pr) { const q = loc(s, o), l = Math.hypot(o, h - 2.5) || 1, k = G.v(q.x, q.y + h, q.z, q.tz * o / l, -(h - 2.5) / l, -q.tx * o / l); if (f < 0) f = k; } if (pv >= 0) for (let e = 0; e < pr.length - 1; e++) G.quad(f + e, f + e + 1, pv + e + 1, pv + e); pv = f; }
      const mt = new THREE.Mesh(G.build(), Mat.tubeD || (Mat.tubeD = Pbr.bahan({ color: 0x8a8478, side: THREE.DoubleSide, emissive: 0x0b0a09 }, 'beton'))); g.add(mt);
      for (const [s, dir, nm] of [[a, 1], [b, -1]]) if (s >= s0 && s < s1) {
        const q = loc(s, 0), sh = new THREE.Shape(); sh.moveTo(-15, -1.5); sh.lineTo(15, -1.5); sh.lineTo(15, 8); sh.lineTo(5, 10.5); sh.lineTo(-5, 10.5); sh.lineTo(-15, 8); const h = new THREE.Path(); pr.slice(0, 11).forEach((c, i) => i ? h.lineTo(c[0] * .97, c[1]) : h.moveTo(c[0] * .97, c[1])); sh.holes.push(h);
        const pg = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }), m = new THREE.Mesh(pg, Pbr.bahan({ color: 0x8d8674 }, 'beton')); const yaw = q.yaw + (dir > 0 ? 0 : Math.PI); m.position.set(q.x + q.tx * dir * 1.2, q.y, q.z + q.tz * dir * 1.2); m.rotation.y = yaw; g.add(m);
        sign(g, Signs.text('SASAKSAAT  949 M', '#ded8c4', '#2a2a26', 768, 128, 88), q.x - q.tx * dir * .06, q.y + 7.6, q.z - q.tz * dir * .06, 7.2, 1.2, yaw);
      }
    }
  },
  catenary(g, C, s0, s1, loc) {
    const W = []; const el = [.42, .45, .46];
    for (let s = s0; s < s1; s += 50) {
      if (s < 129400) continue; const i = clamp(Math.round(s / 10), 0, Route.n - 1), oL = Route.offL[i], oR = Route.offR[i], tr = [0]; if (oL && oL > -7) tr.push(oL); if (oR && oR < 7) tr.push(oR);
      let r = Math.max(...tr) + 3.1, l = Math.min(...tr) - 3.1; for (let t = 0; t < 6; t++) { const q = loc(s, r); if (RailIx.dist(q.X, q.Z) > 2.3) break; r += 1.7; } for (let t = 0; t < 6; t++) { const q = loc(s, l); if (RailIx.dist(q.X, q.Z) > 2.3) break; l -= 1.7; }
      const A = loc(s, r), B = loc(s, l); for (const [P, o] of [[A, r], [B, l]]) { const gy = Math.min(P.y - .6, Route.flag(s) & 1 ? P.y - 1 : Tiles.ground(P.X, P.Z)); boxTo(C, P.x, (gy + P.y + 7.6) / 2, P.z, .26, P.y + 7.6 - gy, .26, P.yaw, el); }
      beamTo(C, [A.x, A.y + 7.2, A.z], [B.x, B.y + 7.2, B.z], .16, el); beamTo(C, [A.x, A.y + 6.7, A.z], [B.x, B.y + 6.7, B.z], .1, el);
      for (const o of tr) { const p = loc(s, o); beamTo(C, [p.x, p.y + 5.3, p.z], [p.x, p.y + 7.2, p.z], .05, el); for (let j = 0; j < 5; j++) { const f = j * 10, n = f + 10, sg = u => 6.5 - 1 * (1 - ((u - 25) / 25) ** 2), a = loc(s + f, o), b = loc(s + n, o); W.push(a.x, a.y + 5.3, a.z, b.x, b.y + 5.3, b.z, a.x, a.y + sg(f), a.z, b.x, b.y + sg(n), b.z, a.x, a.y + 5.3, a.z, a.x, a.y + sg(f), a.z); } }
    }
    if (W.length) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); g.add(new THREE.LineSegments(G, this.wire || (this.wire = new THREE.LineBasicMaterial({ color: 0x2b2d2f })))); }
  },
  signal(g, C, q, loc, k) {
    const o = this.side(q.s, 2.9), p = loc(q.s, o), n = [.25, .26, .27]; boxTo(C, p.x, p.y + 1.7, p.z, .16, 5.2, .16, p.yaw, [.6, .6, .58]); boxTo(C, p.x, p.y + 4.6, p.z, .62, 1.7, .22, p.yaw, [.03, .03, .03]); boxTo(C, p.x, p.y + 3.55, p.z + 0, .5, .3, .05, p.yaw, n);
    q.lamps = {}; ['G', 'Y', 'R'].forEach((c, i) => { const m = new THREE.Mesh(this.lampG, this.lampM.off); m.position.set(p.x - p.tx * .16, p.y + 5.1 - i * .5, p.z - p.tz * .16); g.add(m); q.lamps[c] = m; }); q.seg = k; this.lamp(q);
  },
  lamp(q) { if (!q.lamps) return; for (const c in q.lamps) { q.lamps[c].material = c === q.a ? this.lampM[c] : this.lampM.off; q.lamps[c].scale.setScalar(c === q.a ? 1.25 : 1); q.lamps[c].updateMatrix(); } },
  // titik di bawah jalan layang (tiang penyangganya menghalangi)
  kolong(X, Z, r = 0) { const t = Tiles.map.get(Math.floor(X / TS) + ',' + Math.floor(Z / TS)); if (!t || !t.nr) return false; if (!t.jb) World.petaLayang(t); return t.jb.some(q => Math.hypot(q[0] - X, q[1] - Z) < q[2] + r); },
  setSignal(q, a) { if (q.a !== a) { q.a = a; this.lamp(q); } },
  crossing(g, C, c, loc, k) {
    const q = loc(c.s, 0), ca = Math.cos(c.ang), sa = Math.sin(c.ang), rx = q.tx * ca - q.tz * sa, rz = q.tz * ca + q.tx * sa, nx = -rz, nz = rx; // arah jalan & kanannya
    const i = clamp(Math.round(c.s / 10), 0, Route.n - 1), sn = Math.abs(sa), sg = Math.sign(sa) || 1, oL = Route.offL[i], oR = Route.offR[i], sP = ((oR > 0 && oR < 8 ? oR : 0) + 4.6) / sn, sN = ((oL < 0 && oL > -8 ? -oL : 0) + 4.6) / sn, w = c.w, mir = Math.min(14, (w / 2 + 1) * Math.abs(ca) / sn), geser = la => clamp(-la * ca / sa, -14, 14), dP = sP + mir, dN = sN + mir, yaw = Math.atan2(-rx, -rz), R = rngOf(c.s), at = (al, la) => ({ x: q.x + rx * al + nx * la, z: q.z + rz * al + nz * la, X: q.X + rx * al + nx * la, Z: q.Z + rz * al + nz * la });
    const G = { seg: k, c, arms: [], lamps: [] };
    // aspal di antara rel, karet tepi, garis henti
    { const W = w / 2 + .9, K = [[-(sN - .8), -W], [sP - .8, -W], [sP - .8, W], [-(sN - .8), W]].map(([al, la]) => at(al + geser(la), la)), y = q.y - .03, V = K.map(k => { C.color.push(.105, .106, .11); return C.v(k.x, y, k.z, 0, 1, 0); }); const up = (K[1].z - K[0].z) * (K[2].x - K[0].x) - (K[1].x - K[0].x) * (K[2].z - K[0].z) > 0; up ? C.quad(...V) : C.quad(V[3], V[2], V[1], V[0]); for (let i = 0; i < 4; i++) { const a = K[i], b = K[(i + 1) % 4]; beamTo(C, [a.x, y - .22, a.z], [b.x, y - .22, b.z], .43, [.1, .1, .105]); } } for (const o of [-.72, .72]) { const p = loc(c.s, o * 1.0); boxTo(C, p.x, p.y - .055, p.z, .1, .1, w, q.yaw, [.06, .06, .06]); }
    const jaga = c.c <= 5, KH = [.82, .55, .03], K0 = [.03, .03, .03], P = (al, la, h) => { const p = at(al, la); return [p.x, surfaceY(p.X, p.Z) + h, p.z]; };
    for (const e of [1, -1]) {
      const D = (e * sg > 0 ? dP : dN), al = e * D, yg = yaw + (e > 0 ? 0 : Math.PI), yk = yg + Math.PI; // yk: arah kendaraan, moncong ke rel
     
      { const p = at(e * (D + 1.3), e * w / 4); boxTo(C, p.x, surfaceY(p.X, p.Z) + .015, p.z, w / 2 - .4, .03, .35, yaw, [.8, .8, .78]); }
      if (jaga) {
        // mesin palang belang kuning hitam, palang merah putih, pemberat
        const p = at(al, e * (w / 2 + .7)), y = surfaceY(p.X, p.Z); for (let j = 0; j < 5; j++) boxTo(C, p.x, y + .12 + j * .24, p.z, .5, .24, .6, yaw, j % 2 ? K0 : KH);
        const pv = new THREE.Group(); pv.position.set(p.x, y + 1.02, p.z); pv.rotation.y = yg; const inn = new THREE.Group(); inn.userData.dyn = true; const L = w + 1.1, nb = Math.round(L / .6); Mat.redP || (Mat.redP = Pbr.bahan({ color: 0xc4201c }, 'beton')); for (let j = 0; j < nb; j++) { const b = new THREE.Mesh(boxG, j % 2 ? Mat.white : Mat.redP); b.scale.set(L / nb, .14 - j / nb * .05, .06); b.position.x = -(j + .5) * L / nb; inn.add(b); } const cw = new THREE.Mesh(boxG, Mat.dark); cw.scale.set(.5, .34, .2); cw.position.x = .55; inn.add(cw); for (const f of [.35, .7, .97]) { const m = new THREE.Mesh(this.lampG, this.lampM.off); m.scale.setScalar(.6); m.position.set(-L * f, .13, 0); inn.add(m); m.userData.u = f === .7 ? 1 : -1; m.userData.dyn = true; G.lamps.push(m); } pv.add(inn); g.add(pv); G.arms.push(inn);
      }
      // tiang peringatan: silang Andreas ganda, dua lampu merah besar bertudung, kotak empat lampu, corong sirine
      const ml = e * (w / 2 + 1.75), b0 = at(al + e * .5, ml), y0 = surfaceY(b0.X, b0.Z), sx = nx, sz = nz, F = (u, h, f = 0) => [b0.x + sx * u + rx * e * f, y0 + h, b0.z + sz * u + rz * e * f];
      for (let j = 0; j < 12; j++) boxTo(C, b0.x, y0 + .19 + j * .38, b0.z, .14, .38, .14, yaw, j % 2 ? K0 : KH);
      for (const h of c.c <= 4 ? [4.25, 3.72] : [4.0]) for (const d of [-1, 1]) for (const [t, k, f] of [[.21, [.55, .02, .02], .1], [.13, [.9, .9, .88], .15]]) { const A = F(-.68, h - d * .3, f), B = F(.68, h + d * .3, f), dx = new V3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), up = new V3(rx, 0, rz).cross(dx).normalize().multiplyScalar(t / 2); const V = [[A, 1], [B, 1], [B, -1], [A, -1]].map(([Q, s]) => { C.color.push(...k); return C.v(Q[0] + up.x * s, Q[1] + up.y * s, Q[2] + up.z * s, rx * e, 0, rz * e); }); const nn = new V3(C.p[V[1] * 3] - C.p[V[0] * 3], C.p[V[1] * 3 + 1] - C.p[V[0] * 3 + 1], C.p[V[1] * 3 + 2] - C.p[V[0] * 3 + 2]).cross(new V3(C.p[V[2] * 3] - C.p[V[0] * 3], C.p[V[2] * 3 + 1] - C.p[V[0] * 3 + 1], C.p[V[2] * 3 + 2] - C.p[V[0] * 3 + 2])); nn.x * rx * e + nn.z * rz * e > 0 ? C.quad(...V) : C.quad(V[3], V[2], V[1], V[0]); }
      if (jaga) { for (const u of [-1, 1]) { const o = F(u * .42, 3.05, .12), i2 = F(u * .42, 3.05, .02); { const dsk = new Geo(['color', 3]); void dsk; } const N = 14, cn = C.v(...o, rx * e, 0, rz * e); C.color.push(...K0); const rg = []; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; rg.push(C.v(...F(u * .42 + Math.cos(a) * .31, 3.05 + Math.sin(a) * .31, .12), rx * e, 0, rz * e)); C.color.push(...K0); } for (let i = 0; i < N; i++) { C.i.push(cn, rg[i], rg[i + 1]); } boxTo(C, ...F(u * .42, 3.22, .27), .3, .04, .3, yaw, K0); void i2; const l = new THREE.Mesh(this.lampG, this.lampM.off); l.position.set(...F(u * .42, 3.05, .16)); l.userData.u = u; l.userData.big = 1.35; l.scale.setScalar(1.35); g.add(l); G.lamps.push(l); } boxTo(C, ...F(0, 3.05, 0), .9, .1, .08, yaw, K0); boxTo(C, ...F(0, 2.5, .08), .78, .42, .16, yaw, K0); for (const u of [-.25, 0, .25]) boxTo(C, ...F(u, 2.5, .18), .15, .15, .03, yaw, [.22, .03, .02]); const h = F(.1, 4.75, .2), h2 = F(.1, 4.78, .5); beamTo(C, h, h2, .34, [.2, .21, .22]); beamTo(C, h, F(.1, 4.75, -.1), .16, [.3, .3, .3]); }
      // rambu berhenti segi delapan dan papan peringatan di sisi lain jalan
      { const l2 = -e * (w / 2 + 1), p = [[1.6, 0], [1.6, .8], [4, 0], [4, .8], [6.5, 0], [9, 0], [12, 0], [-.6, .6]].map(([a, b]) => at(al + e * a, l2 - e * b)).find(p => !Kota.isi(p.X, p.Z) && !Kota.isi(p.X + rx * e * 2, p.Z + rz * e * 2) && !this.kolong(p.X, p.Z, 1) && !this.kolong(p.X + rx * e * 2, p.Z + rz * e * 2, 1)) || at(al + e * 1.6, l2), y = surfaceY(p.X, p.Z); if (RailIx.dist(p.X, p.Z) > 3) { boxTo(C, p.x, y + 1.4, p.z, .07, 2.9, .07, yaw, [.6, .62, .62]); const m = new THREE.Mesh(this.oct || (this.oct = new THREE.CircleGeometry(.42, 8, Math.PI / 8)), Signs.board('stop', 256, 256, g => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c0171c'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); } g.fill(); g.fillStyle = '#fff'; g.font = '700 98px "Barlow Condensed",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 128, 136); })); const ry = Math.atan2(rx * e, rz * e); m.position.set(p.x + rx * e * .06, y + 2.65, p.z + rz * e * .06); m.rotation.y = ry; m.userData.tetap = true; g.add(m); sign(g, Signs.text('BERHENTI', '#f7f7f4', '#16181a', 256, 72, 60), p.x + rx * e * .06, y + 2.02, p.z + rz * e * .06, .84, .24, ry); const r2 = w >= 5 && [5.2, 8, 11, 14].map(a => at(al + e * a, -l2 + e * 1.4)).find(p => !Kota.isi(p.X, p.Z, 1) && !this.kolong(p.X, p.Z, 1.2) && !World.jalanDi(p.X, p.Z)); if (r2) { const yy = surfaceY(r2.X, r2.Z); for (const u of [-.8, .8]) boxTo(C, r2.x + nx * u, yy + .8, r2.z + nz * u, .07, 1.7, .07, yaw, [.5, .5, .5]); sign(g, Signs.board('awas', 512, 300, (g, W, H) => { g.fillStyle = '#f6c913'; g.fillRect(0, 0, W, H); g.strokeStyle = '#111'; g.lineWidth = 12; g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 78px "Barlow Condensed",Arial,sans-serif'; g.fillText('AWAS KERETA API', W / 2, 74, W - 50); g.font = '700 50px "Barlow Condensed",Arial,sans-serif'; g.fillText('BERHENTI SEJENAK', W / 2, 158, W - 60); g.fillText('TENGOK KANAN DAN KIRI', W / 2, 222, W - 60); }), r2.x, yy + 1.75, r2.z, 1.9, 1.1, ry); } } }
      // patok kuning hitam dan patok beton merah putih
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const p = at(e * (D - .9 - j * .95), s * (w / 2 + .45)); if (RailIx.dist(p.X, p.Z) < 1.75) continue; const y = surfaceY(p.X, p.Z); for (let i = 0; i < 3; i++) boxTo(C, p.x, y + .15 + i * .3, p.z, .14, .3, .14, yaw, j === 0 ? (i % 2 ? [.55, .02, .02] : [.86, .86, .84]) : i % 2 ? K0 : KH); }
      // antrean kendaraan (jalan di kiri); makin dekat palang makin banyak sepeda motor
      let dq = D + 2.6, lp = 0; const n = (jaga ? 5 : 2) + R() * (c.c <= 4 ? 8 : 5) | 0; let mt = jaga ? 2 + R() * 4 | 0 : 0; for (let j = 0; j < mt; j++) { const p = at(e * (D + 2.4 + (j % 2) * .8), e * w / 2 * (j + .7) / (mt + .3)); if (RailIx.dist(p.X, p.Z) > 3) vehicle(C, p.x, surfaceY(p.X, p.Z), p.z, yk, 0, CARCOL[R() * 8 | 0]); } if (mt) dq += 3;
      for (let j = 0; j < n; j++) { const kd = R() < .5 ? 0 : R() < .55 ? 1 : R() < .75 ? 2 : 3, ln = [1.9, 4.4, 4.1, 6.6][kd], la = e * (kd ? w / 4 : w * (.08 + R() * .36)), p = at(e * (dq + ln / 2), la); if (w < 4.5 && kd === 3) continue; if (RailIx.dist(p.X, p.Z) < 3 || !World.jalanDi(p.X, p.Z) && ++lp) { dq += 3; continue; } vehicle(C, p.x, surfaceY(p.X, p.Z), p.z, yk, kd, kd === 2 ? angkot(p.X, R()) : CARCOL[R() * 8 | 0]); if (kd || R() < .5) dq += ln + .9; }
      // gerobak kaki lima dengan payung di tepi jalan
      if (w >= 5) for (let j = 0; j < 2; j++) { const s = j ? 1 : -1, p = at(e * (D + 8 + R() * 9), s * (w / 2 + 2.3)); if (RailIx.dist(p.X, p.Z) < 6 || Stasiun.kena(p.X, p.Z) || Kota.isi(p.X, p.Z, 1.5)) continue; const y = surfaceY(p.X, p.Z), cl = [[.7, .06, .04], [.05, .3, .5], [.8, .5, .04], [.05, .38, .2]][R() * 4 | 0]; boxTo(C, p.x, y + .75, p.z, .8, .7, 1.5, yaw, cl); boxTo(C, p.x, y + 1.45, p.z, .75, .7, 1.4, yaw, [.3, .38, .4]); boxTo(C, p.x, y + 1.85, p.z, .95, .07, 1.65, yaw, [.85, .85, .8]); for (const u of [-.5, .5]) boxTo(C, p.x + rx * u + nx * .35, y + .3, p.z + rz * u + nz * .35, .08, .6, .6, yaw, K0); boxTo(C, p.x + nx * s * .9, y + 1.2, p.z + nz * s * .9, .05, 2.4, .05, yaw, [.7, .7, .7]); cyl(C, p.x + nx * s * .9, y + 2.4, p.z + nz * s * .9, 1.35, .45, 'y', cl, 8, .05); }
      // pos jaga putih beratap pelat, jendela lebar, berdiri di atas umpak
      if (e > 0 && jaga) for (const [dl, ds] of [[1.4, -1], [1.4, 1], [6, -1], [6, 1], [10, -1], [10, 1], [15, -1], [15, 1]]) { const p = at(e * (D + dl), ds * (w / 2 + 4.4)), y = q.y + .1; if (RailIx.dist(p.X, p.Z) < 4.6 || Stasiun.kena(p.X, p.Z, 2) || Kota.isi(p.X, p.Z, 2.6) || this.kolong(p.X, p.Z, 3)) continue; boxTo(C, p.x, y - .6, p.z, 4.2, 1.9, 3.6, q.yaw, [.5, .5, .49]); boxTo(C, p.x, y + 1.75, p.z, 3.4, 2.8, 2.9, q.yaw, [.86, .86, .83]); boxTo(C, p.x, y + .75, p.z, 3.44, .8, 2.94, q.yaw, [.27, .33, .4]); boxTo(C, p.x, y + 2.1, p.z, 3.46, 1.05, 2.2, q.yaw, [.07, .1, .13]); boxTo(C, p.x, y + 2.1, p.z, 2.6, 1.05, 2.96, q.yaw, [.07, .1, .13]); boxTo(C, p.x, y + 3.25, p.z, 5, .3, 4.5, q.yaw, [.5, .52, .54]); boxTo(C, p.x, y + 3.5, p.z, 3.6, .25, 3.1, q.yaw, [.6, .62, .63]); for (const f of [0, Math.PI]) sign(g, Signs.text('POS JAGA PERLINTASAN', '#1d2f6f', '#ffffff', 768, 96, 72), p.x - Math.sin(q.yaw + f) * -1.52, y + 2.9, p.z - Math.cos(q.yaw + f) * -1.52, 2.6, .34, q.yaw + f); break; }
    }
    this.gates.push(G);
  },
  platform(g, C, p, O, k) {
    const n = p.p.length / 2, P = []; for (let i = 0; i < n; i++) P.push(new THREE.Vector2(p.p[i * 2], p.p[i * 2 + 1])); if (THREE.ShapeUtils.isClockWise(P)) P.reverse(); const top = p.y + .95, G = new Geo(['uv', 2]), c0 = Route.near(p.c[0], p.c[1], 80), hgt = (X, Z) => { if (!c0) return top; const r = Route.near(X, Z, 90); return r ? Route.at(r.s, 0, _pq).y + .95 : top; };
    // lantai peron dipotong tiap 8 m supaya tingginya mengikuti rel (rel di stasiun tidak selalu datar)
    const ax = Math.cos(p.a), az = Math.sin(p.a), al = v => (v.x - p.c[0]) * ax + (v.y - p.c[1]) * az, cut = (Q, lim, sg) => { const o = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], da = (al(a) - lim) * sg, db = (al(b) - lim) * sg; if (da >= 0) o.push(a); if (da * db < 0) o.push(a.clone().lerp(b, da / (da - db))); } return o; };
    let a0 = Infinity, a1 = -Infinity; for (const v of P) { a0 = Math.min(a0, al(v)); a1 = Math.max(a1, al(v)); } const nc = Math.max(1, Math.ceil((a1 - a0) / 8)), st8 = (a1 - a0) / nc; for (let k = 0; k < nc; k++) { const Q = cut(cut(P, a0 + k * st8, 1), a0 + (k + 1) * st8, -1); if (Q.length < 3) continue; const b0 = G.c; for (const v of Q) { G.v(v.x - O.x, hgt(v.x, v.y), v.y - O.z, 0, 1, 0); G.uv.push(v.x / 4 % 250, v.y / 4 % 250); } for (const f of THREE.ShapeUtils.triangulateShape(Q, [])) G.i.push(b0 + f[0], b0 + f[2], b0 + f[1]); }
    for (let i = 0; i < n; i++) { const A = P[i], B = P[(i + 1) % n], L = Math.hypot(B.x - A.x, B.y - A.y); if (L < .01) continue; const nx = (B.y - A.y) / L, nz = -(B.x - A.x) / L, m = Math.ceil(L / 8); for (let j = 0; j < m; j++) { const a = A.clone().lerp(B, j / m), b = A.clone().lerp(B, (j + 1) / m), ya = hgt(a.x, a.y), yb = hgt(b.x, b.y), l = L / m, q = [[a, ya], [b, yb], [b, yb - 2.1], [a, ya - 2.1]].map(([v, y], j) => { G.uv.push(j === 1 || j === 2 ? l / 4 : 0, y / 4); return G.v(v.x - O.x, y, v.y - O.z, nx, 0, nz); }); G.quad(q[0], q[1], q[2], q[3]); } }
    // bibir peron di rel utama: tutup celah sampai 1,62 m dari sumbu rel, plus garis kuning
    const inside = (X, Z) => { let r = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j]; if ((a.y > Z) !== (b.y > Z) && X < (b.x - a.x) * (Z - a.y) / (b.y - a.y) + a.x) r = !r; } return r; };
    if (c0 && c0.d < 16) for (const sd of [-1, 1]) { let pv = null; for (let s = c0.s - p.L / 2 - 8; s < c0.s + p.L / 2 + 8; s += 4) { let e = 0; for (let l = 1.3; l < 3.4; l += .1) { const q = Route.at(s, sd * l, _pq); if (inside(q.x, q.z)) { e = l; break; } } if (!e) { pv = null; continue; } const V = l => { const q = Route.at(s, sd * l, {}); return [q.x - O.x, q.y + .95, q.z - O.z]; }, cur = { a: V(1.62), b: V(e + .12), y0: V(2.25), y1: V(2.37), s, e }; if (pv) { if (Math.max(e, pv.e) > 1.72) { const q = [pv.a, pv.b, cur.b, cur.a].map(v => { G.uv.push((v[0] + O.x) / 4 % 250, (v[2] + O.z) / 4 % 250); return G.v(v[0], v[1] + .004, v[2], 0, 1, 0); }); G.quad(...q); const w = [pv.a, cur.a, cur.a, pv.a].map((v, i) => { G.uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? .5 : 0); return G.v(v[0], v[1] - (i > 1 ? 1.4 : 0), v[2], 0, 0, 1); }); G.quad(...w); } const y = [pv.y0, pv.y1, cur.y1, cur.y0].map(v => { G2.color.push(.85, .62, .06); return G2.v(v[0], v[1] + .014, v[2], 0, 1, 0); }); G2.quad(...y); } pv = cur; } }
    const m = new THREE.Mesh(G.build(), Mat.floorD || (Mat.floorD = Pbr.bahan({ ...Pbr.T.lantai, side: THREE.DoubleSide }, 'beton', { nama: 'lantai', kuat: .5, pantul: .6 }))); m.receiveShadow = true; g.add(m);
    if (p.L < 50) return; const ca = Math.cos(p.a), sa = Math.sin(p.a), R = rngOf(p.s), big = DATA.st.find(q => q.n === p.n).stop;
    // titik di sepanjang sumbu peron; ikuti lengkung rel bila dekat rel utama
    const at = (al, la) => { if (c0) { const q = Route.at(clamp(c0.s + al, 1, DATA.len - 1), c0.lat + la, {}); return { x: q.x - O.x, z: q.z - O.z, X: q.x, Z: q.z, yaw: q.yaw, y: q.y + .95 }; } const X = p.c[0] + ca * al - sa * la, Z = p.c[1] + sa * al + ca * la; return { x: X - O.x, z: Z - O.z, X, Z, yaw: Math.atan2(-ca, -sa), y: top }; };
    const col = p.n === 'Gambir' ? [.16, .42, .24] : p.n === 'Bandung' ? [.34, .43, .52] : p.n === 'Jatinegara' || p.n === 'Manggarai' ? [.72, .74, .75] : [.45, .5, .52], span = Math.min(p.L * (big ? .8 : .4), 190), w = clamp(p.W * .92, 3.2, 9);
    for (let a = -span / 2; a < span / 2; a += 8) { const q = at(a + 4, 0), h = big ? 4.6 : 3.8; if (!inside(q.X, q.Z)) continue; if (Stasiun.kena(q.X, q.Z)) { if ((a / 8 | 0) % 2 === 0) { const b = at(a + 1, 0); boxTo(C, b.x, b.y + .42, b.z, .5, .08, 1.8, b.yaw, [.12, .22, .45]); boxTo(C, b.x, b.y + .2, b.z, .3, .4, .1, b.yaw, [.3, .3, .3]); for (const e of [-.62, 0, .62]) People.tambah(b.X + Math.sin(b.yaw) * e, b.Z + Math.cos(b.yaw) * e, .27); } continue; } People.tambah(q.X, q.Z, .17); boxTo(C, q.x, q.y + h / 2, q.z, .24, h, .24, q.yaw, [.7, .71, .7]); for (const e of [-1, 1]) { const u = at(a + 4, e * w / 4); const L = 8.15, c = Math.cos(q.yaw), s = Math.sin(q.yaw), T = (x, y, z) => [q.x + x * c + z * s, q.y + y, q.z - x * s + z * c]; const y0 = h + .1, y1 = h + .75, k4 = [T(0, y0, L / 2), T(e * w / 2, y1, L / 2), T(e * w / 2, y1, -L / 2), T(0, y0, -L / 2)].map(v => { G2.color.push(...col); return G2.v(v[0], v[1], v[2], 0, e ? 1 : 1, 0); }); e > 0 ? G2.quad(k4[0], k4[1], k4[2], k4[3]) : G2.quad(k4[3], k4[2], k4[1], k4[0]); } boxTo(C, q.x, q.y + h - .1, q.z, w * .9, .12, .12, q.yaw, [.6, .61, .6]); if ((a / 8 | 0) % 2 === 0) { const b = at(a + 1, 0); boxTo(C, b.x, b.y + .42, b.z, .5, .08, 1.8, b.yaw, [.12, .22, .45]); boxTo(C, b.x, b.y + .2, b.z, .3, .4, .1, b.yaw, [.3, .3, .3]); for (const e of [-.62, 0, .62]) People.tambah(b.X + Math.sin(b.yaw) * e, b.Z + Math.cos(b.yaw) * e, .27); } const l = new THREE.Mesh(boxG, Mat.lampS || (Mat.lampS = new THREE.MeshBasicMaterial({ color: 0xbfc4c0 }))); l.position.set(q.x, q.y + h - .2, q.z); l.scale.set(.14, .06, 1.3); l.rotation.y = q.yaw; g.add(l); }
    if (G2.c) { const r = new THREE.Mesh(G2.build(), Mat.vc); r.castShadow = true; g.add(r); G2 = new Geo(['color', 3]); }
    // penumpang menunggu
    const L = [], nP = big ? 60 : 10; for (let i = 0; i < nP; i++) for (let t = 0; t < 8; t++) { const q = at((R() - .5) * span, (R() - .5) * w * .8); if (!inside(q.X, q.Z)) continue; const mr = Route.near(q.X, q.Z, 40); if (mr && mr.d < 2.5) continue; L.push({ X: q.X, Z: q.Z, y: hgt(q.X, q.Z), r: R() * 6.28, k: .93 + R() * .14 }); break; }
    this.people.push(People.group(g, null, L, big ? 40 : 0, { seg: k, st: p.n, O, inside, hgt, lat: c0 ? c0.lat : 99 }));
  },
  station(g, C, st, loc) {
    const has = st.side !== 0, sd = has ? st.side : 1; for (const s of has ? [st.a + 34, (st.a + st.b) / 2 + (st.n === 'Padalarang' ? 32 : 9), st.b - 26] : [st.s]) { const q = loc(s, sd * (has ? 3.9 : 5)), b = has ? .95 : -.5; for (const e of [-1, 1]) boxTo(C, q.x + -q.tz * e * 1.41, q.y + b + 1.5, q.z + q.tx * e * 1.41, .09, 3, .09, 0, [.3, .33, .4]); sign(g, Signs.station(st.n, st.elev), q.x, q.y + b + 2.55, q.z, 2.7, .76, q.yaw, true); }
    if (st.stop) { const q = loc(st.b - 12, sd * 2.15); boxTo(C, q.x, q.y + 1.6, q.z, .07, 1.5, .07, 0, [.2, .2, .2]); sign(g, Signs.text('BERHENTI', '#ee6b1f', '#ffffff', 256, 96, 64), q.x, q.y + 2.55, q.z, .8, .32, q.yaw); }
    Stasiun.build(g, C, st, loc);
  },
  // animasi: palang, lampu, penumpang
  tick(dt, tS, T, doors, stName) {
    for (const G of this.gates) { const c = G.c, d = c.s - T.s, act = d > -T.len - 25 && d < Math.max(700, T.v * 32); c.arm = clamp(c.arm + (act ? dt : -dt) * .35, 0, 1); c.act = act; for (const a of G.arms) { a.rotation.z = -(1 - smooth(0, 1, c.arm)) * 1.35; } const bl = act ? (Math.floor(tS * 2) % 2 ? 1 : -1) : 0; for (const l of G.lamps) l.material = bl === l.userData.u ? this.lampM.R : this.lampM.off; }
    People.waktu.value = tS % 3600;
    for (const P of this.people) People.tick(P, dt, T, doors && P.st === stName);
  },
};
let G2 = new Geo(['color', 3]); const _pq = {};
