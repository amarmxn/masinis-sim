/* Penumpang di peron: menunggu, antre di tiap pintu, naik satu per satu setelah penumpang turun selesai. */
'use strict';
// warna baju per orang hanya mengenai bagian putih; kulit, rambut, celana, dan tas tetap
const TINT = 'vColor.rgb = color.rgb;\n#ifdef USE_INSTANCING_COLOR\nif (abs(color.r - color.g) < .02 && color.r > .4) vColor.rgb *= instanceColor.rgb;\n#endif';
const People = {
  geo() { // tiap bagian diberi nomor sendi: 0 badan, 1 paha, 2 betis, 3 lengan atas, 4 lengan bawah
    const G = new Geo(['color', 3], ['sendi', 1]), sk = rgb('#b07a55'), P = [.13, .14, .19], W = [1, 1, 1], L = [.92, .92, .92], b = (j, x, y, z, w, h, d, r, c) => { const n = G.c; rbox(G, x, y, z, w, h, d, r, c, 0, 1); for (let i = n; i < G.c; i++) G.sendi.push(j); };
    for (const s of [-1, 1]) { b(1, s * .09, .655, 0, .145, .43, .165, .06, P); b(2, s * .09, .28, -.005, .125, .44, .145, .055, P); b(2, s * .09, .05, .04, .11, .1, .26, .04, [.05, .045, .04]); b(3, s * .245, 1.265, 0, .105, .31, .135, .05, L); b(4, s * .245, 1.0, 0, .095, .3, .12, .045, L); b(4, s * .245, .825, .01, .08, .12, .09, .035, sk); }
    b(0, 0, 1.13, 0, .38, .62, .23, .09, W); b(0, 0, .84, 0, .32, .16, .21, .06, P); b(0, 0, 1.47, 0, .1, .12, .1, .04, sk); b(0, 0, 1.6, .01, .17, .23, .2, .08, sk); b(0, 0, 1.665, -.015, .19, .15, .21, .07, [.04, .033, .03]); b(0, 0, 1.6, -.075, .18, .2, .06, .025, [.04, .033, .03]); b(0, 0, 1.17, -.17, .29, .4, .15, .06, [.17, .19, .26]); return G.build();
  },
  // bentuk sedang (kotak per anggota badan) dan jauh (empat kotak), sendi sama sehingga gerak tetap jalan
  geoJauh(l) {
    const G = new Geo(['color', 3], ['sendi', 1]), sk = rgb('#b07a55'), P = [.13, .14, .19], W = [1, 1, 1], L = [.92, .92, .92], H = [.04, .033, .03], b = (j, x, y, z, w, h, d, c, r = 0) => { const n = G.c; r ? rbox(G, x, y, z, w, h, d, r, c, 0, 1) : boxTo(G, x, y, z, w, h, d, 0, c); for (let i = n; i < G.c; i++) G.sendi.push(j); };
    for (const s of [-1, 1]) if (l < 2) { b(1, s * .09, .655, 0, .14, .43, .16, P); b(2, s * .09, .25, .01, .12, .5, .16, P); b(3, s * .245, 1.265, 0, .1, .31, .13, L); b(4, s * .245, .96, 0, .09, .38, .11, L); } else { b(1, s * .09, .44, 0, .13, .88, .16, P); b(3, s * .24, 1.1, 0, .1, .62, .12, L); }
    if (l < 2) { b(0, 0, 1.13, 0, .37, .62, .22, W, .09); b(0, 0, .84, 0, .31, .16, .2, P); b(0, 0, 1.56, .01, .16, .3, .19, sk, .06); b(0, 0, 1.665, -.02, .19, .15, .22, H, .06); b(0, 0, 1.17, -.17, .28, .4, .15, [.17, .19, .26]); } else { b(0, 0, 1.12, -.02, .36, .64, .26, W); b(0, 0, 1.56, .02, .16, .26, .17, sk); b(0, 0, 1.68, -.02, .19, .13, .21, H); } return G.build();
  },
  waktu: { value: 0 },
  // gerak tubuh di shader. gaya = (fase langkah, ayunan paha, acak per orang)
  POSE: `attribute vec3 gaya; attribute float sendi; uniform float waktu;
void putar(inout vec3 p, inout vec3 n, float y0, float a) { float c = cos(a), s = sin(a), y = p.y - y0; p.yz = vec2(y0 + y * c + p.z * s, p.z * c - y * s); n.yz = vec2(n.y * c + n.z * s, n.z * c - n.y * s); }
void pose(inout vec3 p, inout vec3 n) {
  float A = gaya.y, sd = sign(p.x), f = gaya.x + (sd > 0. ? 0. : 3.14159), th = A * sin(f), y = p.y, diam = 1. - min(A * 5., 1.);
  if (sendi > .5 && sendi < 2.5) { if (sendi > 1.5) putar(p, n, .455, -(A * 2.5 * pow(max(cos(f + .4), 0.), 1.3) + A * .12)); putar(p, n, .85, th + A * .05); }
  else if (sendi > 2.5) { if (sendi > 3.5) putar(p, n, 1.12, .12 + A * (.5 + .35 * max(-sin(f), 0.))); putar(p, n, 1.38, -th * .8 + diam * sin(waktu * .8 + gaya.z) * .02); }
  float atas = smoothstep(.75, 1.15, y); p.z += atas * (y - .85) * A * .1 - atas * sin(gaya.x) * A * .3 * p.x;
  if (sendi < .5 && y > 1.42) { float a = diam * .55 * smoothstep(.2, .9, abs(sin(waktu * .23 + gaya.z * 3.))) * sin(waktu * .31 + gaya.z), c = cos(a), s = sin(a); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); }
  p.x -= cos(gaya.x) * A * .05 * smoothstep(0., .9, y); p.x += diam * sin(waktu * .55 + gaya.z) * .014 * y; p.y += diam * atas * sin(waktu * 1.7 + gaya.z) * .003;
  p.y -= .85 * (1. - cos(A * sin(gaya.x)));
}`,
  mat() { if (this.m) return this.m; const m = this.m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.waktu = this.waktu; s.vertexShader = s.vertexShader.replace('#include <color_vertex>', TINT).replace('#include <common>', '#include <common>\n' + this.POSE).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); { vec3 q = position; pose(q, objectNormal); }').replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); { vec3 q = normal; pose(transformed, q); }'); }; return m; },
  group(g, geo, L, extra, o) {
    if (!Ins.J.orang) Ins.jenis('orang', { mat: this.mat(), tinggi: 2, urut: .3, ex: ['gaya', 3], potong: true, mati: true, lod: [{ geo, d: 20, cast: true }, { geo: this.geoJauh(1), d: 75, cast: true }, { geo: this.geoJauh(2), d: 700 }] });
    const n = L.length + extra, K = new THREE.Color(), A = new Float32Array(n * 16), C = new Float32Array(n * 3), sw = new Float32Array(n * 3); for (let i = 0; i < extra; i++) L.push({ X: 0, Z: 0, y: 0, r: 0, k: 1, off: true, x: true });
    const R = rngOf(n + o.seg); L.forEach((h, i) => { h.w = R() * 6.28; h.A = 0; h.v = 0; h.vx = 0; h.vz = 0; h.a = R() * 6.28; h.sp = .9 + R() * .25; K.setHSL(R(), .12 + R() * .45, .25 + R() * .45).toArray(C, i * 3); }); const P = Object.assign(o, { A, sw, mati: new Uint8Array(n), L, doors: null }); L.forEach((h, i) => { if (h.off) { h.X = L[0].X; h.Z = L[0].Z; h.y = L[0].y; } this.put(P, h, i); }); if (L.length > extra) { P.sel = Ins.sel(g, 'orang', P.O.x, P.O.z, A, C, sw); P.sel.mati = P.mati; P.sel.r += 15; } return P;
  },
  put(P, h, i) { const M = this._m || (this._m = new THREE.Matrix4()), E = this._e || (this._e = new THREE.Euler()), Q = this._q || (this._q = new THREE.Quaternion()), S = this._s || (this._s = new V3()), V = this._v || (this._v = new V3()); P.mati[i] = h.off ? 1 : 0; M.compose(V.set(h.X - P.O.x, h.y, h.Z - P.O.z), Q.setFromEuler(E.set(0, h.r, 0)), S.setScalar(h.k)).toArray(P.A, i * 16); P.sw[i * 3] = h.w % 6.2831853; P.sw[i * 3 + 1] = h.A; P.sw[i * 3 + 2] = h.a; },
  // titik di samping kereta: s sepanjang rel, l jarak dari sumbu rel, y lantai
  pt(s, l) { return Route.at(s, l, {}); },
  open(P, T) { // tentukan pintu yang menghadap peron ini, lalu bagi antrean
    const D = [], sf = doorSide(STOPS.find(q => q.n === P.st)); for (const sd of [sf]) { let front = T.s; for (const c of T.cars) { const mid = front - c.L / 2; front -= c.L; if (!c.doorZ) continue; for (const z of c.doorZ) { const e = z < 0 ? 1 : -1, s = mid - z, a = this.pt(s, sd * 2.0), b = this.pt(s, sd * 3.0); if (P.inside(b.x, b.z) && (P.inside(a.x, a.z) || P.inside(this.pt(s, sd * 3.3).x, this.pt(s, sd * 3.3).z))) D.push({ s, sd, q: [], out: 0, t: 1.2 + Math.random(), c, e }); } } }
    P.doors = D; P.T0 = T.s; if (!D.length) return; const R = Math.random, near = h => { const r = Route.near(h.X, h.Z, 40); if (!r) return null; let b = null, bd = 1e9; for (const d of D) { const v = Math.abs(d.s - r.s) + d.q.length * 2.2 + (Math.sign(r.lat) === d.sd ? 0 : 60); if (v < bd) { bd = v; b = d; } } return bd < 70 ? b : null; };
    P.L.forEach(h => { if (h.x || h.off || h.st || R() < .12) return; const d = near(h); if (!d || d.q.length > 5) return; h.st = 'antre'; h.d = d; d.q.push(h); });
    for (const d of D) { d.q.sort((a, b) => Math.hypot(a.X - this.pt(d.s, d.sd * 2.6).x, a.Z - this.pt(d.s, d.sd * 2.6).z) - Math.hypot(b.X - this.pt(d.s, d.sd * 2.6).x, b.Z - this.pt(d.s, d.sd * 2.6).z)); d.out = 1 + (R() * 2 | 0); d.dir = d.e > 0 ? -1 : 1; }
  },
  slot(P, d, k) { // antre di samping pintu, sejajar kereta, supaya yang turun tidak terhalang
    if (k === 0) return this.pt(d.s + d.dir * .75, d.sd * 2.55); let l = 2.75, q = this.pt(d.s + d.dir * (.8 + k * .72), d.sd * l); if (!P.inside(q.x, q.z)) q = this.pt(d.s + d.dir * (.8 + k * .72), d.sd * 2.3); return q; },
  // penghalang tetap di peron: tiang dan tangga, dikelompokkan per 4 m
  halang: new Map(),
  tambah(X, Z, r) { const k = (Math.floor(X / 4)) * 1e6 + Math.floor(Z / 4), a = this.halang.get(k) || []; if (!a.some(q => Math.abs(q[0] - X) < .1 && Math.abs(q[1] - Z) < .1)) { a.push([X, Z, r]); this.halang.set(k, a); } },
  dekat(X, Z, f) { const u = Math.floor(X / 4), v = Math.floor(Z / 4); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = this.halang.get((u + i) * 1e6 + v + j); if (a) for (const q of a) f(q); } },
  // satu langkah gerak: percepatan terbatas, melambat sebelum berhenti, menghindari orang lain, badan berputar halus
  walk(P, h, q, dt, o = {}) {
    const dx = q.x - h.X, dz = q.z - h.Z, l = Math.hypot(dx, dz) || 1e-6, vm = (o.v || 1.25) * h.sp; let ux = dx / l, uz = dz / l;
    if (l > .7 && !o.lurus) { let px = 0, pz = 0; for (const j of P.L) { if (j === h || j.off) continue; const ex = h.X - j.X, ez = h.Z - j.Z, e = Math.hypot(ex, ez); if (e > .85 || e < 1e-4 || ex * ux + ez * uz > .25) continue; const k = (.85 - e) / .85, sg = ex * -uz + ez * ux >= 0 ? 1 : -1; px += (-uz * sg * 1.5 + ex / e * .5) * k; pz += (ux * sg * 1.5 + ez / e * .5) * k; } this.dekat(h.X, h.Z, ([X, Z, r]) => { const R = r + .75, ex = h.X - X, ez = h.Z - Z, e = Math.hypot(ex, ez); if (e > R || e < 1e-4 || ex * ux + ez * uz > .1 || Math.hypot(q.x - X, q.z - Z) < r + .3) return; const k = Math.min(1, (R - e) / .5), sg = ex * -uz + ez * ux >= 0 ? 1 : -1; px += (-uz * sg * 1.6 + ex / e) * k; pz += (ux * sg * 1.6 + ez / e) * k; }); ux += px; uz += pz; const m = Math.hypot(ux, uz) || 1; ux /= m; uz /= m; }
    const hd = Math.atan2(ux, uz), df = Math.atan2(Math.sin(hd - h.r), Math.cos(hd - h.r)); let sp = o.lewat ? vm : Math.min(vm, Math.sqrt(2 * 1.1 * l)); if (l > .25) sp *= clamp(.35 + .65 * Math.cos(df), .12, 1);
    const ax = ux * sp - h.vx, az = uz * sp - h.vz, a = Math.hypot(ax, az), k = a > 0 ? Math.min(1, 2.4 * dt / a) : 0; h.vx += ax * k; h.vz += az * k; h.X += h.vx * dt; h.Z += h.vz * dt; h.v = Math.hypot(h.vx, h.vz); if (l > .15) this.toleh(h, hd, dt, 6);
    h.lama = h.v < .06 && l < .6 ? (h.lama || 0) + dt : 0; return o.lewat ? l < o.lewat : l < .07 || h.lama > .6;
  },
  henti(h, dt) { const k = Math.exp(-dt * 4.5); h.vx *= k; h.vz *= k; h.X += h.vx * dt; h.Z += h.vz * dt; h.v = Math.hypot(h.vx, h.vz); },
  toleh(h, a, dt, k) { const d = Math.atan2(Math.sin(a - h.r), Math.cos(a - h.r)); h.vr = lerp(h.vr || 0, clamp(d * k, -3.6, 3.6), 1 - Math.exp(-dt * 12)); h.r += h.vr * dt; },
  langkah(h, dt) { const A = h.v < .05 ? 0 : .42 * Math.pow(Math.min(1.1, h.v / 1.2), .6); h.A += (A - h.A) * (1 - Math.exp(-dt * 8)); if (h.A < .002) h.A = 0; h.w += h.v * dt * Math.PI / (1.7 * Math.sin(Math.max(h.A, .16))); },
  tinggi(P, h, dt) { let y; if (h.st === 'masuk' || h.st === 'turun') { const r = Route.near(h.X, h.Z, 20); y = r && r.d < 1.6 ? this.pt(r.s, 0).y + 1.08 : P.hgt(h.X, h.Z); } else y = P.hgt(h.X, h.Z); h.y += (y - h.y) * (1 - Math.exp(-dt * 11)); },
  tick(P, dt, T, go) {
    if (!P.L.length || dt <= 0) return; if (go && !P.doors && T.v === 0) this.open(P, T);
    if (!go && P.doors) { P.doors = null; P.L.forEach(h => { if (h.st === 'antre') h.st = 'diam'; else if (h.st) { const r = Route.near(h.X, h.Z, 20); if (h.st === 'masuk' && r && r.d > 1.75) { h.st = 'diam'; } else if (h.st === 'masuk' || r && r.d < 1.6) { h.off = true; h.st = 0; } } }); P.dirty = true; }
    const act = P.doors || P.L.some(h => h.st); if (!act && !P.dirty) return; dt = Math.min(dt, .4); const D = P.doors || [], n = Math.ceil(dt / .05), e = dt / n; for (let k = 0; k < n; k++) this.maju(P, D, e);
    let left = 0; P.L.forEach((h, i) => { if (h.st === 'antre' || h.st === 'masuk') left++; if (h.st || P.dirty || h.ganti) this.put(P, h, i); h.ganti = !!h.st; }); P.left = left; P.dirty = false; Ins.J.orang.kotor = true;
  },
  maju(P, D, dt) {
    for (const d of D) {
      d.t -= dt; if (d.t > 0) continue; // yang turun didahulukan; yang naik menunggu pintu lowong
      if (d.out > 0) { const h = P.L.find(h => h.x && h.off && !h.st); d.out--; d.t = 1.25; if (h) { const q = this.pt(d.s + d.dir * 1.5, d.sd * .45); Object.assign(h, { X: q.x, Z: q.z, y: q.y + 1.08, off: false, st: 'turun', d, r: q.yaw + (d.dir > 0 ? 0 : Math.PI), v: 0, vx: 0, vz: 0, A: 0, g: null }); } }
      else if (d.q.length && d.q[0].siap && !P.L.some(j => j.d === d && (j.st === 'turun' && !j.jauh || j.st === 'masuk' && j.p < 1))) { const h = d.q.shift(); h.st = 'masuk'; h.siap = false; h.p = 0; h.urut = -1; d.t = .75; d.q.forEach((j, k) => j.tunda = .25 + k * .22 + Math.random() * .15); }
    }
    for (const h of P.L) {
      if (!h.st) continue; const d = h.d;
      if (h.st === 'diam') { this.henti(h, dt); if (h.v < .02 && h.A < .01) { h.st = 0; h.v = h.vx = h.vz = h.A = 0; } }
      else if (h.st === 'antre') {
        const k = d.q.indexOf(h); if (h.tunda > 0 && h.tb) { h.tunda -= dt; this.henti(h, dt); } else { if (h.urut !== k) { h.urut = k; h.t = this.slot(P, d, k); h.tb = false; h.lama = 0; }
          if (!h.tb && this.walk(P, h, h.t, dt)) { h.tb = true; if (!k) h.siap = true; } if (h.tb) { this.henti(h, dt); const f = k ? this.slot(P, d, k - 1) : this.pt(d.s, d.sd * 1.4); this.toleh(h, Math.atan2(f.x - h.X, f.z - h.Z), dt, 4); } }
      }
      else if (h.st === 'masuk') { // ke depan pintu, lurus melewati ambang, lalu berbelok ke ruang penumpang
        const J = [[0, 2.05, .3], [0, 1.0, .3], [d.dir * .5, .5, .3], [d.dir * 2.1, .4, .3]], j = J[h.p], q = this.pt(d.s + j[0], d.sd * j[1]); if (this.walk(P, h, q, dt, { v: h.p < 2 ? 1 : 1.1, lewat: j[2], lurus: true }) && ++h.p > 3) { h.off = true; h.st = 0; h.v = h.vx = h.vz = h.A = 0; }
      }
      else if (h.st === 'turun') {
        if (!h.g) { h.jauh = false; const a = -d.dir * (14 + Math.random() * 40); let q = null; for (const w of [4.4, 3.9, 3.4, 3.1]) { q = this.pt(d.s + a, d.sd * w); if (P.inside(q.x, q.z)) break; q = null; } h.g = [this.pt(d.s + d.dir * .35, d.sd * .55), this.pt(d.s, d.sd * 1.1), this.pt(d.s - d.dir * .1, d.sd * 2.3), this.pt(d.s - d.dir * 1.2, d.sd * 3.2), q || this.pt(d.s - d.dir * 5, d.sd * 3.1)]; }
        const m = h.g.length, z = m === 1; if (this.walk(P, h, h.g[0], dt, { v: m > 3 ? 1 : 1.25, lewat: z ? 0 : .32, lurus: m > 2 })) { h.g.shift(); if (m <= 3) h.jauh = true; if (z) { h.st = 'diam'; h.x = false; } }
      }
      this.langkah(h, dt); if (h.st || !h.off) this.tinggi(P, h, dt);
    }
  },
  busy(n) { return Line.people.some(P => P.st === n && P.doors && P.left > 0); },
};
/* bordes terlihat berkedalaman lewat pintu terbuka: lubang ditandai di stensil, lalu dinding dalam dihitung per piksel
   berikut kedalamannya, sehingga penumpang tampak melangkah masuk dan hilang di balik dinding */
