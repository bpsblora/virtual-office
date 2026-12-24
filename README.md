# SIREJA V2 · Kantor virtual dan reservasi meja

Kantor virtual 2D dengan Phaser 3.90.0, JavaScript biasa dan aset lokal. Folder ini merupakan akar proyek. Simulasi, pengujian dan pembuatan paket dapat dijalankan tanpa V1, koneksi Google atau instalasi paket npm.

**Pindah perangkat?** Baca [HANDOFF.md](HANDOFF.md) untuk status terakhir, pemindahan pengaturan browser, dan cara membuka proyek di PC baru.

## Tahapan pengembangan

| Tahap | Cakupan | Status |
| --- | --- | --- |
| 1 | Fondasi Phaser, denah, navigasi, reservasi dasar | Selesai |
| 2 | Desain karakter dan animasi | Selesai |
| 3 | Pixel art kantor dan furnitur | Siap ditinjau di simulasi |
| 4 | Profil, seragam, kustomisasi dan editor admin | Siap ditinjau di simulasi |
| 5 | Pengujian integrasi dan penggantian GitHub Pages | Menunggu persetujuan setelah peninjauan |
| 6 | Cloudflare Workers, Durable Objects, WebSocket, WebRTC dan Google Meet | Pembahasan tahap akhir |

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
4. **Aktivitas** memuat status dan catatan maksimal 48 karakter untuk meja yang dipesan hari ini (WIB). Detail meja menampilkan catatan kepada pengguna yang masuk. Data profil pada reservasi dapat dibaca melalui endpoint publik. Hindari informasi pribadi.
5. Gunakan panah atau **Putar** untuk melihat empat arah. Pilih **Diam**, **Jalan**, **Lari kecil** atau **Duduk**. **Acak** mengganti beberapa pilihan tampilan. **Urungkan perubahan** mengembalikan draf ke profil tersimpan. **Batal** menutup tanpa menyimpan.
6. Klik **Simpan profil**. Di simulasi, tampilan dan status disimpan di browser per model awal. Saat halaman dimuat ulang, masuk lagi untuk melihatnya. Reservasi dan catatan simulasi tidak bertahan setelah pemuatan ulang. Di mode server, login memuat profil dari Apps Script. Tombol simpan mengirim aksi `avatar` dalam format V1 hingga 400 karakter. Jika ditolak, draf tetap terbuka.

[Editor](js/profile/editor.js) dan [model data](js/profile/model.js) menentukan menu dan pilihan. [Palet serta detail pakaian](js/profile/fabric.js) dipakai oleh [generator animasi](art-source/motion.js) dan [render kaki](js/systems/legs.js). [Wardrobe](js/profile/wardrobe.js) memperbarui tekstur pemain saat penampilannya berubah dan menyimpan satu lembar duduk per tampilan penghuni yang sedang diperlukan.

## Edit ruang

