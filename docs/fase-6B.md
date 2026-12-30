# Fase 6B · Sinkronisasi status meja lewat WebSocket

Catatan historis 6B. Mulai [6C](fase-6C.md), kanal yang sama juga menerima perintah kehadiran terbatas. Status meja tetap ditentukan oleh Worker.

30 Desember 2026 (WIB) · Selesai di `develop` lokal. [Cadangan GitHub](https://github.com/bpsblora/virtual-office/commit/760e537e38bc63360a79a3e130f7758c70712b8d) sampai 6A. Simulasi publik tetap 5E.

## Uji dua jendela

Gunakan kode sumber di akar V2, Python 3, Node.js 22.19 atau lebih baru dan npm. Jika baru pindah PC, pasang dependensi Worker sekali dengan `npm.cmd --prefix realtime ci --ignore-scripts --no-audit --no-fund --maxsockets=2`. Gunakan dua terminal PowerShell.

Di terminal pertama, jalankan Worker lokal. Tidak perlu login Cloudflare.

```powershell
$env:WRANGLER_SEND_METRICS = 'false'
$env:CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV = 'false'
$env:XDG_CONFIG_HOME = Join-Path (Get-Location) 'realtime/.wrangler/config'
$env:WRANGLER_LOG_PATH = Join-Path (Get-Location) 'realtime/.wrangler/logs'
npm.cmd --prefix realtime run dev
```

Di terminal kedua, periksa apakah `status` bernilai `ready` dan `schema` bernilai `2`. Jalankan server situs bila port 3000 belum dipakai untuk V2.

```powershell
Invoke-RestMethod http://127.0.0.1:8787/ready
python -m http.server 3000 --bind 127.0.0.1
```

1. Buka [Demo A](http://127.0.0.1:3000/?demo&sync=a) dan [Demo B](http://127.0.0.1:3000/?demo&sync=b) di dua jendela berdampingan. Pakai alamat persis seperti tautan. Kedua jendela harus terlihat. Badge menampilkan akun dan status `Live`.
2. Masuk dengan tombol akun contoh masing-masing. Tidak perlu token atau GPS. Cari meja yang sama, misalnya IPDS-6. Biarkan detail meja terbuka di B.
3. Pesan dari A. B akan menampilkan **Terisi** dan **Demo A**. Batalkan dari A melalui **Meja saya**. B kembali menampilkan **Tersedia**. Coba juga urutan sebaliknya.
4. Hentikan Worker dengan `Ctrl+C`. `Berkala` menandakan WebSocket terputus dan pengecekan HTTP masih berjalan. Jika pembacaan gagal, badge menjadi `Luring` dan pemesanan terkunci. Jalankan Worker lagi untuk memeriksa pemulihan otomatis.
5. Batalkan pesanan uji yang masih aktif bila ingin mengulang dari awal. Hentikan kedua terminal dengan `Ctrl+C` setelah selesai.

Demo bersama dimulai dengan meja kosong pada penyimpanan baru. Reservasi simulasi tersimpan di SQLite lokal hingga dibatalkan atau hari berganti menurut WIB. Memuat ulang halaman atau keluar dari akun tidak membatalkan reservasi. Data hari sebelumnya diabaikan saat dibaca dan dibersihkan saat ada operasi tulis berikutnya. Folder `realtime/.wrangler/` diabaikan Git.

## Alur data dan batas

- [Aplikasi](../js/main.js) hanya memilih [adaptor bersama](../js/network/sync.js) untuk `?demo&sync=a` atau `?demo&sync=b` pada sumber lokal di `http://127.0.0.1:3000`. Parameter `sync` selalu mengarahkan ke simulasi. Jika parameter tidak lengkap atau asal halaman berbeda, pengguna mendapatkan demo mandiri. ZIP `--demo-only` menonaktifkan adaptor bersama. Akses tanpa parameter pada kode sumber tetap mode server lama dan tidak dipakai untuk uji ini.
- [Worker](../realtime/src/worker.js) memeriksa asal halaman sebelum melayani `GET /desks`, `POST /desks` atau `/ws`. Satu Durable Object memakai skema 2. Pembaruan dari [skema 1](fase-6A.md) membuat tabel `demo_desks` dalam transaksi SQLite lokal. Versi yang tidak dikenal memblokir akses.
- Perubahan hanya memuat `action`, `deskId`, `actor` dan `day`. Worker memeriksa 48 ID meja, dua kode akun dan hari WIB. Batas unik SQLite mengizinkan satu meja per akun dan satu akun per meja. Hanya kode akun yang sama bisa membatalkan. Jika terjadi benturan, Worker menjawab HTTP 409 dan aplikasi membaca ulang data.
- Worker mengirim `{"type":"desk:changed","deskId":"ipds-6","day":"2026-12-30"}` setelah perubahan berhasil. Kanal memakai [WebSocket Hibernation API](https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/). Pengiriman dari klien ke kanal ditolak. Sesuai [kontrak 4.5D](fase-4.5D.md), penerima memvalidasi pesan dan membaca ulang status melalui HTTP. Ia menggabungkan pemberitahuan dalam 60 milidetik dan menunda pembacaan saat proses simpan masih berjalan.
- Saat halaman tersembunyi, koneksi dan pemeriksaan berkala dihentikan. Saat aktif kembali, aplikasi membaca ulang data. Jeda koneksi ulang bertambah dari 1 hingga 30 detik. Pemeriksaan setiap 30 detik saat halaman aktif tetap menangani pesan yang terlewat dan pergantian hari.
- Kode `a` dan `b` adalah pilihan simulasi yang dapat dipilih siapa saja di PC ini. Belum ada autentikasi server. Profil dipisahkan per akun dan model di browser. Catatan meja dinonaktifkan pada demo bersama. Worker tidak menerima token pegawai, catatan, koordinat atau profil dari adaptor. Jangan membuka akses jaringan atau memakai data asli.

## Tes otomatis

Hentikan server uji manual sebelum uji Chrome agar port 3000 dan 8787 tersedia. Dari akar V2, jalankan tes utama dan lima tes Worker berikut.

```powershell
node --test "tests/*.mjs"
npm.cmd --prefix realtime test
```

Uji tambahan memerlukan Chrome dan `playwright-core` seperti pada [panduan 5B](fase-5B.md#menjalankan-ulang). Dengan `$lab` menunjuk folder instalasi pengujian, jalankan perintah ini.

```powershell
$env:NODE_PATH = Join-Path $lab 'node_modules'
$env:SIREJA_REVIEW_6B = '1'
npm.cmd --prefix realtime test
Remove-Item Env:SIREJA_REVIEW_6B
```

[Uji dua jendela](../tools/review-6B.mjs) memakai server sementara dan memblokir permintaan halaman ke luar simulasi. Uji membuktikan pemesanan, pembatalan dan pemulihan setelah B melewatkan pemberitahuan. Alur ini juga lulus dengan Wrangler lokal dan direktori uji terpisah. [Tes Worker](../realtime/test/worker.mjs) memeriksa migrasi, 37 pemeriksaan kesiapan serentak, benturan dua akun, penolakan input dan isi pesan. Pengujian ini belum mengukur kapasitas pengguna bersamaan di produksi.

Sembilan kelompok regresi lulus, termasuk 48 ID dan 196 rute. ZIP simulasi lokal berisi 150 berkas dan lulus uji Chrome. Tidak ada unggahan 6B, perubahan situs, transaksi asli atau aktivasi layanan berbayar. Target tambahan Rp0 per bulan tetap berlaku.

**Fase 6C belum dimulai.** Kehadiran pegawai secara langsung memerlukan persetujuan pemilik. Tidak ada data kehadiran atau gerak avatar yang dibagikan dalam 6B.
