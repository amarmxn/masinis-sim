/* Bangunan stasiun. Letak dan ukuran denah: bangunan nyata di OpenStreetMap (Overture Maps).
   Bentuk, warna, dan atap: dibuat ulang dari foto stasiun aslinya (tautan di README). */
'use strict';
const WH = [.86, .86, .83], WH2 = [.74, .74, .71], ABU = [.33, .35, .37], DK = [.075, .085, .095], GL = [.07, .115, .14], STL = [.13, .14, .15], CRM = [.85, .79, .64], BATA = [.42, .13, .075], MINT = [.22, .52, .47], NAVY = [.02, .045, .19], KUN = [.86, .58, .03];
const GENT = rgb('#9c6048'), GENTT = rgb('#5e463d'), SENG = rgb('#8f989b'), SENGP = rgb('#c9cfd1');
/* bingkai lokal: u = sepanjang rel (selalu ke arah barat), v = menjauh dari rel, y = dari kepala rel */
class Bingkai {
  constructor(g, C, D, q, m, sg) { Object.assign(this, { g, C, D, X: q.x, Y: q.y, Z: q.z, yaw: q.yaw, fx: -Math.sin(q.yaw) * m, fz: -Math.cos(q.yaw) * m, vx: Math.cos(q.yaw) * sg, vz: -Math.sin(q.yaw) * sg }); }
  p(u, y, v) { return [this.X + this.fx * u + this.vx * v, this.Y + y, this.Z + this.fz * u + this.vz * v]; }
  box(u, y, v, lu, h, lv, c) { const q = this.p(u, y + h / 2, v); boxTo(this.C, q[0], q[1], q[2], lv, h, lu, this.yaw, c); return this; }
  beam(a, b, t, c) { beamTo(this.C, this.p(...a), this.p(...b), t, c); }
  // bidang datar; l = lapis tekstur (4 genteng, 5 seng, 6 beton) atau tanpa tekstur
  poly(P, c, l, sc = 2.2) {
    const Q = P.map(a => this.p(...a)), G = l === undefined ? this.C : this.D, a = new V3(...Q[1]).sub(new V3(...Q[0])), b = new V3(...Q[2]).sub(new V3(...Q[0])), n = new V3().crossVectors(a, b).normalize(), e = a.clone().normalize(), f = new V3().crossVectors(n, e);
    if (n.y < -.02) { n.negate(); Q.reverse(); } const k = Q.map(q => { const i = G.v(q[0], q[1], q[2], n.x, n.y, n.z); G.color.push(...c); if (l !== undefined) { const w = new V3(...q).sub(new V3(...Q[0])); G.fuv.push(w.dot(e) / sc, Math.abs(w.dot(f)) / sc, l + .01); } return i; }); for (let i = 1; i < k.length - 1; i++) G.i.push(k[0], k[i], k[i + 1]);
  }
  // atap: ax 'u' bubungan sejajar rel, 'v' melintang; hip 0 = pelana
  atap(u, y, v, lu, lv, rise, { ax = 'u', hip = 0, ov = .7, c = GENT, l = 4, w = WH, sof = WH2 } = {}) {
    const A = (ax === 'u' ? lu : lv) / 2, B = (ax === 'u' ? lv : lu) / 2, T = (a, h, b) => ax === 'u' ? [u + a, y + h, v + b] : [u + b, y + h, v + a], O = A + ov, W = B + ov, d = -rise * ov / B, sc = l === 5 ? 4 : 2.2, r = O - hip * (1 + ov / B);
    for (const e of [1, -1]) { this.poly([T(-O, d, W * e), T(O, d, W * e), T(r, rise, 0), T(-r, rise, 0)], c, l, sc); if (hip) this.poly([T(O * e, d, -W), T(O * e, d, W), T(r * e, rise, 0)], c, l, sc); else this.poly([T(A * e, 0, -B), T(A * e, 0, B), T(A * e, rise, 0)], w); }
    this.poly([T(-O, d - .03, -W), T(O, d - .03, -W), T(O, d - .03, W), T(-O, d - .03, W)], sof);
    if (l === 4) this.beam(T(-r, rise + .04, 0), T(r, rise + .04, 0), .22, c.map(k => k * .7));
  }
  // jendela pada bidang v; f arah hadap (+1 jalan, -1 rel)
  win(u, y, v, w, h, f, fr = WH, kisi = 1, gl = GL) { this.box(u, y - .08, v, w + .22, h + .16, .1, fr); this.box(u, y, v + f * .045, w, h, .04, gl); for (let i = 1; i <= kisi; i++) this.box(u - w / 2 + w * i / (kisi + 1), y, v + f * .06, .06, h, .05, fr); }
  arch(u, y, v, w, h, f, c = GL, fr = WH, t = .16) { const S = (W, H, o, k) => { const P = [[u - W / 2, y, v + o], [u + W / 2, y, v + o]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; P.push([u + Math.cos(a) * W / 2, y + H - W / 2 + Math.sin(a) * W / 2, v + o]); } this.poly(P, k); }; S(w + 2 * t, h + t, f * .03, fr); S(w, h, f * .06, c); }
  ends(u, y, lu, v0, v1, n, w, h, fr) { for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const v = v0 + (v1 - v0) * (i + .5) / n; this.box(u + e * (lu / 2 + .03), y, v, .08, h, w, fr || GL); } }
  tulis(m, u, y, v, w, h, f) { const q = this.p(u, y, v); sign(this.g, m, q[0], q[1], q[2], w, h, Math.atan2(this.vx * f, this.vz * f)); }
  kai(n, u, y, v, h, f, bg = '#f1f1ee', fg = '#1d2f6f') { const w = 262 + n.length * 60; this.tulis(Signs.board('kai' + n + bg, w, 128, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); kai(g, 14, 104, 80); txt(g, n, 252, 68, 104, fg, 'left', 600); }), u, y, v, h * w / 128, h, f); }
  pohon(L, k = 2) { const G = this.g.position, a = []; L.forEach(([u, v, s], i) => { const q = this.p(u, -.5, v); a.push(q[0], q[1], q[2], s, i * 2.4, hash(i, L.length)); }); Ins.tanam(this.g, 'p' + k, G.x, G.z, a, (c, v) => { c[0] = .9 + v * .2; c[1] = .95 + v * .1; c[2] = .9; }); }
  alas(lu, lv, v = 0) { this.box(0, -3, v, lu, 3.95, lv, [.42, .42, .41]); }
}
const Bangun = {
  // Bandung selatan, 1928: sayap dua lantai bergaris mendatar, balok tengah tinggi dengan jendela tegak
  bdgSelatan(B, L, D) {
    const w = (L - 30) / 2, f0 = -D / 2, f1 = D / 2; B.alas(L, D);
    for (const e of [-1, 1]) { const c = e * (15 + w / 2); B.box(c, .95, 0, w, 7.4, D - 5, WH); B.box(c, .95, 0, w + .1, .9, D - 4.9, ABU); for (const y of [4.55, 8.1]) B.box(c, y, 0, w + .7, .32, D - 4.1, WH2); B.box(c, 8.4, 0, w, .7, D - 5, WH); for (let i = 0; i < w / 4.6 - 1; i++) for (const f of [-1, 1]) { const u = e * (18 + i * 4.6), v = f * (D / 2 - 2.5); B.win(u, 5.5, v, 2.6, 1.7, f, WH2, 2); if (f < 0 && i % 3 === 1) B.box(u, .95, v + f * .06, 2.2, 2.6, .1, [.16, .2, .3]); else B.win(u, 2.1, v, 2.6, 1.7, f, WH2, 2); }
      B.box(e * 17, .95, 0, 5, 10.6, D - 2, WH); B.box(e * 17, 11.4, 0, 5.4, .3, D - 1.6, WH2); B.ends(e * (15 + w / 2), 5.5, w, -5, 5, 3, 1.6, 1.7); }
    B.box(0, .95, 0, 29, 13.4, D, WH); B.box(0, 14.2, 0, 30, .45, D + 1, WH2); B.box(0, 14.6, 0, 27, .9, D - 2, WH); for (let i = 0; i < 30; i++) for (const v of [f0, f1]) B.box(-14 + i * .97, 13.4, v, .4, .5, .3, WH2);
    for (const f of [-1, 1]) for (let i = 0; i < 9; i++) { const u = -9.6 + i * 2.4; B.box(u, 5.2, f * D / 2 + f * .03, 1.7, 7.4, .1, GL); for (let j = 1; j < 6; j++) B.box(u, 5.2 + j * 1.24, f * D / 2 + f * .07, 1.7, .08, .08, WH2); B.box(u, 5.2, f * D / 2 + f * .07, .07, 7.4, .08, WH2); }
    B.box(0, 4.3, f1 + 3.4, 34, .55, 7.4, WH); for (const u of [-15, -7, 7, 15]) B.box(u, -.5, f1 + 6.4, .5, 5, .5, WH); B.box(0, -.4, f1 + .06, 22, 4.4, .1, DK); B.kai('Bandung', 0, 5.75, f1 + 7.05, 1.7, 1);
    B.kai('Bandung', 0, 4.1, f0 - .12, 1.1, -1); B.box(0, 5, f0 - 1.1, L - 6, .22, 2.4, WH2);
    // monumen lokomotif uap di halaman
    const m = 24, v = f1 + 24; const q = B.p(m, .1, v); cyl(B.C, q[0], q[1], q[2], 6.2, 1.3, 'y', [.33, .33, .32], 22); B.box(m, .75, v, 7.4, .5, 1.7, [.25, .03, .03]); { const a = B.p(m - 3, 2.2, v), b = B.p(m + 1.4, 2.2, v); beamTo(B.C, a, b, 1.25, [.03, .03, .035]); } B.box(m + 2.3, 1.2, v, 2, 2.6, 2, [.03, .03, .035]); B.box(m + 2.3, 3.8, v, 2.5, .16, 2.4, [.03, .03, .035]); B.box(m - 2.5, 2.6, v, .4, 1.3, .4, [.03, .03, .035]); B.box(m - .6, 2.6, v, .6, .7, .6, [.3, .2, .05]); for (const u of [-2.4, -.9, .6]) for (const e of [-1, 1]) { const c = B.p(m + u, 1.25, v + e * .9); boxTo(B.C, c[0], c[1], c[2], .12, 1.05, 1.05, B.yaw, [.25, .03, .03]); }
    B.box(0, -1.1, f1 + 19, L * .62, 1.05, 34, [.2, .2, .205]); B.pohon([[-30, f1 + 12, 1], [-42, f1 + 15, 1.15], [42, f1 + 12, 1.1], [54, f1 + 14, .95], [12, f1 + 32, 1], [36, f1 + 32, 1.1]]);
  },
  // Bandung utara (Kebon Kawung): atap limas bertingkat gelap dan jendela kipas setengah lingkaran
  bdgUtara(B, L, D) {
    const f1 = D / 2; B.alas(L, D); B.box(0, .95, 0, L, 4.6, D - 8, WH); for (const f of [-1, 1]) for (let i = 0; i < 18; i++) { const u = -L / 2 + 3 + i * (L - 6) / 17; if (Math.abs(u) > 9) B.arch(u, .95, f * (D / 2 - 4), 2.6, 3.6, f, DK, ABU); } B.atap(0, 5.55, 0, L, D - 8, 2.4, { hip: 9, c: GENTT, ov: 1.6 });
    B.box(0, .95, 0, 30, 11.6, 22, WH); for (const e of [-1, 1]) for (const f of [-1, 1]) B.box(e * 12.6, .95, f * 11, 3.4, 11.6, .7, ABU); for (const f of [-1, 1]) B.box(0, 7.3, f * 11, 30, .4, .8, ABU); B.atap(0, 12.55, 0, 30, 22, 2, { hip: 6, c: GENTT, ov: 2.6, sof: [.6, .56, .48] }); B.box(0, 13.6, 0, 19, 2, 12, WH); B.atap(0, 15.4, 0, 19, 12, 4.2, { hip: 5.5, c: GENTT, ov: 2, sof: [.6, .56, .48] });
    for (const f of [-1, 1]) { B.arch(0, 7.9, f * 11.05, 8.4, 4.1, f, GL, ABU, .35); for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; B.beam([0, 7.9, f * 11.14], [Math.cos(a) * 4.1, 7.9 + Math.sin(a) * 4.1, f * 11.14], .1, WH); } for (const e of [-1, 1]) B.win(e * 8, 8.2, f * 11, 3.4, 2.6, f, ABU, 2); }
    const v = f1 + 1; B.box(0, 5, v, L + 8, .25, 11, [.45, .5, .52]); for (let i = 0; i < 12; i++) { const u = -L / 2 + i * L / 11; B.box(u, -.5, v + 4.5, .35, 5.5, .35, ABU); B.beam([u, 4, v + 4.5], [u + 1.6, 5, v + 4.5], .16, ABU); } B.kai('Bandung', 0, 6, v + 5.6, 1.7, 1); B.kai('Bandung', 0, 6.3, -D / 2 + 3.9, 1.2, -1); B.pohon([[-24, f1 + 14, .9], [-10, f1 + 15, .8], [12, f1 + 14, .85], [28, f1 + 15, .9]]);
  },
  aula(B, L, D) { B.alas(L, D); B.box(0, .95, 0, L, 5.6, D, [.62, .66, .68]); for (const f of [-1, 1]) for (let i = 0; i < L / 4 - 1; i++) B.box(-L / 2 + 4 + i * 4, 1.4, f * (D / 2 + .03), 3.4, 4.2, .08, GL); B.box(0, 6.55, 0, L + 2, .5, D + 3, SENGP); B.box(0, 7, 0, L + 1, .3, D + 2, [.5, .04, .05]); },
  // Cimahi: pelana beruang tiga jendela lengkung, lis hijau toska, atap genteng jingga
  cimahi(B, L, D) {
    const f0 = -D / 2 + 3; B.alas(L, D); B.box(0, .95, 1.5, L - 2, 4.3, D - 7, WH); B.box(0, .95, 1.5, L - 1.9, .9, D - 6.9, ABU); B.atap(0, 5.25, 1.5, L - 2, D - 7, 3.3, { hip: 0, c: GENT, ov: 1 });
    for (const e of [-1, 0, 1]) { const u = e * (L / 2 - 8), w = e ? 12 : 15; B.box(u, .95, 1.5, w, 5.2, D - 4, WH); B.atap(u, 6.15, 1.5, D - 4, w, 3.6, { ax: 'v', c: GENT, ov: .9 }); void 0; for (const f of [-1, 1]) { const v = 1.5 + f * ((D - 4) / 2); for (const i of [-1, 0, 1]) B.arch(u + i * 3, 4.3, v, 2.2, i ? 1.9 : 2.5, f, GL, MINT, .2); B.beam([u - w / 2 - .8, 5.9, v + f * .95], [u, 9.75, v + f * .95], .26, MINT); B.beam([u + w / 2 + .8, 5.9, v + f * .95], [u, 9.75, v + f * .95], .26, MINT); for (const i of [-1, 1]) B.box(u + i * 3.4, .95, v + f * .05, 1.5, 2.7, .08, MINT); } }
    for (let i = 0; i < (L - 4) / 4.5; i++) { const u = -L / 2 + 3 + i * 4.5; B.box(u, .95, f0 - 2.6, .16, 3.1, .16, MINT); B.beam([u, 3.3, f0 - 2.6], [u + .8, 4, f0 - 2.6], .08, MINT); B.beam([u, 3.3, f0 - 2.6], [u - .8, 4, f0 - 2.6], .08, MINT); } B.poly([[-L / 2, 3.95, f0 - 3.2], [L / 2, 3.95, f0 - 3.2], [L / 2, 4.6, f0 + 1], [-L / 2, 4.6, f0 + 1]], [.42, .45, .46], 5, 4);
    const v = D / 2 + 3; B.atap(0, 5, v, 9, 11, 2.6, { ax: 'v', c: [.35, .62, .58], l: 5, w: [.35, .62, .58], ov: .5 }); for (const u of [-5, 5]) for (const k of [-3.5, 3.5]) B.box(u, -.5, v + k, .3, 5.5, .3, MINT); B.kai('Cimahi', 0, 5.4, v + 5.6, 1.2, 1); B.kai('Cimahi', 0, 3.95, f0 - 3.3, .8, -1);
  },
  // Padalarang lama: panjang putih, pintu lengkung, dasar abu gelap, bagian tengah meninggi dengan bendera
  padalarang(B, L, D) {
    const f0 = -D / 2; B.alas(L, D); B.box(0, .95, 0, L, 4.4, D, WH); B.box(0, .95, 0, L + .12, 1, D + .12, ABU); B.atap(0, 5.35, 0, L, D, 2.7, { hip: 4, c: rgb('#8a4a35'), ov: .9 }); for (const f of [-1, 1]) for (let i = 0; i < L / 4.4 - 1; i++) { const u = -L / 2 + 4 + i * 4.4; B.arch(u, i % 2 ? 1.9 : .97, f * D / 2 + f * .05, 1.6, i % 2 ? 2 : 3, f, i % 2 ? GL : [.09, .06, .045], WH2, .2); }
    B.box(0, .95, 0, 11, 6.3, D + .6, WH); B.box(0, 7.2, 0, 11.8, .35, D + 1.4, WH2); B.poly([[-5.5, 7.5, D / 2 + .3], [5.5, 7.5, D / 2 + .3], [0, 9.2, D / 2 + .3]], WH); B.poly([[-5.5, 7.5, f0 - .3], [5.5, 7.5, f0 - .3], [0, 9.2, f0 - .3]], WH); for (const f of [-1, 1]) for (const u of [-3.4, 0, 3.4]) B.arch(u, .97, f * (D / 2 + .32), 2.2, 3.5, f, DK, WH2, .2);
    B.box(0, 9, 0, .1, 6, .1, WH); B.box(1.25, 14.2, 0, 2.4, .7, .04, [.62, .01, .02]); B.box(1.25, 13.5, 0, 2.4, .7, .04, WH); B.kai('Padalarang', 0, 5.7, D / 2 + .5, 1.05, 1); B.pohon([[-20, D / 2 + 9, 1.25], [-11, D / 2 + 9, 1.35], [12, D / 2 + 9, 1.3], [21, D / 2 + 9, 1.2]]);
  },
  // Kiaracondong selatan: menara tengah berundak dengan jendela tegak, sayap berjendela kotak, kanopi jingga
  kiaracondong(B, L, D) {
    const f1 = D / 2; B.alas(L, D); B.box(0, .95, 0, L, 5.6, D - 3, WH); B.box(0, 6.5, 0, L + .5, .3, D - 2.4, WH2); for (const f of [-1, 1]) for (let i = 0; i < L / 3.6 - 1; i++) { const u = -L / 2 + 3 + i * 3.6; if (Math.abs(u) > 13) { B.win(u, 4.7, f * (D / 2 - 1.5), 1.3, 1.2, f, WH2, 0); B.win(u, 2, f * (D / 2 - 1.5), 1.7, 1.6, f, WH2, 1); } }
    B.box(0, .95, 0, 25, 9.4, D - 1, WH); B.box(0, .95, 0, 12.5, 13, D, WH); B.box(0, 13.9, 0, 13.2, .35, D + .7, ABU); B.box(0, 10.3, 0, 25.6, .3, D - .4, ABU); for (const f of [-1, 1]) { for (const e of [-1, 1]) for (const k of [8, 10.5]) B.box(e * k, 5.4, f * (D / 2 - .47), .7, 3.8, .1, GL); for (let i = 0; i < 6; i++) B.box(-3 + i * 1.2, 5.3, f * (D / 2 + .03), .85, 4.6 - Math.abs(i - 2.5) * .3, .1, GL); B.kai('Kiaracondong', 0, 12, f * (D / 2 + .1), 1.05, f); }
    B.box(0, 4.2, f1 + 3, L * .8, .8, 7, [.72, .2, .05]); for (let i = 0; i < 12; i++) B.box(-L * .38 + i * L * .069, -.5, f1 + 6, .35, 4.8, .35, WH);
  },
  // Gedebage: gedung kuning putih, menara kotak berpola silang dengan atap runcing
  gedebage(B, L, D) {
    B.alas(L, D); const Y = [.83, .5, .04]; B.box(-4, .95, 0, L - 8, 8, D - 4, Y); B.box(-6, .95, 0, L - 20, 8.8, D - 2, WH); for (const y of [4.6, 9]) B.box(-4, y, 0, L - 7.6, .3, D - 3.2, WH); for (const f of [-1, 1]) for (let i = 0; i < 8; i++) for (const y of [2, 5.8]) B.box(-L / 2 + 5 + i * 3.7, y, f * (D / 2 - .96), 2.9, 1.9, .12, GL);
    const u = L / 2 - 5, s = 8.4; B.box(u, .95, 0, s, 15, s, [.6, .63, .64]); for (const [f, ax] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const P = (a, y) => ax ? [u + f * (s / 2 + .1), y, a] : [u + a, y, f * (s / 2 + .1)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const a = -s / 2 + i * s / 4, y = 4.6 + j * 2.1; B.beam(P(a, y), P(a + s / 4, y + 2.1), .22, WH); B.beam(P(a + s / 4, y), P(a, y + 2.1), .22, WH); } for (const a of [-s / 2, s / 2]) B.beam(P(a, .95), P(a, 16), .5, WH); }
    B.box(u, 15.6, 0, s + 1, 1.2, s + 1, Y); B.atap(u, 16.8, 0, s, s, 4.6, { hip: 4.1, c: [.16, .17, .18], l: 5, ov: 1.4 }); B.box(u, 21, 0, .12, 4, .12, ABU); B.kai('Gedebage', u, 14.2, s / 2 + .35, .95, 1); B.kai('Gedebage', u, 14.2, -s / 2 - .35, .95, -1); B.box(-4, 4, -D / 2 - 1.2, L - 6, .25, 4.6, STL);
  },
  // Rancaekek: tembok putih dasar abu biru, genteng tua, tiang penyangga miring berbentuk V
  rancaekek(B, L, D) { B.alas(L, D); B.box(0, .95, 1, L, 4, D - 8, WH); B.box(0, .95, 1, L + .1, 1.1, D - 7.9, [.24, .3, .37]); B.atap(0, 4.95, 0, L, D - 5, 4, { hip: 3, c: GENTT, ov: 1.8 }); for (const f of [-1, 1]) for (let i = 0; i < L / 4.4 - 1; i++) { const u = -L / 2 + 4 + i * 4.4, v = 1 + f * (D - 8) / 2; if (i % 3 === 1) B.box(u, .95, v + f * .05, 1.8, 2.8, .08, [.03, .12, .33]); else B.win(u, 2.1, v, 1.7, 1.7, f, [.5, .56, .58], 3, [.3, .36, .38]); const e = f * ((D - 5) / 2 + 1.5); B.beam([u - 1.7, 5, e], [u, .95, f * (D - 8) / 2 + f * 2.2 + 1], .2, CRM); B.beam([u + 1.7, 5, e], [u, .95, f * (D - 8) / 2 + f * 2.2 + 1], .2, CRM); } for (const u of [-6, 6]) B.box(u, .95, D / 2 - .6, 1, 3.6, 1, BATA); B.kai('Rancaekek', 0, 4.35, D / 2 + .2, .9, 1); B.kai('Rancaekek', 0, 4.1, -D / 2 + 1.9, .8, -1); },
  // rumah stasiun kecil: putih, dasar abu, jendela krepyak, atap genteng atau seng putih
  kecil(B, L, D, n, o = {}) {
    B.alas(L + 2, D + 3, 0); B.box(0, .95, 0, L, 3.5, D, o.c || WH); B.box(0, .95, 0, L + .1, 1, D + .1, o.d || ABU); B.atap(0, 4.45, 0, L, D, o.r || Math.min(3, D * .36), { hip: o.hip === undefined ? 2.4 : o.hip, c: o.a || GENTT, l: o.l || 4, ov: 1.1 }); for (const f of [-1, 1]) for (let i = 0; i < (L - 2) / 3; i++) { const u = -L / 2 + 2 + i * 3; if (i % 3 === 1) B.box(u, .95, f * (D / 2 + .05), 1.3, 2.5, .08, o.p || [.15, .24, .3]); else B.win(u, 2.05, f * D / 2, 1.4, 1.5, f, o.k || WH2, 1); }
    const v = -D / 2 - 2.1; B.poly([[-L / 2, 3.7, v - .3], [L / 2, 3.7, v - .3], [L / 2, 4.4, -D / 2], [-L / 2, 4.4, -D / 2]], [.45, .47, .48], 5, 4); for (let i = 0; i <= L / 5; i++) B.box(-L / 2 + .3 + i * (L - .6) / Math.floor(L / 5), .95, v, .15, 2.8, .15, WH); B.kai(n, 0, 3.85, -D / 2 - .12 - 2.35, .62, -1); B.kai(n, 0, 3.9, D / 2 + .15, .8, 1);
  },
  // gedung kolonial besar di lintas utara
  kolonial(B, L, D, n) { B.alas(L, D); const h = 5; B.box(0, .95, 0, L, h, D - 2, WH); B.box(0, .95, 0, L + .1, 1, D - 1.9, ABU); B.atap(0, .95 + h, 0, L, D - 2, Math.min(5, D * .3), { hip: D * .35, c: GENTT, ov: 1.4 }); for (const f of [-1, 1]) for (let i = 0; i < L / 4.6 - 1; i++) { const u = -L / 2 + 4 + i * 4.6; B.arch(u, i % 2 ? 2 : .97, f * (D / 2 - 1), 1.7, i % 2 ? 2.2 : 3.2, f, GL, WH2, .2); } B.box(0, .95, 0, 13, h + 1.6, D, WH); B.atap(0, 2.55 + h, 0, D, 13, 4.2, { ax: 'v', c: GENTT, ov: 1 }); for (const f of [-1, 1]) { B.kai(n, 0, 6.4, f * (D / 2 + .1), 1, f); for (const u of [-4, 0, 4]) B.arch(u, .97, f * D / 2, 2.2, 3.8, f, DK, WH2, .2); } if (n === 'Jatinegara') { B.box(0, 10, 0, 3, 4, 3, WH); B.atap(0, 14, 0, 3, 3, 3.6, { hip: 1.4, c: GENTT, ov: .6 }); } },
};
/* tiap stasiun: j = peta Bandung-Gambir, r = peta Bandung Raya; [s, geser ke kanan, panjang, lebar] dari denah nyata */
const STN = {
  Bandung: [{ f: 'bdgSelatan', j: [258, -21, 187, 21], r: [15263, 15, 187, 21], hal: 36 }, { f: 'bdgUtara', j: [214, 80, 81, 37], r: [15307, -87, 81, 37], hal: 14 }, { f: 'aula', j: [299, 85, 76, 16], r: [15223, -92, 76, 16] }],
  Cimahi: [{ f: 'cimahi', j: [8434, -34, 63, 17], r: [7086, 29, 63, 17], hal: 10 }], Padalarang: [{ f: 'padalarang', j: [14940, -30.5, 53, 10], r: [579, 11.5, 53, 10], hal: 12 }],
  Kiaracondong: [{ f: 'kiaracondong', r: [20359, 14.5, 98, 17], hal: 12 }, { f: 'kolonial', n: 'Kiaracondong', r: [20311, -50, 118, 24] }], Gedebage: [{ f: 'gedebage', r: [25393, 17, 42, 21] }], Rancaekek: [{ f: 'rancaekek', r: [33213, 17, 52, 21], hal: 6 }],
  Cikudapateuh: [{ f: 'kecil', r: [17963, 10.5, 24, 7], o: { a: SENG, l: 5, d: [.3, .36, .43], hip: 0 } }], Cimindi: [{ f: 'kecil', j: [5365, -15.5, 40, 8], r: [10156, 10.5, 40, 8], o: { a: [.78, .8, .82], l: 5, d: [.2, .25, .31], hip: 0 } }],
  Haurpugur: [{ f: 'kecil', r: [38262, 13, 26, 8], o: {} }], Cicalengka: [{ f: 'kecil', r: [42439, 24, 30, 9], o: { d: BATA, a: GENT } }], Cimekar: [{ f: 'kecil', r: [28040, 11.5, 20, 8], o: { a: SENG, l: 5, r: 2.6 } }], Gadobangkong: [{ f: 'kecil', j: [11765, -13, 22, 7], r: [3755, 11, 22, 7], o: {} }],
  Sasaksaat: [{ f: 'kecil', j: [29288, 8, 30, 7] }], Maswati: [{ f: 'kecil', j: [33934, -11, 19, 8] }], Plered: [{ f: 'kecil', j: [52614, -17, 31, 9] }], Sukatani: [{ f: 'kecil', j: [56680, 10, 23, 8] }], Cibungur: [{ f: 'kecil', j: [81694, 10, 22, 7] }], Dawuan: [{ f: 'kecil', j: [92568, -22, 24, 9] }], Klari: [{ f: 'kecil', j: [103467, -32, 28, 12] }], Kedunggedeh: [{ f: 'kecil', j: [116521, -24, 36, 10] }],
  Purwakarta: [{ f: 'kolonial', j: [70275, -28, 74, 20], hal: 10 }], Cikampek: [{ f: 'kolonial', j: [89332, -36, 80, 16] }], Karawang: [{ f: 'kolonial', j: [110550, -18, 76, 15], hal: 8 }], Jatinegara: [{ f: 'kolonial', j: [161386, -39, 60, 16], hal: 8 }],
};
/* bangunan melayang di atas rel: [s, geser, panjang, lebar melintang, gaya] */
const ATAS = {
  Gadobangkong: { j: [11802, -4, 14, 26], r: [3717, 4, 14, 26], g: 'putih' }, Cimekar: { r: [28085, -3, 18, 26], g: 'limas' }, Haurpugur: { r: [38294, -3, 20, 18], g: 'merah' }, Cicalengka: { r: [42482, 7, 20, 52], g: 'kaca' }, Kiaracondong: { r: [20244, -15, 14, 47], g: 'baja' }, Cimahi: { j: [8385, 2, 7, 52], r: [7135, -6, 7, 52], g: 'baja' }, Padalarang: { j: [15019, -22, 9, 40], r: [500, 3, 9, 40], g: 'baja' },
  Cikarang: { j: [129746, -22, 44, 73], g: 'krl' }, 'Metland Telagamurni': { j: [133582, 0, 16, 40], g: 'krl' }, Cibitung: { j: [136676, -7, 30, 34], g: 'krl' }, Tambun: { j: [139812, -14, 34, 34], g: 'krl' }, 'Bekasi Timur': { j: [144188, -8, 40, 32], g: 'krl' }, Bekasi: { j: [146598, -20, 60, 76], g: 'krl' }, Kranji: { j: [149115, -12, 40, 39], g: 'krl' }, Cakung: { j: [152249, -12, 22, 48], g: 'krl' }, 'Klender Baru': { j: [153613, -9, 40, 37], g: 'krl' }, Buaran: { j: [155492, -10, 40, 36], g: 'krl' }, Klender: { j: [158158, -10, 40, 42], g: 'krl' },
};
/* atap peron besar: rentang [geser kiri, kanan, mulai, sampai, tinggi tepi, tinggi bubungan] relatif terhadap titik stasiun, warna atap dan baja */
const SHED = {
  Bandung: { j: [[-9.5, 10, -95, 95, 6.4, 9.6], [10, 34, -95, 95, 6.4, 10]], r: [[-17.5, 3.6, -95, 95, 6.4, 9.6], [-41, -17.5, -95, 95, 6.4, 10]], c: [.3, .31, .31], b: [.09, .085, .08], k: WH },
  Cimahi: { j: [[-9, 19, -34, 34, 5.6, 8.4]], r: [[-22, 6, -34, 34, 5.6, 8.4]], c: SENG, b: [.4, .42, .43], k: [.55, .57, .58] }, Padalarang: { j: [[-23.5, 1.5, -112, -48, 5.8, 8.6]], r: [[-16, 5, 50, 112, 5.8, 8.6]], c: [.5, .52, .52], b: [.36, .37, .37], k: WH },
  Kiaracondong: { r: [[-17, 5.5, -44, 52, 5.6, 8.2]], c: [.62, .62, .6], b: [.3, .055, .075], k: [.52, .55, .57] }, Purwakarta: { j: [[-16, 6, -96, 96, 5.6, 8.4]], c: SENG, b: ABU, k: WH2 }, Cikampek: { j: [[-26, 9, -46, 46, 6, 9.4]], c: SENG, b: ABU, k: WH2 }, Jatinegara: { j: [[-20, 14, -70, 70, 6.2, 10]], c: [.33, .34, .34], b: [.1, .1, .1], k: WH2 }, Manggarai: { j: [[-20, 18, -100, 100, 8.4, 12]], c: SENGP, b: WH2, k: WH }, Gambir: { j: [[-20, 20, -110, 110, 6.6, 11.5]], c: rgb('#7a4a2c'), b: [.1, .36, .16], k: [.23, .55, .17], bulat: 1 }, Cikini: { j: [[-10, 10, -90, 90, 6.4, 8.6]], c: rgb('#8a5636'), b: [.5, .47, .4], k: [.7, .66, .55], bulat: 1 }, Gondangdia: { j: [[-10, 10, -90, 90, 6.4, 8.6]], c: rgb('#8a5636'), b: [.5, .47, .4], k: [.7, .66, .55], bulat: 1 },
};
const Stasiun = {
  kunci() { return G.peta === 'raya' ? 'r' : 'j'; },
  // daerah yang dipakai model, supaya bangunan umum di petak tidak menumpuk
  init() { const k = this.kunci(), Z = this.Z = []; const add = (s, l, L, W, m = 1.5) => { const q = Route.at(s, l, {}); Z.push([q.x, q.z, q.tx, q.tz, L / 2 + m, W / 2 + m]); }; for (const n in STN) for (const b of STN[n]) if (b[k]) { const [s, l, L, W] = b[k], h = b.hal || 0; add(s, l + Math.sign(l) * h / 2, L, W + h, 2); } for (const n in ATAS) if (ATAS[n][k]) add(...ATAS[n][k]); for (const n in SHED) if (SHED[n][k]) { const st = DATA.st.find(q => q.n === n); if (st) for (const a of SHED[n][k]) add(st.s + (a[2] + a[3]) / 2, (a[0] + a[1]) / 2, a[3] - a[2], a[1] - a[0]); } if (Kcic.on) Z.push(...Kcic.zona()); },
  kena(x, z, r = 0) { for (const a of this.Z) { const dx = x - a[0], dz = z - a[1]; if (Math.abs(dx) > 150 || Math.abs(dz) > 150) continue; if (Math.abs(dx * a[2] + dz * a[3]) < a[4] + r && Math.abs(dz * a[2] - dx * a[3]) < a[5] + r) return true; } return false; },
  build(g, C, st, loc) {
    this.E = new Geo(['color', 3]); const k = this.kunci(), m = k === 'r' ? -1 : 1, D = new Geo(['color', 3], ['fuv', 3]);
    for (const b of STN[st.n] || []) if (b[k]) { const [s, l, L, W] = b[k], B = new Bingkai(g, C, D, loc(s, l), m, Math.sign(l)); Bangun[b.f](B, L, W, b.n || st.n, b.o); }
    if (ATAS[st.n] && ATAS[st.n][k]) this.atas(g, C, D, st, loc, ...ATAS[st.n][k], ATAS[st.n].g, m);
    if (SHED[st.n] && SHED[st.n][k]) for (const a of SHED[st.n][k]) this.shed(C, D, st, loc, a, SHED[st.n]);
    if (D.c) { const q = new THREE.Mesh(D.build(), Mat.build); q.castShadow = q.receiveShadow = true; g.add(q); }
    this.terang(g, this.E);
  },
  terang(g, E) { if (E.c) g.add(new THREE.Mesh(E.build(), Mat.terang || (Mat.terang = new THREE.MeshBasicMaterial({ vertexColors: true })))); }, // lampu yang tetap terlihat malam hari
  tiang(C, loc, s, o, h, c, t = .32, bulat) { const u = loc(s, o); if (RailIx.dist(u.X, u.Z) < 2.45) return false; People.tambah(u.X, u.Z, t / 2 + .05); const y0 = Route.flag(s) & 1 ? u.y - .6 : Math.min(u.y - .5, Tiles.ground(u.X, u.Z)); if (bulat) cyl(C, u.x, (u.y + h + y0) / 2, u.z, .42, u.y + h - y0, 'y', c, 12); else boxTo(C, u.x, (u.y + h + y0) / 2, u.z, t, u.y + h - y0, t, u.yaw, c); return true; },
  shed(C, D, st, loc, [a, b, s0, s1, e, r], S) {
    const m = (a + b) / 2, n = Math.round((s1 - s0) / 8), W = b - a; let pv = null; const P = (s, o, h) => { const q = loc(s, o); return [q.x, q.y + h, q.z]; };
    for (let i = 0; i <= n; i++) {
      const s = st.s + s0 + (s1 - s0) * i / n, H = [[a - .8, e - .2], [m - .9, r], [m - .9, r + .7], [m, r + 1], [m + .9, r + .7], [m + .9, r], [b + .8, e - .2]].map(([o, h]) => P(s, o, h));
      if (pv) for (let j = 0; j < 6; j++) { const c = j === 1 || j === 4 ? [.55, .6, .62] : S.c, w = [pv[j], pv[j + 1], H[j + 1], H[j]], x = new V3(...w[1]).sub(new V3(...w[0])), y = new V3(...w[3]).sub(new V3(...w[0])), nn = new V3().crossVectors(x, y).normalize(); if (nn.y < 0) { nn.negate(); w.reverse(); } const id = w.map((q, z) => { const v = D.v(q[0], q[1], q[2], nn.x, nn.y, nn.z); D.color.push(...c); D.fuv.push((i + (z === (nn.y < 0 ? 0 : 2) || z === 3 ? 1 : 0)) * 2, z % 3 ? 1 : 0, 5.01); return v; }); D.quad(...id); }
      pv = H; const bc = S.b; beamTo(C, P(s, a, e - .35), P(s, m, r - .1), .2, bc); beamTo(C, P(s, m, r - .1), P(s, b, e - .35), .2, bc); beamTo(C, P(s, a, e - .45), P(s, b, e - .45), .18, bc); for (let j = 1; j < 6; j++) { const o = a + W * j / 6, h = e - .35 + (r - e + .25) * (1 - Math.abs(o - m) / (W / 2)); beamTo(C, P(s, o, e - .45), P(s, o, h), .1, bc); const o2 = o + (o < m ? -1 : 1) * W / 6; if (j !== 3) beamTo(C, P(s, o, h), P(s, o2, e - .45), .1, bc); else { beamTo(C, P(s, o, h), P(s, m - W / 6, e - .45), .1, bc); beamTo(C, P(s, o, h), P(s, m + W / 6, e - .45), .1, bc); } }
      if (i % 2 === 0) for (const [o0, d] of [[a + .2, .5], [b - .2, -.5]]) for (let o = o0, j = 0; j < W; o += d, j++) if (this.tiang(C, loc, s, o, e - .4, S.k, .34, S.bulat)) break;
      if (i < n) for (const o of [a + W * .25, b - W * .25]) { const q = loc(s + (s1 - s0) / n / 2, o); boxTo(this.E, q.x, q.y + e - .8, q.z, .22, .1, 1.5, q.yaw, [.95, .95, .9]); }
    }
  },
  atas(g, C, D, st, loc, s, l, L, W, gy, m) {
    const B = new Bingkai(g, C, D, loc(s, l), m, 1), y = 6.1, h = gy === 'baja' ? 3 : 4, c = { putih: WH, limas: WH, merah: [.55, .035, .03], kaca: [.1, .11, .12], baja: [.12, .13, .14], krl: [.62, .65, .67] }[gy];
    B.box(0, y, 0, L, .5, W, [.42, .43, .43]); const n = Math.max(2, Math.round(W / 4)), nu = Math.max(2, Math.round(L / 4));
    if (gy === 'baja' || gy === 'kaca') { for (const e of [-1, 1]) { B.box(e * L / 2, y + .4, 0, .1, h, W, GL); for (let i = 0; i <= n; i++) B.box(e * (L / 2 + .06), y + .4, -W / 2 + W * i / n, .14, h, .16, c); for (let i = 0; i < 7; i++) B.box(e * (L / 2 + .1), y + .5 + i * .22, 0, .06, .1, W, gy === 'kaca' ? BATA : [.25, .16, .1]); B.box(0, y + .4, e * W / 2, L, h, .12, GL); } }
    else { B.box(0, y + .4, 0, L, h, W, c); for (const e of [-1, 1]) { for (let i = 0; i < n; i++) B.box(e * (L / 2 + .04), y + 1.4, -W / 2 + W * (i + .5) / n, .08, 1.7, W / n * .74, GL); for (let i = 0; i < nu; i++) B.box(-L / 2 + L * (i + .5) / nu, y + 1.4, e * (W / 2 + .04), L / nu * .74, 1.7, .08, GL); } }
    const T = y + .4 + h; if (gy === 'limas') B.atap(0, T, 0, L, W, 4.2, { ax: 'v', hip: 8, c: [.36, .39, .41], l: 5, ov: 1.6 }); else if (gy === 'putih') B.atap(0, T, 0, L, W, 3.2, { ax: 'v', hip: 5, c: GENTT, ov: 1.2 }); else if (gy === 'kaca') { B.atap(0, T, -W * .05, L, W * .9, 2.2, { ax: 'v', hip: 0, c: rgb('#7c3a28'), l: 5, ov: 1.4, w: c }); } else if (gy === 'krl') { B.box(0, T, 0, L + 2.4, .35, W + 2.4, SENGP); B.box(0, T - .5, 0, L + .3, .5, W + .3, [.75, .2, .03]); B.atap(0, T + .3, 0, L, W, 2, { ax: L > W ? 'u' : 'v', c: SENGP, l: 6, ov: .8, w: WH2 }); } else B.box(0, T, 0, L + 1, .3, W + 1, gy === 'merah' ? [.13, .14, .15] : [.3, .31, .32]);
    for (const u of [-L / 2 + .8, L / 2 - .8]) { let last = -99; for (let v = -W / 2 + .5; v <= W / 2 - .4; v += .5) { if (v - last < 7) continue; const o = l + v; if (this.tiang(C, loc, s + m * u, o, y, gy === 'merah' ? [.13, .14, .15] : [.62, .63, .62], .6)) last = v; } }
    // tangga turun ke peron terdekat di kedua sisi rel
    for (const e of [-1, 1]) { let o = e * 4.2; for (let j = 0; j < 16; j++) { const q = loc(s + e * 3, o); if (RailIx.dist(q.X, q.Z) > 3.4) break; o += e * .6; } if (Math.abs(o - l) > W / 2) continue; const v = o - l, d = e * m, a = [d * L / 2, y + .3, v], b = [d * (L / 2 + 9.5), 1, v]; for (const k of [-1.1, 1.1]) { B.beam([a[0], a[1], v + k], [b[0], b[1], v + k], .3, [.5, .52, .53]); B.beam([a[0], a[1] + 1, v + k], [b[0], b[1] + 1, v + k], .08, WH); B.beam([a[0], a[1] + 3, v + k], [b[0], b[1] + 3, v + k], .1, c); } { const u0 = loc(s, 0); for (let i = 0; i <= 5; i++) { const t = .42 + i / 5 * .58, q = B.p(lerp(a[0], b[0], t), 0, v); People.tambah(q[0] + u0.X - u0.x, q[2] + u0.Z - u0.z, 1.1); } } for (let i = 0; i < 16; i++) { const t = (i + .5) / 16; B.box(lerp(a[0], b[0], t), lerp(a[1], b[1], t), v, .6, .1, 2, [.45, .45, .44]); } B.poly([[a[0], a[1] + 3.1, v - 1.4], [a[0], a[1] + 3.1, v + 1.4], [b[0], b[1] + 3.1, v + 1.4], [b[0], b[1] + 3.1, v - 1.4]], [.4, .42, .43]); }
    for (const f of [-1, 1]) { const q = B.p(f * (L / 2 + .16), T - .45, -l); const u0 = loc(s, 0); if (st.n === 'Padalarang' && (29454 - q[0] - u0.X + u0.x) * B.fx * f + (37827 - q[2] - u0.Z + u0.z) * B.fz * f > 0) continue; /* sisi yang menempel gedung kereta cepat */ sign(g, Signs.text(st.n.toUpperCase(), gy === 'merah' ? '#8e1512' : '#f4f4f1', gy === 'merah' ? '#ffffff' : '#1d2f6f', 768, 96, 78), q[0], q[1], q[2], 5.6, .7, Math.atan2(B.fx * f, B.fz * f)); }
  },
};
