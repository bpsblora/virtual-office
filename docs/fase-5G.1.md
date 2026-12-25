# 5G.1 · Evaluasi arsitektur dan biaya

**Rekomendasi 25 Desember 2026** — Pertahankan simulasi publik 5E dan pengujian lokal. Untuk data pegawai, prioritaskan backend serta PostgreSQL di infrastruktur instansi yang sudah tersedia, dikelola dan disetujui, jika tidak ada biaya tambahan. Selama fasilitas, pengelola, kebijakan dan biaya belum dikonfirmasi, gunakan data sintetis. Belum ada pemilihan penyedia atau keputusan migrasi.

## Arti target Rp0

Targetnya Rp0 tambahan per bulan untuk operasional SIREJA, termasuk komputasi, basis data, trafik, autentikasi, penyimpanan cadangan, domain dan notifikasi. Sumber daya kantor yang sudah dibayar tetap memerlukan kapasitas dan waktu pengelola. Angka Rp0 hanya berlaku jika tidak dibutuhkan langganan, perangkat, lisensi atau kapasitas tambahan. Paket gratis dapat berubah, berhenti atau menolak permintaan saat kuota habis.

- Hindari layanan yang hanya gratis selama masa percobaan, mewajibkan kartu pembayaran, atau menagih kelebihan pemakaian tanpa batas keras. Minta persetujuan pemilik sebelum biaya, pemasangan kartu atau perubahan paket. Untuk layanan bersama, periksa juga sisa kuota organisasi.
- Sebagai usulan awal, periksa pemakaian dan proyeksi akhir periode setiap minggu serta sebelum rilis. Pada 70% kuota, tinjau penyebab dan proyeksi. Pada 85%, kurangi pemuatan ulang dan fitur opsional. Bila layanan tidak bisa menjamin penulisan, hentikan reservasi, tampilkan status belum tersedia dan arahkan ke prosedur manual yang disetujui kantor. Jangan tampilkan transaksi simulasi sebagai berhasil di sistem asli.
- Peringatan pemakaian saja tidak membatasi pengeluaran. Jika biaya tambahan tidak dapat dicegah, hentikan aktivasi. Ulangi penilaian saat ketentuan paket berubah.

## Perbandingan pilihan

