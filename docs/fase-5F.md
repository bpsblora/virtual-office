# Fase 5F · Evaluasi simulasi setelah publikasi

**Keputusan 25 Desember 2026** — Pertahankan [simulasi publik](https://bpsblora.github.io/virtual-office/) versi [`28f68d0`](https://github.com/bpsblora/virtual-office/commit/28f68d0e1e16f8e2a4b96887e17ae01f3b58fa66). Pengujian tidak menemukan masalah yang memerlukan perbaikan situs atau [pemulihan](fase-5E.md#cadangan-dan-pemulihan). Keputusan ini berlaku untuk simulasi. Penggunaan data pegawai asli masih memerlukan peninjauan akses dan izin terpisah.

Sebelum evaluasi, lima commit pengembangan sampai 5E telah dicadangkan ke [`sireja-v2` pada `e8f8c08`](https://github.com/bpsblora/virtual-office/commit/e8f8c088dba4ffae2f2aa848b91cd86283cfb041). Pemeriksaan kedua cabang di GitHub mengonfirmasi `gh-pages` tetap di `28f68d0`. Hasil 5F disimpan di `develop` lokal. Fase 6 belum dimulai.

## Hasil pengujian

[Uji daring](../tools/review-5F.mjs) dijalankan di Chrome 159.0.8154.113 dengan profil sementara. Pengujian hanya mengizinkan GET berkas simulasi pada jalur proyek, tanpa pengalihan. Isi setiap respons dicocokkan dengan objek Git rilis sebelum digunakan. Pengujian memeriksa konfigurasi simulasi tanpa endpoint asli.

| Pemeriksaan | Hasil |
| --- | --- |
| Berkas terbit | 148 dari 148 cocok. Sebanyak 135 diakses selama alur browser dan 13 sisanya diperiksa terpisah. Berkas ke-149 di Git, `.nojekyll`, adalah penanda publikasi. |
| Desktop 1366×768 | URL utama menampilkan 14 dari 17 meja tersedia. Login demo dan reservasi IPDS-6 mengubah angka menjadi 13. Status profil yang disimpan tetap ada setelah muat ulang dan masuk kembali. Reservasi simulasi direset, catatan meja tidak ikut tersimpan. |
| Editor dan galeri | Validasi jalur editor berhasil. Halaman aset dan karakter dimuat. Pemilihan karakter melalui URL tetap dalam simulasi. |
| Emulasi HP | URL `?server` tetap membuka simulasi tanpa isian token. Reservasi TEKNIS-7 dari lantai 1, pergantian orientasi 384×714 ke 714×384 dan kembali, serta pembatalan berhasil. Jumlah meja tersedia lantai 2 kembali dari 26 menjadi 27. |
| Regresi lokal | Sembilan kelompok tes mencakup 48 ID dan 196 rute. Seluruh 18 uji integrasi 5B–5C, kedua alur Chrome dengan server tiruan, 91 kombinasi tampilan dan uji sentuh lulus. |

Uji daring memakai peramban yang memeriksa dan meneruskan respons HTTPS asli. Hasilnya tidak mengukur latensi pemakai, beban bersamaan atau cache browser biasa. HP fisik diuji pada [5D.3](fase-5D.md) dengan salinan terpisah. Fase 5F tidak melibatkan HP fisik, GPS asli, deployment Apps Script, akun pegawai atau transaksi Google Sheets.

## Mengulang evaluasi

Gunakan [Chrome dan playwright-core](fase-5B.md#menjalankan-ulang). Jalankan dari akar V2 dengan objek commit publikasi 5E tersedia di Git lokal.

```powershell
git ls-remote origin refs/heads/sireja-v2 refs/heads/gh-pages
git cat-file -t 28f68d0e1e16f8e2a4b96887e17ae01f3b58fa66
node tools/review-5F.mjs
node --test "tests/*.mjs"
node tools/responsive.mjs
node tools/touch.mjs
```

Jika objek commit belum ada, ambil cabang situs dengan `git fetch --no-tags origin gh-pages`. Uji daring sengaja terikat ke versi 5E. Bila versi situs berubah, tinjau ulang daftar berkas dan konfigurasi simulasi sebelum memperbarui acuan. Ikuti [pengujian lokal 5C](fase-5C.md#mengulang-pengujian) untuk integrasi tiruan.

## Penilaian penyimpanan data

Dasar penilaian adalah salinan privat `../backend/fase-5C/Code.gs` dan kode sumber V2. Kode serta pengaturan akses deployment aktif belum diverifikasi. Situs Pages hanya menjalankan [simulasi](../js/network/repository.js). Reservasi demo ada di memori halaman dan profil demo ada di browser. Menyimpan profil di satu perangkat tidak menyinkronkannya ke perangkat lain.

**Reservasi.** Sheets masih layak dipertimbangkan untuk uji internal berskala kecil. Salinan 5C memeriksa reservasi aktif berdasarkan pegawai dan meja dalam [kunci skrip](https://developers.google.com/apps-script/reference/lock/lock-service). Kunci melindungi operasi yang memakai skrip tersebut. Perubahan langsung di spreadsheet atau penulis lain perlu dibatasi. Kinerja juga bergantung pada panjang riwayat dan jumlah pengguna serentak. Pembacaan data terautentikasi memeriksa daftar pegawai dan riwayat reservasi di dalam kunci. Muat ulang berkala setiap 30 detik berarti 48 tab aktif yang terus terbuka menghasilkan sekitar 96 permintaan berkala per menit, di luar tindakan pengguna. Ini perkiraan, belum diuji terhadap layanan Google. Periksa [kuota Apps Script](https://developers.google.com/apps-script/guides/services/quotas) sebelum penggunaan nyata.

**Profil.** Konfigurasi avatar JSON hingga 400 karakter masih masuk akal untuk Sheets dengan akses terbatas. Pisahkan preferensi jangka panjang dari catatan yang terkait dengan reservasi hari itu. Pada salinan 5C, catatan disaring dari respons tamu, tetapi nama, ID dan profil penghuni tetap dapat dikirim kepada pemanggil `doGet` jika akses deployment mengizinkan. Untuk tamu cukup kirim ID meja dan status ketersediaan. Batasi detail pegawai sesuai kewenangan dan validasi kolom profil yang diterima server. Lihat [pedoman OWASP untuk data respons API](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/).

**Identitas dan sesi.** Ini prioritas sebelum pemakaian nyata. Salinan 5C mencocokkan token yang dapat dibaca dari kolom pegawai. Dalam mode server, [aplikasi](../js/network/office.js) menyimpan token di `sessionStorage` dengan [batas delapan jam](../js/network/session.js). Kedaluwarsa di browser tidak membatalkan token pegawai di server. Hindari kredensial permanen yang dapat dibaca dari tabel atau penyimpanan JavaScript. Jika instansi menyediakan SSO, petakan identitas yang diverifikasi backend ke `pegawai_id` yang berhak. Untuk Google Workspace, gunakan [verifikasi identitas di server](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) dan kaitkan `sub` ke daftar pegawai aktif. Gunakan sesi yang bisa dicabut dan kedaluwarsa di server. Pertimbangkan cookie `HttpOnly` dan `Secure` melalui backend yang sesuai dengan arsitektur situs. Lihat [panduan sesi OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

**Keputusan jangka panjang.** Pertimbangkan basis data transaksional seperti PostgreSQL bila dibutuhkan jaminan konsistensi saat banyak pengguna memesan bersamaan. Dua [indeks unik parsial](https://www.postgresql.org/docs/current/indexes-partial.html) untuk reservasi aktif dapat menjaga satu meja per pegawai per tanggal dan satu pegawai per meja per tanggal, sambil mempertahankan riwayat pembatalan. Sheets masih dapat digunakan untuk laporan. Keputusan migrasi memerlukan persetujuan tersendiri. Tidak ada migrasi ataupun perubahan server pada fase ini.
