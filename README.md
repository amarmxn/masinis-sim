# Masinis Parahyangan

Simulator kereta 3D dengan tiga pilihan: KA Parahyangan Bandung–Gambir (CC206), KA Feeder KCIC Bandung–Cimahi–Padalarang, dan kereta lokal Bandung Raya Padalarang–Cicalengka (CC201). Main di https://amarmxn.github.io/masinis-sim/ atau buka `index.html` di browser; tidak perlu server atau instalasi.

- `js/pbr.js` material PBR: relief, kekasaran, logam, pantulan langit (semua tekstur dibuat di dalam game, tidak ada gambar unduhan)
- `js/instan.js` benda berulang (pohon, rumput, semak, penumpang): satu kolam per jenis, tiga tingkat detail, pemangkasan di luar pandangan, angin
- `js/world.js` medan, bangunan, jalan, sungai, pohon
- `js/line.js` rel utama, jembatan, terowongan, stasiun, sinyal, perlintasan
- `js/stasiun.js` bangunan stasiun satu per satu (Bandung, Cimahi, Padalarang, Kiaracondong, Gedebage, dan lainnya)
- `js/kcic.js` jalur kereta cepat, Stasiun KCIC Padalarang, dan kereta Whoosh
- `js/kota.js` ruas Bandung–Padalarang: bangunan dengan denah asli, papan toko, pagar, semak, tiang listrik, rumah sinyal Andir
- `js/train.js` fisika, KRL, kereta barang
- `js/cars.js` lokomotif CC206 dan kereta penumpang (bentuk, livery, bogie)
- `js/interior.js` kabin masinis CC206 dan interior kereta eksekutif
- `js/cc201.js` lokomotif CC201 dan kereta ekonomi lokal
- `js/feeder.js` KA Feeder KCIC (KRDE INKA ME204)
- `js/interior2.js` kabin dan ruang penumpang CC201/lokal dan Feeder
- `js/layanan.js` daftar kereta: peta, perhentian, tenaga, ciri suara
- `js/orang.js` bentuk penumpang per jenis (karyawan, ibu dan anak, keluarga, mahasiswa, kakek-nenek) dan susunan rombongannya
- `js/people.js` penumpang di peron, antrean, pintu kereta
- `js/sound.js` semua suara, disintesis langsung
- `js/game.js` menu, aturan, skor, kamera, peta, kendali
- `data/` peta Bandung–Gambir, hasil olahan data terbuka
- `data/raya/` peta Padalarang–Cicalengka
- `data/kcic.js` jalur kereta cepat
- `data/kota.js` denah bangunan sampai 330 m dari rel
- `data/roads.js` dan `data/raya/roads.js` jalan dan persimpangan

Sumber data: rel, jalan, bangunan, sungai dari OpenStreetMap lewat Overture Maps 2026-12-16 (ODbL); medan dari Terrain Tiles;
tutupan lahan dari ESA WorldCover 2021 (CC BY 4.0). Pustaka: three.js r188 (MIT).

Ruas Bandung–Padalarang: letak dan denah bangunan serta jalan berasal dari data peta. Tinggi sebagian besar bangunan, warna, dan pembagian jenis bangunan adalah perkiraan. Letak pagar, semak, pohon pisang, dan tiang listrik disusun dari pengamatan video perjalanan. Nama toko dikarang.

Yang diperkirakan, bukan data resmi: batas kecepatan per tikungan, letak sinyal, tinggi sebagian besar bangunan,
jadwal, serta bentuk jembatan dan stasiun.

Model CC206 dan kereta memakai ukuran resmi (lok 15,849 x 2,743 x 3,695 m; kereta 20 x 2,99 m) dan dibentuk dari foto di Wikimedia Commons.
Klakson meniru nada dan harmonik rekaman KAS35-CC206.ogg (M. Nabil Abdurrahim, domain publik, Wikimedia Commons): 282,5 Hz dan 411,5 Hz.
Mesin: putaran (451 sampai 1043 rpm) dan spektrum diukur dari video uji beban CC206 (youtube.com/watch?v=zQNpVibu7z4), suara kabin dari video
youtube.com/watch?v=QRmSVfR8b6Y, suara di dalam kereta dari youtube.com/watch?v=qs6gKFSlNdI. Hanya angka ukurnya yang dipakai; rekamannya tidak disalin.
Kabin masinis dibentuk dari foto kabin CC 206 13 11 (flickr.com/photos/100291265@N04/10623668845), interior dari foto INKA. Isi layar kabin adalah rancangan sendiri.

CC201 (14,134 x 2,642 x 3,636 m) dibentuk dari foto CC 201 92 12, 78 04, 77 18, 92 10 BD di Wikimedia Commons; kabinnya dari foto kabin CC 201 120R. Kereta lokal dari foto K3 0 97 06, K3 0 85 41, dan KP3 0 66 03.
Suara mesin CC201 (451 sampai 1047 rpm) diukur dari youtube.com/watch?v=C65p5aqomq0 dan jLek83KHxwQ, klakson 316,4 + 418,9 Hz dari dRnfga4Ss2w, suara di dalam kereta lokal dari F66qvofYhqg.
KA Feeder dibentuk dari foto rangkaian TS 01; suaranya diukur dari tp_4JNGVjyE, 4CNu86-Pvzw, dan VmYPfrsHx54.
Perkiraan pada KA Feeder: meja kabin masinis (tidak ada foto), klakson 300 + 450 Hz (rekamannya lemah), putaran langsam 800 rpm, tenaga dan berat. Berat, jumlah kereta, dan batas kecepatan jalur lokal juga perkiraan.

Stasiun dibentuk dari denah bangunan OpenStreetMap dan foto tiap stasiun di Wikimedia Commons; perlintasan, angkot, dan bangunan Bandung (kolonial, art deco, ruko, rumah kampung) juga dari foto di sana.
Garis rel kereta cepat nyata (OpenStreetMap); ketinggiannya, tinggi gedung stasiun, rincian fasad, dan jadwal Whoosh di game adalah perkiraan. Bangunan yang terlalu dekat rel dikecilkan agar ada ruang bebas.
Bel stasiun memakai lagu Westminster (domain publik). Nada dan tempo diukur dari rekaman: bel klasik youtube.com/watch?v=1fOyvlSXx4o (0,96 detik per nada),
bel keberangkatan Daop 2 Bandung youtube.com/watch?v=IIoT1zbVp4k (0,87 detik per nada). Sirine perlintasan dari youtube.com/watch?v=Ot6O7uM255Y (420 dan 606 Hz, berganti tiap 1,18 detik).
Lagu daerah yang diputar saat kereta tiba di Bandung tidak dipakai karena masih berhak cipta.

Nomor lok dan nomor kereta hanya contoh. Bukan produk resmi KAI.
