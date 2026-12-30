# Fase 6C · Kehadiran langsung di simulasi bersama

Catatan historis 6C. [Fase 6D](fase-6D.md) menambahkan pengiriman posisi sementara dan pose melalui kanal yang sama.

30 Desember 2026 (WIB) · Selesai di `develop` lokal. [Cadangan GitHub](https://github.com/bpsblora/virtual-office/commit/588c20f35429c782347971f541615bea69ad21bd) sampai 6B. Simulasi publik tetap 5E.

**Hadir** berarti akun demo sudah masuk dan sedikitnya satu jendela terlihat serta terhubung ke Worker lokal. Dua jendela dengan akun yang sama dihitung sekali. Seseorang dapat hadir tanpa memesan meja. Keluar, menutup jendela atau beralih tab tidak membatalkan reservasi. Status ini tidak mengukur aktivitas kerja atau kehadiran fisik.

## Uji dua jendela

Gunakan sumber `develop` di akar V2. Jika baru pindah PC, pasang paket Worker sesuai [petunjuk 6B](fase-6B.md#uji-dua-jendela). Jalankan perintah berikut di dua terminal PowerShell terpisah.

```powershell
# Terminal pertama
npm.cmd --prefix realtime run dev
```

```powershell
# Terminal kedua
python -m http.server 3000 --bind 127.0.0.1
```

1. Buka [Demo A](http://127.0.0.1:3000/?demo&sync=a) dan [Demo B](http://127.0.0.1:3000/?demo&sync=b) di dua jendela berdampingan pada PC yang sama. Gunakan alamat persis seperti tautan. Mode `?demo` biasa dan paket simulasi publik tetap mandiri.
2. Masuk di A. Tombol **1 hadir** muncul di kanan atas denah. Tekan untuk melihat akun sendiri bertanda **Anda** dan status Demo B. Tamu belum menerima daftar.
3. Masuk di B. Di kedua jendela akan terlihat **2 hadir**. Buka jendela A tambahan dan masuk lagi. Jumlah tetap dua.
4. Tutup satu jendela A. Selama satu jendela A masih terlihat dan tersambung, A tetap hadir. Keluar dari jendela A terakhir melalui profil. B sekarang melihat **1 hadir**. Reservasi simulasi yang dibuat A tetap berlaku sesuai [aturan 6B](fase-6B.md).
5. Buka kembali A dan masuk. Putuskan lalu hidupkan kembali Worker untuk memeriksa pemulihan otomatis. **Menunggu** menunjukkan daftar belum dapat dikonfirmasi. Hentikan kedua terminal dengan `Ctrl+C` setelah selesai.

## Cara kerja dan batas data

- [Office](../js/network/office.js) memberi tahu [adaptor demo bersama](../js/network/sync.js) setelah login berhasil atau sesi berakhir. Adaptor memakai satu WebSocket yang juga menangani status meja. Jendela tersembunyi menutup koneksi. Saat terlihat kembali, jendela yang masih masuk bergabung ulang.
- Perintah yang diterima hanya `join:a`, `join:b`, `renew` dan `leave` sesuai keadaan sesi. [Worker](../realtime/src/worker.js) menghitung akun unik dan mengirim pesan [sesuai kontrak 4.5D](fase-4.5D.md), misalnya `{"type":"presence","peer":"demo-b","online":true}`. Klien tidak bisa menerbitkan status rekan secara langsung. Tamu tetap dapat melihat status meja melalui alur 6B.
- Setelah konfirmasi, klien memperbarui koneksi setiap 30 detik. Jika selama 65 detik tidak ada konfirmasi, klien menghapus daftar dan menyambung ulang. Saat koneksi ditutup secara normal, akun segera dikeluarkan bila itu jendela terakhirnya. Jika koneksi hilang tanpa pemberitahuan, Worker menjadwalkan pemeriksaan kedaluwarsa setelah 75 detik sejak pembaruan terakhir. Waktu tampilan dapat dipengaruhi penjadwalan alarm dan jaringan.
- Worker menyimpan kode akun demo dan batas waktu pada [lampiran WebSocket](https://developers.cloudflare.com/durable-objects/best-practices/websockets/). [Alarm Durable Object](https://developers.cloudflare.com/durable-objects/api/alarms/) menangani koneksi kedaluwarsa. Tidak ada tabel riwayat kehadiran. Skema SQLite tetap versi 2. Tidak ada data posisi, gerak, profil, lokasi, catatan meja atau token pegawai dalam pesan kehadiran.
- Demo A dan B dapat dipilih siapa saja di PC tersebut. Kode akun simulasi tidak membuktikan identitas. Jangan memakai mode ini untuk absensi pegawai atau membuka akses jaringan. Tidak ada aktivasi Cloudflare, perubahan Google Sheets, transaksi asli atau publikasi. Biaya produksi belum diukur.

## Tes otomatis

Hentikan kedua server uji manual agar port 3000 dan 8787 tersedia. Jalankan dari akar V2 dengan Node.js 22.19 atau lebih baru.

```powershell
node --test "tests/*.mjs"
npm.cmd --prefix realtime test
```

Uji tambahan menggunakan Chrome dan `playwright-core` dalam direktori `$lab` sesuai [panduan 5B](fase-5B.md#menjalankan-ulang). Uji alarm menggunakan waktu nyata dan memerlukan sekitar 75 detik.

```powershell
$env:NODE_PATH = Join-Path $lab 'node_modules'
$env:SIREJA_REVIEW_6C = '1'
$env:SIREJA_LEASE_TEST = '1'
npm.cmd --prefix realtime test
Remove-Item Env:SIREJA_REVIEW_6C, Env:SIREJA_LEASE_TEST
```

Sembilan kelompok regresi dan enam tes Worker lulus, termasuk 48 ID meja, 196 rute, penolakan pesan palsu, tamu, jendela ganda dan pemulihan sesi. [Uji Chrome](../tools/review-6B.mjs) memeriksa dua akun, keluar tanpa membatalkan meja, koneksi ulang dan penutupan jendela terakhir. Panel ditinjau pada 1280 × 800, 384 × 714, 320 × 568 dan 714 × 384 piksel. Uji alarm terpisah mengeluarkan koneksi diam dan mempertahankan koneksi yang diperbarui. ZIP simulasi lokal berisi 150 berkas dan lulus uji Chrome tanpa mengaktifkan kehadiran bersama.

**Fase 6D belum dimulai.** Sinkronisasi gerak avatar, transaksi asli dan unggahan berikutnya masing-masing memerlukan persetujuan pemilik.
