# Fase 4.5A · Evaluasi engine SIREJA V2

**Rekomendasi** — Pertahankan Phaser 3.90.0 dan navigasi saat ini untuk fase 4.5B–D. Grid Engine pada grid 32 px layak diuji lebih lanjut untuk optimasi jalur. Keputusan mengganti engine tetap milik pemilik proyek.

## Hasil di Chrome 159.0.8154.113, Windows

Eksperimen bertolak dari commit `4f5d56f` di cabang lokal `experiment/phaser4`. Profil Chrome sementara hanya menerima respons berkas lokal. Pada ketiga versi, simulasi memuat kedua lantai, menghitung 13/16 dan 25/29 meja tersedia, membuka Seragam pada akun demo, lalu meluluskan pemeriksaan jalur editor di Web Worker. Uji terpisah memuat plugin Grid Engine 2.55.1 di scene kecil dengan satu layer 2 × 2 dan menemukan jalur tiga titik pada kedua versi Phaser 4.

| Engine | Berkas JS minifikasi tanpa kompresi | Batas pengujian |
| --- | ---: | --- |
| Phaser 3.90.0 | 1.196.122 byte | Versi aktif |
| Phaser 4.0.0 | 1.351.807 byte | Sesuai rentang peer `~4.0.0` [Grid Engine 2.55.1](https://registry.npmjs.org/grid-engine/2.55.1) |
| Phaser 4.3.0 | 1.561.258 byte | Di luar rentang peer tersebut. Hanya uji terbatas. |

Grid Engine menambah 237.775 byte. Kombinasi 4.0.0 dan Grid Engine menambah 393.460 byte atau sekitar 33% dibanding engine aktif. Versi yang diuji tercantum pada [rilis Phaser](https://github.com/phaserjs/phaser/releases). Penggantian berkas hanya terjadi di respons pengujian. Plugin belum mengambil alih gerak karakter kantor.

## Rute pada dua denah bawaan

Pengujian dalam satu halaman Chrome dengan Phaser 4.0.0 membandingkan fungsi JS SIREJA dengan `GridEngineHeadless` dan `ArrayTilemap`. Ukuran waktu per pencarian dalam milidetik, termasuk pemilihan titik dan pemendekan jalur. P95 menunjukkan batas waktu untuk sekitar 95% pencarian dalam sampel.

| Metode | Lantai 1 lulus | Median / P95 | Lantai 2 lulus | Median / P95 | Panjang total (px) |
| --- | ---: | ---: | ---: | ---: | ---: |
| BFS SIREJA 12 px | 66/66 | 15,3 / 26,6 | 118/118 | 11,3 / 23,0 | 167.760 |
| A* Grid Engine 32 px | 66/66 | 6,3 / 9,8 | 118/118 | 5,4 / 9,4 | 162.973 |
| A* Grid Engine 12 px | 66/66 | 17,9 / 37,1 | 118/118 | 13,1 / 23,2 | 160.502 |

- Pasangan awal dan tujuan mengikuti [tes rute](../tests/routes.mjs). Untuk setiap lantai ada dua perjalanan ke tangga dan empat perjalanan per meja. Tujuan kursi dan tangga harus tercapai dalam 0,01 px. Kunjungan ke dekat meja memakai toleransi 68 px. Semua segmen diperiksa ulang dengan `lineClear`.
- Adaptor eksperimen memproyeksikan `plan.clear` ke petak, memilih titik bebas terdekat, menghubungkan kembali posisi piksel dan memendekkan jalur. Pembuatan peta tersebut memakan 6 dan 7 ms (32 px) atau 37 dan 48 ms (12 px). BFS mengisi cache saat pencarian. Biaya pembuatan peta terpisah dari median.
- Ini satu putaran per lantai. Hasil dipengaruhi perangkat, urutan dan cache. Grid 32 px memberi median lebih rendah. Perbedaan algoritme, resolusi dan titik akhir kunjungan ikut memengaruhi hasil. Angka ini belum mengukur FPS, kelancaran animasi atau waktu perjalanan pengguna.

## Dampak migrasi

Kedua JSON Tiled memakai petak 32 px dengan ukuran 62 × 72 dan 62 × 52. Masing-masing berisi sembilan layer objek dan daftar tileset kosong. [Pembaca denah](../js/systems/plan.js) membangun batas dari dinding, bukaan, tangga dan kotak benturan furnitur, lalu memberi jarak bebas 10 px. Kursi mengikuti offset piksel. [Scene](../js/scenes/OfficeScene.js) mengatur kedalaman objek, kaki, bangku bebas dan perpindahan antarlantai sendiri.

1. **Biaya rendah untuk eksperimen renderer** — uji Canvas, tekstur dinamis, kamera, zoom, sentuhan dan profil di desktop serta perangkat fisik. Profil dan editor diuji secara terbatas di sini.
2. **Biaya sedang untuk pencarian jalur saja** — pertahankan objek Tiled sebagai sumber tunggal. Bangun ulang proyeksi setelah denah disimpan atau diimpor. Uji bukaan sempit, sofa, rotasi kursi, pergeseran 1 px dan posisi awal bebas. Siapkan jalur cadangan bila proyeksi gagal.
3. **Biaya tinggi untuk penggantian penuh** — perlu menyelaraskan gerak bebas, kecepatan, empat arah, urutan gambar, titik duduk, tangga, penyimpanan denah dan validasi worker. Layer benturan dan bobot tile Grid Engine belum tersedia langsung di peta. Jangan ubah 45 ID, format profil atau API lama untuk kebutuhan eksperimen.

## Tinjauan referensi

| Sumber pada revisi yang dibaca | Lisensi yang ditemukan | Penerapan yang relevan |
| --- | --- | --- |
| [TinyFloor](https://github.com/JittoJoseph/TinyFloor/blob/838334f84874a832a617938a545a85c33949cff0/app-frontend/src/lib/deskCard.ts) | AGPL-3.0 | Pisahkan status kartu meja dari penempatannya di layar. |
| [tilework](https://github.com/guhcostan/tilework/blob/d9c9faabe3700377e31f84e18f64fa3e2ef7b072/web/src/game/art/pixel.ts) | AGPL-3.0 | Gunakan palet dan primitif gambar bersama untuk detail lingkungan. |
| [grid-engine](https://github.com/Annoraaq/grid-engine/blob/ddb9b61f86d3c656c3b160ea8afc5acea6067705/src/GridEngine.ts) | Apache-2.0 | Evaluasi navigasi terpisah dari plugin scene dan urutan kedalaman sprite. |
| [SkyOffice](https://github.com/kevinshen56714/SkyOffice/blob/3f66b8bffad889ee9fc2340f9bcad28146299f47/client/src/items/Chair.ts) | MIT | Bedakan interaksi kursi bebas dari reservasi. |
| [the-office](https://github.com/ashawareb/the-office/blob/67d087ff8bbf9cdbb1e486d3cd00654162653515/web/src/game/scenes/OfficeScene.ts) | Lisensi repositori belum teridentifikasi | Bedakan pose duduk dan status bergerak. Hindari menyalin kode dan aset. |
| [pixelarticons](https://github.com/halfmage/pixelarticons/blob/c9ecc2da61afde85dbe539025e3d931c6152ad75/svg/coffee.svg) | MIT | Gunakan ikon berukuran 24 px dan sertakan lisensi bila diadopsi. |
| [Pixelify-Sans](https://github.com/eifetx/Pixelify-Sans/blob/39df74aba80df8157546034b878e8be1eb565ced/OFL.txt) | OFL-1.1 | Uji font lokal pada judul pendek dan pertahankan keterbacaan isi. |

## Mengulang eksperimen

Jalankan dari akar proyek dengan Chrome dan Node 22.7+ pada cabang eksperimen. Perintah pertama memerlukan akses npm. Dependensi berada di folder sementara. Tidak perlu menjalankan server atau mengisi token.

```powershell
$lab = Join-Path ([IO.Path]::GetTempPath()) 'sireja-lab-45a-4f5d56f'
npm.cmd install --prefix "$lab" --no-save --ignore-scripts --no-fund --no-audit phaser@4.0.0 phaser-latest@npm:phaser@4.3.0 grid-engine@2.55.1 playwright-core@1.56.1
node tools/audit-engine.mjs "$lab"
node --test "tests/*.mjs"
```
