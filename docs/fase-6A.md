# Fase 6A · Infrastruktur lokal untuk komunikasi langsung

30 Desember 2026 (WIB) · Selesai di cabang lokal `develop`.

Dokumen ini mencatat kondisi saat 6A selesai. Untuk kode terbaru, ikuti [panduan 6B](fase-6B.md). Skema terbaru bernomor 2 dan jalur `/ws` sudah tersedia untuk demo bersama lokal.

Fase ini menguji apakah Worker dapat menjangkau satu Durable Object dan membaca versi skema SQLite. Tampilan kantor tetap sama. Pengembangan ini terpisah dari [simulasi 5E](https://bpsblora.github.io/virtual-office/), Apps Script, Google Sheets dan latihan PostgreSQL 5G.4. Belum ada data pegawai, reservasi atau token di Worker.

## Cara kerja

[Konfigurasi Wrangler](../realtime/wrangler.json) mengikat `OFFICE` ke kelas `OfficeRoom` dengan penyimpanan SQLite. [Worker](../realtime/src/worker.js) memakai nama objek tetap `sireja-local-demo`. Saat objek pertama kali dibuka, ia membuat tabel `metadata` dengan satu baris versi skema. Inisialisasi ulang mempertahankan versi yang sudah tersimpan.

| Pemeriksaan | Hasil |
| --- | --- |
| `GET /health` | HTTP 200 dengan `status=ok` jika Worker menjawab dalam mode lokal. Jalur ini tidak mengakses SQLite. |
| `GET /ready` | HTTP 200 dengan `status=ready` dan `schema=1` setelah pembacaan SQLite berhasil. HTTP 503 jika objek tidak tersedia atau versi berbeda. |

Server pengembangan mendengarkan di `127.0.0.1:8787`. Worker memeriksa host dan mode `local-demo`, menolak parameter kueri, header `Authorization` dan permintaan peningkatan koneksi. Respons memakai `Cache-Control: no-store`. Jalur `/ws` dan transaksi tidak tersedia. Pemeriksaan ini hanya untuk pengembangan di komputer sendiri. Autentikasi pengguna belum tersedia.

## Menjalankan di Windows

Gunakan Node.js 22.19 atau lebih baru dan npm. Jalankan dari akar proyek di PowerShell. Instalasi awal memerlukan akses ke registri npm. Versi paket dikunci di [package-lock.json](../realtime/package-lock.json).

```powershell
npm.cmd --prefix realtime ci --ignore-scripts --no-audit --no-fund --maxsockets=2
npm.cmd --prefix realtime test
node --test "tests/*.mjs"
```

Untuk memeriksa Worker secara manual, jalankan di terminal pertama setelah instalasi.

```powershell
$env:WRANGLER_SEND_METRICS = 'false'
$env:CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV = 'false'
$env:XDG_CONFIG_HOME = Join-Path (Get-Location) 'realtime/.wrangler/config'
$env:WRANGLER_LOG_PATH = Join-Path (Get-Location) 'realtime/.wrangler/logs'
npm.cmd --prefix realtime run dev
```

Jalankan kedua permintaan ini dari terminal kedua.

```powershell
Invoke-RestMethod http://127.0.0.1:8787/health
Invoke-RestMethod http://127.0.0.1:8787/ready
```

Hentikan dengan `Ctrl+C` di terminal pertama. Wrangler berjalan dalam mode lokal dan dapat mencoba mengambil metadata opsional `Request.cf` saat mulai. Tes Miniflare menonaktifkan pengambilan metadata tersebut dan memeriksa bahwa Worker tidak melakukan permintaan keluar. Tidak diperlukan akun Cloudflare. Simpan log dan penyimpanan pengembangan di `realtime/.wrangler/` yang diabaikan Git. Jangan masukkan kredensial atau data asli.

## Bukti pengujian

- [Tiga tes Miniflare](../realtime/test/worker.mjs) lulus. Sebanyak 37 permintaan `/ready` serentak memakai satu objek. Tes juga memeriksa penolakan permintaan tidak sah, mode yang keliru dan binding yang hilang.
- Pada direktori sementara, tes mengubah versi SQLite ke 2 lalu memulai ulang Worker. `/health` tetap 200, `/ready` mengembalikan 503 dan versi 2 tetap utuh. Jika terjadi pada data pengembangan, periksa versi aplikasi dan skema sebelum membuat perubahan.
- Uji manual Wrangler mengembalikan 200 untuk kedua pemeriksaan, 400 untuk `/ready?room=test` dan 404 untuk `/ws`.
- Sembilan kelompok regresi lulus, termasuk 48 ID meja dan 196 rute. Isi 149 berkas ZIP simulasi sama persis dengan cabang `gh-pages` pada commit `28f68d0`. Worker dan paket npm tidak masuk ke ZIP.

## Batas dan tahap berikutnya

Tidak ada penerapan ke Cloudflare, perubahan situs publik atau transaksi asli. Target tambahan Rp0 per bulan tetap berlaku. Uji lokal 37 permintaan belum mengukur kapasitas WebSocket atau biaya produksi. Keputusan penyedia, izin lokasi data, autentikasi dan biaya mengikuti [evaluasi 5G.5](fase-5G.5.md).

Fase 6B menunggu persetujuan pemilik. Rencananya menghubungkan WebSocket ke [kontrak 4.5D](fase-4.5D.md). Pesan `desk:changed` akan meminta klien membaca ulang status meja dari adaptor. Keputusan kepemilikan meja tetap berada pada layanan reservasi.

Rujukan teknis Cloudflare mencakup [konfigurasi Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/), [deklarasi Durable Objects](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) dan [API SQLite](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).