| Pilihan | Kelebihan dan batas | Keputusan sementara |
| --- | --- | --- |
| GitHub Pages + data contoh | Sudah terbit. [GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) mencantumkan batas lunak 100 GB/bulan dan menyarankan menghindari transaksi sensitif. | Pertahankan untuk demo. Pisahkan aplikasi pegawai dari situs publik. |
| Apps Script + Sheets yang ada | Mempertahankan kompatibilitas. [Kunci skrip](https://developers.google.com/apps-script/reference/lock/lock-service) melindungi kode yang berbagi kunci. Pembacaan riwayat dan antrean perlu diukur. [Kuota Apps Script](https://developers.google.com/apps-script/guides/services/quotas) mencakup batas eksekusi serentak. | Tetap sebagai acuan lokal. Tinjau akses, identitas eksekutor, penulis lain dan lokasi data sebelum penggunaan nyata. Pertimbangkan Sheets untuk laporan agregat jika diizinkan. |
| PostgreSQL dikelola instansi | [Lisensi PostgreSQL](https://www.postgresql.org/about/licence/) bebas biaya. Transaksi dan [indeks unik bersyarat](https://www.postgresql.org/docs/current/indexes-partial.html) mendukung aturan reservasi aktif. Server, HTTPS, pembaruan, pemantauan dan pemulihan tetap membutuhkan pengelola. | Pilihan utama bersyarat. Gunakan satu sumber kebenaran untuk reservasi. Hindari penulisan ganda ke Sheets dan basis data. |
| Supabase Free | [Paket gratis](https://supabase.com/pricing) mencantumkan 500 MB per basis data, 5 GB lalu lintas keluar biasa dan jeda setelah seminggu tidak aktif. SSO SAML tidak termasuk. Periksa [wilayah](https://supabase.com/docs/guides/platform/regions) dan siapkan [ekspor cadangan sendiri](https://supabase.com/docs/guides/platform/backups). | Kandidat pembanding untuk data sintetis. Belum terbukti sesuai lokasi, kesinambungan layanan dan biaya untuk data instansi. |

Kapasitas Cloudflare dan media fase 6 belum termasuk simulasi biaya ini. [Workers](https://developers.cloudflare.com/workers/platform/pricing/) dan [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) mempunyai batas terpisah. [TURN dan SFU](https://developers.cloudflare.com/realtime/sfu/platform/pricing/) berbagi kuota gratis dengan tarif per GB setelah kuota. Jangan menganggap seluruh fase 6 gratis. Belum ada layanan yang diaktifkan.

## Perkiraan berdasarkan perilaku aplikasi

**Pembaruan 5G.3** — Gunakan [skenario sesi pendek](fase-5G.3.md#pola-pemakaian-dan-dampak-biaya) untuk reservasi awal, briefing tim dan hari WFA. Delapan jam di sini merupakan pembanding untuk tab yang terus terlihat.

[Klien saat ini](../js/network/repository.js) memperbarui status setiap 30 detik ketika tab terlihat. [Kalkulator lokal](../tools/cost-5G.mjs) menggunakan 48 ID meja bawaan, nama dan ID sintetis, tiga model avatar bawaan V2 tanpa catatan, serta bentuk respons daftar meja 5C. Setiap skenario mengasumsikan jumlah meja terisi sama dengan jumlah tab aktif, delapan jam per hari dan 22 hari kerja. Angka 48 adalah jumlah meja, bukan hasil pengukuran jumlah pegawai atau koneksi.

| Tab | Permintaan per hari | Per bulan | JSON lengkap (GB/bulan) | JSON lengkap dengan gzip (GB/bulan) | Hanya ID meja terisi (GB/bulan) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 11.520 | 253.440 | 1,331 | 0,131 | 0,046 |
| 24 | 23.040 | 506.880 | 5,312 | 0,345 | 0,172 |
| 48 | 46.080 | 1.013.760 | 21,156 | 0,974 | 0,592 |

Rumus bulanan adalah jumlah tab × pembaruan per tab per hari × hari aktif. Volume dihitung dari byte isi respons × jumlah pembaruan, dengan 1 GB = 1.000.000.000 byte. Belum termasuk lalu lintas awal, header, permintaan manual, login, percobaan ulang, penyimpanan, log, cadangan atau media. Gzip lokal dengan profil berulang mudah terkompresi. Ukuran terukur oleh penyedia bisa berbeda. Ini model perencanaan, bukan tagihan Apps Script atau pengukuran pengguna asli.

**Temuan utama** — Pada 48 tab, asumsi anggaran 5 GB penuh hanya menyisakan 4.932 byte per respons jika tidak ada penggunaan lain. Contoh JSON lengkap berukuran 20.869 byte. Bahkan interval 120 detik masih menghasilkan 5,289 GB/bulan tanpa kompresi. Prioritaskan daftar ringkas, ambil detail hanya ketika dibutuhkan dan diizinkan, lalu ukur kembali. Interval dan kontrak aplikasi belum berubah.

Untuk gambaran pertumbuhan, 48 reservasi baru per hari × 22 hari × 12 bulan menghasilkan 12.672 baris setahun sebelum pembatalan dan pemesanan ulang. Ukur ukuran tabel, indeks, audit dan cadangan dengan data sintetis sebelum menetapkan kapasitas.

## Pemeriksaan bersama pengelola TI dan pemilik data

Belum tersedia bukti persetujuan internal untuk memproses data SIREJA di layanan tertentu. Gunakan [PP 71 Tahun 2019 Pasal 20](https://peraturan.go.id/files/LN185-PP71.pdf#page=19) sebagai acuan peninjauan lokasi pengelolaan, pemrosesan, penyimpanan serta keberlangsungan sistem lingkup publik dan [UU 27 Tahun 2022 Pasal 16](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf#page=8) untuk prinsip pemrosesan data pribadi. Minta instansi menilai penerapan aturan, ketentuan terbaru dan pengecualian yang relevan bagi SIREJA. Kajian ini tidak menetapkan kepatuhan hukum.

| Hal yang perlu dikonfirmasi | Bukti yang diharapkan sebelum pemakaian nyata |
| --- | --- |
| Fasilitas dan biaya | Ketersediaan server atau layanan internal, HTTPS, domain, identitas organisasi, kuota bersama dan penanggung jawab tanpa tambahan tagihan. |
| Lokasi dan akses | Persetujuan pemilik data untuk tempat pemrosesan utama, log, replika, cadangan, administrator dan pihak ketiga, termasuk layanan Google yang ada. |
| Tata kelola | Tujuan dan dasar pemrosesan, data minimum, masa simpan, hak akses, prosedur penanganan insiden dan pencabutan pegawai. |
| Keandalan | Jumlah tab aktif, jam sibuk, toleransi gangguan dan kehilangan data, penanggung jawab pemulihan serta bukti latihan pemulihan. |

## Mengulang secara lokal

Gunakan Node.js dari akar V2. Argumen berturut-turut adalah jam aktif per hari, hari per bulan dan interval dalam detik. Tidak memerlukan akun atau koneksi keluar.

```powershell
node tools/cost-5G.mjs
node tools/cost-5G.mjs 8 22 120
node --test "tests/*.mjs"
```

Batas pekerjaan sampai 5G.1 adalah evaluasi. Skema, migrasi, perubahan API dan pengadaan layanan belum dikerjakan.
