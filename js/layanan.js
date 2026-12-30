/* Tiga layanan yang bisa dipilih: rangkaian, peta, perhentian, tenaga, dan ciri suaranya. */
'use strict';
const ordo = o => { const a = []; for (const k in o) a[k - 1] = o[k]; return Array.from(a, v => v || 0).join(' '); };
/* Spektrum tiap kereta diukur dari video, lalu disintesis ulang. eng: [putaran, garis orde setengah dB, dengung 1, dengung 2] */
const SUARA = {
  cc206: { horn: HORN, rpm: n => RPM[n], idle: 451, max: 1043, laju: 65, eng: ENG, deru: [DERU0, DERU8], rollIn: ROLL_IN, hum: .08, ax: [0, 1.78, 3.56, 9.1, 10.88, 12.66], axs: [0, 2.2, 6.92, 9.12] },
  cc201: { // GE 7FDL 12 silinder: idle 451, naik 86-87 rpm per posisi sampai 1047
    horn: [[316.4, [1684, 670, 475, 170, 423]], [418.9, [2120, 1500, 1890, 1062, 670, 532, 844, 947]]], rpm: n => [451, 451, 529, 616, 703, 789, 874, 961, 1047][n], idle: 451, max: 1047, laju: 65,
    eng: [
      [451, '0 0 0 -62 0 0 -57 -51 0 0 -55 -49 0 0 -54 -40 0 0 -49 -46 0 0 -49 -50 0 0 0 -46 -46 -44 -46 0 0 0 0 0 0 0 0 0 0 0 -49 0 0 -49 -49 0 0 0', [782, -47], [1173, -52]],
      [703, '0 0 0 -55 -59 -53 0 -55 -56 -51 0 -51 -48 0 0 -34 0 0 -46 -43 0 -47 0 0 0 0 0 -47 -46 0 -46 -50 0 -49 0 0 -49 -49 0 0 0 0 -44 0 0 -46 -40 -45 0 -47', [1247, -44], [1134, -53]],
      [789, '0 0 -68 -52 0 -49 -57 0 -53 0 0 -45 0 0 -51 -43 0 0 -44 0 0 -49 0 0 -48 0 0 0 -43 0 0 -49 -42 0 -46 -45 0 -43 0 0 0 -44 0 0 0 0 -43 0 0 -47', [696, -47], [1392, -52]],
      [874, '0 0 0 -53 0 -52 0 -52 0 -56 -50 -40 0 0 -42 -38 -45 0 -42 -48 0 -47 0 0 0 0 0 0 -46 -46 0 -46 -49 -50 0 -49 0 -50 -51 0 -43 -45 -45 0 -50 0 -51 -51 -51 0', [773, -36], [729, -55]],
      [961, '0 0 -66 -59 0 -58 0 -53 0 -55 -43 -39 0 -49 -35 -48 -44 -44 0 -40 0 -50 0 0 -54 -50 -48 -47 -49 -48 0 -47 -47 -48 0 -42 0 -45 -42 0 -49 0 -50 0 -52 0 -55 -52 0 -55', [850, -39], [1271, -55]],
      [1047, '0 -67 0 -54 -60 -50 -52 0 -55 -50 -41 -40 -41 0 -40 -44 -43 -45 0 -39 -43 0 0 0 -49 -47 -47 -45 -43 -46 -46 -47 0 -46 -45 -44 -49 0 0 0 -50 0 0 0 -53 -55 -57 0 0 -56', [926, -39], [716, -55]]],
    deru: [third('-54 -52 -50 -47 -43 -41 -40 -41 -40 -39 -40 -41 -40 -41 -39 -40 -41 -43 -45 -48 -51 -51 -52 -53 -54'), third('-62 -57 -54 -53 -50 -43 -40 -40 -41 -38 -38 -42 -42 -40 -40 -40 -38 -44 -46 -49 -52 -54 -57 -60 -64')],
    rollIn: third('-33 -40 -35 -33 -33 -37 -38 -36 -32 -32 -33 -37 -41 -40 -39 -44 -42 -45 -43 -45 -49 -53 -56 -54 -59'), hum: .05, ax: [0, 1.7, 3.4, 7.68, 9.38, 11.08], axs: [0, 2.2, 6.92, 9.12] },
  feeder: { // mesin diesel terdengar tetap di sekitar 1348 rpm selama jalan; genset 1494 rpm menyala terus. Putaran langsam 800 dan klakson adalah perkiraan.
    horn: [[300, [1500, 1300, 1000, 560, 330, 210, 120]], [450, [2120, 1450, 900, 640, 330, 190]]], rpm: (n, v) => n > 0 || v > 1.5 ? 1348 + n * 1.5 : 800, idle: 1330, max: 1360, laju: 190,
    eng: [[800, ordo({ 4: -45, 6: -43, 8: -40, 10: -44, 12: -41, 16: -46, 20: -46 }), [420, -70], [900, -80]], [1348, ordo({ 4: -45, 6: -43, 8: -37, 10: -42, 12: -38, 16: -43, 18: -44, 20: -41, 24: -43 }), [1010, -66], [2020, -76]], [1360, ordo({ 4: -34, 6: -38, 8: -38, 10: -41, 12: -44, 16: -43, 18: -44, 20: -41, 24: -43 }), [1019, -62], [2038, -74]]],
    deru: [third('-66 -56 -46 -45 -38 -38 -40 -40 -40 -39 -40 -41 -43 -44 -45 -46 -48 -48 -50 -49 -51 -56 -61 -66 -72'), third('-66 -56 -46 -45 -38 -38 -39 -38 -37 -36 -36 -37 -39 -41 -42 -44 -46 -47 -49 -49 -51 -56 -61 -66 -72')],
    rollIn: third('-64 -48 -44 -40 -44 -39 -34 -38 -33 -35 -39 -33 -36 -35 -38 -42 -45 -40 -43 -50 -47 -47 -47 -51 -51'), hum: .03, gen: [[49.8, -36], [74.7, -46], [99.6, -40], [149.4, -47], [199.2, -48]], ax: [0, 2.2, 13.4, 15.6], axs: [0, 2.2, 6.92, 9.12] },
};
const PETA = {
  jakarta: { dir: 'data/', listrik: 129300, tiang: 88000, gunung: 70000 },
  raya: { dir: 'data/raya/', listrik: Infinity, tiang: Infinity, gunung: 0 },
};
TrainKit.raya = () => [CC201.build(), coachLok('G', 'KP3 0 66 03'), ...['K3 0 97 06', 'K3 0 85 41', 'K3 0 85 12', 'K3 0 97 11', 'K3 0 82 07', 'K3 0 97 02'].map(n => coachLok('K', n))];
TrainKit.feeder = () => Feeder.build();
const LAYANAN = {
  parahyangan: {
    nama: 'KA Parahyangan', rute: 'Bandung ke Gambir', ket: 'Lokomotif CC206 dan 9 kereta', judul: 'Bawa kereta Parahyangan dari Bandung ke Gambir lewat jalur aslinya.', sebut: 'Kereta api Parahyangan', tv: 'KA PARAHYANGAN', peta: 'jakarta', def: ['Bandung', 'Cimahi', 'Jatinegara', 'Gambir'],
    cars: () => [TrainKit.loco(), ...['P', 'E', 'E', 'E', 'E', 'M', 'K', 'K', 'K'].map(k => TrainKit.coach(k))], sc: 4, seat: () => TrainKit.seatIn(), mass: 90 + 9 * 42, te: 260, kw: 1500, acc: .17, suara: 'cc206', dash: () => dashTex(),
  },
  feeder: {
    nama: 'KA Feeder KCIC', rute: 'Bandung ke Padalarang', ket: 'KRD INKA hijau, 4 kereta', judul: 'Antar penumpang Whoosh dari Bandung lewat Cimahi ke Padalarang.', sebut: 'Kereta api Feeder', tv: 'KA FEEDER', peta: 'jakarta', stops: ['Bandung', 'Cimahi', 'Padalarang'], def: ['Bandung', 'Cimahi', 'Padalarang'],
    cars: TrainKit.feeder, sc: 1, seat: () => TrainKit.seatF(), mass: 185, te: 115, kw: 900, acc: .3, suara: 'feeder', dash: () => dashF(),
  },
  raya: {
    nama: 'Lokal Bandung Raya', rute: 'Padalarang ke Cicalengka', ket: 'Lokomotif CC201 dan 7 kereta', judul: 'Bawa kereta lokal Bandung Raya dari Padalarang ke Cicalengka.', sebut: 'Commuter Line Bandung Raya', tv: '', peta: 'raya', def: ['Padalarang', 'Cimahi', 'Bandung', 'Kiaracondong', 'Rancaekek', 'Cicalengka'],
    cars: TrainKit.raya, sc: 3, seat: () => TrainKit.seatL(), mass: 84 + 7 * 38, te: 205, kw: 1180, acc: .2, suara: 'cc201', dash: () => dash201(),
  },
};
