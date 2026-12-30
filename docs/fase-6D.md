# Fase 6D · Sinkronisasi gerak avatar

30 Desember 2026 (WIB) · Selesai di `develop` lokal. [Cadangan GitHub](https://github.com/bpsblora/virtual-office/commit/51fbf41c889acd52f703fb4169575849d641b165) sampai 6C. Situs publik tetap di 5E.

Demo A dan Demo B dapat melihat gerak satu sama lain di lantai yang sama. Label hijau menandai avatar sendiri dan label biru menandai rekan. Avatar rekan memakai gambar contoh standar. Profil dan pakaian yang disimpan masing-masing pengguna tetap di browser mereka.

## Uji dua jendela

Gunakan sumber `develop` di akar V2 dengan Node.js 22.19 atau lebih baru, npm dan Python 3. Jika baru pindah PC, ikuti [petunjuk pemasangan Worker](fase-6B.md#uji-dua-jendela). Buka dua terminal PowerShell.

```powershell
# Terminal pertama
npm.cmd --prefix realtime run dev
```

```powershell
# Terminal kedua
python -m http.server 3000 --bind 127.0.0.1
```

1. Buka [Demo A](http://127.0.0.1:3000/?demo&sync=a) dan [Demo B](http://127.0.0.1:3000/?demo&sync=b) pada dua jendela berdampingan di PC yang sama. Gunakan alamat persis seperti tautan dan denah yang sama. Masuk sebagai akun contoh. Kedua jendela harus terlihat dan menampilkan **2 hadir**. Titik awal B bergeser 96 piksel ke kanan jika jalurnya bebas.
2. Gerakkan A dengan tombol arah atau WASD. Tahan Shift untuk berjalan pelan. Di B, perhatikan gerak dan arah hadap A. Coba bergantian dan ketuk tujuan di denah untuk menguji rute otomatis.
3. Pilih lantai 2 dari B. Avatar rekan menghilang dari denah di kedua jendela. Tekan **2 hadir** untuk melihat lantai rekan. Pindahkan A ke lantai 2 agar keduanya terlihat lagi.
4. Kembali ke lantai 1 dan pesan IPDS-6 dari A. B dapat melihat A menuju kursi lalu duduk. Gerakkan A menjauh. Tanda reservasi tetap ada hingga pesanan dibatalkan atau hari berganti. Kursi lepas dan sofa mengikuti denah setempat.
5. Keluar dari A atau sembunyikan jendelanya. Avatar A menghilang dari B. Saat A kembali bergabung, posisi terakhir B tersedia sekalipun B sedang diam. Batalkan pesanan uji bila diperlukan, lalu hentikan kedua terminal dengan `Ctrl+C`.

Mode `?demo` biasa tetap mandiri. Gunakan dua tautan di atas untuk simulasi bersama. Membuka kode sumber tanpa parameter dapat memilih koneksi Apps Script lama.

## Alur posisi

- [Adaptor](../js/network/sync.js) memakai WebSocket 6C setelah kehadiran dikonfirmasi. Ia mengirim perubahan paling sering sekali per 100 milidetik, termasuk posisi akhir saat berhenti. Posisi yang sama tidak dikirim berulang saat diam. Pembaruan kehadiran tetap mengikuti [aturan 6C](fase-6C.md).
- [Worker](../realtime/src/worker.js) mendapatkan identitas pengirim dari sesi simulasi. Ia memeriksa [bentuk pesan](../js/network/position.js), lantai, batas gedung dan arah. Jatah pengiriman pulih 10 pesan per detik dengan kapasitas sesaat tiga pesan per koneksi. Pesan di luar aturan menutup koneksi. Pengunjung yang belum masuk tidak menerima posisi.
- Pesan `position` dari Worker berisi `peer`, `floor`, `x`, `y`, `row` dan `seat` selain `type`. Koordinat kaki memakai piksel denah. `row` bernilai 0–3 untuk depan, kiri, kanan dan belakang. `seat` bernilai `null` saat berdiri, `"desk"` untuk permintaan pose duduk di meja atau sepasang koordinat bantalan tempat duduk lepas. Tidak ada GPS, token, catatan, profil atau isi denah dalam pesan.
- [Avatar rekan](../js/scenes/PeerActor.js) memeriksa titik terhadap denah aktif. Selama 100 milidetik ia bergerak di antara dua sampel berdekatan jika jalur bebas. Jarak di atas 64 piksel, jalur terhalang dan preferensi pengurangan gerak menggunakan posisi tujuan langsung. Ketika denah lokal berbeda, avatar disembunyikan pada titik yang terhalang. Avatar rekan tidak mengendalikan kamera atau rute sendiri.
- Pose duduk di meja memerlukan kecocokan posisi kaki dan pemilik pada status reservasi dari HTTP. Meja yang dipesan tetap bertanda terisi saat pemiliknya berdiri, pindah lantai atau keluar. Tidak ada avatar duduk tambahan di demo bersama.
- Worker menyimpan satu posisi terbaru per koneksi pada lampiran WebSocket. Jika satu akun memakai beberapa jendela, gerak terbaru yang terlihat oleh rekan akan mengikuti jendela pengirim terakhir. Saat jendela itu ditutup, Worker memakai posisi jendela lain yang masih aktif. Status keluar dan kedaluwarsa menghapus avatar. Tidak ada riwayat lintasan di SQLite atau perubahan skema.

## Tes otomatis

Jalankan dari akar V2. Kosongkan port 3000 dan 8787 sebelum uji Chrome.

```powershell
node --test "tests/*.mjs"
npm.cmd --prefix realtime test
```

Untuk menambahkan [uji Chrome dua jendela](../tools/review-6B.mjs) dan uji kedaluwarsa dengan waktu nyata, gunakan Chrome dan `playwright-core` dalam folder `$lab` sesuai [panduan 5B](fase-5B.md#menjalankan-ulang).

```powershell
$env:NODE_PATH = Join-Path $lab 'node_modules'
$env:SIREJA_REVIEW_6D = '1'
$env:SIREJA_LEASE_TEST = '1'
npm.cmd --prefix realtime test
Remove-Item Env:SIREJA_REVIEW_6D, Env:SIREJA_LEASE_TEST
```

Uji meliputi sembilan kelompok regresi, delapan tes Worker, pergantian lantai, jalan dan lari dua arah, duduk di IPDS-6, koneksi ulang, akun ganda, pembatasan pesan dan sesi diam selama 75 detik. Uji Chrome juga dijalankan dengan Wrangler lokal dan penyimpanan sementara. ZIP simulasi 152 berkas lulus uji Chrome tanpa mengaktifkan gerak bersama.

Pengujian terbatas pada dua akun sintetis lokal. Belum ada autentikasi instansi, pengujian kapasitas produksi atau pengukuran biaya layanan daring. Target biaya tambahan Rp0 tetap berlaku. **Fase 6E belum dimulai.** Obrolan, unggahan baru, publikasi dan transaksi asli memerlukan persetujuan pemilik.
