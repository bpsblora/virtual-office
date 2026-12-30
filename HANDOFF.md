# SIREJA V2 · Serah terima pengembangan

Diperbarui 30 Desember 2026 (WIB). Folder ini adalah akar proyek. Simulasi, aset, sumber gambar, pengujian dan pembuat paket situs dapat dijalankan tanpa direktori lama.

**Posisi terakhir** — [Fase 6D](docs/fase-6D.md) selesai di `develop` lokal. Dua akun simulasi berbagi status meja, kehadiran dan gerak avatar melalui WebSocket lokal. Kehadiran hanya berlaku selama akun masuk dengan jendela terlihat dan tersambung. [Simulasi publik 5E](https://bpsblora.github.io/virtual-office/) tetap memakai akun contoh. Sesuai [evaluasi 5G.5](docs/fase-5G.5.md), migrasi produksi ditunda. Infrastruktur produksi dan SSO belum dipilih atau diaktifkan. Target biaya operasional tambahan Rp0 per bulan. **Tunggu konfirmasi pemilik sebelum 6E atau perubahan server.** Migrasi Grid Engine tetap paling akhir setelah 6J. Belum ada transaksi Google Sheets asli atau perubahan deployment Apps Script.

## Riwayat Git

- Riwayat lokal pada cabang `main` dimulai dari commit `f0e7689`, bertag `v2.0.0-alpha.4`. Commit ini memuat 152 berkas hasil pemindahan sebelum revisi dokumentasi. Tag tersebut menandai kondisi awal dan tidak menandakan persetujuan fase 3 dan 4.
- Remote `origin` mengarah ke [cabang cadangan publik sireja-v2](https://github.com/bpsblora/virtual-office/tree/sireja-v2). Cadangan terverifikasi sampai [fase 6C](https://github.com/bpsblora/virtual-office/commit/51fbf41c889acd52f703fb4169575849d641b165) (`51fbf41`). Cabang [gh-pages](https://github.com/bpsblora/virtual-office/tree/gh-pages) hanya berisi paket simulasi 5E (`28f68d0`). Hasil 6D masih lokal. Periksa ujung cabang dengan `git ls-remote origin refs/heads/sireja-v2`. Setiap unggahan berikutnya memerlukan izin pemilik.
- Cabang `experiment/phaser4` memuat eksperimen 4.5A. Cabang `develop` memuat hasil sampai 6D. Periksa dengan `git log --oneline --decorate --all` dan `git diff --stat main develop`. Gunakan `git status -sb` untuk memastikan cabang dan perubahan lokal sebelum bekerja.

**Hasil pemeriksaan setelah pemindahan** — Ketujuh kelompok tes lokal lulus. Di `?demo`, karakter berangkat dari lantai 1, tiba dan duduk di TEKNIS-1 di lantai 2. Pembatalan mengembalikan ketersediaan meja. Pemeriksaan jalur editor berhasil untuk semua meja, pintu masuk dan tangga.

## Mulai di PC baru

1. Salin seluruh folder V2 **termasuk direktori tersembunyi `.git/`** untuk membawa riwayat. Jika memakai ZIP pengembangan, pastikan direktori tersebut ikut diarsipkan. Buka folder yang berisi `HANDOFF.md`, `index.html`, `js/`, `tests/` dan `vendor/` sebagai workspace Codex. Periksa `git log -1 --oneline` dan `git show --no-patch v2.0.0-alpha.4`. Simpan salinan lama hingga salinan baru teruji.
2. Buka terminal di folder tersebut. Jalankan server lokal dengan Python 3. Di Windows, jika perintah `python` tidak tersedia tetapi peluncur Python terpasang, gunakan `py -3` sebagai gantinya.

```powershell
python -m http.server 3000 --bind 127.0.0.1
```

3. Buka [simulasi kantor](http://127.0.0.1:3000/?demo). Biarkan terminal aktif dan gunakan Ctrl+C untuk menghentikannya. Modul JavaScript dan peta harus dimuat lewat HTTP. Jika port 3000 dipakai, pilih port lain dan sesuaikan alamat di browser.
4. Gunakan **Masuk → Masuk sebagai demo**. Uji **Cari meja → TEKNIS-1 → Pesan meja** dari lantai 1. Pastikan karakter naik tangga, tiba dan duduk. Coba **Meja saya → Batalkan**. Uji profil, gerakan dan editor sesuai [panduan tinjauan](README.md#tinjauan-tahap-3-dan-4).
5. Untuk menjalankan tes utama, buka terminal kedua di folder yang sama dengan Node.js 22.7 atau lebih baru. Tidak perlu mengunduh paket npm. [Tes Worker 6D](docs/fase-6D.md#tes-otomatis) terpisah dan membutuhkan Node.js minimal 22.19 serta paket di `realtime/`. Saat pindah PC, pasang ulang paket dari lockfile. Abaikan `realtime/node_modules/` dan `realtime/.wrangler/`.

```powershell
node --test "tests/*.mjs"
```

Sembilan kelompok tes mencakup rute, editor denah, gerak, profil, jaringan tiruan, alur reservasi, kelengkapan dependensi lokal, adaptor dan kontrak real-time. Patokan denah bawaan adalah 48 ID unik dan 196 rute. Tes tunggal dapat dijalankan dengan `node tests/profile.mjs`. Alternatif untuk semuanya adalah `npm test`.

## Pengaturan yang tersimpan di browser

Kode dan aset ikut saat folder disalin. Pengaturan lokal tersimpan per profil browser, protokol, host dan port. `localhost` dan `127.0.0.1` memiliki penyimpanan berbeda. Jalur `/v2/` dan `/` pada host dan port yang sama berbagi penyimpanan.

- **Sebelum meninggalkan PC lama**, simpan perubahan di editor dan profil. Pada browser yang biasa dipakai, buka [Pindah PC dari server lama](http://127.0.0.1:3000/v2/pindah-pc.html) jika simulasi lama beralamat `/v2/?demo`. Jika sudah menjalankan server dari dalam folder V2, buka [Pindah PC dari akar server](http://127.0.0.1:3000/pindah-pc.html).
- Jika ada entri, pilih **Unduh pengaturan** dan bawa JSON hasil unduhan bersama ZIP. Simpan JSON secara privat di luar folder situs. Bila tidak ada entri dan browser serta alamat sudah sesuai, cukup bawa folder proyek.
- **Di PC baru**, buka [Pindah PC](http://127.0.0.1:3000/pindah-pc.html), pilih JSON, periksa daftar lalu klik **Pulihkan pengaturan**. Muat ulang kantor. Data yang sudah ada tidak ditimpa. Jika denah perlu diganti secara sengaja, gunakan impor denah di editor.
- Halaman ini hanya membaca dua denah lokal V2 dan profil simulasi pria, wanita serta hijab. Sesi, token, catatan, reservasi simulasi dan perubahan yang belum disimpan tidak ikut. Pengguna harus masuk kembali. Berkas pengaturan berbeda dari `layout.json` yang khusus untuk **Edit ruang → Kelola denah**.
- Denah simulasi dan mode server disimpan terpisah. `maps/layout.json` bernilai `null` pada paket awal sehingga denah Tiled menjadi acuan. Menyimpan perubahan editor hanya mengubah browser setempat.

## Roadmap yang disepakati

| Fase | Cakupan | Status |
| --- | --- | --- |
| 1 | Fondasi Phaser, denah, navigasi dan reservasi dasar | Selesai |
| 2 | Desain karakter dan animasi | Selesai |
| 3 | Pixel art kantor dan furnitur | Disetujui |
| 4 | Profil, seragam, kustomisasi dan editor admin | Disetujui |
| 4.5A | [Audit Phaser, navigasi dan Tiled](docs/fase-4.5A.md) | Selesai. Engine aktif tetap 3.90.0 |
| 4.5B | Pemisahan akses data, status aplikasi, UI dan scene | Selesai |
| 4.5C | Kartu meja, sorotan, font dan ikon lokal, animasi lingkungan | Selesai |
| 4.5D | [Kontrak komunikasi dan simulasi zona](docs/fase-4.5D.md) | Selesai, tanpa koneksi langsung |
| 5A | [Audit kompatibilitas backend, database dan denah](docs/fase-5A.md) | Selesai secara lokal. Deployment aktif belum diverifikasi. |
| 5A.1 | [Denah 48 meja, kompatibilitas editor dan pembatalan](docs/fase-5A.1.md) | Selesai secara lokal. Posisi tiga meja baru dapat ditinjau lewat editor. |
| 5B | [Uji integrasi lokal dengan backend 5A.1](docs/fase-5B.md) | Lulus dengan satu temuan privasi catatan. |
| 5B.1 | [Privasi catatan meja](docs/fase-5B.1.md) | Selesai secara lokal. |
| 5C | [Lokasi, sesi dan akses admin](docs/fase-5C.md) | Selesai secara lokal. Lokasi disimulasikan, GPS asli belum diuji. |
| 5D | [Audit responsif, performa, uji HP dan perbaikan](docs/fase-5D.md) | Selesai secara lokal. Pemilik melaporkan tampilan dan kontrol lancar di HP. Perbaikan akhir diuji dengan emulasi Chrome. |
| 5E | [Cadangan dan publikasi GitHub Pages](docs/fase-5E.md) | Selesai, hanya paket simulasi |
| 5F | [Evaluasi situs dan penilaian penyimpanan](docs/fase-5F.md) | Selesai. Simulasi 5E dipertahankan. Sebelum penggunaan nyata, tinjau token, sesi server dan data yang terlihat oleh tamu. |
| 5G.1 | [Arsitektur, biaya dan kebijakan instansi](docs/fase-5G.1.md) | Selesai. Perkiraan lokal melalui `node tools/cost-5G.mjs`. Kapasitas, biaya dan persetujuan instansi belum terkonfirmasi. |
| 5G.2 | [Rancangan autentikasi dan keamanan data](docs/fase-5G.2.md) | Selesai sebagai rancangan. Sesi server, SSO dan pembatasan baru untuk tamu belum diterapkan. |
| 5G.3 | [Basis data, migrasi dan pemulihan](docs/fase-5G.3.md) | Selesai sebagai rancangan. [SQL PostgreSQL](docs/fase-5G.3.sql) diuji pada 5G.4. |
| 5G.4 | [Migrasi sintetis dan pemulihan](docs/fase-5G.4.md) | Lulus. Klaster uji sementara sudah ditutup. |
| 5G.5 | [Evaluasi kesiapan penerapan](docs/fase-5G.5.md) | Evaluasi selesai. Rekomendasi teknis menunda migrasi produksi. Keputusan pemilik masih diperlukan. |
| 6A | [Worker dan Durable Object SQLite](docs/fase-6A.md) | Selesai secara lokal. Tiga tes Worker dan sembilan kelompok regresi lulus. |
| 6B | [WebSocket dan sinkronisasi status meja](docs/fase-6B.md) | Selesai secara lokal. Lima tes Worker, uji dua jendela Chrome dan sembilan kelompok regresi lulus. |
| 6C | [Kehadiran langsung](docs/fase-6C.md) | Selesai secara lokal. Uji dua jendela, duplikasi akun dan koneksi diam lulus. |
| 6D | [Gerak avatar antar pengguna](docs/fase-6D.md) | Selesai secara lokal. Gerak dua arah, pergantian lantai, duduk dan koneksi ulang lulus uji dua jendela. |
| 6E–6J | Obrolan, komunikasi dan rapat | Belum dimulai. Tunggu persetujuan pemilik untuk 6E. |
| Tahap akhir | Migrasi navigasi ke Grid Engine | Setelah 6J dan persetujuan pemilik |

Lihat [cakupan tiap subfase](README.md#tahapan-pengembangan). Pertahankan Phaser 3.90.0 dan navigasi saat ini sampai ada keputusan migrasi berdasarkan hasil perbandingan. Pertahankan 48 ID meja, 196 rute denah bawaan, kompatibilitas profil, editor dan kontrak API Google Apps Script. Perubahan parameter API atau kolom Sheets memerlukan persetujuan tersendiri.

**Pola pemakaian** — Pemilik memperkirakan sesi singkat untuk reservasi awal, briefing tim beberapa menit hingga dua jam, kunjungan santai serta apel pagi dan sore saat WFA beberapa hari setahun. Gunakan `node tools/cost-5G.mjs --pola 37 3 10 4 0` untuk contoh bulan biasa. Skenario delapan jam merupakan pembanding. Durasi, frekuensi dan jumlah peserta dalam kalkulator adalah asumsi. Hitung media terpisah.

**Uji ulang 5G.4** — Jalankan [latihan terisolasi](docs/fase-5G.4.md#menjalankan-ulang) hanya dengan data sintetis. Tidak diperlukan koneksi ke Google. Pertahankan lima reservasi uji di sumber, pisahkan dari transaksi operasional. Jangan mengimpor token. ID permintaan dan ID reservasi pada rancangan memerlukan kesepakatan kontrak API baru sebelum implementasi.

**Target Rp0** — Prioritaskan layanan tanpa biaya tambahan. Periksa lokasi pemrosesan, sisa kuota, cadangan dan biaya kelebihan pemakaian sebelum aktivasi. Jangan memasang kartu pembayaran, mengaktifkan layanan berbayar atau menaikkan paket tanpa izin khusus. Pertahankan data sintetis selama izin dan kesiapan lingkungan asli belum diverifikasi.

**Setiap akhir subfase**, jalankan tes regresi, simpan perubahan subfase dalam commit tersendiri dan laporkan berkas yang berubah, hasil tes, cara uji lokal, asumsi serta kendala. Berhenti dan minta konfirmasi pemilik sebelum melanjutkan. Minta izin terpisah untuk transaksi asli dan publikasi.

## Peta kode

| Area | Berkas utama dan keputusan yang perlu dijaga |
| --- | --- |
| Kantor | `index.html`, `js/main.js`, `js/ui.js`, `css/`. Phaser 3.90.0 dan lisensinya tersedia di `vendor/`. |
| Denah | `maps/lantai1.json`, `maps/lantai2.json`, `maps/colliders.json`, `js/systems/plan.js`. Ada 17 dan 31 meja. Editor membaca format lama 45 meja dan mengekspor denah versi 2 dengan 48 meja. |
| Lingkungan | `js/scenes/OfficeScene.js`, `floor.js`, `trim.js`, `js/systems/seats.js`. Sofa dan kursi lepas dapat diduduki tanpa memesan. Kursi meja mengikuti reservasi. |
| Karakter | `assets/pack.json`, `art-source/`, `js/systems/gait.js`, `legs.js`. Sprite 32 × 64 px, skala kantor 1,375×, kecepatan jalan 72 px/detik dan lari kecil 222 px/detik. Uji tiga karakter dalam empat arah di [halaman karakter](http://127.0.0.1:3000/karakter.html?gerak=walk). |
| Profil | `js/profile/`. Set lengkap atau atasan saja, pratinjau, status dan aksesori. Jaga urutan kolom profil terkompresi dan batas 400 karakter. |
| Editor | `js/admin/`. Fokus objek, salin furnitur, putar, urung, peringatan benturan, fasilitas dan pemeriksaan jalur dua lantai di worker lokal. Lihat [katalog aset](http://127.0.0.1:3000/aset.html). |
| Reservasi | `js/reservation.js`, `js/network/office.js`, `js/network/config.js`. Daftar meja dapat dibaca tanpa login. Kepemilikan diverifikasi lewat ID pegawai. Tanggal memakai WIB. |
| Avatar rekan | `js/network/position.js` memeriksa format dan batas koordinat. `js/scenes/PeerActor.js` memeriksa denah aktif dan menggambar satu avatar contoh di lantai yang sama. Profil tetap lokal. |
| Worker lokal | `realtime/wrangler.json`, `realtime/src/worker.js` dan `realtime/test/worker.mjs`. `js/network/sync.js` mengelola kehadiran dan posisi sementara melalui `/ws` dan membaca ulang `/desks` saat status meja berubah. `/ready` memakai skema 2. Terpisah dari ZIP situs. |
| Tes kompatibilitas | `tests/fixtures/` memuat acuan format profil dan daftar ID meja lama. Keduanya sengaja terpisah dari kode aktif agar perubahan yang tidak kompatibel terdeteksi. |

## Batas integrasi

Pemilik mengonfirmasi `../database/database.xlsx` sebagai ekspor terbaru sebelum penambahan meja. Lima reservasi lama adalah data uji. Berkas dua sheet berasal dari versi Leaflet. Untuk fase 5A.1, gunakan salinan lokal `../backend/fase-5A.1/Code.gs` dan `../database/fase-5A.1/database.xlsx`. Pindahkan keduanya secara terpisah dari repositori dan situs saat berganti PC. Sumber `../backend/production/Code.gs` dan ekspor asli tetap utuh. Konfirmasi deployment V2 dan spreadsheet yang terikat sebelum menguji server. Jangan memakai `setup()` untuk penambahan meja karena fungsi itu juga menulis data identitas.

Situs di `gh-pages` selalu memakai data contoh. Saat menjalankan kode sumber `develop`, gunakan `?demo` untuk simulasi lokal. Tanpa `?demo`, kode sumber tersebut menggunakan endpoint Google Apps Script yang sudah dikonfigurasi. Mode tersebut memerlukan internet dan layanan Google yang aktif. Login menggunakan token pegawai yang sudah ada. Reservasi, pembatalan, dan penyimpanan profil dapat mengubah data asli. Jangan menaruh token, kata sandi, salinan database atau cadangan pribadi di folder situs.

Fase 5B memakai dua pegawai sintetis, layanan Google tiruan di memori dan Chrome dengan permintaan lokal. Salinan terbaru `../backend/fase-5C/Code.gs` memuat pembatasan catatan 5B.1 dan validasi lokasi 5C. Bawa salinan ini di luar repositori saat pindah PC. Jalankan [uji integrasi dan sesi](docs/fase-5C.md#mengulang-pengujian) dengan berkas tersebut. Deployment lama belum diperbarui. HP fisik sudah diuji dalam mode simulasi dan server Wi-Fi sementara telah ditutup. Uji GPS serta deployment asli masih memerlukan persetujuan. Akses edit Google Sheets tetap dikelola oleh pemilik spreadsheet. Kode backend yang terpasang di Google dan isi spreadsheet tidak disalin ke paket pengembangan.

`package_pages.py` membuat ZIP situs dengan daftar berkas terbatas. ZIP itu tidak mencakup pengujian, dokumentasi, atau halaman pemindahan. Gunakan seluruh folder sumber untuk melanjutkan pengembangan. WebSocket hanya aktif pada [demo bersama lokal](docs/fase-6D.md#uji-dua-jendela). Belum ada obrolan, mikrofon atau rapat.

## Prompt untuk sesi Codex baru

> Baca HANDOFF.md, README.md, docs/fase-5G.5.md dan docs/fase-6D.md. Lanjutkan dalam bahasa Indonesia. Periksa cabang Git dan jalankan tes lokal. Cadangan sireja-v2 sampai 6C. Simulasi 5E tetap aktif di gh-pages. Fase 6D selesai di develop lokal untuk dua akun simulasi. Belum ada aktivasi Cloudflare atau migrasi produksi. Target biaya operasional tambahan Rp0 per bulan. Keputusan penyedia, izin lokasi data dan kesiapan SSO instansi masih perlu dikonfirmasi. Tunggu konfirmasi saya sebelum 6E dan tiap subfase berikutnya. Jangan mengunggah perubahan, melakukan transaksi asli atau memublikasikan situs tanpa izin khusus. Tunda migrasi Grid Engine hingga tahap terakhir setelah fase 6J.
