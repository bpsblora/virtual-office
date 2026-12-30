# SIREJA V2 · Kantor virtual dan reservasi meja

Kantor virtual 2D dengan Phaser 3.90.0, JavaScript biasa dan aset lokal. Simulasi, sembilan kelompok tes utama dan pembuat paket situs bisa berjalan tanpa V1, koneksi Google atau instalasi paket npm. Hanya [Worker lokal 6A–6D](docs/fase-6D.md) yang memakai paket npm di `realtime/`.

**Pindah perangkat?** Baca [HANDOFF.md](HANDOFF.md) untuk status terakhir, pemindahan pengaturan browser, dan cara membuka proyek di PC baru.

## Tahapan pengembangan

**[Fase 6D](docs/fase-6D.md) selesai di komputer lokal.** [Cadangan GitHub](https://github.com/bpsblora/virtual-office/commit/51fbf41c889acd52f703fb4169575849d641b165) mencakup pengembangan sampai 6C di cabang `sireja-v2`. [Simulasi publik 5E](https://bpsblora.github.io/virtual-office/) tetap memakai akun contoh tanpa token atau koneksi Google Sheets. Sesuai [evaluasi 5G.5](docs/fase-5G.5.md), migrasi produksi ditunda. Fase 6E menunggu konfirmasi pemilik. Transaksi asli, unggahan dan publikasi memerlukan izin tersendiri.

| Fase | Cakupan | Status |
| --- | --- | --- |
| 1 | Fondasi Phaser, denah, navigasi, reservasi dasar | Selesai |
| 2 | Desain karakter dan animasi | Selesai |
| 3 | Pixel art kantor dan furnitur | Disetujui |
| 4 | Profil, seragam, kustomisasi dan editor admin | Disetujui |
| 4.5 | Modernisasi arsitektur dan visual serta persiapan real-time | Disetujui |
| 5 | Integrasi, pengujian dan publikasi GitHub Pages pengembangan | 5A sampai 5F selesai. Simulasi terbit dan lulus evaluasi. |
| 5G | Arsitektur, biaya, autentikasi dan persiapan migrasi | 5G.1–5G.5 selesai. Belum ada migrasi produksi. |
| 6 | Kantor virtual multi-pengguna dan komunikasi langsung | 6A–6D selesai secara lokal. 6E–6J belum dimulai. |
| Tahap akhir | Migrasi navigasi ke Grid Engine | Setelah 6J dan persetujuan pemilik |

Baseline lokal `v2.0.0-alpha.4` menandai kondisi proyek sebelum revisi roadmap. Lihat [riwayat Git dan panduan pemindahan](HANDOFF.md#riwayat-git). Tutup setiap subfase dengan tes regresi, commit terpisah dan laporan berisi berkas yang berubah, hasil tes, cara uji lokal, asumsi serta kendala. Tunggu konfirmasi pemilik untuk melanjutkan.

### Fase 4.5 — Modernisasi sebelum integrasi

| Subfase | Hasil | Batas dan cara tinjau |
| --- | --- | --- |
| 4.5A | [Audit engine dan 184 rute](docs/fase-4.5A.md). Eksperimen pada cabang `experiment/phaser4`. | Phaser 3.90.0 dan navigasi lama tetap aktif. Migrasi memerlukan keputusan pemilik. |
| 4.5B | [Adaptor GAS dan simulasi](js/network/repository.js), [status bersama](js/network/office.js) dan [event bus](js/events.js). | Periksa pergantian lantai, login, profil, reservasi dan editor. Timer polling berhenti saat tab tersembunyi. |
| 4.5C | Judul piksel, kontrol kamera, sorotan meja, fasilitas, uap kopi dan lampu server. | Coba tampilan sempit dan pengurangan gerak. Gunakan [panduan simulasi](#tinjauan-tahap-3-dan-4). |
| 4.5D | [Kontrak pesan, zona dan suara](docs/fase-4.5D.md) dengan simulasi terpisah. | Jalankan `node tests/realtime.mjs`. Koneksi langsung dan perangkat media belum diaktifkan. |

### Tinjauan fase 4.5

1. Muat ulang [simulasi](http://127.0.0.1:3000/?demo) dari cabang `develop`. Arahkan kursor ke meja, cek bingkai dan bandingkan kartu meja tersedia, terisi dan milik sendiri. Coba kontrol kamera pada layar sempit.
2. Periksa uap di atas cangkir lantai 1 dan lampu rak server dari dekat. Keduanya berhenti di peta penuh atau saat preferensi pengurangan gerak aktif. Aksen mengikuti PNG bawaan tampak depan dan disembunyikan untuk aset pratinjau.
3. Ulangi pemeriksaan editor, fasilitas dan seragam di bawah. Tes browser opsional memakai profil sementara. Setelah menyiapkan dependensi seperti dalam [panduan audit](docs/fase-4.5A.md), jalankan `node tools/audit-engine.mjs "$lab" --review`. Hasil tangkapan layar disimpan di folder sementara tersebut.

Font judul [Pixelify Sans Bold](vendor/pixel-ui/OFL.txt) dan empat ikon kamera [pixelarticons](vendor/pixel-ui/LICENSE-icons.txt) disajikan secara lokal bersama lisensinya. Formulir dan teks informasi tetap memakai font antarmuka biasa.

Referensi untuk audit 4.5A mencakup [TinyFloor](https://github.com/JittoJoseph/TinyFloor), [tilework](https://github.com/guhcostan/tilework), [Grid Engine](https://github.com/Annoraaq/grid-engine), [SkyOffice](https://github.com/kevinshen56714/SkyOffice), [the-office](https://github.com/ashawareb/the-office), [pixelarticons](https://github.com/halfmage/pixelarticons) dan [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans). Tinjau pola implementasi dan lisensi sebelum mengadopsi aset atau dependensi.

**Patokan regresi** — Pertahankan 48 ID meja (17 di lantai 1 dan 31 di lantai 2), 196 rute denah bawaan, animasi dan posisi duduk, editor dua lantai, fasilitas, seragam serta profil V1/V2 hingga 400 karakter. Perubahan parameter Apps Script atau kolom Google Sheets memerlukan persetujuan pemilik.

### Fase 5 — Integrasi dan publikasi

**Tinjauan 5A.1** — Di [simulasi](http://127.0.0.1:3000/?demo), pilih **Edit ruang → Objek** untuk menyesuaikan `ipds-6` di lantai 1 serta `teknis-2` dan `teknis-7` di lantai 2. Denah bawaan menampilkan 48 meja. Backend dan database 48 meja tersedia sebagai salinan lokal terpisah. Deployment aktif belum diperbarui atau diverifikasi.

| Subfase | Rencana pekerjaan |
| --- | --- |
| 5A | [Audit endpoint, parameter, respons Apps Script dan kolom Google Sheets](docs/fase-5A.md) selesai berdasarkan berkas lokal. |
| 5A.1 | [Penyelarasan 48 meja, pemulihan denah lama dan perbaikan pembatalan](docs/fase-5A.1.md) selesai secara lokal. |
| 5B | [Uji lokal login, reservasi, pembatalan dan profil](docs/fase-5B.md) dengan data sintetis selesai. Temuan privasi ditangani di 5B.1. |
| 5B.1 | [Privasi catatan meja](docs/fase-5B.1.md) selesai dan diuji di lingkungan lokal. |
| 5C | [Verifikasi lokasi, sesi pegawai dan akses admin](docs/fase-5C.md) selesai dengan data dan lokasi simulasi. |
| 5D | [Audit responsif, optimasi, uji HP dan perbaikan](docs/fase-5D.md) selesai. Pemilik melaporkan kontrol lancar di HP. Sebanyak 91 kombinasi tampilan dan ukuran layar lulus di Chrome. |
| 5E | [Cadangan, pemulihan dan publikasi simulasi](docs/fase-5E.md) selesai. Cabang `gh-pages` tetap menyajikan simulasi 5E. |
| 5F | [Evaluasi simulasi daring](docs/fase-5F.md) selesai. Sebanyak 148 berkas cocok. Versi 5E dipertahankan. [Penilaian penyimpanan data](docs/fase-5F.md#penilaian-penyimpanan-data) memuat rekomendasi sebelum pemakaian nyata. |

### Fase 5G — Arsitektur dan keamanan dengan target Rp0

Targetnya **Rp0 biaya operasional tambahan per bulan**. Utamakan perangkat lunak bebas biaya dan kapasitas instansi yang sudah tersedia. Untuk layanan gratis, periksa kuota, kemungkinan penghentian dan batas tagihan. Jangan mengaktifkan biaya, memasang kartu pembayaran atau mengubah paket tanpa izin khusus. Pertahankan simulasi publik selama penggunaan data asli belum disetujui.

| Subfase | Hasil atau rencana |
| --- | --- |
| 5G.1 | [Evaluasi arsitektur, biaya dan kebijakan instansi](docs/fase-5G.1.md) selesai. Jalankan `node tools/cost-5G.mjs` untuk mengulang perkiraan lokal. |
| 5G.2 | [Rancangan autentikasi, sesi, hak akses dan perlindungan data](docs/fase-5G.2.md) selesai. SSO dan sesi server belum diterapkan. |
| 5G.3 | [Rancangan basis data, migrasi dan pemulihan](docs/fase-5G.3.md) selesai. [Spesifikasi SQL](docs/fase-5G.3.sql) diuji secara lokal pada 5G.4. |
| 5G.4 | [Uji migrasi dan pemulihan PostgreSQL](docs/fase-5G.4.md) lulus dengan data sintetis. |
| 5G.5 | [Evaluasi teknis, biaya dan kesiapan operasi](docs/fase-5G.5.md) selesai. Keputusan penerapan produksi tetap pada pemilik dan instansi. |

**Pola pemakaian** — Gunakan `node tools/cost-5G.mjs --pola 37 3 10 4 0` untuk contoh 37 pegawai dengan reservasi awal tiga menit, empat briefing tim beranggotakan sepuluh orang dan kunjungan santai. Ganti angka terakhir dengan `1` untuk satu hari WFA dengan apel pagi dan sore. [Perhitungan 5G.3](docs/fase-5G.3.md#pola-pemakaian-dan-dampak-biaya) hanya mencakup daftar meja. Skenario delapan jam tetap tersedia sebagai pembanding. Biaya audio dan video perlu dinilai terpisah.

### Fase 6 — Kehadiran dan komunikasi langsung

Untuk meninjau status meja, kehadiran dan gerak avatar, jalankan [simulasi dua jendela](docs/fase-6D.md#uji-dua-jendela) di PC yang sama. Mode `?demo` biasa tetap mandiri. Tunggu konfirmasi pemilik sebelum 6E dan tiap subfase berikutnya. Target biaya operasional tambahan tetap Rp0 per bulan. Belum ada aktivasi layanan Cloudflare.

| Subfase | Rencana pekerjaan |
| --- | --- |
| 6A | [Cloudflare Workers dan Durable Objects dengan SQLite](docs/fase-6A.md) selesai dan diuji secara lokal. |
| 6B | [WebSocket dan sinkronisasi status meja](docs/fase-6B.md) selesai untuk dua akun simulasi lokal. |
| 6C | [Kehadiran langsung](docs/fase-6C.md) selesai untuk akun Demo A dan Demo B di komputer yang sama. |
| 6D | [Sinkronisasi gerak avatar](docs/fase-6D.md) selesai untuk dua akun simulasi lokal di kedua lantai. |
| 6E | Obrolan teks dan balon percakapan. |
| 6F | Permintaan dan persetujuan percakapan (*Ask to Talk*). |
| 6G | Suara berdasarkan jarak dan kontrol mikrofon melalui WebRTC. |
| 6H | Panggilan video dan berbagi layar. |
| 6I | Integrasi Google Meet. |
| 6J | Pengujian beban, keamanan dan evaluasi biaya operasional. |

### Tahap akhir — Migrasi ke Grid Engine

Pertahankan Phaser 3.90.0 dan navigasi saat ini sepanjang fase 5 dan 6. Setelah fase 6J, tinjau kembali [hasil eksperimen 4.5A](docs/fase-4.5A.md) dan kompatibilitas versi bersama pemilik. Migrasi memerlukan persetujuan tersendiri. Uji kembali 196 rute denah bawaan, denah hasil edit, gerak bebas, posisi duduk dan sinkronisasi karakter sebelum mengubah navigasi utama.

## Tinjauan tahap 3 dan 4

- Buka [simulasi lokal](http://127.0.0.1:3000/?demo). Ketuk bantalan kiri, tengah atau kanan pada sofa, atau kursi bebas. Ketuk tempat duduk yang sama atau bergerak untuk berdiri. Ini tidak mengubah reservasi. Kursi yang terhubung ke meja tetap mengikuti reservasi. Lihat [aturan posisi duduk](js/systems/seats.js).
- Tinjau kedua lantai. Bingkai bukaan, pantulan cahaya, keset masuk, penanda arah tangga dan pagar mengikuti [detail denah](js/scenes/trim.js). Gambar statis dirender sekali saat denah dibangun. [Pratinjau karakter](karakter.html) dan profil memakai rasio karakter terhadap kursi yang sama seperti kantor.
- Coba **Edit ruang**. Pilih lemari, tekan ikon bidik untuk memperbesar pilihan, lalu **Salin** dan **Putar 90°**. Seret salinan ke atas furnitur lain. Warna merah dan pesan menunjukkan benturan. Gunakan **Urung** sebelum menyimpan. Pemeriksaan cepat juga berlaku untuk bukaan yang bertumpuk. **Cek jalur** dan **Simpan denah** tetap memeriksa akses kedua lantai secara menyeluruh.
- Pilih sebuah meja, aktifkan dua fasilitas dan simpan denah simulasi. Buka **Cari meja** dan aktifkan keduanya. Hasil hanya memuat meja dengan semua fasilitas yang dipilih. Pilihan fasilitas muncul jika sudah tercatat di denah. Menyalin furnitur tidak menambah ID reservasi.
- Coba **Profil → Seragam → Set lengkap**, pilih Sarung batik, lalu **Atasan saja** dan pilih PDH. Bawahan, warna dan motifnya tetap sama. Putar karakter saat duduk, simpan, lalu periksa tampilan di denah. Menutup profil yang masih berisi perubahan meminta konfirmasi.

## Cari dan pesan meja

1. Di [simulasi](http://127.0.0.1:3000/?demo), pilih lantai. Kartu lantai menampilkan jumlah meja tersedia. Tombol muat ulang meminta status terbaru. Warna hijau menunjukkan meja tersedia, jingga terisi, dan biru meja Anda. Abu-abu berarti data belum tersedia.
2. **Cari meja** di bawah membuka daftar yang tersedia untuk hari ini (WIB). Gunakan pencarian di bagian atas atau tekan / untuk mencari semua meja berdasarkan ID, ruang, nama pegawai atau fasilitas. Pilih meja pada daftar atau langsung di peta. Gunakan panah kembali untuk mempertahankan filter sebelumnya.
3. Untuk reservasi, pilih **Masuk untuk pesan**. Simulasi menggunakan akun contoh. Di mode server gunakan token pegawai. Ikon mata menampilkan atau menyembunyikan token. Setelah masuk, aplikasi memeriksa status terbaru dan mempertahankan pilihan meja.
4. Pilih **Pesan meja** untuk mengonfirmasi. Di mode server, izinkan akses lokasi untuk verifikasi. Setelah berhasil, karakter berjalan ke meja. **Ke meja** hanya memandu ke lokasi. Saat meja terisi, aplikasi menawarkan pencarian meja lain.
5. Buka **Meja saya** di bawah untuk melihat reservasi hari ini. Pilih **Batalkan** lalu **Ya, batalkan** jika ingin melepas meja.
6. Tombol bidik mengikuti karakter. Ikon peta memperlihatkan seluruh lantai. Buka **Menu lainnya** (···) untuk Studio aset dan Edit ruang. Di HP menu ini juga memuat panduan.

## Profil saya

1. Buka [simulasi lokal](http://127.0.0.1:3000/?demo), klik **Masuk**, lalu pilih **Masuk sebagai demo** tanpa token. Buka **Profil** di kanan atas.
2. Pada **Karakter** pilih figur cepat atau sesuaikan wajah, kulit dan ekspresi. **Rambut & Hijab** mengatur model serta warna. Memilih hijab juga memilih figur wanita dan menyembunyikan topi.
3. **Seragam** menyediakan Kantor putih, Kemeja kantor, PDH, Seragam oranye, Batik, Sarung putih dan Sarung batik. Set lengkap mengganti atasan, lengan dan bawahan. Atasan saja mempertahankan bawahan. Atur komponen terpisah di **Pakaian**, termasuk sepatu, lalu tambahkan kacamata, topi, lanyard, kartu ID dan jam di **Aksesori**.
4. **Aktivitas** memuat status dan catatan maksimal 48 karakter untuk meja yang dipesan hari ini (WIB). Mulai backend 5B.1, pegawai yang masuk dapat membaca catatan aktif. GET publik tetap memuat profil dan status tanpa catatan. Pembatalan menghapus catatan. V2 menonaktifkan fitur catatan jika backend belum mendukung pembatasan akses.
5. Gunakan panah atau **Putar** untuk melihat empat arah. Pilih **Diam**, **Jalan**, **Lari kecil** atau **Duduk**. **Acak** mengganti beberapa pilihan tampilan. **Urungkan perubahan** mengembalikan draf ke profil tersimpan. **Batal** menutup tanpa menyimpan.
6. Klik **Simpan profil**. Di simulasi, tampilan dan status disimpan di browser per model awal. Saat halaman dimuat ulang, masuk lagi untuk melihatnya. Reservasi dan catatan simulasi tidak bertahan setelah pemuatan ulang. Di mode server, login memuat profil dari Apps Script. Tombol simpan mengirim aksi `avatar` dalam format V1 hingga 400 karakter. Jika ditolak, draf tetap terbuka.

[Editor](js/profile/editor.js) dan [model data](js/profile/model.js) menentukan menu dan pilihan. [Palet serta detail pakaian](js/profile/fabric.js) dipakai oleh [generator animasi](art-source/motion.js) dan [render kaki](js/systems/legs.js). [Wardrobe](js/profile/wardrobe.js) memperbarui tekstur pemain saat penampilannya berubah dan menyimpan satu lembar duduk per tampilan penghuni yang sedang diperlukan.

## Edit ruang

Pilih **Menu lainnya** (···) lalu **Edit ruang**. Di [simulasi](http://127.0.0.1:3000/?demo) editor langsung terbuka. Di mode server diperlukan login admin melalui aksi Apps Script `layoutLogin` seperti di V1. Sesi editor terpisah dari sesi pegawai. Tab menyimpan waktu berakhir sesi admin selama delapan jam. Kata sandi tidak disimpan aplikasi.

- **Objek** menampilkan meja reservasi dan furnitur pada lantai aktif. Pilih di denah atau dari daftar, lalu seret atau ketik koordinat. Gunakan tombol panah setelah memilih di kanvas, Shift + panah untuk menggeser satu piksel, R untuk memutar, Delete untuk menghapus furnitur. Gunakan tombol + dan − atau roda tetikus untuk memperbesar dan memperkecil. Seret area kosong saat diperbesar.
- **Fasilitas meja** mengatur keterangan PC, monitor, webcam, printer, scanner dan dokumen. Pegawai bisa mencari nama fasilitas dan melihatnya di detail meja. Daftar awal kosong karena denah Tiled belum mencantumkan inventaris. Keterangan tidak mengganti gambar perlengkapan pada sprite.
- **Tambah** menempatkan furnitur di tengah tampilan. Geser ke posisi yang diinginkan. Meja yang dibuat dengan tombol ini berfungsi sebagai dekorasi. Sofa dan kursi lepas dapat diduduki jika ada ruang untuk menghampirinya. Ke-48 ID reservasi tetap, dan kursi reservasi mengikuti meja saat diputar atau dipindah.
- **Bukaan** menandai pintu dengan hijau dan jendela dengan biru. Geser sepanjang ruas dinding asal. Pintu luar, ukuran bukaan, dinding dan tangga tetap. Gunakan **Urung** dan **Ulang** untuk meninjau hingga 50 perubahan dalam satu sesi.
- **Cek jalur** memeriksa kedua lantai di Web Worker lokal. **Simpan denah** mengulang pemeriksaan, termasuk identitas meja, posisi, benturan, akses kursi, pintu dan tangga. Beberapa objek pada peta awal bersinggungan. Pengecualian hanya berlaku pada posisi awal yang sama persis. Setelah disimpan, denah aktif dibuka kembali dari titik masuk lantai pilihan.
- **Kelola denah** menyediakan impor, ekspor dan pemulihan denah bawaan untuk kedua lantai. Impor dan pemulihan mengubah draf. Ekspor menghasilkan `layout.json` yang hanya berisi denah V2. Jangan gunakan JSON Tiled atau cadangan editor V1 sebagai berkas impor.

Denah lama V2 dengan 45 meja otomatis dilengkapi berdasarkan ID. Jika meja baru menghalangi jalur atau bertabrakan, perbaiki draf di editor, lalu pilih **Cek jalur** dan **Simpan denah**. [Panduan penyesuaian](docs/fase-5A.1.md#meninjau-dan-mengatur-posisi) menjelaskan cara memindahkan hasilnya ke PC lain.

Perubahan tersimpan di localStorage browser pada alamat situs yang sama. Simulasi memakai `sireja.v2.layout.demo` dan mode server memakai `sireja.v2.layout.office`. Untuk membagikan hasil, tinjau ekspor lalu gunakan sebagai [maps/layout.json](maps/layout.json) sebelum membuat paket Pages. Nilai awal `null` menggunakan denah Tiled. Denah lokal yang valid didahulukan. Untuk mengikuti versi publik lagi, pilih **Pulihkan denah bawaan** lalu **Simpan denah**. Login admin membatasi antarmuka lokal. Publikasi tetap memerlukan akses tulis ke repositori.

## Rancangan karakter dan kantor

[Buka halaman perbandingan](http://127.0.0.1:3000/karakter.html) untuk melihat tiga desain, masing-masing empat arah. Pilih **Idle**, **Jalan**, **Lari kecil** atau **Duduk**. Tombol **Jeda**, **Gerak lambat** dan **Jejak lantai** memudahkan pemeriksaan tiap pose. Klik gambar untuk mengunduh lembar PNG. Tombol **Coba di kantor** membuka simulasi dengan model yang dipilih. Profil tersimpan diterapkan setelah masuk.

- Sprite 32 × 64 px ada di `assets/characters/review/`. Angka 0, 1, 2, 3 menunjukkan depan, kiri, kanan, belakang. Tampak kiri merupakan cerminan tampak kanan. Pose depan standar juga tersimpan di `assets/characters/base/stand.png`.
- Sebanyak 31 PNG furnitur dan tangga di `assets/furniture/` serta 19 PNG lantai dan bangunan di `assets/tilesets/` terdaftar di `assets/pack.json`. Ganti PNG langsung untuk mengubah gambar. [Katalog](aset.html) menampilkan hasil yang aktif.
- PNG dari katalog dipakai sebagai tampilan awal. Untuk profil kustom, aplikasi menggunakan `art-source/people.js` dan `art-source/motion.js` secara langsung. Kedua modul disertakan dalam paket Pages. Mengganti PNG standar saja tidak mengubah pola pakaian kustom.

## Animasi empat arah

Kepala tetap sejajar dengan bahu ketika berjalan ke samping. Saat berlari kecil kepala maju satu piksel. Aturan ini diterapkan pada lembar bawaan dan gambar profil kustom.

- Folder `assets/characters/base/`, `wanita/` dan `hijab/` di bawah `assets/characters/` berisi empat lembar per karakter. Urutan baris tetap depan, kiri, kanan, belakang. Idle dan duduk masing-masing empat frame per arah. Jalan dan lari kecil masing-masing delapan.
- [gait.js](js/systems/gait.js) menghitung fase dari jarak gerak setelah benturan. Skala karakter di denah ditentukan oleh `AVATAR_SCALE` (1,375×). Bingkai asli 32 × 64 px tampil sebagai 44 × 88 px sebelum zoom, baik untuk pemain maupun penghuni. Kecepatan normal 222 px/detik, satu siklus lari kecil 121 px. Shift memakai 72 px/detik dengan siklus jalan 55 px. Joystick mengikuti besar simpangan. Dua langkah membentuk satu siklus. Jeda antarpose saat bernapas berbeda dengan durasi kedip.
- [legs.js](js/systems/legs.js) menggambar ulang bagian bawah tubuh pemain selama bergerak agar telapak kaki yang menapak mengikuti titik lantai di antara frame PNG. Ini berlaku untuk aset bawaan. Pratinjau PNG yang diunggah di Studio aset memakai seluruh gambar asli. Jika Anda mengganti gambar di jalur bawaan dengan rancangan sendiri, setel `"footLock": false` di `assets/pack.json` agar bagian kaki gambar baru tetap terlihat.
- Mode demo menampilkan tujuh penghuni contoh. Dalam mode server, penghuni meja menggunakan profil pada data reservasi jika tersedia.
- Sumber lembar animasi tersedia di [motion.js](art-source/motion.js). Fungsi `makeSheet(kind, mode)` menghasilkan kanvas PNG. Untuk gambar baru, periksa posisi sabuk, panjang langkah dan telapak sebelum memasangnya.

## Coba prototipe

Buka terminal di folder yang berisi `index.html` dan `HANDOFF.md`. Jalankan server Python 3 dari folder ini.

```powershell
python -m http.server 3000 --bind 127.0.0.1
```

| Alamat | Fungsi |
| --- | --- |
| [Simulasi](http://127.0.0.1:3000/?demo) | Tujuh reservasi contoh. Masuk tanpa token atau lokasi. Profil lokal bertahan di browser. Tidak memanggil Apps Script. |
| [Katalog aset](http://127.0.0.1:3000/aset.html) | Ukuran yang dipakai renderer, jalur, pola PNG dan contoh. |
| [Mode server](http://127.0.0.1:3000/) | Membaca endpoint Apps Script V1. Login memakai token lama. Simpan profil, reservasi dan pembatalan dapat mengubah Google Sheets asli. |
| [Pindah PC](http://127.0.0.1:3000/pindah-pc.html) | Pindahkan denah lokal dan profil simulasi di antara browser. Halaman ini khusus pengembangan lokal. |

Alamat di atas berlaku jika folder ini menjadi akar server. Jika Anda masih memakai server lama yang menyajikan folder induk, tambahkan nama folder proyek ke jalur. Misalnya, gunakan `/v2/?demo` untuk simulasi. Gunakan `?demo` selama peninjauan supaya aplikasi tidak menghubungi data asli.

- Tekan WASD atau panah, tahan Shift untuk berjalan, atau gunakan joystick di perangkat sentuh. Ketuk lantai untuk mengikuti rute. Geser, gulir atau cubit untuk mengatur kamera.
- Tekan / untuk mencari ID meja, ruang atau penghuni. Coba cari `teknis-1`. Pilih **Ke meja** untuk berjalan lewat tangga, atau **Pesan meja** untuk memesan dan mendatangi kursi. Gunakan **Meja saya** untuk membatalkan.
- Tab lantai memindahkan karakter langsung ke titik masuk lantai tujuan. Klik tangga untuk perpindahan melalui koridor.
- Pada simulasi mandiri, avatar yang duduk mewakili reservasi hari ini. Di demo bersama, penanda meja menunjukkan reservasi dan label biru menandai posisi rekan yang hadir di lantai yang sama. Tekan jumlah akun yang hadir untuk melihat lantai rekan.

## Urutan membuat aset

1. Mulai dari satu `assets/characters/base/stand.png` tampak depan. Gunakan [pola](assets/templates/pola-stand.png) dan [contoh](assets/templates/contoh-stand.png) sebagai referensi. Kanvas transparan 32 × 64 px. Pusat di x = 16, piksel kaki terakhir y = 59, titik acuan (16, 60). Sembunyikan layer pola saat ekspor.
2. Di simulasi, buka **Studio aset** dan pilih PNG. Periksa skala dengan tombol **Coba di kantor**. File hanya dibaca di perangkat. Validasi otomatis menilai format, ukuran, frame kosong, transparansi, tepi dan garis kaki. Nilai proporsi, arah gerak dan kontinuitas animasi secara visual.
3. Setelah pose sesuai, buat lembar animasi berikut. Setiap baris berisi satu arah dengan urutan depan, kiri, kanan, belakang. Gunakan frame 32 × 64 px tanpa jarak.
4. Uji dahulu pasangan `assets/furniture/meja_N.png` dan `assets/furniture/kursi_N.png`, lalu satu tile `assets/tilesets/parket.png`. Lanjutkan berdasarkan [katalog](aset.html). Ukuran furnitur adalah kanvas, area benturan ditunjukkan pada pola.
5. Untuk pemasangan permanen, salin PNG ke jalur di atas lalu edit [assets/pack.json](assets/pack.json). Pose pertama sudah memakai `"stand": ["characters/base/stand.png"]`. Kunci yang masih kosong memakai contoh sementara. Lembar `idle` lengkap menggantikan `stand`. Studio tetap dapat mencoba pose baru. Lihat contoh layer pakaian di katalog.

| Nama file di assets/characters/base/ | Kolom × baris | Ukuran PNG |
| --- | --- | --- |
| stand.png | 1 × 1 | 32 × 64 |
| idle.png | 4 × 4 | 128 × 256 |
| walk.png | 8 × 4 | 256 × 256 |
| run.png | 8 × 4 | 256 × 256 |
| sit.png | 4 × 4 | 128 × 256 |

## Arsitektur dan batas tahap ini

- **A · Google Apps Script + Google Sheets.** [office.js](js/network/office.js) menangani status meja, login, profil, reservasi dan pembatalan. Endpoint di [config.js](js/network/config.js) mengacu ke deployment Apps Script yang sudah ada. Mode server memerlukan akses ke layanan tersebut. Mode server melakukan penyegaran berkala 30 detik saat tab aktif. Server tetap memutuskan validitas token, ID pegawai, waktu dan lokasi. Dalam mode server saat ini, klien menyimpan token apa adanya di `sessionStorage`. Batas delapan jam di browser tidak mencabut token pegawai pada salinan backend 5C. [Rancangan 5G.2](docs/fase-5G.2.md) mengusulkan verifikasi identitas dan kedaluwarsa sesi di server. Jangan memasukkan token ke kode, denah atau paket publik.
- **B · Cloudflare Workers + Durable Objects.** [Worker lokal](realtime/src/worker.js) menyediakan `/health`, `/ready`, `/desks` dan `/ws`. Dalam [demo bersama](js/network/sync.js), pemberitahuan `desk:changed` memicu pembacaan ulang status meja. Profil dan catatan tidak dikirim ke Worker. Pesan `presence` memperbarui daftar akun yang sedang terhubung. Pesan `position` memperbarui [avatar rekan](js/scenes/PeerActor.js) tanpa mengubah rute lokal atau pemilik meja. Obrolan, WebRTC dan Google Meet masih dalam rencana.
- **Denah.** [plan.js](js/systems/plan.js) membaca salinan Tiled ortogonal berskala 32 px. Koordinat titik dan offset kursi di V2 dalam piksel. Pertahankan 17 ID di lantai 1 dan 31 di lantai 2. Perbarui posisi label atau dekorasi lobi di modul itu jika tata ruang berubah. [colliders.json](maps/colliders.json) memakai urutan offset x, offset y, lebar, tinggi.
- **Tampilan.** [OfficeScene.js](js/scenes/OfficeScene.js) mengatur kamera, perpindahan dan animasi. [art.js](js/systems/art.js) dan [architecture.js](js/systems/architecture.js) menyimpan ukuran dan contoh. [pack.js](js/systems/pack.js) memuat serta menggabungkan PNG, [studio.js](js/studio.js) mengatur pratinjau.
- **Batas pengujian.** Gunakan `?demo` dan respons server tiruan untuk tinjauan lokal. Deployment Apps Script asli belum diuji. Pengujian dengan data asli memerlukan izin pemilik.

## Pengujian dan paket GitHub Pages

Dari akar proyek, gunakan Node.js 22.7 atau lebih baru untuk menjalankan sembilan kelompok tes utama. Seluruh tes di `tests/` memakai modul bawaan Node.js dan berkas lokal. Alternatif jika npm tersedia adalah `npm test`. Tidak perlu `npm install`. Untuk menguji Worker secara terpisah, ikuti [panduan 6D](docs/fase-6D.md#tes-otomatis) dengan Node.js 22.19 atau lebih baru.

```powershell
node --test "tests/*.mjs"
```

Uji integrasi 5B dan 5C dijalankan terpisah. Gunakan salinan tepercaya `../backend/fase-5C/Code.gs` di luar repositori. Lihat [perintah dan batas verifikasi](docs/fase-5C.md#mengulang-pengujian).

Untuk menguji satu bagian, misalnya profil, gunakan `node tests/profile.mjs`. Acuan kompatibilitas tersimpan di [tests/fixtures/](tests/fixtures/). Jangan menghasilkan ulang acuan dari data V2 yang sedang diuji.

Untuk pindah PC, salin **seluruh folder ini termasuk direktori tersembunyi `.git/`** agar riwayat tetap tersedia. Skrip di bawah hanya menyiapkan berkas situs publik. Riwayat Git, dokumentasi, pengujian dan halaman pindah PC tidak termasuk dalam ZIP publik.

```powershell
python -B package_pages.py --demo-only "$env:TEMP\SIREJA-V2-Pages-baru.zip"
```

Gunakan nama ZIP baru setiap kali membuat paket. Skrip memakai Python standar, mengemas file aplikasi, lisensi Phaser, peta, pola dan PNG yang terdaftar. Untuk situs pengembangan, selalu sertakan `--demo-only`. Opsi ini mengganti alamat Apps Script dengan `null` di dalam paket dan mengunci mode simulasi, termasuk pada URL tanpa `?demo`. Tanpa opsi ini, paket memakai konfigurasi server dari kode sumber. Setelah mengubah aset, buat kembali paket dan ikuti [uji paket dan pemulihan 5E](docs/fase-5E.md). Salinan database, token, kode Apps Script dan cadangan lokal harus tetap di luar sumber publikasi. Skrip ini hanya membuat ZIP dan tidak mengubah GitHub.
