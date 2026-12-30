/* Rangkaian: lokomotif CC206 + kereta Parahyangan, KRL dan KA barang dari arah lawan, fisika. Depan = -z lokal. */
'use strict';
const PROF = [[-1.36, .95], [-1.47, 1.25], [-1.49, 2.2], [-1.45, 3.05], [-1.2, 3.55], [-.7, 3.82], [0, 3.9], [.7, 3.82], [1.2, 3.55], [1.45, 3.05], [1.49, 2.2], [1.47, 1.25], [1.36, .95]];
const HSIDE = 3.05 - .95;
function carBody(len, side, roof, end, prof = PROF, nS = 3) {
  const g = new THREE.Group(), n = prof.length, S = new Geo(['uv', 2]), S2 = new Geo(['uv', 2]), two = Array.isArray(side), R = new Geo(), h = len / 2, y0 = prof[0][1], y1 = prof[nS][1];
  const strip = (G, i, uv) => { const a = prof[i], b = prof[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, left = a[0] < 0; const q = [[a, h], [a, -h], [b, -h], [b, h]].map(([p, z]) => { if (uv) { const u = (z + h) / len; G.uv.push(left ? u : 1 - u, (p[1] - y0) / (y1 - y0)); } return G.v(p[0], p[1], z, nx, ny, 0); }); G.quad(q[0], q[3], q[2], q[1]); };
  for (let i = 0; i < n - 1; i++) strip(i < nS ? two ? S2 : S : i >= n - 1 - nS ? S : R, i, i < nS || i >= n - 1 - nS);
  const E = new Geo(); for (const e of [-1, 1]) { const c = E.v(0, 2.2, e * h, 0, 0, e), k = prof.map(p => E.v(p[0], p[1], e * h, 0, 0, e)); for (let i = 0; i < n - 1; i++) e > 0 ? E.i.push(c, k[i + 1], k[i]) : E.i.push(c, k[i], k[i + 1]); e > 0 ? E.i.push(c, k[0], k[n - 1]) : E.i.push(c, k[n - 1], k[0]); }
  // balik supaya muka depan mengarah keluar
  const flip = G => { for (let i = 0; i < G.i.length; i += 3) { const [a, b, c] = [G.i[i], G.i[i + 1], G.i[i + 2]].map(j => new V3(G.p[j * 3], G.p[j * 3 + 1], G.p[j * 3 + 2])), N = new V3(G.n[G.i[i] * 3], G.n[G.i[i] * 3 + 1], G.n[G.i[i] * 3 + 2]); if (b.clone().sub(a).cross(c.clone().sub(a)).dot(N) < 0) [G.i[i + 1], G.i[i + 2]] = [G.i[i + 2], G.i[i + 1]]; } }; [S, S2, R, E].forEach(flip);
  for (const [G, m] of [[S, two ? side[0] : side], [S2, two && side[1]], [R, roof], [E, end]]) { if (!G.c) continue; const o = new THREE.Mesh(G.build(), m); o.castShadow = o.receiveShadow = true; g.add(o); } return g;
}
function bogie(ax, base, y = .43) { const G = new Geo(['color', 3]), k = [.10, .10, .11]; for (const s of [-1, 1]) { boxTo(G, s * .86, .62, 0, .16, .32, base + 1, 0, [.16, .16, .17]); boxTo(G, s * .86, .82, 0, .22, .16, .8, 0, k); } boxTo(G, 0, .6, 0, 1.6, .3, .6, 0, k); const g = new THREE.Group(); g.add(new THREE.Mesh(G.build(), Mat.besi)); const w = new THREE.CylinderGeometry(y, y, .13, 16); w.rotateZ(Math.PI / 2); g.wheels = []; for (let i = 0; i < ax; i++) for (const s of [-1, 1]) { const m = new THREE.Mesh(w, Mat.wheel || (Mat.wheel = Pbr.bahan({ color: 0x4a4442, shininess: 40 }, 'besi'))); m.position.set(s * .57, y, ax === 1 ? 0 : (i / (ax - 1) - .5) * base); g.add(m); } return g; }

const Skins = {
  krl() { return canvasTex(2048, 256, (g, w, h) => { g.fillStyle = '#dfe3e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#c81e25'; g.fillRect(0, h * .56, w, 22); g.fillStyle = '#f3b41b'; g.fillRect(0, h * .56 + 22, w, 9); for (let i = 0; i < 4; i++) { const x = 180 + i * 500; g.fillStyle = '#b9c0c2'; g.fillRect(x, 20, 130, h - 26); g.fillStyle = '#28343b'; g.fillRect(x + 8, 32, 50, 92); g.fillRect(x + 72, 32, 50, 92); g.fillRect(x + 165, 32, 280, 92); } }); },
};
const TrainKit = {
  mats() { if (this.m) return this.m; const P = o => Pbr.bahan(o, 'cat'); this.m = { roof: P({ color: 0x8f9695, shininess: 30 }), end: P({ color: 0xaab0b3 }), dark: Mat.dark }; this.m.krl = P({ map: Skins.krl(), shininess: 40 }); return this.m; },
  coach: (kind, liv) => coachX(kind, liv),
  loco: () => CC206.build(),
  krl() { const m = this.mats(), g = new THREE.Group(), n = 10; const L = []; for (let i = 0; i < n; i++) { const c = new THREE.Group(); c.add(carBody(19.5, m.krl, m.roof, i === 0 || i === n - 1 ? (this.kf || (this.kf = Pbr.bahan({ color: 0xb91c22 }, 'cat'))) : m.end)); const G = new Geo(['color', 3]); for (const z of [-6.5, 6.5]) boxTo(G, 0, .55, z, 2.1, .7, 3, 0, [.12, .12, .13]); boxTo(G, 0, 4.05, 0, 1.6, .3, 5, 0, [.5, .52, .54]); if (i === 0) { boxTo(G, 0, 2.6, -9.78, 2.2, .85, .06, 0, [.07, .1, .12]); for (const x of [-.9, .9]) boxTo(G, x, 1.5, -9.79, .35, .2, .06, 0, [3, 2.8, 2.2]); } c.add(new THREE.Mesh(G.build(), Mat.besi)); c.L = 20; c.bz = 6.5; L.push(c); } return L; },
  barang() { const L = [this.loco()], cols = ['#9b3a2a', '#2a5a8c', '#3f7a55', '#c9812c', '#b9bcbc', '#6a2f5c'].map(rgb); for (let i = 0; i < 16; i++) { const c = new THREE.Group(), G = new Geo(['color', 3]); boxTo(G, 0, 1.0, 0, 2.4, .25, 13.6, 0, [.25, .16, .12]); for (const z of [-4.7, 4.7]) boxTo(G, 0, .5, z, 2.0, .7, 2.4, 0, [.12, .12, .13]); for (const z of [-3.3, 3.3]) if (hash(i, z * 10) > .1) { const k = cols[hash(i * 3, z * 9) * 6 | 0]; boxTo(G, 0, 2.42, z, 2.44, 2.55, 6.06, 0, k); for (let q = -2.7; q < 3; q += .6) for (const e of [-1, 1]) boxTo(G, e * 1.23, 2.42, z + q, .04, 2.3, .22, 0, k.map(v => v * .8)); } const m = new THREE.Mesh(G.build(), Mat.besi); m.castShadow = true; c.add(m); c.L = 14.4; c.bz = 4.7; L.push(c); } return L; },
  penumpang() { return [this.loco(), ...['P', 'K', 'K', 'K', 'M', 'E', 'E', 'E'].map(k => this.coach(k, k === 'P' ? 'oranye' : 'magenta'))]; },
};
// letakkan kereta-kereta di rute; s = ujung depan, dir=1 ke Jakarta, -1 ke Bandung
const _a = {}, _b = {};
function placeCars(cars, s, off, dir = 1) {
  let p = s; for (const c of cars) { const m = p - dir * c.L / 2, o = typeof off === 'function' ? off : () => off; Route.at(m + dir * c.bz, o(m + dir * c.bz), _a); Route.at(m - dir * c.bz, o(m - dir * c.bz), _b); const dx = _a.x - _b.x, dy = _a.y - _b.y, dz = _a.z - _b.z, h = Math.hypot(dx, dz); c.position.set((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2); c.rotation.order = 'YXZ'; c.rotation.set(Math.atan2(dy, h), Math.atan2(-dx, -dz), 0); p -= dir * c.L; }
}

/* fisika sederhana tapi masuk akal: 2.250 hp, 8 posisi gas, rem udara dengan jeda */
class Train {
  constructor(L) { this.L = L; this.cars = L.cars(); this.len = this.cars.reduce((a, c) => a + c.L, 0); this.mass = L.mass; this.sc = this.cars[L.sc]; this.body = this.sc.bodyM || this.sc.children[0]; this.g = new THREE.Group(); this.cars.forEach(c => this.g.add(c)); this.seat = L.seat(); this.sc.add(this.seat); this.reset(0); }
  reset(s) { this.s = s; this.v = 0; this.gas = 0; this.rem = 5; this.te = 0; this.br = 5; this.rev = 1; this.acc = 0; }
  maxTE(v) { return Math.min(this.L.te, this.L.kw / Math.max(v, .1)); } // kN
  resist(v) { const k = v * 3.6; return this.mass * (13 + .08 * k + .0016 * k * k) / 1000; }
  grade() { return (Route.at(this.s - this.len / 2, 0, _a), _a.grade); }
  step(dt) {
    const tgt = this.rem > 0 ? 0 : this.maxTE(Math.abs(this.v)) * this.gas / 8; this.te += clamp(tgt - this.te, -140 * dt, 45 * dt); const b = this.rem >= 8 ? 9.4 : this.rem; this.br += clamp(b - this.br, -2.6 * dt, (this.rem >= 8 ? 6 : 3) * dt);
    const gF = -this.mass * 9.81 * this.grade(), dirv = Math.sign(this.v) || 0, bF = this.br / 7 * .78 * this.mass + this.resist(Math.abs(this.v)); let F = this.te * this.rev + gF;
    if (Math.abs(this.v) < .03) { if (Math.abs(F) <= bF + 4) { this.v = 0; this.acc = 0; return; } F -= Math.sign(F) * bF; } else F -= dirv * bF;
    const a = F / (this.mass * 1.06), v0 = this.v; this.v += a * dt; if (v0 && Math.sign(this.v) !== Math.sign(v0) && bF > Math.abs(gF + this.te * this.rev)) this.v = 0; this.acc = lerp(this.acc, a, Math.min(1, dt * 3)); this.s += this.v * dt;
  }
}
