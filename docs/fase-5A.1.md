# Fase 5A.1 · Denah 48 meja dan pembatalan reservasi

25 Desember 2026 WIB · Hasil lokal di `develop` setelah [audit 5A](fase-5A.md).

**Denah V2 kini memuat 48 meja reservasi.** Tiga posisi baru bersifat sementara dan bisa diatur dengan editor yang sama. Pemilik mengonfirmasi bahwa `database.xlsx` merupakan ekspor terbaru dan lima reservasi lama berasal dari pengujian satu pegawai. Riwayat itu dipertahankan.

| ID | Ruang | Lantai | X | Y | Arah pegawai saat duduk |
| --- | --- | ---: | ---: | ---: | --- |
| `ipds-6` | IPDS | 1 | 336 | 981 | Ke bawah, sejajar dengan IPDS-1 sampai IPDS-3 |
| `teknis-2` | Teknis | 2 | 1749 | 1248 | Ke kanan, di antara TEKNIS-1 dan TEKNIS-3 |
| `teknis-7` | Teknis | 2 | 1749 | 416 | Ke kanan, di antara TEKNIS-6 dan TEKNIS-8 |

Koordinat adalah pusat meja dalam piksel di [lantai 1](../maps/lantai1.json) dan [lantai 2](../maps/lantai2.json). Posisi, arah dan ID 45 meja sebelumnya tetap sama. Tiga meja dekoratif di Tata Usaha juga tetap seperti semula.

## Meninjau dan mengatur posisi

1. Jalankan [simulasi lokal](../HANDOFF.md#mulai-di-pc-baru) dengan `?demo`. Pada denah bawaan tanpa pemesanan demo tambahan, 14 dari 17 meja tersedia di lantai 1 dan 27 dari 31 di lantai 2.
2. Buka **Edit ruang**, pilih lantai, lalu pilih ID dari daftar **Objek**. Geser meja atau ubah X dan Y. Kursi ikut bergerak. Periksa jalur dan simpan setelah kedua lantai sesuai.
3. Gunakan **Kelola denah** untuk mengekspor `layout.json`. Simpan salinan ini saat pindah PC. Hasil edit demo tersimpan di browser dan terpisah dari denah mode server.

[Validator](../js/admin/layout.js) mengenali ekspor lama SIREJA V2 berformat `version: 1` dengan 45 meja. Ini berbeda dari berkas aplikasi V1. Posisi, rotasi dan fasilitas dicocokkan menurut ID. Furnitur, pintu dan jendela tetap diperiksa. Tiga ID baru memakai posisi bawaan. Hasil simpan atau ekspor memakai `version: 2`.

Jika denah lama yang strukturnya lengkap mengalami benturan atau jalur tertutup, aplikasi menggunakan denah valid sebagai cadangan. Buka editor untuk memperbaiki draf lama. Editor memeriksa ulang sebelum menyimpan. Berkas dengan ID lama yang hilang, ganda, salah lantai atau tidak dikenal ditolak. Membaca denah tidak menimpa simpanan asli.

## Berkas lokal di luar repositori

Kedua jalur berikut relatif terhadap akar V2. Saat pindah PC, bawa berkas ini secara terpisah dan jaga kerahasiaan data pegawai. Keduanya tidak termasuk dalam commit V2 atau paket situs.

- `../database/fase-5A.1/database.xlsx` menambahkan hanya tiga baris data di `meja!A47:D49` dengan status aktif. Semua nilai lama pada lima sheet cocok dengan sumber `../database/database.xlsx` setelah ekspor dibaca ulang. Struktur kolom tetap.
- `../backend/fase-5A.1/Code.gs` berasal dari `../backend/production/Code.gs`. Fungsi `daftarMejaAwal()` menyediakan 48 meja untuk tabel kosong. Fungsi manual `lengkapiMeja51()` memeriksa header, ID unik, lantai, ruang dan status aktif, lalu menambah hanya ID baru yang belum ada. Fungsi ini berhenti jika data lain tidak sesuai dan tidak dipanggil oleh permintaan web. Jangan memakai `setup()` untuk menambah meja pada data lama karena fungsi tersebut juga menjalankan migrasi identitas.

**Pembatalan** diperiksa di dalam penguncian server. Harus ada tepat satu reservasi aktif untuk pegawai dan tidak boleh ada baris aktif lain untuk meja yang sama hari itu. Bila permintaan menyertakan `desk` seperti V2, nilainya harus sama persis dengan meja yang dimiliki. Permintaan lama V1 tanpa atribut `desk` tetap didukung hanya untuk reservasi tunggal yang jelas. V1 tidak mengirim ID meja, sehingga backend tidak dapat membandingkan pilihan pada layar V1 dengan data terbaru.

**Batas penerapan** — Kedua berkas asli tetap utuh. Belum ada perubahan server, spreadsheet aktif atau URL aplikasi. Mode server masih memakai deployment sebelumnya. Sebelum menggunakan tiga meja di server, pastikan pasangan deployment dan spreadsheet serta sinkronkan inventaris setelah ada izin. Fase 5B, transaksi asli, unggahan dan publikasi menunggu konfirmasi pemilik.

## Hasil pemeriksaan

- `node --test "tests/*.mjs"` lulus 9 dari 9 kelompok, termasuk 48 ID unik, 196 rute, pemilihan kursi, kompatibilitas denah lama dan penolakan ID ganda.
- Chrome sementara dengan permintaan dibatasi ke berkas lokal memeriksa jumlah meja di kedua lantai, perubahan posisi ketiga meja, penyimpanan fasilitas lama, pemulihan draf yang bertabrakan dan penyimpanan setelah diperbaiki.
- Pemeriksaan terpisah di memori menggunakan data buatan dan pengganti layanan Apps Script. Daftar awal cocok dengan acuan ID V2. Pelengkapan dari 45 dan 47 meja menghasilkan 48, pemanggilan ulang tidak menambah baris, empat masukan tidak valid ditolak dan 12 skenario pembatalan lulus. Pemeriksaan ini tidak terhubung ke Google.
