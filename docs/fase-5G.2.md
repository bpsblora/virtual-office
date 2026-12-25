# 5G.2 · Rancangan autentikasi dan keamanan data

**Hasil 25 Desember 2026** — Rancangan selesai. Implementasi belum dimulai. Pertahankan demo publik yang terpisah dari data pegawai. Untuk aplikasi internal, utamakan identitas organisasi dan sesi yang dikelola server sesuai [evaluasi biaya dan kebijakan 5G.1](fase-5G.1.md). Ketersediaan akses SSO bagi SIREJA belum dikonfirmasi.

## Kondisi yang diperiksa

| Komponen | Kondisi saat ini | Risiko yang harus ditangani |
| --- | --- | --- |
| [Simulasi publik](fase-5F.md) | Tidak memuat alamat layanan Google dan hanya memakai akun contoh. | Pertahankan pemisahan. Jangan menerima token, akun dinas, catatan sensitif atau koordinat asli dalam demo. |
| [Klien pegawai](../js/network/office.js) dan [sesi](../js/network/session.js) | Mode server menyimpan token pegawai dan waktu kedaluwarsa di `sessionStorage`. Salinan backend 5C membandingkan token dengan nilai yang dapat dibaca di sheet pegawai. | Kedaluwarsa delapan jam di klien tidak mencabut token pegawai. Hindari penggunaan token tetap sebagai sesi. |
| [Akses editor](../js/admin/editor.js) | Login admin memakai kredensial tersendiri dan menyimpan waktu berakhir lokal. Denah editor tetap lokal. | Waktu yang disimpan browser tidak memberikan wewenang untuk tindakan server atau publikasi. |
| [Daftar meja](fase-5B.1.md) | Dalam uji baca sintetis 5C, tamu menerima nama, ID, dan profil berisi status. Catatan hanya kembali untuk pegawai yang masuk. | Kurangi data pada sumber respons. Menyembunyikan elemen di antarmuka tidak menghapus data yang sudah dikirim. |

Pemeriksaan memakai salinan tepercaya `../backend/fase-5C/Code.gs`, dua akun tiruan, satu reservasi aktif di memori dan [layanan lokal](../tools/local-gas.mjs). Kedua pembacaan tidak mengubah isi tabel tiruan. Versi dan izin deployment Google yang sebenarnya belum diverifikasi. Alamat di [konfigurasi sumber](../js/network/config.js) dapat dilihat dari repositori publik. Kerahasiaan URL tidak boleh menjadi syarat keamanan.

## Alur yang diusulkan

