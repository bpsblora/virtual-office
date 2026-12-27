# 5G.3 · Rancangan basis data dan strategi migrasi

**25 Desember 2026 · Keputusan desain.** Pertahankan situs simulasi 5E. Gunakan [rancangan PostgreSQL](fase-5G.3.sql) sebagai acuan peninjauan untuk aplikasi internal jika instansi menyediakan lingkungan yang memenuhi [syarat biaya Rp0 dan tata kelola](fase-5G.1.md). Belum ada penyedia yang dipilih, basis data yang dibuat atau data yang dipindahkan. Hasil pengujian lanjutan tersedia di [fase 5G.4](fase-5G.4.md).

## Pola pemakaian dan dampak biaya

Pegawai biasanya membuka aplikasi untuk reservasi awal. Briefing tim berlangsung beberapa menit hingga sekitar dua jam. Apel pagi dan sore saat WFA hanya terjadi beberapa hari setahun. Ada kunjungan singkat di luar kegiatan terjadwal. Skenario delapan jam pada 5G.1 tetap berguna sebagai pembanding jika banyak tab dibiarkan terbuka.

**Asumsi perhitungan.** Jumlah 37 berasal dari [audit ekspor lama](fase-5A.md#pemeriksaan-database), sedangkan 48 adalah skenario pembanding berdasarkan jumlah meja. Durasi dan frekuensi berikut merupakan contoh yang dapat diubah.

- Bulan contoh terdiri dari 22 hari kerja. Setiap pegawai membuka satu sesi tiga menit per hari masuk kantor. Satu hari WFA menggantikan satu hari reservasi dengan dua sesi apel masing-masing 15 menit.
- Satu tim berisi sepuluh peserta mengikuti empat briefing per bulan. Kolom nol menit mewakili bulan tanpa briefing di tab SIREJA. Jika rapat berlangsung di aplikasi lain dan SIREJA ditutup, hitung hanya waktu tab SIREJA aktif.
- Lima orang membuka aplikasi untuk kegiatan santai masing-masing delapan kali selama sepuluh menit per bulan. Sesi dihitung terpisah tanpa tumpang tindih.
- [Kalkulator](../tools/cost-5G.mjs) menghitung satu pembacaan awal per sesi ditambah satu pembaruan setiap 30 detik penuh saat tab terlihat. Perhitungan memakai ukuran JSON lengkap tanpa kompresi dengan jumlah penghuni contoh tetap sebesar jumlah pegawai, maksimum 48. Asumsi ini juga berlaku saat WFA sehingga volume daftar bisa lebih tinggi dari pemakaian sebenarnya. Tujuh penghuni demo publik tidak dipakai sebagai ukuran kantor asli.

| Pegawai | Hari WFA bulan itu | Tanpa briefing | Briefing 15 menit | Briefing 120 menit |
| ---: | ---: | ---: | ---: | ---: |
| 37 | 0 | 6.538 / 0,105 GB | 7.778 / 0,125 GB | 16.178 / 0,261 GB |
| 37 | 1 | 8.573 / 0,138 GB | 9.813 / 0,158 GB | 18.213 / 0,294 GB |
| 48 | 1 | 10.872 / 0,227 GB | 12.112 / 0,253 GB | 20.512 / 0,428 GB |

Setiap sel menunjukkan jumlah pembacaan daftar dan volume isi respons per bulan. Contoh 37 orang tanpa WFA dengan briefing 15 menit menghasilkan 5.698 pembacaan reservasi awal, 1.240 saat briefing dan 840 pada kunjungan santai. Bulan dengan satu hari WFA dihitung terpisah agar apel tidak dianggap rutin setiap bulan.

**Batas perkiraan.** Estimasi tidak memasukkan login, respons perubahan, aset, permintaan ulang, penyimpanan, cadangan, mikrofon, video atau lalu lintas layanan rapat. Sesi dua jam hanya menambah pembacaan daftar selama tab terlihat. Sesi rapat tidak otomatis memesan meja, memperpanjang sesi pegawai atau menghapus syarat lokasi. Pengecekan biaya komunikasi tetap terpisah pada fase 6. Belum ada jaminan biaya total Rp0.

**Implikasi.** Pertahankan pola baca sederhana dan minimalkan respons sesuai hak akses. Reservasi yang sudah tersimpan tetap berlaku ketika tab ditutup atau sesi berakhir. Untuk kapasitas, perhatikan lonjakan ketika banyak orang memilih meja pada menit yang sama. Angka bulanan kecil tidak menjamin antrean pagi pendek. Perkiraan 37 pesanan per hari × 22 hari × 12 bulan adalah 9.768 baris setahun sebelum memperhitungkan WFA, pembatalan dan pemesanan ulang.

### Mengulang perkiraan secara lokal

Urutan argumen `--pola` adalah jumlah pegawai, menit sesi pemesanan, jumlah peserta satu briefing, jumlah briefing sebulan dan jumlah hari WFA bulan itu. Waktu briefing dihitung untuk tiga pilihan sekaligus. Tanpa `--pola`, perhitungan lama 5G.1 tetap tersedia.

```powershell
node tools/cost-5G.mjs --pola 37 3 10 4 0
node tools/cost-5G.mjs --pola 37 3 10 4 1
node tools/cost-5G.mjs --pola 48 3 10 4 1
node tools/cost-5G.mjs 8 22 30
```

## Struktur inti

[Spesifikasi SQL](fase-5G.3.sql) mendeskripsikan delapan tabel dalam skema privat `sireja`. Gunakan satu basis data otoritatif untuk transaksi. Jika migrasi disetujui, Sheets dapat menerima laporan agregat satu arah. Denah, gambar, posisi furnitur dan pengaturan lokal editor tetap mengikuti alur yang ada.

| Tabel | Identitas dan hubungan | Tujuan |
| --- | --- | --- |
| `pegawai` | `pegawai_id` teks tetap dari sumber, termasuk nol di depan | Nama tampilan dan status aktif. Pegawai baru nonaktif sampai dipetakan dan disetujui. Nama boleh sama. |
| `identitas_sso` | Pasangan penerbit dan subjek unik menunjuk satu pegawai | Pemetaan SSO terverifikasi. Satu identitas per pegawai untuk penyedia yang sama sebagai usulan awal. |
| `hak_akses` | Pasangan pegawai dan peran | Hak pegawai, editor dan pengelola akses diberikan terpisah. Tidak memberi hak publikasi. |
| `profil` | Nol atau satu per pegawai, dengan versi | Avatar dan status profil V1/V2 yang sudah divalidasi. Profil kosong memakai bawaan. Tidak memuat catatan meja. |
| `meja` | ID persis seperti [acuan meja](../tests/fixtures/desk-ids.json) | Lantai, ruang dan status aktif. Nonaktifkan untuk menutup pemesanan tanpa menghapus referensi riwayat. |
| `reservasi` | ID reservasi unik, referensi pegawai dan meja, tanggal WIB, waktu, status dan catatan | Pemesanan baru memiliki ID permintaan. Impor memakai referensi sumber yang unik. Pembatalan mempertahankan baris. |
| `sesi` | Nilai verifikasi sesi yang tidak dapat digunakan sebagai cookie, terkait pegawai | Sesi server, aktivitas terakhir, batas editor, kedaluwarsa dan pencabutan. Tidak ikut impor atau pemulihan sesi. |
| `audit` | ID peristiwa dan korelasi, referensi pelaku atau reservasi bila perlu | Hanya jenis, waktu, hasil dan referensi minimum. Hindari isi permintaan dan rahasia. |

Gunakan [tipe waktu PostgreSQL](https://www.postgresql.org/docs/current/datatype-datetime.html) untuk menyimpan waktu kejadian dan turunkan tanggal kerja dari `Asia/Jakarta`. Arti pesanan berlaku saat ini adalah `status = 'aktif'` **dan** tanggal kerja sama dengan hari ini WIB. Pesanan kemarin yang tidak dibatalkan tetap bagian riwayat dan tidak mengisi denah hari ini.

## Batas antara basis data dan layanan

- **Basis data.** [Kunci asing dan batas nilai](https://www.postgresql.org/docs/current/ddl-constraints.html) menjaga referensi serta status. Dua [indeks unik bersyarat](https://www.postgresql.org/docs/current/indexes-partial.html) menjaga satu reservasi aktif per tanggal dan pegawai serta satu per tanggal dan meja. Baris batal tidak memblokir reservasi pengganti. ID permintaan dan referensi impor mencegah penulisan ulang yang sama.
- **Layanan internal.** Ikuti [rancangan 5G.2](fase-5G.2.md). Sesi dan peran divalidasi di server. Pengguna tidak memasok identitas pemilik, waktu reservasi, status aktif atau penanda impor. Batasi hak akun aplikasi sesuai operasi. Pisahkan pemilik skema, petugas impor, layanan dan pelaporan. Jangan berikan browser akses SQL. Pencabutan hak `PUBLIC` di rancangan belum mencakup pemberian dan pengujian hak per akun. Tinjau [hak akses PostgreSQL](https://www.postgresql.org/docs/current/ddl-priv.html) sebelum implementasi.
- **Aturan profil.** Gunakan [normalisasi](../js/profile/model.js) dan [pengemasan](../js/profile/avatar-config.js) V1/V2 sebagai acuan. Validasi daftar properti, tipe dan rentang sebelum normalisasi. Ukur ulang representasi JSON padat sesuai batas 400 unit UTF-16 JavaScript, termasuk catatan saat respons lama perlu dibentuk. Nilai `jsonb` yang ditampilkan sebagai teks PostgreSQL tidak identik dengan hasil `JSON.stringify`. Periksa batas 48 unit UTF-16 catatan di layanan juga, termasuk emoji. Tolak perubahan terlalu panjang dengan pesan jelas tanpa memotong data diam-diam.
- **Data minimum.** Tamu hanya melihat halaman masuk atau ketersediaan anonim bila disetujui. Nama, status dan catatan mengikuti peran 5G.2. Bersihkan catatan saat batal dan setelah masa berlakunya. Saring berdasarkan hari dan hak pada setiap pembacaan walau pembersihan berkala belum berjalan. Jangan simpan koordinat mentah, token lama, kode login atau isi catatan di log maupun laporan. Tetapkan retensi dan akses arsip bersama TI.

## Transaksi yang diusulkan

1. **Pesan.** Verifikasi sesi serta hak pegawai. Periksa koordinat hanya saat memesan. Gunakan waktu server mulai 07.00 sampai sebelum 13.00 WIB dan radius inklusif 75 m seperti [5C](fase-5C.md). Dalam transaksi singkat, periksa kembali pegawai, meja aktif dan waktu. Gunakan [kunci baris](https://www.postgresql.org/docs/current/explicit-locking.html) dalam urutan konsisten, pegawai lalu meja lalu reservasi jika diperlukan. Tulis reservasi dan audit keberhasilan dalam satu transaksi. Jangan menahan kunci saat menunggu GPS atau layanan luar.
2. **Klik ganda atau jaringan putus.** Untuk perintah yang sama, pertahankan ID permintaan yang sama selama percobaan ulang. Periksa pemilik dan kesamaan meja. Jika sudah tersimpan, kembalikan hasil aktual termasuk apabila sudah dibatalkan. ID yang sama untuk pilihan berbeda ditolak. Setelah konflik unik, batalkan transaksi gagal dan baca status terbaru sebelum memberi jawaban. Permintaan berbeda untuk meja yang diambil orang lain harus ditolak. Jangan mengandalkan urutan kedatangan di browser.
3. **Batal.** Cocokkan ID reservasi yang dikonfirmasi, pegawai dari sesi, meja dan tanggal WIB, serta status aktif. Perbarui satu baris, isi waktu batal, hapus catatan dan catat audit secara atomik. Jika tidak cocok, muat ulang tanpa mengubah baris lain. Pesan ulang memperoleh ID reservasi baru sekalipun meja sama. Permintaan pembatalan dari layar lama tidak boleh membatalkan pengganti.
4. **Profil dan catatan.** Tolak penyimpanan versi profil yang sudah kedaluwarsa. Jika menyertakan catatan, cocokkan reservasi aktif yang sama dan perbarui keduanya dalam satu transaksi. Bila gagal, profil dan catatan lama tetap konsisten. Catat penolakan terpisah dari transaksi yang dibatalkan tanpa menyalin isi masukan.
5. **Sesi.** Verifikasi batas delapan jam, batas tidak aktif dan hak editor seperti usulan 5G.2 di layanan. Menyegarkan daftar atau membiarkan tab mendengarkan briefing tidak otomatis memperpanjang sesi. Jika sesi habis, minta autentikasi ulang sebelum tindakan terlindungi. Jangan menghapus reservasi saat keluar.

## Pemetaan dari Sheets

Gunakan [audit 5A](fase-5A.md) dan [penyelarasan 5A.1](fase-5A.1.md) sebagai rujukan struktur. Identitas deployment, spreadsheet aktif dan ekspor akhir harus diverifikasi kembali oleh pihak berwenang. Jangan menggunakan workbook Leaflet dua sheet atau menjalankan `setup()`.

| Sumber | Perlakuan yang direncanakan |
| --- | --- |
| `pegawai.pegawai_id` dan `nama` | Pertahankan ID teks. Tahan ID hilang, ganda, terpotong atau berubah akibat format angka untuk pemeriksaan. Jangan menggabungkan dua pegawai berdasarkan nama. Pemetaan SSO dan peran berasal dari daftar yang diotorisasi. |
| `pegawai.avatar` | Validasi JSON V1/V2 dan bandingkan penampilan sebelum serta sesudah normalisasi. Pisahkan catatan hanya jika reservasi hari itu, meja dan pemilik dapat dibuktikan unik. Catatan lama atau ambigu tidak masuk profil. Profil rusak ditandai dan menunggu keputusan. |
| `pegawai.token`, `pegawai_token_lama`, `Sheet1` | Keluarkan dari himpunan impor. Jangan menyalin rahasia atau menggunakan token sebagai ID. Tinjau pencabutan jalur lama dengan TI. |
| `meja.id, lantai, ruang, aktif` | Cocokkan semua 48 ID, lantai 1 sebanyak 17 dan lantai 2 sebanyak 31. Periksa `ipds-6`, `teknis-2` dan `teknis-7`. Tahan bila sumber hanya 45 meja. Jangan mengaktifkan meja yang sengaja dinonaktifkan atau mengubah denah pribadi. |
| `reservasi.tanggal, jam, meja, nama, status, pegawai_id` | Gabungkan tanggal dan jam sumber di WIB setelah memastikan tipe sel, sistem tanggal workbook dan zona waktu. Gunakan ID pegawai sebagai kunci. Nama untuk pemeriksaan saja. Terima hanya status yang dikenali. Jika waktu pembatalan historis tidak ada, biarkan kosong khusus baris impor yang batal. |
| Lima reservasi uji lama | Pertahankan sumber secara terbatas. Pisahkan dari transaksi operasional berdasarkan identitas ekspor dan lima baris yang telah dikonfirmasi pemilik. Jangan menghapus baris, mengambil pemenang otomatis atau menyaring semua transaksi dari pegawai itu. |

## Kompatibilitas antarmuka

[Office](../js/network/office.js) saat ini membaca `tgl` dan `desks`, menganggap ID meja yang ada sebagai terisi, dan menentukan meja sendiri lewat kecocokan `id` dengan `user.id`. [Adaptor](../js/network/repository.js) masih memakai kontrak Apps Script. Penggunaan format ringkas dalam kalkulator hanya ilustrasi.

Usulkan adaptor internal terpisah setelah persetujuan. Pertahankan ID meja dan bentuk data yang dibutuhkan tampilan. Gunakan referensi tampilan sementara yang konsisten dalam sesi untuk pemilik sendiri dan penghuni lain agar ID pegawai tidak diekspos. Alternatifnya, setelah penyesuaian klien, kirim kepemilikan secara eksplisit. Daftar ringkas dan meja nonaktif memerlukan pemetaan status yang jelas agar antarmuka tidak menampilkan meja yang ditutup sebagai kosong.

Kontrak lama belum memiliki ID permintaan dan ID reservasi yang mengikat pembatalan ke satu pesanan. Klien V1 bahkan bisa membatalkan tanpa ID meja. Sebelum peralihan, sepakati versi kontrak, pemetaan identitas, penanganan konflik dan penghentian jalur tulis lama. Jangan membiarkan V1 menulis paralel. Fase ini tidak mengubah parameter, skema Sheets, adaptor ataupun antarmuka yang berjalan.

## Strategi migrasi dan pemulihan

**Urutan berikut merupakan rencana.** Tahap 5G.4 membatasi latihan pada lingkungan terisolasi dengan data sintetis. Tahap 5G.5 menentukan kesiapan. Setiap operasi nyata masih memerlukan izin khusus.

1. **Persiapan.** Konfirmasi lingkungan, biaya Rp0, persetujuan data dan SSO, pemilik operasi, jadwal di luar jam reservasi, batas gangguan serta kehilangan data yang disetujui. Inventarisasi semua penulis termasuk V1, V2 dan edit manual. Siapkan cadangan privat yang dapat dipulihkan dan catat versi aplikasi serta konfigurasi. Git frontend tidak mencadangkan data kantor.
2. **Bekukan sumber.** Hentikan semua penulisan yang terkait selama peralihan. Buat satu ekspor final terlindungi dan catat identitas ekspor, waktu WIB, versi kolom, jumlah baris dan pemeriksaan integritas. Batasi akses pemroses. Ekstrak hanya kolom yang diizinkan ke area kerja privat. Jangan menaruh salinan ekspor di Git, folder situs atau laporan.
3. **Validasi dan impor terkontrol.** Urutan acuan adalah pegawai, meja, profil, reservasi, lalu catatan yang memenuhi syarat. Gunakan referensi stabil per ekspor, sheet dan nomor baris beku. Percobaan ulang batch yang sama tidak boleh menggandakan data. Untuk ekspor berbeda, gunakan target baru yang kosong, jangan menambahkan seluruh riwayat ke target sebelumnya. Catat nomor baris dan alasan penolakan tanpa kredensial. Tahan semua anggota kelompok konflik hingga ada keputusan. Tidak ada aktivasi akun otomatis.
4. **Rekonsiliasi.** Untuk setiap sumber, pastikan baris tidak kosong sama dengan jumlah diterima, dikecualikan dan ditahan tanpa hitung ganda. Periksa kesetaraan ID, tanggal, status, jumlah aktif per hari, riwayat batal, profil, catatan sah dan referensi. Pisahkan hasil profil dari hasil identitas. Tidak boleh ada konflik operasional, referensi yatim atau selisih tanpa penjelasan. Jangan membuka layanan bila ada hasil yang belum disetujui.
5. **Peralihan.** Mulai dengan pemeriksaan baca terbatas. Aktifkan tepat satu penulis sesudah validasi dan izin. Mulai semua sesi dari login baru. Pantau penolakan, kesalahan kepemilikan, antrean pagi, konsumsi kuota dan audit. Ekspor laporan terpisah tidak dapat mengubah reservasi.
6. **Jika terjadi masalah.** Hentikan penulisan jika ditemukan kebocoran data, transaksi ganda, kehilangan catatan sah, kegagalan otorisasi atau selisih rekonsiliasi. Sebelum ada penulisan baru, kembali ke versi sebelumnya hanya jika aman dan diizinkan. Sesudah ada penulisan baru, bekukan kedua sisi dan simpan perubahan sejak peralihan, termasuk pembatalan, profil dan pencabutan akses. Rekonsiliasi perubahan pada salinan pemulihan dan periksa kembali sebelum memilih satu penulis. Jangan menimpa data baru dengan cadangan lama atau menghidupkan token lama. Jika jalur lama tidak aman, pertahankan mode pemeliharaan dan prosedur manual yang disetujui.

## Batas verifikasi 5G.3

Sintaks [SQL](fase-5G.3.sql) diurai menggunakan `pglast` 8.9 tanpa koneksi database. Pemeriksaan statis mencakup delapan tabel, daftar kolom dan dua indeks unik bersyarat. Parser tidak memeriksa seluruh perilaku mesin PostgreSQL. Empat skenario kalkulator dan lima kombinasi argumen tidak valid diperiksa, serta keluaran lama pada interval 30 dan 120 detik dibandingkan dengan versi 5G.1.

Regresi kode yang berjalan lulus untuk sembilan kelompok tes, termasuk 48 ID meja dan 196 rute, beserta 18 pengujian integrasi dan dua alur Chrome dengan layanan tiruan. Untuk mengulang, ikuti [perintah pengujian 5C](fase-5C.md#mengulang-pengujian). Hasil tersebut tidak membuktikan perilaku skema baru.

Pada 5G.4, setelah persetujuan, uji di lingkungan sintetis termasuk konflik serentak, pembatalan setelah pemesanan ulang pada meja yang sama, pergantian tanggal WIB, profil V1/V2, data uji ganda, pengulangan batch, putus koneksi, pemulihan setelah ada transaksi baru dan penolakan akses tidak sah. Tidak ada SQL yang dijalankan terhadap basis data pada 5G.3.
