# Fase 5B · Uji integrasi lokal

25 Desember 2026 WIB · SIREJA V2 pada `951f463` · Backend lokal fase 5A.1

Catatan lanjutan — [Fase 5B.1](fase-5B.1.md) memperbaiki temuan ini secara lokal. Skrip uji saat ini memakai `../backend/fase-5B.1/Code.gs`. Hasil berikut mendokumentasikan kondisi pada commit `1c51c8b`.

**Hasil** — Tujuh kelompok uji integrasi, alur utama di Chrome dan sembilan kelompok regresi lulus. Ada satu temuan privasi yang perlu ditangani sebelum menggunakan data asli. Deployment Google dan spreadsheet aktif belum diuji.

## Temuan privasi pada catatan

Saat akun contoh membatalkan TEKNIS-7 lalu memesan IPDS-6, [penyaring catatan](../js/profile/model.js) mengembalikan teks kosong untuk meja baru. Namun, hasil GET tanpa token dari `doGet()` masih berisi teks catatan TEKNIS-7 di objek profil penghuni IPDS-6. Fungsi `daftar()` di `Code.gs` menyertakan profil tersimpan secara utuh. Temuan ini mengonfirmasi risiko pada [audit 5A](fase-5A.md) di lingkungan lokal. Hak akses deployment aktif belum diketahui.

**Saran sebelum transaksi asli** — Keluarkan catatan dari respons yang dapat dibaca tanpa autentikasi. Untuk tampilan pegawai, periksa hak akses dan cocokkan meja serta tanggal di server sebelum mengirim teks catatan. Sepakati perubahan kontrak dengan pemilik lebih dulu. Uji ulang dengan akun pemilik, pegawai lain, dan tamu. Jangan menyimpulkan bahwa catatan sudah terlindungi hanya dari tampilan kartu meja.

## Bukti pengujian

[Pengujian integrasi](../tools/test-5B.mjs) memakai `Office` dan `GasSheetsAdapter` aplikasi, termasuk serialisasi permintaan dan pembacaan respons JSON. [Lingkungan lokal](../tools/local-gas.mjs) menjalankan fungsi `doGet` dan `doPost` dari berkas `../backend/fase-5A.1/Code.gs` tepercaya. Dua pegawai sintetis bernama sama mempunyai ID berbeda. Ketiga tabel, penyimpanan sesi, posisi, waktu, cache dan penguncian disimulasikan. Seluruh perubahan tabel hilang saat proses berakhir. Tidak ada pembacaan database pegawai atau permintaan ke Google.

| Cakupan | Hasil |
| --- | --- |
| Login | Token salah, ambigu dan akun tanpa ID ditolak. Normalisasi token berhasil. Nama yang sama tidak mencampur kepemilikan. |
| 48 meja | Setiap ID dapat dipesan, terbaca oleh klien kedua dan dibatalkan. Masing-masing menghasilkan satu baris dengan status akhir `batal`. |
| Konflik | Riwayat lama tidak menghalangi transaksi hari ini. Meja nonaktif, ID asing, pemesanan kedua dan perebutan meja ditolak. |
| Tampilan kedaluwarsa | Pembatalan IPDS-6 ditolak setelah pemilik berpindah ke TEKNIS-7. Pemuatan ulang menunjukkan meja terbaru. |
| Data ganda | Pembatalan ditolak jika pemilik atau meja memiliki reservasi aktif ganda. Permintaan V1 tanpa ID meja berhasil pada data tunggal. |
| Profil | Status, tampilan dan catatan tersimpan, terbaca kembali dan tampil sesuai meja. Tes melaporkan catatan lama pada respons GET sebagai peringatan terpisah. |
| Ukuran profil | JSON sepanjang 400 karakter diterima. Ukuran 401 dan token salah ditolak tanpa menimpa data sebelumnya. |

[Uji Chrome](../tools/review-5B.mjs) menjalankan antarmuka aplikasi di profil sementara. Semua permintaan dicegat. Konfigurasi endpoint diganti di memori untuk halaman uji saja. Alur mencakup penolakan login salah, login berhasil, pencarian dan pemesanan IPDS-6, penyimpanan status dan catatan, muat ulang, mempertahankan pesanan saat dialog konfirmasi muncul, pembatalan dan keluar akun.

## Menjalankan ulang

Dari akar V2 dengan Node.js 22.7 atau lebih baru, gunakan salinan lokal tepercaya dari backend fase 5A.1. Berkas itu berada di luar repositori. Lingkungan pengujian mengeksekusi kode dari berkas tersebut.

```powershell
node --test "tests/*.mjs"
node tools/test-5B.mjs
```

Uji Chrome opsional memerlukan Chrome dan `playwright-core`. Jika pustaka berada di folder eksperimen `$lab` seperti pada [panduan 4.5A](fase-4.5A.md), arahkan Node ke folder tersebut.

```powershell
$env:NODE_PATH = Join-Path $lab 'node_modules'
node tools/review-5B.mjs
```

Kedua skrip menerima jalur `Code.gs` sebagai argumen pertama jika salinan backend lokal dipindah. Gunakan perintah uji di atas tanpa membuka situs mode server secara manual. Skrip lokal tidak menguji izin deployment, jaringan Google, penulisan Sheets, konkurensi sebenarnya atau ketepatan GPS. Fase 5C menunggu persetujuan.
