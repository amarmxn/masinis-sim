/* Semua suara disintesis langsung (WebAudio), tanpa berkas audio.
   Klakson: nada dan harmonik diukur dari rekaman klakson CC206 berdomain publik (KAS35-CC206.ogg, Wikimedia Commons).
   Mesin, kabin, dan ruang penumpang: angka spektrum diukur dari video asli lalu disintesis ulang; rekamannya sendiri tidak dipakai. */
'use strict';
const HORN = [ // Nathan P-2: dua corong; angka = kuat harmonik 1, 2, 3, ...
  [282.5, [427, 316, 631, 1045, 370, 788, 607, 369, 190, 322, 238, 150, 120, 140, 270, 60, 40]],
  [411.5, [2120, 1647, 308, 550, 543, 275, 180, 536, 187, 120, 90, 60, 40]]];
// Mesin CC206 diukur dari video uji beban idle sampai gas penuh: putaran, garis orde setengah (dB, 0 = tak terdengar)
// kelipatan frekuensi siklus, dan dua dengung kipas/turbo [Hz, dB].
const RPM = [451, 451, 535, 621, 795, 795, 964, 964, 1043];
const ENG = [
  [451, '0 0 0 -55 -68 0 -67 -54 -57 -61 0 -53 -53 -49 -52 -41 -52 -54 -47 -40 -48 -49 -45 -42 -38 -43 0 0 -43 -41 -41 -41 -47 0 0 -49 0 0 0 0 0 0 0 0 0 0 -43', [1286, -44], [795, -47]],
  [535, '0 0 0 -52 -64 -62 0 -57 -61 -62 -58 -42 -48 -44 -50 -36 -44 0 -39 -45 -39 -52 -54 -48 -43 -40 -44 -50 -44 0 0 0 -46 0 0 0 0 0 0 -43 0 0 -50 -48 -44 0 -48 -49 -45', [943, -36], [1878, -56]],
  [621, '0 0 0 -49 0 -62 0 -47 0 -52 -51 -43 -49 -47 0 -37 -39 -45 -45 -46 -40 -50 -47 -45 -42 0 -45 -42 -39 -47 0 -45 -46 -49 -49 -43 -43 -49 0 -53 0 -56 0 -51 -47 -55 -48 -48 -49 -53', [1097, -41], [2396, -53]],
  [795, '0 0 0 -45 -67 -51 0 -47 -50 -47 -45 -42 -45 -47 -43 -37 -31 -45 -34 -48 -42 -45 -52 -50 -43 0 0 -40 -40 -49 -45 -52 -43 -54 -48 -56 -52 -54 -51 -58 -56 -53 -46 -56 -54 -50 -53 -44 -49 -53 -46 -45', [1405, -40], [932, -42]],
  [964, '0 0 -68 -40 -62 0 -60 0 -55 -47 -38 -36 -43 -49 -33 -36 -28 -34 -49 -37 -40 -55 -47 -50 0 -56 -53 -45 -52 -48 -49 -49 -49 -58 -44 -60 -58 -57 -50 -57 -56 -50 -48', [1050, -41], [3150, -56]],
  [1043, '0 -70 0 -36 -60 -51 -52 -53 -51 -44 -47 -40 -45 -41 -39 0 -35 -39 -47 -59 -47 -47 -44 -55 -48 -49 -53 -55 -54 -56 -54 -52 -54 0 0 -53 0 -57 -50', [1380, -47], [2757, -52]]];
