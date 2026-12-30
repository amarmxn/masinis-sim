/* Benda berulang (pohon, rumput, semak, penumpang) digambar dari satu kolam per jenis dan tingkat detail.
   Tiap kolam satu panggilan gambar; isinya dipilih ulang saat kamera bergerak: di luar pandangan dibuang, yang jauh memakai bentuk sederhana. */
'use strict';
const Ins = {
  J: {}, milik: new Map(), kam: { value: new THREE.Vector3() }, skala: 1, bayang: true, hitung: {},
  // lod: [{ geo, d (jarak terjauh, m), cast }]; tipis: makin jauh makin jarang, mengecil sebelum hilang; ex: atribut tambahan [nama, ukuran]
  jenis(nama, o) { const j = this.J[nama] = Object.assign({ nama, sel: new Set(), kotor: true, tipis: false, terima: false, urut: 0, ex: null }, o); j.kolam = j.lod.map(l => ({ geo: l.geo, cap: 0, im: null, n: 0 })); return j; },
  siapkan(j, q, l, n) { // perbesar kolam bila perlu
    if (q.cap >= n) return; const cap = Math.max(64, 1 << Math.ceil(Math.log2(n * 1.15))); if (q.im) { q.im.removeFromParent(); q.im.dispose(); q.geo.dispose(); }
    const im = q.im = new THREE.InstancedMesh(q.geo, j.mat, cap), dyn = a => { a.setUsage(THREE.DynamicDrawUsage); return a; }; dyn(im.instanceMatrix); im.instanceColor = dyn(new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
    q.batas = null; if (j.tipis) q.geo.setAttribute('batas', q.batas = dyn(new THREE.InstancedBufferAttribute(new Float32Array(cap), 1))); q.ex = null; if (j.ex) q.geo.setAttribute(j.ex[0], q.ex = dyn(new THREE.InstancedBufferAttribute(new Float32Array(cap * j.ex[1]), j.ex[1])));
    im.frustumCulled = false; im.receiveShadow = j.terima; im.renderOrder = j.urut; im.matrixAutoUpdate = false; q.cap = cap; World.W.add(im);
  },
  // sel dengan matriks relatif terhadap (X, Z) peta; ex = data atribut tambahan
  sel(pemilik, nama, X, Z, M, C, ex) {
    const n = M.length / 16, j = this.J[nama]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (let i = 0; i < n; i++) { const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14]; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); e = Math.min(e, z); f = Math.max(f, z); }
    const s = { X, Z, M, C, ex, n, j, v: new Float32Array(n), cx: (a + b) / 2, cy: (c + d) / 2 + j.tinggi / 2, cz: (e + f) / 2, r: Math.hypot(b - a, d - c, f - e) / 2 + j.tinggi }; for (let i = 0; i < n; i++) s.v[i] = hash(M[i * 16 + 12] * 31 | 0, M[i * 16 + 14] * 17 | 0);
    j.sel.add(s); j.kotor = true; const L = this.milik.get(pemilik); L ? L.push(s) : this.milik.set(pemilik, [s]); return s;
  },
  // a = [x, y, z, skala, putar, acak] per benda, dikelompokkan per petak u meter
  tanam(pemilik, nama, X, Z, a, warna, u = 125) {
    const K = new Map(), j = this.J[nama]; for (let i = 0; i < a.length; i += 6) { const k = Math.floor(a[i] / u) * 4096 + Math.floor(a[i + 2] / u), l = K.get(k); l ? l.push(i) : K.set(k, [i]); }
    const m = this._m || (this._m = new THREE.Matrix4()), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new V3(), S = new V3(), c = [1, 1, 1];
    for (const l of K.values()) { const M = new Float32Array(l.length * 16), C = new Float32Array(l.length * 3); l.forEach((i, k) => { const s = a[i + 3], v = a[i + 5], w = v * 7.13 % 1, t = j.miring || 0; m.compose(P.set(a[i], a[i + 1], a[i + 2]), Q.setFromEuler(E.set((v * 3.7 % 1 - .5) * t, a[i + 4], (v * 5.3 % 1 - .5) * t)), S.set(s * (.9 + w * .22), s * (.82 + v * .4), s * (.9 + (v * 11.9 % 1) * .22))); m.toArray(M, k * 16); warna(c, v, w); C.set(c, k * 3); }); this.sel(pemilik, nama, X, Z, M, C); }
  },
  buang(g) { const L = this.milik.get(g); if (!L) return; for (const s of L) { s.j.sel.delete(s); s.j.kotor = true; } this.milik.delete(g); },
  // dipanggil tepat sebelum menggambar
  segar(cam) {
    cam.updateMatrixWorld(); const p = cam.position, q = cam.quaternion, ox = World.org.x, oz = World.org.z; this.kam.value.copy(p); const L = this.lalu || (this.lalu = { p: new V3(1e9, 0, 0), q: new THREE.Quaternion(), f: 0, ox: 0, oz: 0 });
    const gerak = L.p.distanceToSquared(p) > 6 || Math.abs(L.q.dot(q)) < .99985 || Math.abs(L.f - cam.fov) > .5 || L.a !== cam.aspect || L.ox !== ox || L.oz !== oz || L.s !== this.skala; if (gerak) { L.p.copy(p); L.q.copy(q); L.f = cam.fov; L.a = cam.aspect; L.ox = ox; L.oz = oz; L.s = this.skala; const F = this.F || (this.F = new THREE.Frustum()); F.setFromProjectionMatrix((this.PM || (this.PM = new THREE.Matrix4())).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); }
    for (const k in this.J) { const j = this.J[k]; if (gerak || j.kotor) { j.kotor = false; this.isi(j, L.p, ox, oz); } }
  },
  isi(j, p, ox, oz) {
    const F = this.F.planes, N = j.lod.length, D = j.lod.map((l, i) => i < N - 1 || j.tipis || j.potong ? l.d * this.skala : 1e9), D2 = D.map(d => d * d), jauh = D[N - 1], hidup = [], pakai = new Array(N).fill(0), kasih = j.lod.findIndex((l, i) => l.cast && (i === N - 1 || !j.lod[i + 1].cast)), dB = this.bayang && kasih >= 0 ? 95 : 0;
    for (const s of j.sel) { const x = s.X + s.cx - ox, y = s.cy, z = s.Z + s.cz - oz, d = Math.hypot(x - p.x, y - p.y, z - p.z), R = s.r + 3 + d * .035; if (d - s.r > jauh) continue; let lihat = true; for (let i = 0; i < 6; i++) if (i !== 4 && F[i].normal.x * x + F[i].normal.y * y + F[i].normal.z * z + F[i].constant < -R) { lihat = false; break; } if (!lihat && d - s.r > dB) continue; hidup.push(s, lihat); for (let i = 0; i < N; i++) pakai[i] += s.n; }
    // jumlah pasti per tingkat dihitung dulu supaya kolam tidak berlebihan
    const T = this._T || (this._T = []); let nt = 0; pakai.fill(0); for (let h = 0; h < hidup.length; h += 2) { const s = hidup[h], lihat = hidup[h + 1], M = s.M, X = s.X - ox, Z = s.Z - oz;
      for (let i = 0; i < s.n; i++) { const o = i * 16; if (j.mati && s.mati[i]) continue; const x = M[o + 12] + X - p.x, z = M[o + 14] + Z - p.z, y = M[o + 13] - p.y, d2 = x * x + y * y + z * z; let l; if (lihat) { l = 0; while (l < N && d2 > D2[l]) l++; if (l === N) continue; if (j.tipis) { const b = jauh * (.3 + .7 * s.v[i]); if (d2 > b * b) continue; } if (d2 > 900) { const w = x + p.x, u = M[o + 13], t = z + p.z, r = j.tinggi + Math.sqrt(d2) * .035 + 3; let luar = false; for (let k = 0; k < 4; k++) if (F[k].normal.x * w + F[k].normal.y * u + F[k].normal.z * t + F[k].constant < -r) { luar = true; break; } if (luar) { if (d2 < dB * dB) l = Math.max(l, kasih); else continue; } } } else { if (d2 > dB * dB) continue; l = kasih; }
        T[nt++] = s; T[nt++] = i; T[nt++] = l; pakai[l]++; } }
    for (let l = 0; l < N; l++) { const q = j.kolam[l]; q.n = 0; if (pakai[l]) this.siapkan(j, q, j.lod[l], pakai[l]); }
    for (let t = 0; t < nt; t += 3) { const s = T[t], i = T[t + 1], q = j.kolam[T[t + 2]], im = q.im, A = im.instanceMatrix.array, C = im.instanceColor.array, k = q.n++, o = i * 16, e = k * 16; for (let c = 0; c < 16; c++) A[e + c] = s.M[o + c]; A[e + 12] += s.X - ox; A[e + 14] += s.Z - oz; C[k * 3] = s.C[i * 3]; C[k * 3 + 1] = s.C[i * 3 + 1]; C[k * 3 + 2] = s.C[i * 3 + 2]; if (q.batas) q.batas.array[k] = jauh * (.3 + .7 * s.v[i]); if (q.ex) { const w = j.ex[1]; for (let c = 0; c < w; c++) q.ex.array[k * w + c] = s.ex[i * w + c]; } }
    T.length = 0; j.kolam.forEach((q, l) => { const im = q.im; if (!im) return; im.count = q.n; im.visible = q.n > 0; im.castShadow = !!j.lod[l].cast; if (im.position.x !== ox || im.position.z !== oz) { im.position.set(ox, 0, oz); im.updateMatrix(); im.matrixWorldNeedsUpdate = true; } if (!q.n) return; for (const [a, w] of [[im.instanceMatrix, 16], [im.instanceColor, 3], [q.batas, 1], [q.ex, j.ex ? j.ex[1] : 0]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, q.n * w); a.needsUpdate = true; } }); this.hitung[j.nama] = j.kolam.map(q => q.n);
  },
  // goyangan angin dan pengecilan di batas jarak; lentur = kuat goyangan
  angin(m, lentur, tipis) {
    const awal = m.onBeforeCompile, kunci = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (s, r) => { if (awal) awal(s, r); Object.assign(s.uniforms, { uKam: this.kam, uWaktu: U.time, uBasah: U.wet });
      s.vertexShader = (tipis ? 'attribute float batas;\n' : '') + 'uniform vec3 uKam; uniform float uWaktu, uBasah;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ak = (modelMatrix * instanceMatrix[3]).xyz; float h = max(position.y, 0.), g = 1. + uBasah * 1.4, f = dot(ak.xz, vec2(.045, .03)), e = uWaktu * (1.1 + uBasah * .7);
        float w = (.6 + .4 * sin(e * .37 + f * .5)) * (sin(e + f) + .45 * sin(e * 2.3 + f * 2.7 + position.x)); transformed.xz += vec2(.8, .5) * w * g * ${lentur.toFixed(4)} * h * min(h, 3.);
        ${tipis ? 'transformed *= smoothstep(batas, batas * .8, distance(uKam, ak)) * smoothstep(.9, 2.6, distance(uKam, ak + vec3(0., .6, 0.)));' : `transformed += normal * sin(uWaktu * 3.1 + position.x * 2.3 + position.z * 1.7 + f * 9.) * .022 * g * step(1., h);`} }
      #endif`); }; m.customProgramCacheKey = () => kunci + 'angin' + lentur + tipis; return m;
  },
};
