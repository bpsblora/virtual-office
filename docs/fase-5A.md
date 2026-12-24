# Fase 5A · Audit kompatibilitas SIREJA V2

25 Desember 2026 WIB · Cabang `develop` · Aplikasi pada `8ba61f1`

Catatan lanjutan — [Hasil fase 5A.1](fase-5A.1.md) mencakup konfirmasi pemilik, penambahan tiga meja dan perbaikan lokal. Laporan di bawah mencatat kondisi sebelum perubahan tersebut.

**Hasil audit lokal** — Struktur `database.xlsx` cocok dengan `Code.gs` dan 45 meja yang saat ini tampil di V2. Pemilik mengonfirmasi kebutuhan **48 meja**. Tiga ID belum ada dalam denah, tabel meja, maupun daftar awal backend. Ada pula risiko pembatalan salah meja jika reservasi berubah setelah layar diperbarui.

Versi backend yang terpasang dan spreadsheet yang terhubung belum terverifikasi. Fase 5B menunggu persetujuan. Audit ini tidak mengakses endpoint, menjalankan Apps Script, mengubah data, atau memindahkan data dari versi Leaflet.

## Sumber dan batas bukti

- Acuan backend lokal adalah `../backend/production/Code.gs`. Pembanding historis adalah `../v1/docs/Code.gs.ref`. Lokasi berkas dihitung dari akar proyek V2.
- `../database/database.xlsx` adalah satu-satunya buku kerja yang tersedia saat audit. Isinya lima sheet. Pemilik mengidentifikasi berkas dua sheet terdahulu sebagai versi Leaflet. Waktu penyalinan dan kecocokan kolom belum membuktikan bahwa berkas ini adalah ekspor produksi terakhir.
- [Konfigurasi V2](../js/network/config.js) dan `../v1/js/api.js` sama-sama menunjuk URL Apps Script berakhiran `/exec` dengan ID deployment berbeda. Perbedaan ini bisa disengaja. `Code.gs` membaca spreadsheet yang terikat melalui `SpreadsheetApp.getActive()`. Periksa pasangan deployment dan spreadsheet di sisi pemilik sebelum mengandalkan data server. Jangan mengganti URL berdasarkan versi V1 saja.
- Seluruh sumber eksternal tetap di luar repositori. Laporan ini hanya memuat struktur, hitungan dan temuan teknis.

## Tiga meja yang perlu dipulihkan

| Ruang | Lantai | Saat ini | Target | ID yang kurang |
| --- | --- | ---: | ---: | --- |
| PST | 1 | 2 | 2 | — |
| IPDS | 1 | 5 | 6 | `ipds-6` |
| Pengolahan | 1 | 9 | 9 | — |
| Teknis | 2 | 22 | 24 | `teknis-2` dan `teknis-7` |
| Tata Usaha | 2 | 7 | 7 | — |
| **Total** | **1 dan 2** | **16 + 29 = 45** | **17 + 31 = 48** | **3** |

**Pencocokan** — Seluruh ID di `meja!A2:D46` cocok per lantai dengan lapisan `meja` di kedua peta V1, kedua peta V2 dan [daftar acuan tes](../tests/fixtures/desk-ids.json). [Perhitungan ruang V2](../js/systems/plan.js) menghasilkan nama ruang yang cocok untuk 45 dari 45 meja. Daftar awal kedua skrip juga cocok sampai ke status aktif. Tidak ada denah pengganti dalam `maps/layout.json` yang bernilai `null`. Denah pribadi yang tersimpan di browser berada di luar audit.

**Posisi** — Tiga furnitur `meja_kosong_y` berada di Tata Usaha. Tidak ada furnitur meja kerja lepas yang dapat diidentifikasi sebagai tiga meja di IPDS dan Teknis. Diperlukan denah rujukan atau penanda posisi meja beserta sisi kursi. Fitur **Tambah** di editor hanya menambah furnitur dekoratif.

**Dampak jika hanya satu sisi diperbarui**

