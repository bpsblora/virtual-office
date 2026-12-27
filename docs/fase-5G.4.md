# 5G.4 · Uji migrasi dan pemulihan sintetis

**25 Desember 2026 · Lulus dalam lingkungan lokal.** [Skema 5G.3](fase-5G.3.sql) dijalankan pada PostgreSQL 16.2 sementara di PC. Tidak ada perubahan pada skema rancangan. Pengujian memakai dua basis data lokal dalam satu klaster dan tidak membuka spreadsheet, ekspor XLSX, endpoint Google atau akun pegawai.

## Hasil

| Kasus | Bukti |
| --- | --- |
| Inventaris dan identitas | 37 pegawai sintetis, termasuk dua nama sama dengan ID berbeda dan nol di depan. Semuanya nonaktif saat impor. Ada 17 meja lantai 1 dan 31 meja lantai 2. |
| Rekonsiliasi | 37 pegawai + 48 meja + 3 profil + 3 reservasi = 91 baris bisnis. Delapan baris sumber reservasi terbagi menjadi tiga diterima dan lima contoh lama dikecualikan. Salinan sumber tetap identik. Tidak ada kolom token yang diimpor. |
| Profil | Dua bentuk avatar terkemas 14 dan 25 nilai serta satu profil singkat V1. Warna kerudung V1 dipertahankan. Dua catatan 48 karakter melekat ke reservasi hari itu. Satu catatan kedaluwarsa dikeluarkan. |
| Penolakan sumber | Sebelas kasus meliputi 45 meja, lantai salah, ID ganda atau berubah menjadi angka, JSON rusak, catatan terlalu panjang, identitas kelompok uji berubah, tanggal tidak sah, referensi tanpa pasangan serta tiga baris konflik. Seluruh kelompok konflik ditahan. |
| Pengulangan dan kegagalan | Referensi meja tak dikenal di akhir transaksi menggagalkan seluruh impor. Impor ulang yang identik menambah nol baris. Perbedaan profil ditolak, lalu semua tabel dibandingkan kembali. |
| Serentak | 37 koneksi terpisah memesan satu meja pada tanggal sama. Satu berhasil, 36 ditolak oleh indeks unik meja. Saat satu pegawai memesan dua meja serentak, satu berhasil. |
| Waktu dan kepemilikan | Dua waktu terpaut satu detik melintasi tengah malam WIB masuk tanggal berbeda. Koneksi ditutup sebelum komit tanpa meninggalkan pesanan. Pengiriman ulang mengembalikan pesanan yang sama. Pemilik lain dan pembatalan lama setelah pemesanan ulang ditolak. |
| Akses | Peran PostgreSQL tanpa hak gagal membaca dan menulis. Pemetaan identitas ganda, sesi lebih dari delapan jam, pegawai atau meja nonaktif, catatan di JSON profil dan catatan 49 karakter ditolak. |
| Pemulihan | `pg_dump` dibuat saat ada satu sesi. `pg_restore` memulihkan tujuh tabel dengan isi identik dan tabel sesi kosong. Jurnal sintetis setelah cadangan merekam pembatalan, pemesanan ulang, perubahan profil, pencabutan hak dan audit. Hasil setelah penerapan ulang cocok dengan tujuh tabel asal. |

[Program uji](../tools/test-5G4.mjs) membandingkan isi baris termasuk waktu dan referensi. Ketika versi profil pada salinan pemulihan sengaja diubah, penerapan jurnal terhenti dan perubahan sebelumnya dalam transaksi yang sama dibatalkan. Setelah kondisi awal dikembalikan, pemulihan berhasil. Percobaan menerapkan jurnal yang sama untuk kedua kalinya ditolak tanpa mengubah hasil. Sesi tidak dipulihkan.

## Menjalankan ulang

Gunakan Node.js, driver `pg` dan distribusi PostgreSQL lengkap dengan `initdb`, `postgres`, `pg_ctl`, `pg_dump`, `pg_restore` serta zona `UTC` dan `Asia/Jakarta`. Pengujian Windows ini memakai Node.js 26, `pg` 8.23.1 dan biner portabel dari `pgserver` 0.1.4 yang dilengkapi kedua zona dari tzdata. Untuk penggunaan selanjutnya pilih distribusi PostgreSQL terpelihara dan ulangi uji pada versi sasaran. Tidak perlu menyiapkan layanan atau akun database.

Gunakan direktori terpisah untuk driver, lalu sesuaikan jalur `$bin` berikut dengan folder program PostgreSQL tepercaya. Perintah instalasi driver membutuhkan internet. Pengujian hanya memerlukan loopback lokal.

```powershell
$lab = Join-Path $env:TEMP ("sireja-lab-" + [guid]::NewGuid())
npm.cmd install --prefix "$lab" --no-save --ignore-scripts --no-audit --no-fund pg@8.23.1
$env:NODE_PATH = Join-Path $lab 'node_modules'
$bin = 'C:\Program Files\PostgreSQL\16\bin'
node tools/test-5G4.mjs "$bin"
node --test "tests/*.mjs"
```

[Peluncur](../tools/pg-lab.mjs) membuat folder baru, kata sandi acak dan port lokal untuk setiap uji. Ia memeriksa direktori data server, menutup klaster dan membersihkan folder buatan sendiri sesudah uji. [Pembuat data](../tools/fixture-5G4.mjs) hanya menerima acuan meja lokal dan menghasilkan contoh di memori. Jangan memasukkan data pegawai asli ke alat ini.

## Batas kesimpulan

Ini latihan impor terstruktur dengan tanggal ISO dan jam WIB sintetis, bukan pembacaan tanggal serial Excel. Lima baris yang dikecualikan adalah padanan buatan yang dikenali dari versi dan isi baris. Identifikasi ekspor sebenarnya masih membutuhkan pemeriksaan tersendiri. Latihan juga tidak menguji kehilangan satu server penuh, pencatatan otomatis seluruh perubahan produksi, kinerja jaringan kantor, GPS perangkat, autentikasi SSO atau semua kebijakan akses layanan. Lihat [evaluasi kesiapan 5G.5](fase-5G.5.md) sebelum mempertimbangkan penerapan.
