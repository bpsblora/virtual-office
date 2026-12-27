# 5G.5 · Evaluasi kesiapan penerapan

**25 Desember 2026 · Rekomendasi teknis** — Pertahankan [simulasi 5E](https://bpsblora.github.io/virtual-office/) dan simpan rancangan PostgreSQL sebagai kandidat untuk penggunaan internal. Tunda migrasi dan transaksi produksi. Evaluasi 5G.5 selesai. Keputusan menerapkan, menunda atau menyesuaikan sistem produksi tetap di tangan pemilik dan instansi.

## Dasar penilaian

| Area | Hasil | Dampak pada keputusan |
| --- | --- | --- |
| Simulasi publik | Paket demo yang dibuat ulang secara lokal identik dengan 149 berkas pada referensi `origin/gh-pages` `28f68d0`. Hasil [uji daring sebelumnya](fase-5F.md) tetap menjadi acuan. | Pertahankan paket. Tidak ada unggahan atau perubahan situs. |
| Reservasi | [Latihan 5G.4](fase-5G.4.md) pada PostgreSQL lokal menghasilkan satu pemenang dari 37 koneksi yang memilih meja sama. Satu pegawai yang memilih dua meja serentak hanya memperoleh satu. | Pertahankan dua indeks unik per tanggal WIB. Ini bukti konsistensi pada skenario uji, bukan jaminan waktu respons jaringan kantor. |
| Data dan pemulihan | 91 baris bisnis lolos rekonsiliasi. Impor ulang tidak menggandakan data. Tujuh tabel cocok setelah pemulihan dan penerapan jurnal contoh. Tidak ada sesi yang dipulihkan. | Ulangi pada versi PostgreSQL tujuan, mesin terpisah dan mekanisme pencadangan yang akan digunakan. Jurnal uji disiapkan khusus. Perekaman perubahan produksi belum dibangun. |
| Identitas dan privasi | Peran uji tanpa hak ditolak. [Rancangan 5G.2](fase-5G.2.md) belum diterapkan pada aplikasi aktif. Jalur lama masih perlu ditinjau terkait token dan data penghuni yang diterima tamu. | Jangan membuka akses pegawai ke layanan nyata berdasarkan hasil uji SQL saja. |
| Kompatibilitas | API lama belum mengikat permintaan ulang dan pembatalan ke ID reservasi yang sama. Latihan memakai baris sintetis terstruktur. | Sepakati kontrak baru serta pengamanan penulis V1/V2. Uji pembacaan format sumber dan pemetaan waktu pada salinan tersamarkan yang diizinkan. |
| Biaya | Latihan berjalan sementara di PC tanpa akun cloud baru atau paket berbayar. Belum ada konfirmasi kapasitas, lokasi data dan biaya fasilitas instansi. | Rp0 tetap target biaya operasional tambahan. Belum ada bukti biaya produksi menyeluruh. |

## Skenario biaya yang relevan

[Perhitungan 5G.3](fase-5G.3.md#pola-pemakaian-dan-dampak-biaya) diulang untuk 22 hari kerja, tiga menit per reservasi awal, empat briefing sepuluh orang dan kunjungan santai. Hari WFA menggantikan satu hari reservasi dan mencakup dua apel masing-masing 15 menit.

| Contoh bulan | Pembacaan daftar | JSON lengkap tanpa kompresi |
| --- | ---: | ---: |
| 37 pegawai, briefing 15 menit, tanpa WFA | 7.778 | 0,125 GB |
| 37 pegawai, briefing 120 menit, satu hari WFA | 18.213 | 0,294 GB |
| 48 pegawai, briefing 120 menit, satu hari WFA | 20.512 | 0,428 GB |

Volume daftar meja pada contoh tersebut tidak cukup untuk membenarkan pembelian layanan. Perhitungan belum memasukkan aset, login, penulisan, cadangan, log, audio, video dan dukungan operasional. Apabila kapasitas tambahan tidak dapat dijamin tanpa tagihan, pertahankan simulasi. Biaya komunikasi harus dievaluasi tersendiri saat fase 6 disetujui.

## Yang perlu dipastikan sebelum penggunaan nyata

1. **TI dan pemilik data** mengonfirmasi lokasi pemrosesan utama dan cadangan, kapasitas, biaya tambahan, pengelola, hak akses, retensi serta persetujuan penggunaan data. Lihat [kajian awal](fase-5G.1.md).
2. **Pengelola identitas** mengonfirmasi pilihan SSO dan pemetaan pegawai aktif. Implementasi perlu membuktikan kedaluwarsa dan pencabutan sesi di server, pemisahan peran, penolakan tindakan tanpa hak dan batas data yang boleh dilihat tamu. Jangan membawa token permanen ke sistem baru.
3. **Pengembang dan pemilik aplikasi** menyepakati perubahan kontrak. Buktikan ID permintaan, ID reservasi, profil V1/V2, perlindungan lokasi, pengendalian konflik dan penghentian akses tulis ganda melalui layanan aplikasi yang sesungguhnya di lingkungan uji.
4. **Pengelola operasi** menyepakati batas gangguan dan toleransi kehilangan data. Latih pemulihan di luar mesin sumber, rekonsiliasi setelah ada perubahan baru dan cara kembali ke mode pemeliharaan. Verifikasi cadangan tidak mengaktifkan kembali sesi lama.
5. **Pemilik** memutuskan kelanjutan setelah menerima bukti di atas. Persetujuan untuk pengembangan fase 6 terpisah dari izin transaksi, migrasi, penggunaan layanan berbayar, pengunggahan dan publikasi.

## Status roadmap

Fase 1–5G.5 selesai sesuai ruang lingkup pengembangan, simulasi dan evaluasi. Tidak ada peralihan ke produksi. Tahap berikut yang direncanakan adalah [6A–6J](../README.md#fase-6--kehadiran-dan-komunikasi-langsung) setelah konfirmasi pemilik. Migrasi navigasi ke Grid Engine tetap paling akhir setelah 6J dan memerlukan izin tersendiri.
