# Fase 5E · Publikasi simulasi SIREJA V2

Pada 25 Desember 2026, pemilik menyetujui penerbitan [situs simulasi](https://bpsblora.github.io/virtual-office/) di cabang baru `gh-pages`. Sebelum publikasi, GitHub Pages belum aktif di repositori ini. Tidak ada situs lama di repositori tersebut yang perlu diganti.

| Salinan | Isi |
| --- | --- |
| `develop` sebelum 5E | `8121482`, hasil 5D.4 beserta riwayat pengembangan |
| [sireja-v2](https://github.com/bpsblora/virtual-office/tree/sireja-v2) | Pada saat publikasi pertama cabang utama berada di `eb74fc7`. Cadangan selanjutnya tercatat di [5F](fase-5F.md). |
| [gh-pages](https://github.com/bpsblora/virtual-office/commit/28f68d0e1e16f8e2a4b96887e17ae01f3b58fa66) | Commit terpisah `28f68d0` berisi 149 berkas situs termasuk `.nojekyll`. [Proses publikasi berhasil](https://github.com/bpsblora/virtual-office/actions/runs/51791295086). |

## Batas simulasi

[Pembuat paket](../package_pages.py) dengan opsi `--demo-only` menulis `ENDPOINT = null` ke konfigurasi ZIP. [Aplikasi](../js/main.js) langsung masuk simulasi, [dialog masuk](../js/ui.js) menghilangkan tautan ke mode server dan [modul jaringan](../js/network/repository.js) menolak permintaan ke layanan asli. [Demo HP](../tools/phone_demo.py) memakai konfigurasi simulasi yang sama. Editor mengubah denah di browser masing-masing.

Paket tidak memuat direktori Git, dokumentasi internal, tes, berkas backend, database atau cadangan. Konfigurasi asli masih berlaku saat menjalankan `develop` tanpa `?demo`. Gunakan [simulasi lokal](http://127.0.0.1:3000/?demo) untuk proyek sumber. Tidak ada perubahan pada deployment Google atau transaksi asli.

## Pengujian dan pembuatan ulang

Jalankan dari akar V2 dengan Python 3, Node.js dan [Chrome dengan playwright-core](fase-5B.md#menjalankan-ulang). Gunakan folder baru setiap kali menguji. Langkah ini hanya membuat dan menguji paket lokal.

```powershell
$folder = Join-Path $env:TEMP ("sireja-pages-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $folder
python -B package_pages.py --demo-only "$folder/site.zip"
python -B -m zipfile -e "$folder/site.zip" "$folder/site"
node tools/review-5E.mjs "$folder/site"
node --test "tests/*.mjs"
```

- [Uji paket](../tools/review-5E.mjs) lewat [Chrome lokal](../tools/local-browser.mjs) menguji jalur `/virtual-office/` memakai konfigurasi hasil ekstraksi. Akses tanpa parameter, `?server` dan pilihan karakter tetap dalam simulasi. Login, pemesanan IPDS-6, pembatalan, validasi jalur editor dan kedua halaman galeri lulus. Permintaan ke luar paket diblokir.
- Sembilan kelompok regresi, 48 ID meja, 196 rute, 18 uji integrasi tiruan, dua alur Chrome 5B–5C, 91 kombinasi tampilan dan pengujian sentuh lulus. Berkas mandiri HP lulus uji tanpa jaringan di Chrome pada PC.
- Seluruh 149 berkas commit publik cocok dengan ZIP. Sesudah publikasi, sembilan berkas utama di HTTPS cocok dengan salinan lokal, termasuk konfigurasi tanpa endpoint. Chrome menampilkan lencana Simulasi, kanvas dan 14 dari 17 meja tersedia di lantai 1 pada URL utama. Verifikasi ini terbatas pada keberhasilan penerbitan. Hasil evaluasi berikutnya tersedia di [laporan 5F](fase-5F.md).

## Cadangan dan pemulihan

Simpan kedua berkas berikut secara terpisah dari situs. SHA-256 berlaku untuk salinan yang dibuat pada tahap ini.

| Berkas | SHA-256 |
| --- | --- |
| `SIREJA-sebelum-5E.bundle` | `6676708C43BF9AA3AD6465A4AB06E9F6250CD740D152CEAFEB348DFBC1ED15B9` |
| `SIREJA-5E-simulasi.zip` | `57ECA4B64B46E6973BFB009CD3B330C6AFD0EAA715A8CD11C492BCFE1A40E8AF` |

**Memulihkan sumber sebelum 5E.** Dari folder yang memuat cadangan, cocokkan SHA-256, lalu klon ke folder baru. Bundle berisi riwayat Git. Pengaturan browser, backend dan database privat disimpan terpisah. Pemulihan diuji dengan klon terpisah dan `git fsck`.

```powershell
Get-FileHash .\SIREJA-sebelum-5E.bundle
$bundle = (Resolve-Path .\SIREJA-sebelum-5E.bundle).Path
git clone -b develop "$bundle" SIREJA-pulih
git -C SIREJA-pulih bundle verify "$bundle"
git -C SIREJA-pulih fetch "$bundle" refs/remotes/origin/sireja-v2:refs/heads/sireja-v2
git -C SIREJA-pulih fsck --full
git -C SIREJA-pulih rev-parse --short HEAD
```

Pastikan hasil terakhir `8121482`. Remote klon ini mengarah ke berkas bundle. Folder kerja semula tetap utuh.

**Menghentikan publikasi pertama.** Setelah ada izin pemilik, buka [pengaturan Pages](https://github.com/bpsblora/virtual-office/settings/pages) dan ikuti [panduan GitHub untuk Unpublish site](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site). Periksa URL publik sesudahnya. Cabang sumber dan konfigurasi publikasi tetap tersimpan. Hindari mendorong commit baru ke `gh-pages` saat ingin mempertahankan situs nonaktif.

**Mengembalikan versi 5E setelah pembaruan lain.** Dalam klon terpisah dari cabang `gh-pages` yang bersih, tinjau perbedaan terhadap `28f68d0`. Periksa pengaturan khusus situs yang mungkin ditambahkan kemudian. Pulihkan berkas dari commit tersebut, jalankan uji paket dan tinjau perubahan. Setelah ada izin publikasi, buat commit pemulihan baru di `gh-pages` tanpa menulis ulang riwayat. Cocokkan ulang versi yang terbit. Cabang `sireja-v2` tetap digunakan untuk cadangan pengembangan.