- [UI](../js/ui.js) menghitung meja kosong dari denah dan data penghuni. GET hanya mengirim reservasi aktif. Meja yang hanya ditambahkan di Sheets tidak bisa dipilih di denah. Meja yang hanya ada di denah bisa terlihat kosong walaupun permintaan akan ditolak server.
- `Code.gs` baris 11–22 hanya mengisi meja saat tabel belum memiliki baris data. Mengubah daftar awal saja tidak akan memperbarui tabel berisi 45 meja. `setup()` juga memanggil `migrasiIdentitas()` yang menulis ulang data pegawai dan ID pada riwayat. Jangan memakainya untuk menambah tiga meja.
- [Validator editor](../js/admin/layout.js) memeriksa jumlah, urutan dan ID meja. Denah tersimpan dengan 45 meja berisiko ditolak setelah daftar bawaan diperluas. Pertahankan semua ID lama dan siapkan penyesuaian denah berdasarkan ID sebelum mengganti acuan.
- Saat perubahan disetujui, selaraskan data meja, daftar awal backend, peta, denah tersimpan dan tes. [Tes real-time](../tests/realtime.mjs) masih memakai `teknis-2` sebagai ID yang seharusnya ditolak. Tinjau juga `tests/layout.mjs`, `tests/routes.mjs`, `tools/audit-engine.mjs` dan `tools/review.mjs`. Dengan pola saat ini, targetnya 196 rute (4 per meja dan 4 antartitik tangga) serta 14/17 dan 27/31 meja tersedia bila tujuh penghuni demo tetap sama. Angka ini proyeksi untuk denah baru.

## Pemeriksaan database

`Code.gs` membaca kolom berdasarkan posisi. Ketiga tabel utama memiliki nama dan urutan kolom sesuai baris 14–16.

| Area yang diperiksa | Kolom berurutan | Hasil |
| --- | --- | --- |
| `pegawai!A1:D38` | `token, nama, avatar, pegawai_id` | 37 pegawai. Token unik setelah spasi tepi dihapus dan huruf diseragamkan. Semua ID terisi dan unik. Satu profil JSON terisi, panjang 394 dari batas 400. Normalisasi, pengemasan dan pembacaan ulang lokal mempertahankan hasil. |
| `meja!A1:D46` | `id, lantai, ruang, aktif` | 45 ID unik, semuanya aktif dengan nilai boolean benar. |
| `reservasi!A1:F6` | `tanggal, jam, meja, nama, status, pegawai_id` | Lima baris data. Semua referensi meja, ID pegawai dan nama cocok. Rentang sampai baris 1000 mencakup baris kosong. |
| `pegawai_token_lama!A1:B38` | `token, nama` | 37 pasangan cocok dengan tabel utama setelah normalisasi token. Hanya dipakai oleh jalur migrasi tertentu. Tetap perlakukan sebagai data sensitif. |
| `Sheet1` | Kosong | Tidak dipakai oleh skrip. |

**Riwayat yang perlu ditinjau** — Kelima baris bertanggal 3 Desember 2026, berstatus `aktif` untuk satu ID pegawai pada empat meja berbeda. Baris 2 dan 3 juga mengulang meja yang sama. Pola ini melanggar aturan satu reservasi aktif per pegawai dan per meja per hari. Asal data belum diketahui. Pertahankan riwayat sampai jelas apakah ini contoh uji atau transaksi lama.

`aktifHariIni()` (baris 71–77) menyaring tanggal hari ini di Asia/Jakarta dan status persis `aktif`. Kelima baris lama tidak mengisi denah pada tanggal audit. Ekspor menyimpan tanggal dan jam sebagai angka berformat tanggal dan waktu. Skrip saat ini menangani objek `Date` atau teks `yyyy-MM-dd`. Pastikan tipe sel dan zona waktu pada spreadsheet yang terikat saat verifikasi nanti.

## Kontrak frontend dan backend

[Adaptor V2](../js/network/repository.js) mengirim GET atau POST berisi JSON dengan `Content-Type: text/plain`. `doPost` membaca `e.postData.contents` dan memilih aksi dari `a`. Adaptor memeriksa status HTTP dan `ok`, lalu menampilkan `msg` jika permintaan ditolak. Nomor baris di bawah mengacu pada `Code.gs` lokal.