1. **Pisahkan lingkungan.** GitHub Pages tetap untuk simulasi. Aplikasi internal dan API menggunakan satu origin HTTPS yang dikendalikan instansi. Pisahkan juga cookie, data, log, cadangan, kredensial dan lingkungan uji. Jangan meneruskan sesi kantor ke halaman demo.
2. **Pilih identitas resmi.** Tanyakan kepada TI apakah SIREJA dapat memiliki aplikasi SSO terdaftar tanpa biaya tambahan. Jika OpenID Connect tersedia, gunakan pustaka yang dipelihara untuk Authorization Code dengan PKCE S256. Batasi alamat pengembalian secara tepat. Periksa `state` serta `nonce`, lalu validasi tanda tangan, penerbit, audiens dan masa berlaku token di server. Rujuk [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html) dan [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html).
3. **Ikat identitas ke pegawai aktif.** Pasangan `iss` dan `sub` harus sesuai dengan tepat satu `pegawai_id` yang terdaftar, aktif dan berhak memakai SIREJA. Nama atau akhiran alamat surel saja tidak cukup. Tolak pemetaan hilang, ganda dan nonaktif. Perubahan pegawai serta pemberian hak admin memerlukan petugas berwenang dan catatan audit.
4. **Terbitkan sesi lokal di server.** Setelah login, buat ID sesi acak melalui pustaka sesi standar. Simpan status sesi di server dan kirim hanya cookie sesi `__Host-sireja` dengan `Secure`, `HttpOnly`, `Path=/`, tanpa `Domain` serta `SameSite=Lax` untuk alur pengembalian melalui navigasi GET. Sesuaikan alur jika penyedia mengharuskan cara lain. Token identitas dan rahasia penyedia tetap di server. Jangan simpan kredensial di URL, log, Sheets, berkas JavaScript, `localStorage` atau `sessionStorage`.
5. **Periksa setiap tindakan.** Server memeriksa sesi, status pegawai, peran, tindakan dan kepemilikan objek saat permintaan diterima. Gunakan identitas dari sesi. Tolak akses yang tidak dikenali. Untuk perubahan data, periksa origin dan token anti-CSRF yang terikat pada sesi. GET hanya membaca. Batasi percobaan login dan frekuensi tindakan. Gunakan pesan penolakan umum. Rujuk [otorisasi OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) dan [pencegahan CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
6. **Akhiri dan cabut sesi.** Pertahankan usulan maksimum delapan jam sejak login. Tambahkan usulan batas tidak aktif 30 menit untuk pegawai dan 15 menit untuk akses editor. Keduanya perlu disepakati dengan TI. Hitung di server, abaikan penyegaran otomatis dan jangan memperpanjang batas mutlak saat muat ulang. Ganti ID sesi setelah login atau perubahan hak. Keluar editor hanya mencabut hak editor. Keluar penuh mencabut seluruh hak sesi itu dan menghapus cookie. Penonaktifan akun mencabut seluruh sesi perangkatnya. Bersihkan profil dan catatan dari tampilan, abaikan respons lama dan hentikan pemesanan tertunda yang belum dikirim. Lihat [pengelolaan sesi OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

Jika organisasi hanya menyediakan SAML, minta opsi integrasi resmi yang sudah tersedia melalui instansi. Jika belum ada penyedia yang memenuhi kebijakan dan target Rp0, pertahankan simulasi dan uji identitas tiruan. Jangan membuka pendaftaran umum atau mengaktifkan kembali token lama secara otomatis sebagai jalur cadangan.

## Hak akses yang diusulkan

| Pelaku | Boleh | Ditolak secara bawaan |
| --- | --- | --- |
| Pengunjung simulasi | Menggunakan seluruh fitur demo dengan data contoh. | Semua data dan layanan pegawai asli. |
| Tamu aplikasi internal | Halaman masuk. Jika disetujui instansi, tanggal, ID meja dan status ketersediaan saja. | Identitas, profil, status pribadi, catatan, riwayat, lokasi dan semua perubahan. |
| Pegawai aktif | Melihat tampilan yang diperlukan untuk kantor. Membaca catatan meja aktif hari ini sesuai aturan 5B.1. Mengubah profil, reservasi dan catatan miliknya sendiri. | Mengubah data orang lain, membaca token, ID internal pegawai lain, koordinat atau riwayat orang lain. |
| Editor denah | Dengan peran khusus dan autentikasi ulang, mengelola draf denah sesuai ruang lingkup. Utamakan MFA yang disediakan instansi. | Publikasi otomatis, pengelolaan akun dan perubahan reservasi orang lain. |
| Pengelola akses | Menyetujui pemetaan identitas, menonaktifkan akses dan mencabut sesi sesuai mandat. | Melihat kredensial asli, isi catatan dan mengubah reservasi melalui peran ini. |

Peran editor atau pengelola tidak dengan sendirinya memberikan hak pegawai. Hak publikasi tetap terpisah. Untuk tampilan antarpengguna, gunakan identitas tampilan yang disetujui dan referensi internal yang tidak mengungkap nomor pegawai. Catatan meja dapat dibaca rekan yang masuk, sehingga antarmuka perlu menjelaskan siapa pembacanya.

## Aturan data dan kegagalan

- **Reservasi.** Gunakan tanggal dan jam server WIB. Pertahankan [uji lokasi dan waktu](fase-5C.md) untuk pemesanan mulai 07.00 hingga sebelum 13.00 dalam radius inklusif 75 meter. Data GPS perangkat merupakan sinyal tambahan. Proses sesuai tujuan lalu buang koordinat mentah. Jangan meminta lokasi saat melihat denah. Cegah dua reservasi aktif pada meja atau pegawai yang sama per tanggal, termasuk saat ada permintaan bersamaan. Konfirmasi ulang pemilik dan meja saat membatalkan. Bila hasil simpan tidak pasti, baca ulang status sebelum mencoba lagi.
- **Profil dan catatan.** Pertahankan kompatibilitas V1/V2 serta batas JSON 400 karakter. Validasi jenis, panjang, nilai dan daftar kolom yang boleh dikirim. Profil tidak boleh menentukan hak akses. Tautkan catatan maksimal 48 karakter ke reservasi aktif yang sah. Sembunyikan saat kedaluwarsa dan hapus saat dibatalkan atau diganti. Hindari catatan lama muncul setelah reservasi baru.
- **Cache dan audit.** Gunakan `Cache-Control: no-store` untuk respons pribadi. Pisahkan hasil anonim dari hasil terautentikasi. Catat waktu, jenis peristiwa, referensi pelaku terbatas, hasil dan ID permintaan. Hindari token, cookie, kata sandi, kode login, lokasi, isi catatan dan isi profil di log. Tetapkan akses, retensi dan penghapusan log serta cadangan bersama TI. Rujuk [panduan pencatatan OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- **Gangguan dan pemulihan.** Jika status sesi atau izin tidak dapat divalidasi, tolak tindakan terlindungi. Jangan mengubah tampilan data lama menjadi konfirmasi berhasil. Jika ada dugaan kebocoran, batasi akses, cabut sesi yang terdampak, rotasi rahasia melalui pengelola, simpan bukti minimum dan ikuti prosedur insiden instansi. Jangan memulihkan sesi lama dari cadangan.
- **Jalur lama.** Inventarisasi deployment V1/V2, skrip terikat, izin berbagi spreadsheet, integrasi lain dan salinan cadangan sebelum mengaktifkan layanan baru. Pastikan jalur lama tidak memberi akses langsung ke data yang sama di luar pemeriksaan baru. Penonaktifan atau perubahan produksi hanya dengan izin khusus.

## Kriteria penerimaan untuk implementasi mendatang

Kasus berikut adalah spesifikasi pengujian dengan identitas dan layanan tiruan. Belum ada integrasi SSO atau sesi server untuk diuji pada 5G.2.

| Skenario | Hasil yang diperlukan |
| --- | --- |
| Pegawai terdaftar dan aktif masuk, dua nama sama | Setiap identitas terhubung ke satu akun yang tepat. Hak admin tidak diwariskan. |
| Identitas tidak dikenal, akun nonaktif, token tidak valid atau pemetaan ganda | Tidak ada sesi baru dan penolakan tidak mengungkap detail akun. |
| Sesi kedaluwarsa, keluar, ganti peran atau pegawai dinonaktifkan saat tab lain terbuka | Permintaan terlindungi berikutnya ditolak sesuai hak terbaru. Respons lama tidak memulihkan data. |
| Tab menyegarkan daftar otomatis dan tidak ada interaksi | Batas tidak aktif serta batas delapan jam tetap berlaku di server. |
| Permintaan perubahan tanpa bukti anti-CSRF atau tanpa otorisasi pemilik | Tidak ada perubahan reservasi, profil, denah atau akses. |
| Tamu dan pegawai membaca meja yang sama secara bergantian | Data privat tidak muncul pada respons tamu atau cache bersama. |
| Dua pegawai memilih meja terakhir, atau satu pegawai memilih dua meja | Hanya satu reservasi aktif yang sah. Pembatalan lama tidak menghapus reservasi pengganti. |
| Login editor, keluar editor, lalu keluar penuh | Hak editor terpisah. Keluar penuh mencabut sesi. Publikasi tetap memerlukan izin. |
| Simulasi berjalan saat layanan identitas atau basis data tidak tersedia | Demo tetap terisolasi. Aplikasi internal tidak memberikan akses atau konfirmasi palsu. |

## Batas pekerjaan dan pemeriksaan lokal

Hasil regresi 25 Desember 2026 mencakup sembilan kelompok tes proyek, 48 ID meja, 196 rute, 18 uji integrasi tiruan dan dua alur Chrome lokal. Semuanya lulus. Ulangi regresi dengan `node --test "tests/*.mjs"` dan [perintah uji tiruan 5C](fase-5C.md#mengulang-pengujian). Hasilnya menilai perilaku yang sudah ada. Rancangan ini belum mengubah kode autentikasi, denah, API, Google Sheets, hak akses, infrastruktur atau situs. Sebelum implementasi, minta keputusan TI tentang penyedia identitas, bukti persetujuan penempatan data, masa sesi, pembaca catatan dan retensi. Jangan meminta token, kata sandi atau data pegawai asli untuk kajian.

Lihat [rancangan basis data dan strategi migrasi 5G.3](fase-5G.3.md) untuk penerapan prinsip akses ini dalam rancangan berikutnya.