function bordes(col) {
  const k = 'bordes' + col; return Mat[k] || (Mat[k] = new THREE.ShaderMaterial({ uniforms: { warna: { value: new THREE.Color(col) } }, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, depthFunc: THREE.AlwaysDepth,
    vertexShader: 'varying vec3 vP, vC; void main() { vP = position; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 warna; uniform mat4 projectionMatrix, modelViewMatrix; varying vec3 vP, vC;
void main() { vec3 d = normalize(vP - vC); d += vec3(equal(d, vec3(0.))) * 1e-5; vec3 lo = vec3(-1.1, -.92, -2.9), hi = vec3(1.1, 1.05, 9.), t = (mix(lo, hi, step(0., d)) - vP) / d; float m = min(t.x, min(t.y, t.z)); vec3 h = vP + d * m, c;
  if (m == t.y) c = d.y < 0. ? (h.z > -.13 ? vec3(.75, .5, .02) : vec3(.17, .175, .185) * (.92 + .08 * step(.5, fract(h.x * 5.)))) : (abs(h.x) < .16 ? vec3(1.) : vec3(.72, .71, .66));
  else if (m == t.z) { bool p = abs(h.x) < .39 && h.y < .92; c = p ? (abs(h.x) < .19 && h.y > .05 && h.y < .75 ? vec3(.3, .4, .46) : warna * .8) : vec3(.56, .55, .49); }
  else c = abs(h.z + 1.5) < .42 && h.y < .95 ? vec3(.33, .33, .31) : vec3(.62, .61, .55);
  float s = smoothstep(0., .3, min(min(h.x + 1.1, 1.1 - h.x), min(h.y + .92, 1.05 - h.y))); c *= (.72 + .28 * s) * mix(1., .8, clamp(-h.z / 2.9, 0., 1.));
  gl_FragColor = vec4(c, 1.); vec4 q = projectionMatrix * modelViewMatrix * vec4(h, 1.); gl_FragDepth = clamp(q.z / q.w * .5 + .5, 0., 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
}
/* pintu kereta yang bergeser: bordes di belakang daun pintu */
function addDoors(c, zs, col) {
  zs = Array.isArray(zs) ? zs : [-zs, zs]; c.doorZ = zs; c.leaf = { '-1': [], 1: [] }; const V = bordes(col), M0 = Mat.lubang || (Mat.lubang = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp })), D = Mat['leaf' + col] || (Mat['leaf' + col] = Pbr.bahan({ map: canvasTex(128, 300, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); glass(g, 33, 28, 62, 122, 24, '#20262a', 5); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }), color: new THREE.Color(1.22, 1.22, 1.22), shininess: 60 }, 'cat', { kaca: true }));
  for (const s of [-1, 1]) for (const z of zs) { const e = Math.sign(z), g = new THREE.Group(); g.position.set(s * 1.503, 2.0, z); g.rotation.y = s * Math.PI / 2; const v = new THREE.Mesh(new THREE.PlaneGeometry(.78, 1.84), V), v0 = new THREE.Mesh(v.geometry, M0), l = new THREE.Mesh(new THREE.PlaneGeometry(.78, 1.84), D); l.position.z = .02; v0.renderOrder = .1; v.renderOrder = .2; g.add(v0, v, l); g.visible = false; c.add(g); c.leaf[s].push({ g, l, dir: s * e }); }
}
function tickDoors(T, k, side) { for (const c of T.cars) if (c.leaf) for (const s of [-1, 1]) { const v = s === side ? k : 0; for (const d of c.leaf[s]) { d.g.visible = v > .001; d.l.position.x = d.dir * .8 * v; } } }
