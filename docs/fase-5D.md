# Fase 5D · Pengujian tampilan dan performa

## 5D.1 · Audit responsif

[Pengujian Chrome](../tools/responsive.mjs) memeriksa 77 kombinasi dalam mode simulasi. Tujuh tampilan mencakup kantor sebelum dan sesudah login, dialog masuk, profil, pencarian, detail meja dan editor dengan IPDS-6 dipilih. Sebelas ukuran dalam piksel CSS mencakup 320×568, 360×640, 390×844, 430×932, 568×320, 667×375, 844×390, 932×430, 768×1024, 1024×768 dan 1366×768.

Pemeriksaan mencakup lebar konten, batas layar, tumpang tindih dan akses ke tombol utama. Kolom koordinat Y dapat dijangkau dengan menggulir panel editor. Pemeriksaan visual menemukan dua hal untuk perbaikan 5D.4. Pada layar pendek, alat riwayat dan zoom menutup bagian denah editor. Di lebar 320 piksel, notifikasi dapat menyentuh tombol kamera.

Gunakan Chrome dan `playwright-core` seperti pada [panduan uji lokal](fase-5B.md#menjalankan-ulang). Jalankan `node tools/responsive.mjs` dari akar V2. Untuk menyimpan tangkapan layar, tambahkan jalur direktori kosong di luar proyek sebagai argumen. Uji memakai profil sementara, berkas lokal dan input sentuh emulasi. Seluruh permintaan halaman dicegat dan akses eksternal diblokir.
