# Fase 5D · Pengujian tampilan dan performa

## 5D.1 · Audit responsif

[Pengujian Chrome](../tools/responsive.mjs) memeriksa 77 kombinasi dalam mode simulasi. Tujuh tampilan mencakup kantor sebelum dan sesudah login, dialog masuk, profil, pencarian, detail meja dan editor dengan IPDS-6 dipilih. Sebelas ukuran dalam piksel CSS mencakup 320×568, 360×640, 390×844, 430×932, 568×320, 667×375, 844×390, 932×430, 768×1024, 1024×768 dan 1366×768.

Pemeriksaan mencakup lebar konten, batas layar, tumpang tindih dan akses ke tombol utama. Kolom koordinat Y dapat dijangkau dengan menggulir panel editor. Pemeriksaan visual menemukan dua hal untuk perbaikan 5D.4. Pada layar pendek, alat riwayat dan zoom menutup bagian denah editor. Di lebar 320 piksel, notifikasi dapat menyentuh tombol kamera.

Gunakan Chrome dan `playwright-core` seperti pada [panduan uji lokal](fase-5B.md#menjalankan-ulang). Jalankan `node tools/responsive.mjs` dari akar V2. Untuk menyimpan tangkapan layar, tambahkan jalur direktori kosong di luar proyek sebagai argumen. Uji memakai profil sementara, berkas lokal dan input sentuh emulasi. Seluruh permintaan halaman dicegat dan akses eksternal diblokir.

## 5D.2 · Pengukuran dan optimasi

Jalankan `node tools/performance.mjs` pada lingkungan Chrome yang sama. [Pengukuran](../tools/performance.mjs) memakai Chrome headless 159.0.8154.113, berkas dari PC dan data simulasi. Angka berikut membandingkan hasil sebelum dan sesudah perubahan pada mesin ini.

| Ukuran | Median siap (ms) | Panggilan penempatan label saat diam, 2 detik | Laju frame browser saat bergerak | Pergantian lantai (ms) | Heap JS sesudah 6 pergantian (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390×844 | 407 → 404 | 241 → 0 | 120 → 120 | 63 → 75 | 6,6 → 6,6 |
| 1366×768 | 426 → 393 | 241 → 0 | 120 → 120 | 73 → 64 | 6,6 → 7,4 |

Waktu siap diukur tiga kali sampai indikator pemuatan hilang. Pergantian lantai dihitung dari klik hingga dua callback animasi, memakai nilai tengah atas dari enam pengamatan. Memori diukur sesudah pengumpulan sampah. Heap awal sekitar 6,4 MiB. Ukuran ini tidak mencakup seluruh memori kanvas, GPU dan proses browser. Laju `requestAnimationFrame` diukur dua detik per kondisi dengan interval persentil 95 sekitar 8,5 ms. Hasil ini khusus PC uji. Pengujian fisik HP tetap diperlukan.

Aplikasi memuat denah bersama berkas konfigurasi dan mengambil potret bersamaan dengan pose tamu. [Scene kantor](../js/scenes/OfficeScene.js) melewati penghitungan label saat proyeksi tidak berubah. Ketika bergerak, label tetap diperbarui 242 kali dalam sampel dua detik. Perbedaan waktu pindah lantai dan memori bervariasi antarukuran. Belum ada bukti percepatan yang konsisten untuk pergantian lantai.

## 5D.3 · Simulasi di HP

Sambungkan HP dan PC ke Wi-Fi lokal tepercaya yang sama. Periksa alamat IPv4 Wi-Fi pada PC, lalu jalankan perintah berikut dari akar V2. Ganti `ALAMAT_WIFI_PC` dengan alamat tersebut.

```powershell
node tools/phone-server.mjs ALAMAT_WIFI_PC
```

[Server sementara](../tools/phone-server.mjs) membutuhkan Python 3 dan Node.js. Server mengikat satu alamat lokal, hanya memberikan halaman demo di tautan acak dan berhenti setelah 20 menit atau saat Ctrl+C. Tidak ada perubahan aturan firewall. Buka tautan terminal langsung di browser HP. Server memuat satu salinan halaman saat mulai. Buat sesi baru untuk melihat perubahan berikutnya.

[Alat pengukuran](../tools/phone.js) mengirimkan ukuran layar, waktu siap, estimasi laju frame selama empat detik, rotasi dan jenis kontrol yang disentuh ke terminal PC. Angka tidak memuat isi formulir atau GPS. Untuk menguji tanpa Wi-Fi, jalankan `python -B tools/phone_demo.py SIREJA-HP.html` dengan nama berkas baru di luar folder situs, pindahkan berkas itu secara privat ke HP lalu buka dengan browser yang mendukung skrip lokal. **Menu lainnya → Hasil uji HP** menampilkan angka di perangkat. Berkas mandiri menggunakan pemeriksaan jalur langsung di halaman karena browser dapat membatasi pemuatan worker dari file lokal.

1. Pastikan lencana Simulasi muncul dan tunggu lima detik.
2. Gerakkan joystick, seret dan cubit peta, lalu pilih kedua lantai. Putar perangkat dan tunggu lima detik lagi.
3. Coba masuk sebagai demo, pilih profil, cari meja, pesan, batalkan dan periksa apakah alat editor bisa dijangkau. Jangan memasukkan token pegawai.
4. Catat perangkat, browser, ukuran layar, waktu muat, laju frame serta kendala. Pengukuran dari berkas mandiri mencakup waktu pemrosesan aset tertanam sehingga tidak dapat dibandingkan langsung dengan waktu muat situs biasa.

Pengujian lokal mencakup pemuatan berkas tanpa jaringan, login simulasi, validasi jalur editor dan pembatasan akses server. Kunjungan dari browser PC saja tidak menjadi bukti uji HP fisik.