// aras per pita 1/3 oktaf (dB): deru mesin di luar (idle, gas penuh), di kabin saat jalan, di kereta eksekutif Argo Parahyangan
const TH = [31, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000];
const third = t => t.split(' ').map((v, i) => [TH[i], +v - 10 * Math.log10(TH[i] * .23)]).concat([[15000, +t.split(' ').pop() - 48]]);
const DERU0 = third('-60 -58 -52 -50 -46 -45 -44 -43 -43 -44 -42 -39 -38 -36 -38 -37 -36 -43 -44 -48 -51 -56 -60 -65 -70'), DERU8 = third('-60 -56 -52 -50 -46 -42 -40 -39 -40 -41 -38 -38 -38 -39 -39 -40 -39 -45 -47 -44 -47 -49 -51 -52 -56');
const ROLL_CAB = third('-80 -76 -70 -64 -53 -50 -56 -59 -61 -60 -57 -54 -53 -51 -50 -52 -49 -50 -51 -51 -52 -54 -53 -52 -56'), ROLL_IN = third('-70 -62 -51 -44 -47 -46 -43 -42 -44 -46 -51 -48 -52 -54 -53 -59 -62 -64 -63 -63 -66 -69 -71 -73 -80'), ROLL_OUT = third('-62 -58 -54 -51 -49 -48 -48 -47 -46 -45 -43 -41 -39 -38 -37 -37 -38 -40 -42 -44 -47 -51 -55 -60 -66');
const Snd = {
  on: true, ctx: null, p: null,
  // ganti ciri suara; dibangun ulang saat mulai jalan
  use(p) { if (p === this.p) return; this.p = p; if (this.ctx) { try { this.ctx.close(); } catch (e) { } this.ctx = null; } this.pb = this.pr = this.pg = undefined; },
  // derau berulang tanpa sambungan dengan spektrum tertentu (IFFT fase acak)
  shaped(spec, n = 65536) {
    const c = this.ctx, sr = c.sampleRate, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n / 2; k++) { const f = k * sr / n; let i = 0; while (i < spec.length - 1 && spec[i + 1][0] < f) i++; const a = spec[i], b = spec[Math.min(i + 1, spec.length - 1)], u = f <= a[0] || a === b ? 0 : Math.log(f / a[0]) / Math.log(b[0] / a[0]), db = f < spec[0][0] ? a[1] - 30 : a[1] + (b[1] - a[1]) * Math.min(1, u), m = Math.pow(10, db / 20) * Math.sqrt(-Math.log(1 - Math.random() * .999)), p = Math.random() * 6.2832; re[k] = m * Math.cos(p); im[k] = m * Math.sin(p); re[n - k] = re[k]; im[n - k] = -im[k]; }
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= n; L <<= 1) { const h = L >> 1, w = 6.283185307 / L, cr = Math.cos(w), ci = Math.sin(w); for (let i = 0; i < n; i += L) { let a = 1, b = 0; for (let k = i; k < i + h; k++) { const q = k + h, x = re[q] * a - im[q] * b, y = re[q] * b + im[q] * a; re[q] = re[k] - x; im[q] = im[k] - y; re[k] += x; im[k] += y; const t = a * cr - b * ci; b = a * ci + b * cr; a = t; } } }
    return this.norm(re, .2);
  },
  norm(d, rms) { let e = 0; for (const x of d) e += x * x; const k = rms / Math.sqrt(e / d.length || 1), b = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = d[i] * k; return b; },
  // garis orde mesin: penjumlahan nada kelipatan siklus, satu putaran berisi beberapa siklus penuh
  orders(rpm, str, seed) {
    const sr = this.ctx.sampleRate, fc = rpm / 120, N = Math.round(sr * 5 / fc), d = new Float32Array(N); let q = seed; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    str.split(' ').forEach((v, i) => { if (v === '0') return; const A = Math.pow(10, +v / 20) * 1.414, w = 6.283185307 * (i + 1) * 5 / N, ph = rnd() * 6.2832, c = 2 * Math.cos(w); let a = A * Math.sin(ph - w), b = A * Math.sin(ph); for (let n = 0; n < N; n++) { d[n] += b; const t = c * b - a; a = b; b = t; } }); return this.norm(d, .2);
  },
  start(ctx) {
    if (this.ctx) { if (this.ctx.resume) this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C && !ctx) return; const c = this.ctx = ctx || new C(), sr = c.sampleRate, G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const out = this.out = c.createGain(); out.gain.value = this.on ? .8 : 0; const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.release.value = .3; out.connect(cp); cp.connect(c.destination);
    // gema: lembah di luar, dinding di terowongan
    const ir = c.createBuffer(2, sr * 1.5 | 0, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < d.length; i++) { l += (Math.random() * 2 - 1 - l) * .35; d[i] = l * Math.exp(-i / sr * 3.6); } } const cv = c.createConvolver(); cv.buffer = ir; const wet = this.wet = G(.1, out); cv.connect(wet); this.dry = c.createGain(); this.dry.connect(out); this.dry.connect(cv);
    const nb = c.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = nb;
    const loop = (buf, to, off = 0) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(0, off); return s; }, flt = (type, f, q, to) => { const l = c.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; l.connect(to); return l; };
    const noise = (type, f, q, buf = nb) => { const g = G(0, this.dry), l = flt(type, f, q, g); loop(buf, l, Math.random()); return { g: g.gain, f: l.frequency }; };
    this.rollIn = noise('lowpass', 900, .3, this.shaped(this.p.rollIn, 131072)); this.rollCab = noise('lowpass', 900, .3, this.shaped(ROLL_CAB)); this.rollOut = noise('lowpass', 900, .3, this.shaped(ROLL_OUT)); this.wind = noise('bandpass', 600, .4); this.air = noise('highpass', 2600, .5); this.rain = noise('highpass', 1800, .2); this.fan = noise('bandpass', 330, .9); this.blow = noise('bandpass', 760, 1.6);
    // gesekan flens di tikungan: puncak sekitar 800-950 Hz, naik turun tidak teratur
    const fl = this.flange = G(0, this.dry), am = G(.45, fl); for (const [f, q, v] of [[810, 14, 2.2], [945, 18, 1.9], [1730, 22, .9], [2860, 30, .5]]) loop(nb, flt('bandpass', f, q, G(v, am)), f / 2000); { const n = 32768, w = new Float32Array(n); let y = 0; for (let k = 0; k < 40; k++) { const p = Math.random() * n | 0, l = 1500 + Math.random() * 4500, a = Math.random(); for (let i = 0; i < l; i++) w[(p + i) % n] += a * Math.sin(Math.PI * i / l); } const b = c.createBuffer(1, n, sr); b.copyToChannel(w.map(v => v * .5), 0); const s = loop(b, am.gain); s.playbackRate.value = .22; }
    // decit rem
    const sq = this.sq = G(0, this.dry); this.sqO = [1840, 2475, 3620].map((f, i) => { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = f; l.frequency.value = 5.3 + i * 2.7; lg.gain.value = 9 + i * 6; l.connect(lg); lg.connect(o.frequency); o.connect(G([.5, .32, .16][i], sq)); o.start(); l.start(); return o; }); loop(nb, flt('bandpass', 2450, 9, G(.9, sq)));
    // mesin: enam putaran terukur yang saling memudar + deru + dua dengung kipas/turbo; putaran sedikit goyah seperti aslinya
    const eg = this.engG = G(0, this.dry), ef = this.engF = flt('lowpass', 9000, .3, eg), wob = G(.0045, c.createGain()); loop(nb, flt('lowpass', 2.2, .4, G(60, wob))); const og = this.ordG = G(1, ef);
    this.eng = this.p.eng.map(([rp, o], i) => { const g = G(0, og), s = loop(this.orders(rp, o, 91 + i * 37), g); wob.connect(s.playbackRate); return { rp, s, g: g.gain }; });
    this.der = this.p.deru.map(t => { const g = G(0, ef), s = loop(this.shaped(t, 131072), g, Math.random()); return { g: g.gain, s }; });
    this.whine = [0, 1].map(k => { const o = c.createOscillator(), g = G(0, ef), v = c.createGain(); v.gain.value = 5; loop(nb, flt('lowpass', 5, .5, v)); v.connect(o.detune); const v2 = G(260, o.detune); loop(nb, flt('lowpass', 3, .5, v2), .7); o.connect(g); o.start(); return { o, g: g.gain }; }); this.rpm = this.p.eng[0][0];
    const gn = this.gen = G(0, this.dry); for (const [f, v] of this.p.gen || []) { const o = c.createOscillator(); o.frequency.value = f; o.connect(G(Math.pow(10, v / 20) * 4, gn)); o.start(); }
    // dengung genset dan AC di dalam kereta
    const hum = this.hum = G(0, this.dry); for (const [f, v] of [[50, .22], [100, .3], [200, 1], [300, .1], [400, .06]]) { const o = c.createOscillator(); o.frequency.value = f; o.connect(G(v, hum)); o.start(); } loop(nb, flt('lowpass', 420, .4, G(.5, hum)));
    // klakson
    const hf = flt('lowpass', 5200, .4, this.dry), hg = this.hornG = G(0, hf); this.hornO = this.p.horn.map(([f, a]) => { const re = new Float32Array(a.length + 1), im = new Float32Array(a.length + 1); a.forEach((v, i) => { const p = i * i * 1.7; re[i + 1] = v / 2120 * Math.sin(p); im[i + 1] = v / 2120 * Math.cos(p); }); const w = c.createPeriodicWave(re, im, { disableNormalization: true }), o = c.createOscillator(); o.setPeriodicWave(w); o.frequency.value = f; const l = loop(nb, flt('lowpass', 7, .5, G(14, o.detune))); o.connect(G(1, hg)); o.start(); return [o, f]; }); this.hornA = G(0, hf); loop(nb, flt('bandpass', 2300, .6, this.hornA));
  },
  set(p, v, t = .1) { p.setTargetAtTime(v, this.ctx.currentTime, t); },
  horn(on) { if (!this.ctx) return; const k = this.near || 1, T = this.ctx.currentTime; this.set(this.hornG.gain, on ? .2 * k : 0, on ? .035 : .11); this.set(this.hornA.gain, on ? .02 * k : 0, on ? .012 : .16); for (const [o, f] of this.hornO) { o.frequency.cancelScheduledValues(T); if (on) { o.frequency.setValueAtTime(f * .965, T); o.frequency.setTargetAtTime(f, T, .03); } else o.frequency.setTargetAtTime(f * .97, T, .12); } },
  click(v, t = 0, f = 120, len = .07, q = 1.2) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = this.nb; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; const T = c.currentTime + t; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0008, T + len); s.connect(l); l.connect(g); g.connect(this.dry); s.start(T, Math.random() * 1.5, len + .02); },
  hiss(v, len, f = 3200, t = 0) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(), T = c.currentTime + t; s.buffer = this.nb; s.loop = true; l.type = 'bandpass'; l.Q.value = .5; l.frequency.setValueAtTime(f, T); l.frequency.exponentialRampToValueAtTime(f * .45, T + len); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .02); g.gain.exponentialRampToValueAtTime(.0006, T + len); s.connect(l); l.connect(g); g.connect(this.dry); s.start(T, Math.random()); s.stop(T + len + .05); },
  tone(f, t, len, v = .1, type = 'sine') { const c = this.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), T = c.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .015); g.gain.exponentialRampToValueAtTime(.0006, T + len); o.connect(g); g.connect(this.out); o.start(T); o.stop(T + len + .05); },
  /* Bel stasiun: lonceng Westminster (abad ke-18, domain publik), nada, jarak, dan warna bunyi diukur dari rekaman stasiun.
     daop2 = bel keberangkatan khas Daop 2 Bandung: Cis5-F5-Dis5-Gis4, jarak nada 0,87 dtk, antarbait 5,1 dtk, harmonik ganjil 1-3-5.
     klasik = bel stasiun lama: A5-F5-G5-C5, jarak nada 0,96 dtk, antarbait 5,8 dtk, parsial 1 : 2,5 : 4,5. */
  BEL: {
    daop2: { f: [424, 563, 638, 711], bait: [[1, 3, 2, 0], [1, 2, 3, 1], [3, 1, 2, 0], [0, 2, 3, 1]], nada: .87, jeda: 5.08, par: [[1, .115, 10], [2, .004, 14], [3, .048, 11], [5, .014, 15]], ekor: 3.4 },
    klasik: { f: [523.3, 698.4, 784, 880], bait: [[1, 3, 2, 0], [0, 2, 3, 1], [3, 1, 2, 0], [0, 2, 3, 1]], nada: .96, jeda: 5.82, par: [[1, .019, 5], [2.5, .046, 9], [4.5, .085, 10]], ekor: 3.2 },
  },
  chime(n = 1, jenis = 'daop2') { // n bait; mengembalikan lama bunyi dalam detik
    const c = this.ctx, B = this.BEL[jenis]; if (!c) return 0; this.belStop(); const T = c.currentTime + .08, bus = c.createGain(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), dl = c.createDelay(.5), fb = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 240; lp.type = 'lowpass'; lp.frequency.value = 5200; dl.delayTime.value = .13; fb.gain.value = .22; bus.gain.value = .8; bus.connect(hp); hp.connect(lp); lp.connect(this.out); lp.connect(dl); dl.connect(fb); fb.connect(this.out); this.belB = bus; // pengeras suara peron: pita sempit dan sedikit gema
    for (let b = 0; b < n; b++) B.bait[b % 4].forEach((k, i) => { const t = T + b * B.jeda + i * B.nada, last = i === 3; for (const [r, v, db] of B.par) { const o = c.createOscillator(), g = c.createGain(), L = last ? B.ekor : 2.4; o.frequency.setValueAtTime(B.f[k] * r * 1.004, t); o.frequency.exponentialRampToValueAtTime(B.f[k] * r, t + .25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(v * .8, t + .012, .12); g.gain.exponentialRampToValueAtTime(v * Math.pow(10, -db * L / 20), t + L); g.gain.linearRampToValueAtTime(0, t + L + .1); o.connect(g); g.connect(bus); o.start(t); o.stop(t + L + .12); } });
    return (n - 1) * B.jeda + 3 * B.nada + 1.6;
  },
  belStop() { if (this.belB) { try { this.belB.gain.setTargetAtTime(0, this.ctx.currentTime, .12); } catch (e) { } this.belB = null; } clearTimeout(this.sayT); },
  whistle() { for (let i = 0; i < 2; i++) { this.tone(2350, i * .55, .42, .06, 'square'); this.tone(2420, i * .55, .42, .05); } },
  beep(f = 880) { this.tone(f, 0, .16, .07, 'square'); },
  update(T, o) { // o: inside, seat (di kereta penumpang), rain, tunnel, bell, warp, dt, far, curve (1/m)
    if (!this.ctx) return; const rdt = o.dt / o.warp, v = Math.min(45, Math.abs(T.v)), n = T.rem ? 0 : T.gas, seat = !!o.seat, cab = o.inside && !seat, tn = o.tunnel ? 1.6 : 1;
    this.near = seat ? .16 : o.far ? .4 : cab ? .8 : 1; this.set(this.out.gain, this.on && !o.mute ? .8 : 0, .05); this.set(this.wet.gain, o.tunnel ? .5 : cab ? .05 : .12, .3);
    // mesin naik perlahan, seperti governor aslinya
    const p = this.p, ENG = p.eng, want = p.rpm(Math.round(n), v); this.rpm += clamp(want - this.rpm, -p.laju * 1.07 * rdt, p.laju * .93 * rdt); const rp = this.rpm, load = n / 8, up = clamp((rp - p.idle) / (p.max - p.idle), 0, 1); let j = 0; while (j < ENG.length - 2 && ENG[j + 1][0] < rp) j++; const u = clamp((rp - ENG[j][0]) / (ENG[j + 1][0] - ENG[j][0]), 0, 1);
    this.eng.forEach((e, i) => { this.set(e.g, i === j ? Math.cos(u * 1.5708) : i === j + 1 ? Math.sin(u * 1.5708) : 0, .08); this.set(e.s.playbackRate, rp / e.rp, .08); });
    this.set(this.der[0].g, .95 * (1 - up), .3); this.set(this.der[1].g, .35 * Math.sqrt(up) + .65 * up, .3); this.der.forEach(q => this.set(q.s.playbackRate, .94 + up * .1, .5)); this.set(this.ordG.gain, .72 + load * .4, .3);
    this.whine.forEach((q, i) => { const a = ENG[j][2 + i], b = ENG[j + 1][2 + i], near = u < .5 ? a : b, edge = Math.abs(u - .5) * 2; this.set(q.o.frequency, near[0] * (1 + (u < .5 ? u : u - 1) * .1), .12); this.set(q.g, Math.pow(10, near[1] / 20) * 2.6 * (.25 + .75 * edge), .2); });
    this.set(this.engG.gain, (.29 + up * .3 + load * .24) * (seat ? .05 : o.far ? .3 : cab ? .5 : 1) * tn, .25); this.set(this.engF.frequency, seat ? 260 : cab ? 850 + 500 * load : 9000, .4); this.set(this.fan.g, 0, .6);
    const dyn = T.rem > 0 && T.rem < 8 && v > 4 ? Math.min(1, v / 16) * Math.min(1, T.rem / 5) : 0; this.set(this.blow.g, dyn * (seat ? .015 : o.far ? .05 : .16), .5); this.set(this.blow.f, 420 + 520 * dyn, .6);
    const rl = Math.pow(v / 28, 1.25); this.set(this.rollIn.g, Math.min(1.8, seat ? rl * 1.25 : 0) * tn, .15); this.set(this.rollCab.g, cab ? Math.min(1.5, .16 + rl * .8) * tn : 0, .15); this.set(this.rollOut.g, Math.min(1.7, rl * (o.inside ? .03 : o.far ? .35 : .95)) * tn, .15); this.set(this.rollIn.f, 700 + v * 260); this.set(this.rollCab.f, 1500 + v * 320); this.set(this.rollOut.f, 900 + v * 260); this.set(this.wind.g, v * v * .00007 * tn * (seat ? .3 : 1)); this.set(this.rain.g, o.rain ? (cab ? .05 : .035) : 0, .4); this.set(this.hum.gain, seat ? p.hum : 0, .3); this.set(this.gen.gain, seat ? .5 : cab ? .3 : o.far ? .25 : 1, .3);
    // tikungan: makin tajam makin berdecit; paling terasa Padalarang-Purwakarta
    const cu = clamp((Math.abs(o.curve || 0) - 1 / 700) / (1 / 200 - 1 / 700), 0, 1) * clamp(v / 9, 0, 1); this.set(this.flange.gain, cu * (o.rain ? .4 : 1) * (seat ? .3 : cab ? .22 : o.far ? .25 : .7) * tn, .5);
    const s = T.br > .8 && v > .15 && v < 5.5 ? Math.min(1, T.br / 4) * Math.min(1, v) * (1 - v / 7) : 0; this.set(this.sq.gain, s * (o.inside ? .045 : .13), .12); this.sqO.forEach((x, i) => this.set(x.detune, -v * 14 + i * 5, .2));
    // udara rem: masuk saat mengerem, dibuang panjang saat rem dilepas
    const db = (T.br - (this.pb === undefined ? T.br : this.pb)) / Math.max(o.dt, .001); this.pb = T.br; this.set(this.air.g, Math.min(1, Math.abs(db)) * (cab ? .06 : seat ? .012 : .04), .07); const rn = Math.round(T.rem), gn = Math.round(T.gas); this.hz = (this.hz || 0) - rdt; if (rn !== this.pr && this.hz <= 0) { if (this.pr !== undefined) { const off = rn < this.pr; this.hiss((off ? .16 : .1) * this.near, off ? 1.5 : .55, off ? 2600 : 4200); this.hz = off ? .9 : .3; } this.pr = rn; } if (gn !== this.pg) { if (cab && this.pg !== undefined) this.click(.35, 0, 1500, .03, 2); this.pg = gn; }
    this.sp = (this.sp === undefined ? 14 : this.sp) - rdt; if (this.sp < 0) { this.sp = 22 + Math.random() * 26; if (!seat) this.hiss(.2 * this.near, .32, 5200); } // pengering udara membuang air
    // sambungan rel: jarak gandar 2.2 m, antarbogie 14 m, kereta 20.92 m
    this.d = (this.d || 0) + v * o.dt; if (this.d > 25) { this.d %= 25; if (v > 1) { const amp = Math.min(1, v / 14) * (cab ? .4 : seat ? .5 : o.far ? .2 : .6), ax = cab ? p.ax : p.axs; for (const x of ax) { const t = x / v; if (t > 2.5) break; const r = .85 + Math.random() * .3; this.click(.75 * amp * r, t, 82 + Math.random() * 14, .11, 1.6); this.click(.16 * amp * r, t, o.inside ? 520 : 900, .035, 1.4); } } }
    // sirine perlintasan dua nada: 420 dan 606 Hz bergantian tiap 1,18 dtk, harmonik ketiga -17 dB (diukur dari perlintasan Cimekar, Bandung)
    if (!this.srO && o.bell > 0) { const c = this.ctx, w = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, .02, .14, .01]), { disableNormalization: true }), x = this.srO = c.createOscillator(); x.setPeriodicWave(w); this.srG = c.createGain(); this.srG.gain.value = 0; x.connect(this.srG); this.srG.connect(this.dry); x.start(); }
    if (this.srO) { this.set(this.srG.gain, o.bell > 0 ? .11 * o.bell * o.bell * (seat ? .12 : cab ? .4 : 1) : 0, .08); this.bt = (this.bt || 0) - rdt; if (this.bt < 0) { this.bt = 1.18; this.bh = !this.bh; this.srO.frequency.setTargetAtTime(this.bh ? 606 : 420, this.ctx.currentTime, .006); } }
  },
  say(t, tunda = 0) { clearTimeout(this.sayT); if (tunda > 0) { this.sayT = setTimeout(() => this.say(t), tunda * 1000); return; } try { if (!this.on || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'id-ID'; const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('id')); if (!v) return; u.voice = v; u.rate = .95; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } },
};
