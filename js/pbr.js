/* Material PBR: tekstur warna, relief (normal), kekasaran, dan bayangan celah dibuat dari peta tinggi prosedural;
   langit dipantulkan lewat peta lingkungan. Tidak ada berkas gambar dari luar. */
'use strict';
// cahaya baur tetap dari lampu langit (hemisphere); peta lingkungan hanya dipakai untuk pantulan supaya terang benda tidak berubah
{
  const K = THREE.ShaderChunk, a = 'irradiance += getIBLIrradiance( geometryNormal );', b = 'radiance += iblRadiance;';
  K.lights_fragment_maps = K.lights_fragment_maps.replace(a, '').replace(b, '#ifdef PANTUL\n\tradiance += iblRadiance * PANTUL;\n\t#else\n\tradiance += iblRadiance;\n\t#endif');
}
const Pbr = {
  det: { value: 1 }, wet: { value: 0 }, T: {}, S: 512,
  // derau halus yang menyambung di tepi, 0..1
  derau(N, f, okt, seed) {
    const H = new Float32Array(N * N); let am = .5, tot = 0;
    for (let o = 0; o < okt; o++, f *= 2, am *= .5) {
      if (f > N / 2) break; tot += am; const L = new Float32Array(f * f); for (let i = 0; i < L.length; i++) L[i] = Pbr.acak(i, seed + o * 31);
      const X = new Int32Array(N), X1 = new Int32Array(N), F = new Float32Array(N); for (let i = 0; i < N; i++) { const u = i * f / N, k = Math.floor(u), t = u - k; X[i] = k; X1[i] = (k + 1) % f; F[i] = t * t * (3 - 2 * t); }
      for (let y = 0; y < N; y++) { const r0 = X[y] * f, r1 = X1[y] * f, ty = F[y]; for (let x = 0; x < N; x++) { const p = X[x], q = X1[x], t = F[x], a = L[r0 + p] + (L[r0 + q] - L[r0 + p]) * t, b = L[r1 + p] + (L[r1 + q] - L[r1 + p]) * t; H[y * N + x] += (a + (b - a) * ty) * am; } }
    }
    for (let i = 0; i < H.length; i++) H[i] /= tot; return H;
  },
  acak(a, b) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; },
  // rata-rata kotak yang menyambung, dipakai untuk bayangan celah
  kabur(H, N, r) {
    const A = new Float32Array(N * N), B = new Float32Array(N * N), w = 2 * r + 1, m = N - 1;
    for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x <= r; x++) s += H[y * N + (x & m)]; for (let x = 0; x < N; x++) { A[y * N + x] = s / w; s += H[y * N + (x + r + 1 & m)] - H[y * N + (x - r & m)]; } }
    for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y <= r; y++) s += A[(y & m) * N + x]; for (let y = 0; y < N; y++) { B[y * N + x] = s / w; s += A[(y + r + 1 & m) * N + x] - A[(y - r & m) * N + x]; } } return B;
  },
  data(D, N, srgb) { const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; },
  // H tinggi (satuan piksel), warna(i) -> [r,g,b] 0..255, kasar(i) 0..1, logam(i)
  peta(N, H, o) {
    const C = new Uint8Array(N * N * 4), R = new Uint8Array(N * N * 4), O = new Uint8Array(N * N * 4), m = N - 1, B = this.kabur(H, N, o.r || 6), k = o.kuat || 1, c = [0, 0, 0];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, p = i * 4, dx = (H[y * N + (x + 1 & m)] - H[y * N + (x - 1 & m)]) * .5 * k, dy = (H[(y + 1 & m) * N + x] - H[(y - 1 & m) * N + x]) * .5 * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      R[p] = 127.5 - dx * l * 127.5; R[p + 1] = 127.5 - dy * l * 127.5; R[p + 2] = 127.5 + l * 127.5; R[p + 3] = 255;
      const ao = Math.max(.25, Math.min(1, 1 - (B[i] - H[i]) * (o.celah || .1))); o.warna(i, c, x, y); C[p] = c[0]; C[p + 1] = c[1]; C[p + 2] = c[2]; C[p + 3] = 255; O[p] = ao * 255; O[p + 1] = Math.max(0, Math.min(1, o.kasar(i, x, y))) * 255; O[p + 2] = o.logam ? o.logam(i, x, y) * 255 : 0; O[p + 3] = 255;
    }
    const orm = this.data(O, N); return { map: this.data(C, N, true), normalMap: this.data(R, N), roughnessMap: orm, aoMap: orm, roughness: 1 };
  },
  // tumpukan batu: tiap batu punya kemiringan, warna, dan sudut sendiri
  batu(N, H, W, n, r0, r1, warna, R, boleh) {
    const m = N - 1; for (let s = 0; s < n; s++) {
      const X = R() * N, Y = R() * N; if (boleh && !boleh(X, Y)) continue; const r = r0 + (r1 - r0) * R() * R(), sx = .75 + R() * .5, a = R() * 6.28, ca = Math.cos(a), sa = Math.sin(a), tx = (R() - .5) * .9, ty = (R() - .5) * .9, b = R() * r * .9, K = 5 + (R() * 3 | 0), f = R() * 6.28, col = warna[R() * warna.length | 0], v = .8 + R() * .4, q = Math.ceil(r * 1.35), sisi = []; for (let k = 0; k < K; k++) { const g = f + (k + R() * .5) / K * 6.283; sisi.push([Math.cos(g), Math.sin(g), r * (.78 + R() * .3)]); }
      for (let y = -q; y <= q; y++) for (let x = -q; x <= q; x++) { const u = (x * ca + y * sa) * sx, w = (y * ca - x * sa) / sx; let d = 1e9; for (const e of sisi) { const z = e[2] - u * e[0] - w * e[1]; if (z < d) d = z; } if (d <= 0) continue; const h = b + Math.min(d * 1.5, r * .55 + (u * tx + w * ty) * .8); const i = ((Y + y | 0) & m) * N + ((X + x | 0) & m); if (h > H[i]) { H[i] = h; W[i * 3] = col[0] * v; W[i * 3 + 1] = col[1] * v; W[i * 3 + 2] = col[2] * v; } }
    }
  },
  init(kecil) {
    const S = this.S = kecil ? 256 : 512, T = this.T, D = (H, k, r2) => { const N = Math.sqrt(H.length), o = new Uint8Array(N * N * 4), m = N - 1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; o[i * 4] = Math.max(0, Math.min(255, 127.5 + (H[y * N + (x + 1 & m)] - H[y * N + (x - 1 & m)]) * k)); o[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + (H[(y + 1 & m) * N + x] - H[(y - 1 & m) * N + x]) * k)); o[i * 4 + 2] = H[i] * 255; o[i * 4 + 3] = r2[i] * 255; } return this.data(o, N); };
    // rincian halus: beton berpori, cat sedikit bergelombang, besi tempa, kulit dan plastik
    const n1 = this.derau(256, 4, 6, 3), n2 = this.derau(256, 8, 4, 9), n3 = this.derau(256, 32, 3, 17), n4 = this.derau(256, 3, 5, 40), G = new Float32Array(65536), R = rngOf(77);
    for (let i = 0; i < 65536; i++) G[i] = n1[i] * .55 + n3[i] * .45; for (let k = 0; k < 420; k++) { const x = R() * 256 | 0, y = R() * 256 | 0, r = 1 + R() * 2.6; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const d = Math.hypot(u, v); if (d < r) { const i = (y + v & 255) * 256 + (x + u & 255); G[i] = Math.max(0, G[i] - .35 * (1 - d / r)); } } } T.beton = D(G, 900, n4);
    for (let i = 0; i < 65536; i++) G[i] = n2[i] * .8 + n3[i] * .2; T.cat = D(G, 420, n4); for (let i = 0; i < 65536; i++) G[i] = n3[i] * .6 + n1[i] * .4; T.besi = D(G, 900, n4);
    { const F = new Float32Array(65536).fill(9), P = []; for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) P.push([(i + .15 + R() * .7) * 256 / 22, (j + .15 + R() * .7) * 256 / 22]); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const cx = x * 22 / 256 | 0, cy = y * 22 / 256 | 0; let a = 1e9, b = 1e9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = P[((cy + j + 22) % 22) * 22 + (cx + i + 22) % 22]; let dx = Math.abs(q[0] - x), dy = Math.abs(q[1] - y); if (dx > 128) dx = 256 - dx; if (dy > 128) dy = 256 - dy; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } F[y * 256 + x] = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 5); } T.kulit = D(F, 160, n4); }
    this.balas(S); this.aspal(S); this.lantai(S); this.tanah(S);
  },
  // rel: lebar 3,4 m x 2,4 m dengan empat bantalan beton di antara batu kricak
  balas(S) {
    const N = S * 2, H = new Float32Array(N * N), W = new Float32Array(N * N * 3), R = rngOf(21), k = N / 1024, ST = [[128, 120, 110], [104, 97, 90], [146, 138, 127], [88, 82, 77], [120, 106, 92], [112, 110, 108]], n = this.derau(N, 6, 5, 4), kr = this.derau(N, 64, 3, 8), bt = new Float32Array(N * N);
    W.fill(48); this.batu(N, H, W, 11500, 6 * k, 15 * k, ST, R); const sl = N / 4; // batu di atas bantalan ditekan
    for (let j = 0; j < 4; j++) { const y0 = j * sl + sl * .28, y1 = y0 + sl * .42; for (let y = y0 | 0; y < y1; y++) for (let x = N * .2 | 0; x < N * .8; x++) { const i = y * N + x, e = Math.min(y - y0, y1 - y, x - N * .2, N * .8 - x) / k, h = 15 * k + Math.min(e, 7) * k * .9 + n[i] * 2 * k; if (H[i] > h + 7 * k) continue; H[i] = h; bt[i] = Math.min(1, e / 5); const v = 150 + n[i] * 45 + kr[i] * 16; W[i * 3] = v; W[i * 3 + 1] = v * .965; W[i * 3 + 2] = v * .9;
      const u = x / N * 3.4 - 1.7, d = Math.min(Math.abs(u - .57), Math.abs(u + .57)); if (d < .17) { const q = (1 - d / .17) * .6; W[i * 3] = W[i * 3] * (1 - q) + 92 * q; W[i * 3 + 1] = W[i * 3 + 1] * (1 - q) + 66 * q; W[i * 3 + 2] = W[i * 3 + 2] * (1 - q) + 48 * q; }
      if (d > .055 && d < .12 && Math.abs(y - (y0 + y1) / 2) < sl * .1) { H[i] = h + 7 * k; W[i * 3] = 74; W[i * 3 + 1] = 54; W[i * 3 + 2] = 44; } } }
    for (let i = 0; i < N * N; i++) { const x = i % N, u = x / N * 3.4 - 1.7, tengah = Math.max(0, 1 - Math.abs(Math.abs(u) - .57) / .3) * .3 + Math.max(0, 1 - Math.abs(u) / .5) * .16, d = .82 + n[i] * .36; for (let c = 0; c < 3; c++) W[i * 3 + c] = W[i * 3 + c] * d * (1 - tengah) + [86, 62, 46][c] * tengah; }
    this.T.rel = this.peta(N, H, { kuat: .85, r: 7 * k | 0 || 3, celah: .075 / k, warna: (i, c) => { c[0] = Math.min(255, W[i * 3]); c[1] = Math.min(255, W[i * 3 + 1]); c[2] = Math.min(255, W[i * 3 + 2]); }, kasar: i => bt[i] ? .82 : .74 + n[i] * .3 });
  },
  aspal(N) { // agregat kasar, retak rambut, tambalan; satu petak 7 m
    const R = rngOf(5), n = this.derau(N, 4, 6, 60), f = this.derau(N, N / 4, 2, 61), H = new Float32Array(N * N), T = new Float32Array(N * N).fill(1), rt = new Float32Array(N * N), m = N - 1, k = N / 512;
    for (let i = 0; i < N * N; i++) H[i] = f[i] * 2.6 + n[i] * 2;
    for (let s = 0; s < 9; s++) { let x = R() * N, y = R() * N, a = R() * 6.28; const L = 60 + R() * 190; for (let j = 0; j < L * k; j++) { a += (R() - .5) * .7; x += Math.cos(a); y += Math.sin(a); for (const [u, v, w] of [[0, 0, 1], [1, 0, .6], [0, 1, .6]]) { const i = ((y | 0) + v & m) * N + ((x | 0) + u & m); if (!rt[i]) H[i] -= 2.4 * w; rt[i] = Math.max(rt[i], w); } } }
    for (let s = 0; s < 3; s++) { const x0 = R() * N | 0, y0 = R() * N | 0, w = (40 + R() * 80) * k | 0, h = (30 + R() * 60) * k | 0, t = .74 + R() * .14; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y & m) * N + (x0 + x & m), e = Math.min(x, y, w - x, h - y); T[i] = e < 2 ? .6 : t; H[i] += e < 2 ? -1 : .8; } }
    this.T.aspal = this.peta(N, H, { kuat: .55, r: 4, celah: .16, warna: (i, c) => { const v = (84 + f[i] * 44 + n[i] * 30) * T[i] * (1 - rt[i] * .5); c[0] = v; c[1] = v * .995; c[2] = v * .985; }, kasar: i => .97 - (f[i] > .62 ? .22 : 0) - (T[i] < 1 ? .1 : 0) });
  },
  lantai(N) { // peron: ubin 50 cm, nat cekung, noda; satu petak 4 m
    const n = this.derau(N, 4, 6, 70), f = this.derau(N, 32, 3, 71), n2 = this.derau(N, 3, 4, 74), H = new Float32Array(N * N), nat = new Float32Array(N * N), U = N / 8, V = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = x % U, b = y % U, e = Math.min(a, b, U - 1 - a, U - 1 - b) * 512 / N, id = (y / U | 0) * 8 + (x / U | 0), r = this.acak(id, 5), s = this.acak(id, 9); nat[i] = e < 1 ? 1 : 0; H[i] = Math.min(e, 2.5) * 1.1 + f[i] * .5 + ((a / U - .5) * (r - .5) + (b / U - .5) * (s - .5)) * 1.6; V[i] = r; }
    this.T.lantai = this.peta(N, H, { kuat: .8, r: 4, celah: .16, warna: (i, c) => { const v = nat[i] ? 104 : (172 + V[i] * 20 + n[i] * 34 - 14) * (.8 + Math.min(.2, n2[i] * .42)); c[0] = v; c[1] = v * .975; c[2] = v * .92; }, kasar: i => nat[i] ? .95 : .34 + n[i] * .34 + (1 - n2[i]) * .22 });
  },
  tanah(N) { // tanah dan kerikil; dipakai sebagai pengali warna medan dan rumput
    const R = rngOf(31), n = this.derau(N, 5, 6, 80), f = this.derau(N, 48, 3, 81), H = new Float32Array(N * N), W = new Float32Array(N * N * 3), m = N - 1; for (let i = 0; i < N * N; i++) { H[i] = n[i] * 9 + f[i] * 4; const v = 105 + n[i] * 60 + f[i] * 45; W[i * 3] = v * 1.03; W[i * 3 + 1] = v; W[i * 3 + 2] = v * .93; }
    const H2 = new Float32Array(N * N), W2 = new Float32Array(N * N * 3); this.batu(N, H2, W2, 700, 2, 6, [[190, 184, 170], [150, 142, 130], [120, 112, 102], [205, 198, 180]], R); for (let i = 0; i < N * N; i++) if (H2[i] > 1.4) { H[i] += H2[i] * 1.1; for (let c = 0; c < 3; c++) W[i * 3 + c] = W2[i * 3 + c]; }
    for (let s = 0; s < 1500; s++) { let x = R() * N, y = R() * N; const a = R() * 6.28, L = 4 + R() * 12, v = 120 + R() * 90; for (let j = 0; j < L; j++) { x += Math.cos(a + j * .05); y += Math.sin(a + j * .05); const i = (y & m) * N + (x & m); H[i] += 2; W[i * 3] = v; W[i * 3 + 1] = v * .97; W[i * 3 + 2] = v * .72; } }
    this.T.tanah = this.peta(N, H, { kuat: .5, r: 5, celah: .05, warna: (i, c) => { c[0] = Math.min(255, W[i * 3]); c[1] = Math.min(255, W[i * 3 + 1]); c[2] = Math.min(255, W[i * 3 + 2]); }, kasar: () => .95 });
  },
  // jenis: skala rincian (m), kuat relief, ragam kekasaran, ragam warna, pantulan, sifat dasar
  J: { cat: ['cat', .9, .06, .5, .05, .75, .36, 0], besi: ['besi', .3, .22, .7, .3, .7, .58, .45], beton: ['beton', .55, .26, .3, .2, .28, .88, 0], dalam: ['kulit', .07, .13, .35, .05, .2, .5, 0], halus: ['cat', 1.2, .05, .3, .04, .5, .5, 0] },
  bahan(o, jenis = 'cat', x = {}) {
    const [tx, sk, ku, rk, rw, pt, rg, mt] = this.J[jenis]; o = Object.assign({ roughness: rg, metalness: mt }, o); if (o.shininess != null) { o.roughness = Math.min(.95, Math.pow(2 / (o.shininess + 2), .25) * (jenis === 'cat' ? .82 : 1)); delete o.shininess; } delete o.specular;
    const m = new THREE.MeshStandardMaterial(o); m.defines = Object.assign({ STANDARD: '' }, { PANTUL: `mix(${(x.pantul ?? pt).toFixed(3)}, 1., gKaca)` }); const kaca = !!x.kaca, awal = x.shader;
    m.customProgramCacheKey = () => 'pbr' + jenis + kaca + (x.nama || '') + pt; m.onBeforeCompile = sh => { if (awal) awal(sh); this.rinci(sh, tx, sk, ku * (x.kuat ?? 1), rk, rw, kaca, x.akhir); }; return m;
  },
  rinci(sh, tx, sk, ku, rk, rw, kaca, akhir) {
    Object.assign(sh.uniforms, { uT: { value: this.T[tx] }, uDet: this.det, uWet: this.wet }); const f = v => v.toFixed(4), has = /uniform float uWet/.test(sh.fragmentShader);
    sh.vertexShader = 'varying vec3 vPo, vNo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vNo = normal; vPo = position * sc;
      #ifdef USE_INSTANCING
        vPo = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + instanceMatrix[3].xyz;
      #endif
      }`);
    sh.fragmentShader = `varying vec3 vPo, vNo; uniform sampler2D uT; uniform float uDet; uniform mat4 modelViewMatrix;${has ? '' : ' uniform float uWet;'}\nfloat gKaca = 0.;\n` + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${kaca ? 'gKaca = 1. - smoothstep(.012, .03, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))); roughnessFactor = mix(roughnessFactor, .06, gKaca);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uDet > 0.) { // relief halus dari tiga arah, memudar dengan jarak
          float ds = length(vViewPosition), kd = smoothstep(${f(sk * 55)}, ${f(sk * 9)}, ds); vec3 w = pow(abs(normalize(vNo)), vec3(4.)); w /= w.x + w.y + w.z;
          vec4 a = texture2D(uT, vPo.zy / ${f(sk)}), b = texture2D(uT, vPo.xz / ${f(sk)}), c = texture2D(uT, vPo.xy / ${f(sk)});
          vec2 q = (w.y > .5 ? vPo.xz : w.x > .5 ? vPo.zy : vPo.xy) / ${f(sk * 9)}; vec4 n = texture2D(uT, q);
          vec3 g = w.x * vec3(0., a.y - .5, a.x - .5) + w.y * vec3(b.x - .5, 0., b.y - .5) + w.z * vec3(c.x - .5, c.y - .5, 0.); mat3 mv = mat3(modelViewMatrix); mv[0] = normalize(mv[0]); mv[1] = normalize(mv[1]); mv[2] = normalize(mv[2]);
          normal = normalize(normal - mv * g * ${f(ku * 2)} * kd * (1. - gKaca)); float hl = dot(w, vec3(a.z, b.z, c.z));
          roughnessFactor = clamp(roughnessFactor * (1. + ((n.a - .5) * 1.6 + (hl - .5) * kd) * ${f(rk)} * (1. - gKaca)), .04, 1.); diffuseColor.rgb *= 1. + ((n.a - .5) * 1.3 + (hl - .5) * 1.4 * kd) * ${f(rw)} * (1. - gKaca);
        }
        { float up = smoothstep(.55, .95, abs(vNo.y)) * uWet; roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .22), up * .8 + uWet * .15); diffuseColor.rgb *= 1. - up * .32; }
        ${akhir || ''}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = mix(material.specularColor, vec3(.13), gKaca); material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor);');
  },
  // pantulan langit; diperbarui saat jam, cuaca, atau terowongan berubah
  langit(ren, el, wx, inT) {
    const s = World.scene; s.environmentIntensity = inT ? .05 : .8; World.farScene.environmentIntensity = s.environmentIntensity; const k = Math.round(el * 40) + wx; if (k === this.k) return; this.k = k;
    if (!this.gen) { this.gen = new THREE.PMREMGenerator(ren); this.E = new THREE.Scene(); this.E.add(new THREE.Mesh(World.sky.geometry, World.sky.material)); this.E.children[0].frustumCulled = false; const g = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 8, 0, 6.2832, 1.6, 1.55), this.gm = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false })); this.E.add(g); }
    const u = World.skyU, sc = u.sunC.value.clone(); this.gm.color.copy(u.hor.value).multiplyScalar(.34).multiply(new THREE.Color(1, .94, .82)); u.sunC.value.multiplyScalar(.45); const lama = this.rt; this.rt = this.gen.fromScene(this.E, 0, .1, 2000); u.sunC.value.copy(sc); if (lama) lama.dispose(); s.environment = World.farScene.environment = this.rt.texture;
  },
};
