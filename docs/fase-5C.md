# Fase 5C · Lokasi, sesi pegawai dan akses admin

**Hasil lokal** — Sembilan kelompok regresi, sembilan uji integrasi dan sembilan uji lokasi serta sesi lulus. Dua alur Chrome juga lulus dengan salinan privat `../backend/fase-5C/Code.gs`. Versi ini meneruskan [pembatasan catatan 5B.1](fase-5B.1.md). Sumber lama tetap utuh. Tidak ada deployment, pembacaan data pegawai, transaksi asli atau publikasi.

## Perilaku yang diperiksa

| Area | Hasil |
| --- | --- |
| Radius kantor | Lokasi pada 74,99 m dan 75 m diterima. Lokasi pada 75,01 m dan 100 m ditolak. Uji dilakukan pada sumbu lintang dan bujur. |
| Jam WIB | Reservasi ditolak pukul 06.59.59, diterima mulai 07.00.00 sampai 12.59.59 dan ditolak pukul 13.00.00. |
| Kesalahan lokasi | Perangkat tanpa layanan lokasi, izin ditolak, posisi tidak tersedia, batas waktu 12 detik dan koordinat cacat tidak mengirim permintaan pemesanan. Keluar akun sambil menunggu lokasi juga menghentikan pengiriman. |
| Sesi pegawai | Login memberi sesi hingga delapan jam. Muat ulang memeriksa token dan mempertahankan waktu berakhir. Sesi kedaluwarsa, rusak, terlalu panjang dan token yang dicabut tidak dipulihkan. |
| Akses admin | Tanpa konfigurasi kata sandi atau dengan kredensial salah, editor ditolak. Nama admin bawaan dan nama khusus diuji. Kata sandi tidak tertinggal di kolom formulir atau penyimpanan browser setelah login. |
| Pemisahan akses | Login pegawai tidak membuka editor. Keluar admin mempertahankan sesi pegawai. Muat ulang memulihkan kedua sesi tanpa memperpanjang masa berlaku. Setelah delapan jam simulasi, editor tertutup dan login kembali diperlukan. |

## Perubahan lokal

- Pengukuran awal menunjukkan hasil jarak sedikit di atas 75 m pada titik yang seharusnya persis di batas. Backend 5C memberi toleransi pembulatan 0,0000001 m. Nilai dengan akhiran satuan seperti `0m`, koordinat kosong, nilai nonnumerik dan koordinat di luar rentang ditolak. Jari-jari kantor tetap 75 m.
- [Klien pegawai](../js/network/office.js) memeriksa koordinat sebelum pengiriman. Pengatur waktu membersihkan sesi saat habis tanpa menunggu penyegaran daftar meja. [Editor](../js/admin/editor.js) dan klien memakai [batas sesi bersama](../js/network/session.js) dengan penyimpanan terpisah.
- [Layanan lokal](../tools/local-gas.mjs) menyediakan waktu dan properti admin sintetis. [Peramban uji](../tools/local-browser.mjs) memakai profil Chrome sementara serta mencegat semua permintaan halaman untuk melayani berkas lokal dan backend di memori.

## Mengulang pengujian

Jalankan dari akar V2 dengan Node.js 22.7 atau lebih baru dan salinan `Code.gs` lokal tepercaya. Saat pindah PC, bawa berkas backend 5C secara terpisah. Backend dan spreadsheet privat tetap di luar repositori dan paket situs.

```powershell
node --test "tests/*.mjs"
node tools/test-5B.mjs ../backend/fase-5C/Code.gs
node tools/test-5C.mjs
```

Untuk pengujian antarmuka, sediakan Chrome dan `playwright-core` seperti pada [panduan uji Chrome](fase-5B.md#menjalankan-ulang).

```powershell
node tools/review-5B.mjs ../backend/fase-5C/Code.gs
node tools/review-5C.mjs
```

## Batas verifikasi

Lokasi dan jam disimulasikan. Akurasi GPS, kebijakan izin perangkat fisik, jaringan, penghentian sementara tab oleh sistem operasi dan respons deployment Google belum diverifikasi. Batas delapan jam mengatur sesi browser. Token pegawai di backend tetap mengikuti data pegawai. Login admin mengatur antarmuka editor lokal. Penyimpanan denah dilakukan di browser dan hak publikasi dikelola terpisah.

Periksa pasangan deployment dan spreadsheet serta akses versi lama sebelum memakai data asli. Hasil uji antarmuka pada HP tercatat di [fase 5D](fase-5D.md).