| Permintaan V2 | Respons sukses dan pemeriksaan | Hasil |
| --- | --- | --- |
| GET tanpa parameter | `{ok,tgl,desks}` dengan `desks[idMeja] = {n,a,id}`. `id` adalah ID pegawai. | Cocok. [Office](../js/network/office.js) mensyaratkan tanggal hari ini dan membandingkan ID pemilik. Cache server dan interval pembaruan tab aktif masing-masing 30 detik (87–112, 144). |
| `login` dengan `token` | `{ok,id,nama,avatar,my}`. Header pertama harus `token`, tepat satu baris cocok dan ID terisi. | Cocok. V2 menolak respons tanpa `id` dan menentukan meja sendiri dari data penghuni (78–86, 126–127). |
| `reserve` dengan `token, desk, lat, lng` | Data penghuni terbaru. Meja aktif, lokasi dalam 75 m, pukul 07.00 hingga sebelum 13.00 WIB. Satu pegawai dan satu meja masing-masing hanya boleh memiliki satu reservasi aktif hari itu. | Cocok secara struktur. Pemeriksaan konflik dan penulisan enam kolom berada di dalam penguncian. Saat gagal V2 meminta status ulang (128–137). |
| `cancel` dengan `token, desk` | Data penghuni terbaru setelah status menjadi `batal`. | **Celah perilaku**. Server memilih baris aktif pertama berdasarkan ID pegawai saja dan mengabaikan `desk` (138–140). |
| `avatar` dengan `token, avatar` | `{ok:true}`. JSON hingga 400 karakter di kolom C pegawai. | Cocok dengan [pengemasan profil](../js/profile/avatar-config.js). Cache dihapus setelah penyimpanan (141–142). |
| `layoutLogin` dengan `username, password` | `{ok:true}`. Memerlukan `SIREJA_ADMIN_PASSWORD` di Script Properties. `SIREJA_ADMIN_USERNAME` opsional. | Aksi tersedia (118–125). Nilai konfigurasi deployment belum diperiksa. |

**Risiko pembatalan** — Jika layar masih menampilkan meja A sementara reservasi sudah berpindah ke B melalui perangkat lain, konfirmasi untuk A bisa membatalkan B. Pemeriksaan di browser hanya melihat data terakhir. Usulan sebelum transaksi asli adalah mencocokkan ID pegawai dan meja di dalam penguncian, menolak keadaan ambigu dan meminta pemuatan ulang. Klien V1 masih mengirim pembatalan tanpa `desk`. Sepakati penanganan V1 sebelum mengubah perilaku server.

**Akses data** — `doGet` tidak memeriksa token di dalam skrip. Pihak yang dapat memanggil deployment dapat menerima nama, ID pegawai dan objek profil penghuni, termasuk catatan yang masih tersimpan. Periksa siapa yang berhak mengakses deployment sebelum publikasi. Jangan gunakan kredensial atau data pegawai asli sebagai contoh uji.

**Batas `Code.gs.ref`** — Versi pembanding memakai nama sebagai identitas dengan tiga kolom pegawai dan lima kolom reservasi. Respons login dan data penghuni tidak menyertakan ID pegawai. Aksi `layoutLogin` juga belum ada. Versi ini berguna untuk menelusuri format lama, tetapi V2 memerlukan kontrak `Code.gs` yang lebih baru.

## Penutupan dan keputusan selanjutnya

Regresi lokal dengan Node.js 26.13.1 dan `node --test "tests/*.mjs"` lulus 9 dari 9 kelompok untuk **45 ID dan 184 rute**. Tes menggunakan data lokal dan respons tiruan. Untuk mengulang audit atas ekspor lain, periksa urutan header dan nilai terisi, keunikan token dan ID, referensi reservasi, lalu kelompokkan transaksi aktif menurut tanggal dengan ID pegawai dan tanggal dengan ID meja. Bandingkan himpunan ID per lantai dan ruang dengan peta dan daftar awal skrip.

1. Konfirmasi deployment V2 beserta spreadsheet yang terikat dan, bila berbeda, sediakan ekspor terbaru yang disamarkan dengan relasi ID tetap konsisten. Tidak perlu membagikan token atau kata sandi.
2. Tentukan posisi dan sisi kursi untuk tiga meja. Sepakati lingkup perbaikan 48 meja, kompatibilitas denah lama serta penanganan pembatalan dan riwayat ganda.
3. Setelah persetujuan terpisah untuk 5B, gunakan lingkungan uji dan data yang disepakati. Sertakan kasus layar kedaluwarsa dan reservasi ganda. Transaksi asli, perubahan produksi dan publikasi tetap memerlukan izin khusus.

Kembali ke [roadmap](../README.md#tahapan-pengembangan) atau [serah terima](../HANDOFF.md).
