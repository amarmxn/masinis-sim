/* Penumpang di peron: menunggu, antre di tiap pintu, naik satu per satu setelah penumpang turun selesai. */
'use strict';
// warna baju, warna kedua, dan kulit dikemas di instanceColor; zona menentukan bagian mana memakai yang mana
const TINT = `vColor.rgb = color.rgb; vZona = zona; vAsal = position;
#ifdef USE_INSTANCING_COLOR
vW1 = buka(instanceColor.r); vW2 = buka(instanceColor.g); if (zona > 1.5 && zona < 2.5) vColor.rgb *= vW2; else if (zona > 2.5 && zona < 3.5) vColor.rgb *= buka(instanceColor.b);
#endif`;
const People = {
  waktu: { value: 0 },
  // gerak tubuh di shader. gaya = (fase langkah, ayunan paha, acak per orang, tangan yang digandeng: + kanan model, - kiri; di atas 1 berarti anak)
  POSE: `attribute vec4 gaya; attribute float sendi, zona; uniform float waktu; varying float vZona; varying vec3 vAsal, vW1, vW2;
vec3 buka(float k) { vec3 c = vec3(floor(k / 65536.), floor(mod(k, 65536.) / 256.), mod(k, 256.)) / 255.; return c * c; }
void putar(inout vec3 p, inout vec3 n, float y0, float a) { float c = cos(a), s = sin(a), y = p.y - y0; p.yz = vec2(y0 + y * c + p.z * s, p.z * c - y * s); n.yz = vec2(n.y * c + n.z * s, n.z * c - n.y * s); }
void pose(inout vec3 p, inout vec3 n) {
  float A = gaya.y, sd = sign(p.x), f = gaya.x + (sd > 0. ? 0. : 3.14159), th = A * sin(f), y = p.y, diam = 1. - min(A * 5., 1.), x0 = p.x;
  bool lengan = sendi > 2.5 && sendi < 4.5; float g = lengan && sd * gaya.w > 0. ? clamp(abs(gaya.w) > 1. ? abs(gaya.w) - 1. : abs(gaya.w), 0., 1.) : 0.;
  if (sendi > .5 && sendi < 2.5) { if (sendi > 1.5) putar(p, n, .455, -(A * 2.5 * pow(max(cos(f + .4), 0.), 1.3) + A * .12)); putar(p, n, .85, th + A * .05); }
  else if (lengan) { if (sendi > 3.5) putar(p, n, 1.12, (.12 + A * (.5 + .35 * max(-sin(f), 0.))) * (1. - g)); putar(p, n, 1.38, (-th * .8 + diam * sin(waktu * .8 + gaya.z) * .02) * (1. - g));
    if (g > 0.) { float a = g * (abs(gaya.w) > 1. ? 1.25 : .24), c = cos(a), s = sin(a), xs = sd * .2, dx = (p.x - xs) * sd, dy = p.y - 1.37; p.xy = vec2(xs + sd * (dx * c - dy * s), 1.37 + dy * c + dx * s); float nx = n.x * sd; n.xy = vec2(sd * (nx * c - n.y * s), n.y * c + nx * s); } }
  else if (sendi > 4.5 && sendi < 5.5) { float b = smoothstep(.9, .3, y); p.z += A * sin(gaya.x) * clamp(p.x / .12, -1., 1.) * b * .5 * (.9 - y); p.y += A * A * b * .1; }
  else if (sendi > 7.5 && sendi < 8.5) { float w = clamp(A * 2.6, 0., 1.); p.z += .17; putar(p, n, .05, -w * .5); p.z -= .17 + w * .4; }
  else if (sendi > 8.5) putar(p, n, .86, th * .7);
  float atas = sendi > 7.5 ? 0. : smoothstep(.75, 1.15, y); p.z += atas * (y - .85) * A * .1 - atas * sin(gaya.x) * A * .3 * x0 * (sendi > 5.5 ? .3 : 1.);
  if (sendi < .5) { float a = diam * .55 * smoothstep(1.4, 1.52, y) * smoothstep(.2, .9, abs(sin(waktu * .23 + gaya.z * 3.))) * sin(waktu * .31 + gaya.z), c = cos(a), s = sin(a); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); }
  if (sendi < 7.5) { p.x -= cos(gaya.x) * A * .05 * smoothstep(0., .9, y); p.x += diam * sin(waktu * .55 + gaya.z) * .014 * y; p.y += diam * atas * sin(waktu * 1.7 + gaya.z) * .003; p.y -= .85 * (1. - cos(A * sin(gaya.x))); }
}`,
  // motif kain dihitung per piksel dari posisi asal: parang untuk batik, belang untuk kaus, kawung untuk kain
  MOTIF: `
  if (vZona > .5 && vZona < 1.5) diffuseColor.rgb *= vW1;
  else if (vZona > 3.5) { vec3 a = vAsal; float far = clamp(length(vViewPosition) / 14., 0., 1.); vec2 q = vec2(abs(vNormalAsal.x) > .75 ? a.z : a.x, a.y); vec3 c;
    if (vZona < 4.5) { float d = (q.x * .8 + q.y) * 13., s = fract(d), t = abs(fract(q.x * 21. - q.y * 17.) - .5) * 2.; float m = smoothstep(.06, .1, s) * smoothstep(.56, .5, s) * smoothstep(.2, .45, t + .25 * sin(s * 6.)) ; m = max(m, smoothstep(.72, .76, s) * smoothstep(.86, .82, s)); c = mix(vW1, vW2, mix(m, .4, far) * .8); }
    else if (vZona < 5.5) { float s = step(.5, fract(q.y * 9.)); c = mix(vW1, vec3(.85), mix(s, .5, far * .5) * .75); }
    else { vec2 g = fract(q * 12.) - .5; float r = length(abs(g) - .24), m = smoothstep(.2, .16, r) * smoothstep(.05, .09, r) + smoothstep(.07, .03, length(g)); c = mix(vec3(.12, .05, .022), vec3(.56, .36, .14), mix(m, .4, far)); }
    diffuseColor.rgb *= c; }
`,
  mat() { if (this.m) return this.m; const m = this.m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.waktu = this.waktu; s.vertexShader = 'varying vec3 vNormalAsal;\n' + s.vertexShader.replace('#include <color_vertex>', TINT + '\nvNormalAsal = normal;').replace('#include <common>', '#include <common>\n' + this.POSE).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); { vec3 q = position; pose(q, objectNormal); }').replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); { vec3 q = normal; pose(transformed, q); }'); s.fragmentShader = 'varying float vZona; varying vec3 vAsal, vW1, vW2, vNormalAsal;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + this.MOTIF); }; return m; },
  // bagi orang menjadi rombongan; anggota diletakkan di dekat ketuanya
  rombong(P, L, R) {
    for (const h of L) if (!h.x) for (let c = 0; c < 3; c++) this.dekat(h.X, h.Z, ([X, Z, r]) => { const ex = h.X - X, ez = h.Z - Z, e = Math.hypot(ex, ez) || .01, x = X + ex / e * (r + .32), z = Z + ez / e * (r + .32); if (e < r + .3 && (!P.inside || P.inside(x, z))) { h.X = x; h.Z = z; } });
    const X = L.filter(h => !h.x); for (let i = 0; i < X.length;) { const M = Rupa.pilih(R(), X.length - i), k = X[i], a0 = R() * 6.28; let dw = k, na = 0; M.forEach((t, m) => { const h = X[i + m], anak = t.startsWith('anak'); h.rupa = t; if (!m) { if (M.length > 1) h.r = a0; return; } h.kep = k; (k.kel || (k.kel = [])).push(h); if (anak) { h.ikut = dw; h.sisi = na++ ? -1 : 1; } else dw = h;
      let ok = false; for (let c = 0; c < 10 && !ok; c++) { const b = anak ? h.ikut.r + (h.sisi > 0 ? 1.57 : -1.57) + (c ? (R() - .5) * c * .6 : 0) : a0 + (c ? R() * 6.28 : .4), d = anak ? .78 : .85, x = (anak ? h.ikut : k).X + Math.sin(b) * d, z = (anak ? h.ikut : k).Z + Math.cos(b) * d; if (P.inside && !P.inside(x, z)) continue; const q = P.inside && Route.near(x, z, 40); let tb = false; this.dekat(x, z, ([X, Z, r]) => { if (Math.hypot(x - X, z - Z) < r + .3) tb = true; }); if (tb || q && q.d < 2.5 || X.slice(i, i + m).some(j => Math.hypot(j.X - x, j.Z - z) < .5)) continue; h.X = x; h.Z = z; if (P.hgt) h.y = P.hgt(x, z); ok = true; } h.r = anak ? h.ikut.r : Math.atan2(k.X - h.X, k.Z - h.Z) + .5; if (!ok) { h.off = true; h.gagal = true; } }); i += M.length; }
    for (const h of L) if (h.x) h.rupa = ['kantorP', 'kantorW', 'maha', 'bapak', 'ibu', 'kantorP', 'maha', 'kakek'][R() * 8 | 0];
  },
  group(g, geo, L, extra, o) {
    Rupa.siapkan(this.mat()); for (let i = 0; i < extra; i++) L.push({ X: 0, Z: 0, y: 0, r: 0, k: 1, off: true, x: true }); const n = L.length, R = rngOf(n + o.seg), P = Object.assign(o, { L, doors: null, B: {} }); this.rombong(P, L, R); if (L.some(h => h.gagal)) for (const h of L) { if (h.kel) h.kel = h.kel.filter(j => !j.gagal); } P.L = L = L.filter(h => !h.gagal); if (L.length <= extra) return P;
    for (const h of L) { const b = P.B[h.rupa] || (P.B[h.rupa] = { n: 0 }); h.b = b; h.i = b.n++; } for (const t in P.B) { const b = P.B[t]; b.A = new Float32Array(b.n * 16); b.C = new Float32Array(b.n * 3); b.sw = new Float32Array(b.n * 4); b.mati = new Uint8Array(b.n); b.j = Ins.J['o_' + t]; }
    L.forEach(h => { const W = Rupa.W[h.rupa === 'ibuBayi' ? 'ibu' : h.rupa], w = W[R() * W.length | 0]; h.w = R() * 6.28; h.A = 0; h.v = 0; h.vx = 0; h.vz = 0; h.a = R() * 6.28; h.gd = 0; h.sp = Rupa.laju[h.rupa] * (.95 + R() * .1); h.k = Rupa.tinggi[h.rupa] * (.97 + R() * .06); h.kl = h.kep && h.kep.kl != null && R() < .8 ? h.kep.kl : Rupa.kulit[R() * Rupa.kulit.length | 0]; h.b.C.set([w[0], w[1], h.kl], h.i * 3); if (h.off) { h.X = L[0].X; h.Z = L[0].Z; h.y = L[0].y; } }); L.forEach(h => { this.gandeng(h, 9); }); L.forEach(h => this.put(P, h));
    for (const t in P.B) { const b = P.B[t]; b.sel = Ins.sel(g, 'o_' + t, P.O.x, P.O.z, b.A, b.C, b.sw); b.sel.mati = b.mati; b.sel.r += 15; } return P;
  },
  // anak dan orang dewasanya saling mengulurkan tangan selama berdampingan
  gandeng(h, dt) {
    if (!h.ikut) return; const u = h.ikut, dx = u.X - h.X, dz = u.Z - h.Z, d = Math.hypot(dx, dz), sisi = (a, x, z) => x * Math.cos(a.r) - z * Math.sin(a.r), s1 = sisi(h, dx, dz) / (d || 1), s2 = sisi(u, -dx, -dz) / (d || 1), kk = u.rupa === 'bapak' ? s2 < 0 : true, ok = !h.off && !u.off && d > .55 && d < 1.05 && Math.abs(s1) > .75 && Math.abs(s2) > .75 && kk && u.rupa !== 'ibuBayi', k = 1 - Math.exp(-dt * 7);
    if (ok) { h.gs = Math.sign(s1); if (h.sisi > 0 || !u.gs2) u.gs2 = Math.sign(s2); } h.gd += ((ok ? 1 : 0) - h.gd) * k; if (h.sisi > 0) u.gd = h.gd;
  },
  put(P, h) { const M = this._m || (this._m = new THREE.Matrix4()), E = this._e || (this._e = new THREE.Euler()), Q = this._q || (this._q = new THREE.Quaternion()), S = this._s || (this._s = new V3()), V = this._v || (this._v = new V3()), b = h.b, i = h.i; b.mati[i] = h.off ? 1 : 0; b.j.kotor = true; M.compose(V.set(h.X - P.O.x, h.y, h.Z - P.O.z), Q.setFromEuler(E.set(0, h.r, 0)), S.setScalar(h.k)).toArray(b.A, i * 16); b.sw[i * 4] = h.w % 6.2831853; b.sw[i * 4 + 1] = h.A; b.sw[i * 4 + 2] = h.a; b.sw[i * 4 + 3] = h.gd < .02 ? 0 : h.ikut ? h.gs * (1 + h.gd) : (h.gs2 || 0) * Math.min(.99, h.gd); },
  // titik di samping kereta: s sepanjang rel, l jarak dari sumbu rel, y lantai
  pt(s, l) { return Route.at(s, l, {}); },
  open(P, T) { // tentukan pintu yang menghadap peron ini, lalu bagi antrean
    const D = [], sf = doorSide(STOPS.find(q => q.n === P.st)); for (const sd of [sf]) { let front = T.s; for (const c of T.cars) { const mid = front - c.L / 2; front -= c.L; if (!c.doorZ) continue; for (const z of c.doorZ) { const e = z < 0 ? 1 : -1, s = mid - z, a = this.pt(s, sd * 2.0), b = this.pt(s, sd * 3.0); if (P.inside(b.x, b.z) && (P.inside(a.x, a.z) || P.inside(this.pt(s, sd * 3.3).x, this.pt(s, sd * 3.3).z))) D.push({ s, sd, q: [], out: 0, t: 1.2 + Math.random(), c, e }); } } }
    P.doors = D; P.T0 = T.s; if (!D.length) return; const R = Math.random, near = h => { const r = Route.near(h.X, h.Z, 40); if (!r) return null; let b = null, bd = 1e9; for (const d of D) { const v = Math.abs(d.s - r.s) + d.q.length * 2.2 + (Math.sign(r.lat) === d.sd ? 0 : 60); if (v < bd) { bd = v; b = d; } } return bd < 70 ? b : null; };
    P.L.forEach(h => { if (h.x || h.off || h.st || h.kep || R() < .12) return; const K = [h, ...(h.kel || [])].filter(j => !j.off && !j.st), d = near(h); if (!d || d.q.length + K.length > 7) return; for (const j of K) { j.d = d; if (j.ikut && !j.ikut.off) { j.st = 'ikut'; j.lepas = false; } else { j.st = 'antre'; d.q.push(j); } } });
    for (const d of D) { const q = this.pt(d.s, d.sd * 2.6), J = h => { const k = h.kep && h.kep.st === 'antre' && h.kep.d === d ? h.kep : h; return Math.hypot(k.X - q.x, k.Z - q.z) + (k === h ? 0 : .001); }; d.q.sort((a, b) => J(a) - J(b)); d.out = 1 + (R() * 2 | 0); d.dir = d.e > 0 ? -1 : 1; }
  },
  slot(P, d, k) { // antre di samping pintu, sejajar kereta, supaya yang turun tidak terhalang
    if (k === 0) return this.pt(d.s + d.dir * .75, d.sd * 2.55); let l = 2.75, q = this.pt(d.s + d.dir * (.8 + k * .72), d.sd * l); if (!P.inside(q.x, q.z)) q = this.pt(d.s + d.dir * (.8 + k * .72), d.sd * 2.3); this.dekat(q.x, q.z, ([X, Z, r]) => { const ex = q.x - X, ez = q.z - Z, e = Math.hypot(ex, ez) || .01; if (e < r + .3) { q.x = X + ex / e * (r + .3); q.z = Z + ez / e * (r + .3); } }); return q; },
  // penghalang tetap di peron: tiang dan tangga, dikelompokkan per 4 m
  halang: new Map(),
  tambah(X, Z, r) { const k = (Math.floor(X / 4)) * 1e6 + Math.floor(Z / 4), a = this.halang.get(k) || []; if (!a.some(q => Math.abs(q[0] - X) < .1 && Math.abs(q[1] - Z) < .1)) { a.push([X, Z, r]); this.halang.set(k, a); } },
  dekat(X, Z, f) { const u = Math.floor(X / 4), v = Math.floor(Z / 4); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = this.halang.get((u + i) * 1e6 + v + j); if (a) for (const q of a) f(q); } },
  // satu langkah gerak: percepatan terbatas, melambat sebelum berhenti, menghindari orang lain, badan berputar halus
  walk(P, h, q, dt, o = {}) {
    const dx = q.x - h.X, dz = q.z - h.Z, l = Math.hypot(dx, dz) || 1e-6, vm = (o.v || 1.25) * h.sp; let ux = dx / l, uz = dz / l;
    if (l > .7 && !o.lurus) { let px = 0, pz = 0; for (const j of P.L) { if (j === h || j.off || j.ikut === h) continue; const ex = h.X - j.X, ez = h.Z - j.Z, e = Math.hypot(ex, ez); if (e > .85 || e < 1e-4 || ex * ux + ez * uz > .25) continue; const k = (.85 - e) / .85, sg = ex * -uz + ez * ux >= 0 ? 1 : -1; px += (-uz * sg * 1.5 + ex / e * .5) * k; pz += (ux * sg * 1.5 + ez / e * .5) * k; } this.dekat(h.X, h.Z, ([X, Z, r]) => { const R = r + .75, ex = h.X - X, ez = h.Z - Z, e = Math.hypot(ex, ez); if (e > R || e < 1e-4 || ex * ux + ez * uz > .1 || Math.hypot(q.x - X, q.z - Z) < r + .3) return; const k = Math.min(1, (R - e) / .5), sg = ex * -uz + ez * ux >= 0 ? 1 : -1; px += (-uz * sg * 1.6 + ex / e) * k; pz += (ux * sg * 1.6 + ez / e) * k; }); ux += px; uz += pz; const m = Math.hypot(ux, uz) || 1; ux /= m; uz /= m; }
    const hd = Math.atan2(ux, uz), df = Math.atan2(Math.sin(hd - h.r), Math.cos(hd - h.r)); let sp = o.lewat ? vm : Math.min(vm, Math.sqrt(2 * 1.1 * l)); if (l > .25) sp *= clamp(.35 + .65 * Math.cos(df), .12, 1);
    const ax = ux * sp - h.vx, az = uz * sp - h.vz, a = Math.hypot(ax, az), k = a > 0 ? Math.min(1, 2.4 * dt / a) : 0; h.vx += ax * k; h.vz += az * k; h.X += h.vx * dt; h.Z += h.vz * dt; h.v = Math.hypot(h.vx, h.vz); if (l > .15) this.toleh(h, hd, dt, 6);
    h.lama = h.v < .06 && l < .6 ? (h.lama || 0) + dt : 0; return o.lewat ? l < o.lewat : l < .07 || h.lama > .6;
  },
  henti(h, dt) { const k = Math.exp(-dt * 4.5); h.vx *= k; h.vz *= k; h.X += h.vx * dt; h.Z += h.vz * dt; h.v = Math.hypot(h.vx, h.vz); },
  toleh(h, a, dt, k) { const d = Math.atan2(Math.sin(a - h.r), Math.cos(a - h.r)); h.vr = lerp(h.vr || 0, clamp(d * k, -3.6, 3.6), 1 - Math.exp(-dt * 12)); h.r += h.vr * dt; },
  langkah(h, dt) { const A = h.v < .05 ? 0 : .42 * Math.pow(Math.min(1.1, h.v / h.k / 1.2), .6); h.A += (A - h.A) * (1 - Math.exp(-dt * 8)); if (h.A < .002) h.A = 0; h.w += h.v / h.k * dt * Math.PI / (1.7 * Math.sin(Math.max(h.A, .16))); },
  tinggi(P, h, dt) { let y; if (h.st === 'masuk' || h.st === 'turun') { const r = Route.near(h.X, h.Z, 20); y = r && r.d < 1.6 ? this.pt(r.s, 0).y + 1.08 : P.hgt(h.X, h.Z); } else y = P.hgt(h.X, h.Z); h.y += (y - h.y) * (1 - Math.exp(-dt * 11)); },
  tick(P, dt, T, go) {
    if (!P.L.length || dt <= 0) return; if (go && !P.doors && T.v === 0) this.open(P, T);
    if (!go && P.doors) { P.doors = null; P.L.forEach(h => { if (h.st === 'antre') h.st = 'diam'; else if (h.st) { const r = Route.near(h.X, h.Z, 20); if (h.st === 'masuk' && r && r.d > 1.75) { h.st = 'diam'; } else if (h.st === 'masuk' || r && r.d < 1.6) { h.off = true; h.st = 0; } } }); for (const h of P.L) if (h.ikut && h.st && h.st !== 'diam') { h.st = h.ikut.off ? 0 : 'diam'; if (h.ikut.off) h.off = true; } P.dirty = true; }
    const act = P.doors || P.L.some(h => h.st); if (!act && !P.dirty) return; dt = Math.min(dt, .4); const D = P.doors || [], n = Math.ceil(dt / .05), e = dt / n; for (let k = 0; k < n; k++) this.maju(P, D, e);
    let left = 0; P.L.forEach((h, i) => { if (h.st === 'antre' || h.st === 'masuk' || h.st === 'ikut') left++; if (h.st || P.dirty || h.ganti) this.put(P, h); h.ganti = !!h.st; }); P.left = left; P.dirty = false;
  },
  maju(P, D, dt) {
    for (const d of D) {
      d.t -= dt; if (d.t > 0) continue; // yang turun didahulukan; yang naik menunggu pintu lowong
      if (d.out > 0) { const h = P.L.find(h => h.x && h.off && !h.st); d.out--; d.t = 1.25; if (h) { const q = this.pt(d.s + d.dir * 1.5, d.sd * .45); Object.assign(h, { X: q.x, Z: q.z, y: q.y + 1.08, off: false, st: 'turun', d, r: q.yaw + (d.dir > 0 ? 0 : Math.PI), v: 0, vx: 0, vz: 0, A: 0, g: null }); } }
      else if (d.q.length && d.q[0].siap && !P.L.some(j => j.d === d && (j.st === 'turun' && !j.jauh || j.st === 'masuk' && j.p < (j.sp < .7 ? 2 : 1) || j.st === 'ikut' && j.ikut.st !== 'antre'))) { const h = d.q.shift(); h.st = 'masuk'; h.siap = false; h.p = 0; h.urut = -1; d.t = .75; d.q.forEach((j, k) => j.tunda = .25 + k * .22 + Math.random() * .15); }
    }
    for (const h of P.L) {
      if (!h.st) continue; const d = h.d;
      if (h.st === 'diam') { this.henti(h, dt); if (h.v < .02 && h.A < .01) { h.st = 0; h.v = h.vx = h.vz = h.A = 0; } }
      else if (h.st === 'ikut') this.ekor(P, h, d, dt);
      else if (h.st === 'antre') {
        const k = d.q.indexOf(h); if (h.tunda > 0 && h.tb) { h.tunda -= dt; this.henti(h, dt); } else { if (h.urut !== k) { h.urut = k; h.t = this.slot(P, d, k); h.tb = false; h.lama = 0; h.tq = 0; } h.tq += dt; // terhalang terlalu lama: berhenti di dekat tempatnya saja
         
          if (!h.tb && h.tq > 4 && d.q[k + 1] && d.q[k + 1].tb) { d.q[k] = d.q[k + 1]; d.q[k + 1] = h; h.urut = d.q[k].urut = -1; h.tq = 0; continue; } // yang di belakang sudah siap: persilakan duluan
          if (!h.tb && (this.walk(P, h, h.t, dt, { lurus: h.tq > 11 }) || h.tq > 9 && Math.hypot(h.t.x - h.X, h.t.z - h.Z) < 1.6)) { h.tb = true; if (!k) h.siap = true; } if (h.tb) { this.henti(h, dt); const f = k ? this.slot(P, d, k - 1) : this.pt(d.s, d.sd * 1.4); this.toleh(h, Math.atan2(f.x - h.X, f.z - h.Z), dt, 4); } }
      }
      else if (h.st === 'masuk') { // ke depan pintu, lurus melewati ambang, lalu berbelok ke ruang penumpang
        const J = [[0, 2.05, .3], [0, 1.0, .3], [d.dir * .5, .5, .3], [d.dir * 2.1, .4, .3]], j = J[h.p], q = this.pt(d.s + j[0], d.sd * j[1]); h.tp = (h.pl === h.p ? h.tp : 0) + dt; h.pl = h.p; if ((this.walk(P, h, q, dt, { v: h.p < 2 ? 1 : 1.1, lewat: j[2], lurus: true }) || h.tp > 7 / Math.min(1, h.sp)) && ++h.p > 3) { h.off = true; h.st = 0; h.v = h.vx = h.vz = h.A = 0; }
      }
      else if (h.st === 'turun') {
        if (!h.g) { h.jauh = false; const a = -d.dir * (14 + Math.random() * 40); let q = null; for (const w of [4.4, 3.9, 3.4, 3.1]) { q = this.pt(d.s + a, d.sd * w); if (P.inside(q.x, q.z)) break; q = null; } h.g = [this.pt(d.s + d.dir * .35, d.sd * .55), this.pt(d.s, d.sd * 1.1), this.pt(d.s - d.dir * .1, d.sd * 2.3), this.pt(d.s - d.dir * 1.2, d.sd * 3.2), q || this.pt(d.s - d.dir * 5, d.sd * 3.1)]; }
        const m = h.g.length, z = m === 1; if (this.walk(P, h, h.g[0], dt, { v: m > 3 ? 1 : 1.25, lewat: z ? 0 : .32, lurus: m > 2 })) { h.g.shift(); if (m <= 3) h.jauh = true; if (z) { h.st = 'diam'; h.x = false; } }
      }
      this.gandeng(h, dt); this.langkah(h, dt); if (h.st || !h.off) this.tinggi(P, h, dt);
    }
  },
  // anak mengikuti orang dewasanya: di sisi luar saat antre, di belakang saat melewati pintu, lalu naik sendiri setelah pintu lowong
  ekor(P, h, d, dt) {
    const u = h.ikut, r = Math.sin(u.r), c = Math.cos(u.r); if (u.st === 'diam' || !u.st && !u.off) { h.st = 'diam'; return; }
    if ((u.off || u.st === 'masuk' && u.p >= 1) && !P.L.some(j => j !== h && j.ikut === u && j.sisi > h.sisi && (j.st === 'ikut' || j.st === 'masuk' && j.p < 1))) { h.st = 'masuk'; h.p = 0; h.lama = 0; return; }
    let x, z; if (u.st === 'antre') { const o = this.pt(d.s, 0), q = this.pt(d.s, d.sd), nx = q.x - o.x, nz = q.z - o.z; h.sisi > 0 ? (x = u.X + nx * .78, z = u.Z + nz * .78) : (x = u.X - r * .62 + nx * .35, z = u.Z - c * .62 + nz * .35); if (P.inside && !P.inside(x, z)) { x = u.X - r * .6; z = u.Z - c * .6; } } else { const q = this.pt(d.s + d.dir * (h.sisi > 0 ? .5 : 1.1), d.sd * 2.6); x = q.x; z = q.z; }
    this.dekat(x, z, ([X, Z, rr]) => { const ex = x - X, ez = z - Z, e = Math.hypot(ex, ez) || .01; if (e < rr + .28) { x = X + ex / e * (rr + .28); z = Z + ez / e * (rr + .28); } });
    let vx = (u.st === 'antre' ? u.vx : 0) + (x - h.X) * 2.2, vz = (u.st === 'antre' ? u.vz : 0) + (z - h.Z) * 2.2; const v = Math.hypot(vx, vz), m = 1.7; if (v > m) { vx *= m / v; vz *= m / v; } for (const j of P.L) { if (j === h || j.off || j === u) continue; const ex = h.X - j.X, ez = h.Z - j.Z, e = Math.hypot(ex, ez) || .01; if (e < .5) { vx += ex / e * (.5 - e) * 4; vz += ez / e * (.5 - e) * 4; } } this.dekat(h.X, h.Z, ([X, Z, r]) => { const ex = h.X - X, ez = h.Z - Z, e = Math.hypot(ex, ez) || .01; if (e < r + .3) { vx += ex / e * (r + .3 - e) * 8; vz += ez / e * (r + .3 - e) * 8; } });
    const ax = vx - h.vx, az = vz - h.vz, a = Math.hypot(ax, az), k = a > 0 ? Math.min(1, 3.2 * dt / a) : 0; h.vx += ax * k; h.vz += az * k; const vv = Math.hypot(h.vx, h.vz); if (vv > m) { h.vx *= m / vv; h.vz *= m / vv; } h.X += h.vx * dt; h.Z += h.vz * dt; h.v = Math.hypot(h.vx, h.vz); this.toleh(h, h.v > .3 && Math.hypot(x - h.X, z - h.Z) > .5 ? Math.atan2(h.vx, h.vz) : u.r, dt, 5);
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
