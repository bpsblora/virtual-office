# SIREJA V2 · Serah terima pengembangan

Diperbarui 24 Desember 2026. Folder yang berisi berkas ini adalah akar proyek. Namanya boleh diganti. Simulasi, aset, sumber gambar, pengujian dan pembuat paket situs dapat dijalankan tanpa direktori lama.

**Posisi terakhir** — Tahap 3 dan 4 siap ditinjau pemilik proyek. Tunggu persetujuan pemilik sebelum memulai tahap 5. Belum ada penggantian situs atau pengujian transaksi pada Google Sheets asli dalam pengerjaan V2 ini.

## Mulai di PC baru

1. Salin seluruh folder V2 atau ekstrak ZIP pengembangan. Buka langsung folder yang berisi `HANDOFF.md`, `index.html`, `js/`, `tests/` dan `vendor/` sebagai workspace Codex. Simpan arsip awal hingga salinan baru teruji.
2. Buka terminal di folder tersebut. Jalankan server lokal dengan Python 3. Di Windows, jika perintah `python` tidak tersedia tetapi peluncur Python terpasang, gunakan `py -3` sebagai gantinya.

```powershell
python -m http.server 3000 --bind 127.0.0.1
```

3. Buka [simulasi kantor](http://127.0.0.1:3000/?demo). Biarkan terminal aktif dan gunakan Ctrl+C untuk menghentikannya. Modul JavaScript dan peta harus dimuat lewat HTTP. Jika port 3000 dipakai, pilih port lain dan sesuaikan alamat di browser.
4. Gunakan **Masuk → Masuk sebagai demo**. Uji **Cari meja → TEKNIS-1 → Pesan meja** dari lantai 1. Pastikan karakter naik tangga, tiba dan duduk. Coba **Meja saya → Batalkan**. Uji profil, gerakan dan editor sesuai [panduan tinjauan](README.md#tinjauan-tahap-3-dan-4).
5. Untuk menjalankan tes, buka terminal kedua di folder yang sama dengan Node.js 22.7 atau lebih baru. Tidak perlu mengunduh paket npm.

```powershell
node --test "tests/*.mjs"
```

Tujuh kelompok tes mencakup rute, editor denah, gerak, profil, jaringan tiruan, alur reservasi dan kelengkapan dependensi lokal. Patokan denah bawaan adalah 45 ID unik dan 184 rute. Tes tunggal dapat dijalankan dengan `node tests/profile.mjs`. Alternatif untuk semuanya adalah `npm test`.

## Pengaturan yang tersimpan di browser

Kode dan aset ikut saat folder disalin. Pengaturan lokal tersimpan per profil browser, protokol, host dan port. `localhost` dan `127.0.0.1` memiliki penyimpanan berbeda. Jalur `/v2/` dan `/` pada host dan port yang sama berbagi penyimpanan.

- **Sebelum meninggalkan PC lama**, simpan perubahan di editor dan profil. Pada browser yang biasa dipakai, buka [Pindah PC dari server lama](http://127.0.0.1:3000/v2/pindah-pc.html) jika simulasi lama beralamat `/v2/?demo`. Jika sudah menjalankan server dari dalam folder V2, buka [Pindah PC dari akar server](http://127.0.0.1:3000/pindah-pc.html).
- Jika ada entri, pilih **Unduh pengaturan** dan bawa JSON hasil unduhan bersama ZIP. Simpan JSON secara privat di luar folder situs. Bila tidak ada entri dan browser serta alamat sudah sesuai, cukup bawa folder proyek.
- **Di PC baru**, buka [Pindah PC](http://127.0.0.1:3000/pindah-pc.html), pilih JSON, periksa daftar lalu klik **Pulihkan pengaturan**. Muat ulang kantor. Data yang sudah ada tidak ditimpa. Jika denah perlu diganti secara sengaja, gunakan impor denah di editor.
- Halaman ini hanya membaca dua denah lokal V2 dan profil simulasi pria, wanita serta hijab. Sesi, token, catatan, reservasi simulasi dan perubahan yang belum disimpan tidak ikut. Pengguna harus masuk kembali. Berkas pengaturan berbeda dari `layout.json` yang khusus untuk **Edit ruang → Kelola denah**.
- Denah simulasi dan mode server disimpan terpisah. `maps/layout.json` bernilai `null` pada paket awal sehingga denah Tiled menjadi acuan. Menyimpan perubahan editor hanya mengubah browser setempat.

## Roadmap yang disepakati

| Tahap | Cakupan | Status |
| --- | --- | --- |
| 1 | Fondasi Phaser, denah, navigasi dan reservasi dasar | Selesai |
| 2 | Desain karakter dan animasi | Selesai |
| 3 | Pixel art kantor dan furnitur | Menunggu tinjauan |
| 4 | Profil, seragam, kustomisasi dan editor admin | Menunggu tinjauan |
| 5 | Pengujian integrasi dan penggantian GitHub Pages pengembangan | Menunggu persetujuan |
| 6 | Cloudflare Workers, Durable Objects, WebSocket, WebRTC dan Google Meet | Dibahas paling akhir |

## Peta kode

| Area | Berkas utama dan keputusan yang perlu dijaga |
| --- | --- |
| Kantor | `index.html`, `js/main.js`, `js/ui.js`, `css/`. Phaser 3.90.0 dan lisensinya tersedia di `vendor/`. |
| Denah | `maps/lantai1.json`, `maps/lantai2.json`, `maps/colliders.json`, `js/systems/plan.js`. Ada 16 dan 29 meja. Pertahankan ID asli, termasuk lompatan nomor di ruang Teknis. |
| Lingkungan | `js/scenes/OfficeScene.js`, `floor.js`, `trim.js`, `js/systems/seats.js`. Sofa dan kursi lepas dapat diduduki tanpa memesan. Kursi meja mengikuti reservasi. |
| Karakter | `assets/pack.json`, `art-source/`, `js/systems/gait.js`, `legs.js`. Sprite 32 × 64 px, skala kantor 1,375×, kecepatan jalan 72 px/detik dan lari kecil 222 px/detik. Uji tiga karakter dalam empat arah di [halaman karakter](http://127.0.0.1:3000/karakter.html?gerak=walk). |
| Profil | `js/profile/`. Set lengkap atau atasan saja, pratinjau, status dan aksesori. Jaga urutan kolom profil terkompresi dan batas 400 karakter. |
| Editor | `js/admin/`. Fokus objek, salin furnitur, putar, urung, peringatan benturan, fasilitas dan pemeriksaan jalur dua lantai di worker lokal. Lihat [katalog aset](http://127.0.0.1:3000/aset.html). |
| Reservasi | `js/reservation.js`, `js/network/office.js`, `js/network/config.js`. Daftar meja dapat dibaca tanpa login. Kepemilikan diverifikasi lewat ID pegawai. Tanggal memakai WIB. |
| Tes kompatibilitas | `tests/fixtures/` memuat acuan format profil dan daftar ID meja lama. Keduanya sengaja terpisah dari kode aktif agar perubahan yang tidak kompatibel terdeteksi. |

## Batas integrasi

Simulasi `?demo` memakai data contoh lokal. Tanpa `?demo`, aplikasi menggunakan endpoint Google Apps Script yang sudah dikonfigurasi. Mode tersebut memerlukan internet dan layanan Google yang aktif. Login menggunakan token pegawai yang sudah ada. Reservasi, pembatalan, dan penyimpanan profil dapat mengubah data asli. Jangan menaruh token, kata sandi, salinan database atau cadangan pribadi di folder situs.

Pengujian sejauh ini memakai simulasi, respons server tiruan dan emulasi layar sentuh. Uji perangkat fisik, lokasi dan deployment asli masih perlu dilakukan setelah persetujuan. Akses edit Google Sheets tetap dikelola oleh pemilik spreadsheet. Kode backend yang terpasang di Google dan isi spreadsheet tidak disalin ke paket pengembangan.

`package_pages.py` membuat ZIP situs dengan daftar berkas terbatas. ZIP itu tidak mencakup pengujian, dokumentasi, atau halaman pemindahan. Gunakan seluruh folder sumber untuk melanjutkan pengembangan. Belum ada WebSocket, obrolan, mikrofon atau rapat langsung.

## Prompt untuk sesi Codex baru

> Baca HANDOFF.md dan README.md di akar proyek SIREJA V2. Lanjutkan dalam bahasa Indonesia. Jalankan tes lokal, lalu bantu saya meninjau tahap 3 dan 4 di simulasi. Pertahankan ID meja dan kompatibilitas profil. Tunggu persetujuan saya sebelum menguji transaksi asli, mengganti GitHub Pages atau memulai tahap 5. Pembahasan tahap 6 dilakukan paling akhir.
