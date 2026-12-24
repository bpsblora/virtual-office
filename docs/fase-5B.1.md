# Fase 5B.1 · Privasi catatan meja

Perbaikan [temuan 5B](fase-5B.md) diuji pada salinan privat `../backend/fase-5B.1/Code.gs` dan aplikasi lokal. Sumber 5A.1, spreadsheet dan deployment Google tetap utuh. Salinan privat harus dibawa terpisah ketika pindah PC.

## Siapa yang dapat membaca catatan

- **Tamu** menerima data penghuni tanpa `note`. GET memakai kunci cache baru dengan masa 30 detik. Nama, ID, tampilan dan status masih tersedia bagi pihak yang dapat mengakses GET. Jangan memasukkan informasi sensitif ke status.
- **Pegawai yang masuk** dapat membaca catatan aktif pegawai lain. Login mengembalikan `deskNotes: true`. Klien kemudian meminta data melalui POST `desks` dengan token dalam isi permintaan. Server memeriksa token pada setiap permintaan. Respons khusus pegawai tidak masuk cache publik.
- **Pemilik reservasi** dapat menyimpan catatan hingga 48 karakter untuk meja aktifnya hari ini menurut WIB. Server menolak catatan jika meja, tanggal atau pemilik tidak sesuai, termasuk jika ada reservasi ganda. Profil tetap dibatasi 400 karakter JSON. Pembatalan dan pemesanan baru membersihkan catatan tersimpan agar tidak muncul kembali saat meja dipesan ulang.

Klien menghapus catatan dari tampilan dan data penghuni saat keluar atau ketika server menolak akses. Respons terlambat tidak memulihkan catatan setelah keluar. Pada backend lama tanpa tanda dukungan, V2 menonaktifkan penulisan dan tampilan catatan. Perubahan pada frontend saja tidak dapat menghapus catatan dari respons GET server lama.

## Verifikasi lokal

Jalankan `node tools/test-5B.mjs` dari akar V2 dengan salinan backend di atas. Sembilan kelompok integrasi lulus, termasuk pemeriksaan respons GET setelah pembacaan khusus pegawai, token tidak sah, status akun, perubahan meja dan pemesanan ulang. Sembilan kelompok regresi `node --test "tests/*.mjs"` juga lulus.

Uji Chrome `node tools/review-5B.mjs` menggunakan [lingkungan terisolasi 5B](fase-5B.md#menjalankan-ulang). Tamu tidak melihat catatan IPDS-6. Pegawai kedua yang masuk dapat membacanya dan keluar akun membersihkan teks pada kartu meja dan editor profil.

Semua tes memakai data buatan. Sebelum memakai data asli, periksa versi backend dan akses deployment yang masih melayani pengguna, termasuk URL lama yang mungkin memakai spreadsheet yang sama. Perubahan produksi memerlukan izin pemilik.