Pilih **Menu lainnya** (···) lalu **Edit ruang**. Di [simulasi](http://127.0.0.1:3000/?demo) editor langsung terbuka. Di mode server diperlukan login admin melalui aksi Apps Script `layoutLogin` seperti di V1. Sesi editor terpisah dari sesi pegawai. Tab menyimpan waktu berakhir sesi admin selama delapan jam. Kata sandi tidak disimpan aplikasi.

- **Objek** menampilkan meja reservasi dan furnitur pada lantai aktif. Pilih di denah atau dari daftar, lalu seret atau ketik koordinat. Gunakan tombol panah setelah memilih di kanvas, Shift + panah untuk menggeser satu piksel, R untuk memutar, Delete untuk menghapus furnitur. Gunakan tombol + dan − atau roda tetikus untuk memperbesar dan memperkecil. Seret area kosong saat diperbesar.
- **Fasilitas meja** mengatur keterangan PC, monitor, webcam, printer, scanner dan dokumen. Pegawai bisa mencari nama fasilitas dan melihatnya di detail meja. Daftar awal kosong karena denah Tiled belum mencantumkan inventaris. Keterangan tidak mengganti gambar perlengkapan pada sprite.
- **Tambah** menempatkan furnitur di tengah tampilan. Geser ke posisi yang diinginkan. Meja tambahan berfungsi sebagai dekorasi. Sofa dan kursi lepas dapat diduduki jika ada ruang untuk menghampirinya. Ke-45 ID reservasi lama tetap, dan kursi reservasi mengikuti meja saat diputar atau dipindah.
- **Bukaan** menandai pintu dengan hijau dan jendela dengan biru. Geser sepanjang ruas dinding asal. Pintu luar, ukuran bukaan, dinding dan tangga tetap. Gunakan **Urung** dan **Ulang** untuk meninjau hingga 50 perubahan dalam satu sesi.
- **Cek jalur** memeriksa kedua lantai di Web Worker lokal. **Simpan denah** mengulang pemeriksaan, termasuk identitas meja, posisi, benturan, akses kursi, pintu dan tangga. Beberapa objek pada peta awal bersinggungan. Pengecualian hanya berlaku pada posisi awal yang sama persis. Setelah disimpan, denah aktif dibuka kembali dari titik masuk lantai pilihan.
- **Kelola denah** menyediakan impor, ekspor dan pemulihan denah bawaan untuk kedua lantai. Impor dan pemulihan mengubah draf. Ekspor menghasilkan `layout.json` yang hanya berisi denah V2. Jangan gunakan JSON Tiled atau cadangan editor V1 sebagai berkas impor.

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
- Avatar yang duduk mewakili reservasi hari ini. Belum ada pelacakan kehadiran langsung atau posisi rekan.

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

- **A · Google Apps Script + Google Sheets.** [office.js](js/network/office.js) menangani status meja, login, profil, reservasi dan pembatalan. Endpoint di [config.js](js/network/config.js) mengacu ke deployment Apps Script yang sudah ada. Mode server memerlukan akses ke layanan tersebut. Mode server melakukan penyegaran berkala 30 detik saat tab aktif. Server tetap memutuskan validitas token, ID pegawai, waktu dan lokasi. Token disimpan apa adanya di sessionStorage dengan masa sesi hingga 8 jam. Jangan memasukkan token ke kode, denah atau paket publik.
- **B · Cloudflare Workers + Durable Objects.** Disiapkan sebagai arah arsitektur tahap akhir. Belum ada Cloudflare Worker, koneksi WebSocket, obrolan, audio WebRTC atau integrasi Google Meet. Detail dan pelaksanaan ditentukan setelah kantor serta alur reservasi selesai.
- **Denah.** [plan.js](js/systems/plan.js) membaca salinan Tiled ortogonal berskala 32 px. Koordinat titik dan offset kursi di V2 dalam piksel. Pertahankan ID lama, 16 di lantai 1 dan 29 di lantai 2. Perbarui posisi label atau dekorasi lobi di modul itu jika tata ruang berubah. [colliders.json](maps/colliders.json) memakai urutan offset x, offset y, lebar, tinggi.
- **Tampilan.** [OfficeScene.js](js/scenes/OfficeScene.js) mengatur kamera, perpindahan dan animasi. [art.js](js/systems/art.js) dan [architecture.js](js/systems/architecture.js) menyimpan ukuran dan contoh. [pack.js](js/systems/pack.js) memuat serta menggabungkan PNG, [studio.js](js/studio.js) mengatur pratinjau.
- **Tahap berikut.** Uji bersama deployment Apps Script yang dipakai sebelum memindahkan alamat pengembangan. Sampai saat ini pengujian transaksi memakai simulasi dan server tiruan.

## Pengujian dan paket GitHub Pages

Dari akar proyek, gunakan Node.js 22.7 atau lebih baru untuk menjalankan tujuh kelompok tes. Semua tes memakai modul bawaan Node.js dan berkas lokal. Alternatif jika npm tersedia adalah `npm test`. Tidak perlu `npm install`.

```powershell
node --test "tests/*.mjs"
```

Untuk menguji satu bagian, misalnya profil, gunakan `node tests/profile.mjs`. Acuan kompatibilitas tersimpan di [tests/fixtures/](tests/fixtures/). Jangan menghasilkan ulang acuan dari data V2 yang sedang diuji.

Untuk pindah PC, salin **seluruh folder ini**. Skrip di bawah hanya menyiapkan berkas situs publik. Dokumentasi, pengujian dan halaman pindah PC tidak termasuk dalam ZIP publik.

```powershell
python package_pages.py SIREJA-V2-Pages-baru.zip
```

Gunakan nama ZIP baru setiap kali membuat paket. Skrip memakai Python standar, mengemas file aplikasi, lisensi Phaser, peta, pola dan PNG yang terdaftar. Setelah mengubah aset, buat kembali paket. Saat siap mengganti situs pengembangan, letakkan isi ZIP langsung di akar sumber publikasi lama. Pastikan file V1 yang sudah tidak terpakai tidak ikut terbit dan pertahankan konfigurasi khusus situs bila ada. Salinan database, token, kode Apps Script dan cadangan lokal harus tetap di luar sumber publikasi. Skrip ini hanya membuat ZIP dan tidak mengubah GitHub.
