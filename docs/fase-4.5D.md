# Kontrak real-time · Fase 4.5D

[Kontrak JavaScript dan tipe JSDoc](../contracts/realtime.js) hanya dimuat oleh [simulasi Node](../tests/realtime.mjs). Paket situs mengecualikan folder `contracts/`, `tools/` dan `tests/`. Belum ada sambungan langsung, permintaan izin perangkat, ataupun penetapan zona untuk kantor asli.

## Batas data

- [Office](../js/network/office.js) menyimpan status reservasi, sesi dan profil. [OfficeRepository](../js/network/repository.js) menyediakan `getDesks`, `login`, `createReservation`, `cancelReservation`, `saveAvatar` dan `subscribeUpdates`. Implementasinya adalah `GasSheetsAdapter` dan `MockAdapter`. Langganan menerima fungsi penyegaran dan mengembalikan fungsi berhenti.
- Peta memegang geometri dan arah kursi. Kunci penghubung adalah ID meja asli. Hari reservasi mengikuti WIB. Peta, token, lokasi GPS, profil, nama pegawai dan catatan tidak disertakan dalam pesan real-time.
- [Event bus](../js/events.js) mengirim pesan lokal secara sinkron. `bus.on({...})` mengembalikan fungsi untuk melepas kelompok pendengar. Event UI dan scene tetap lokal. Jangan meneruskan semua event ke jaringan.

| Event lokal | Pengirim → penerima | Isi |
| --- | --- | --- |
| `office:changed` | Office → UI dan scene | Baca ulang status bersama, termasuk proses yang masih berjalan |
| `desk:selected`, `desk:hover` | Scene → UI | Objek meja, atau nilai kosong untuk mengakhiri sorotan |
| `desk:visit`, `floor:request` | UI → scene | Meja yang dituju atau nomor lantai |
| `floor:changed`, `avatar:arrived` | Scene → UI | Denah aktif atau ID meja tujuan |
| `view:changed` | Scene → UI | Proyeksi layar untuk label. Hanya berlaku dalam frame saat ini |
| `layout:applied`, `editor:active`, `asset:preview` | Editor → scene | Denah dan lantai, status editor, atau pratinjau lokal |

## RealtimeMessage

`simulate(bus, message, plans, day, recipient)` memeriksa bentuk pesan dan mengirim salinan melalui event `realtime:<type>`. Properti tambahan ditolak. Gunakan pengenal rekaan dalam simulasi.

| type | Kolom selain type | Aturan |
| --- | --- | --- |
| `presence` | `peer`, `online` | Pengenal sementara dan status boolean, terpisah dari pemesanan |
| `position` | `peer`, `floor`, `x`, `y` | Posisi kaki dalam piksel dunia yang dapat dilalui. [Varian 6D](fase-6D.md#alur-posisi) juga memuat `row` dan `seat` dengan validasi tersendiri. |
| `cursor` | `peer`, `floor`, `x`, `y` | Titik dalam batas peta. Kursor boleh berada di atas furnitur |
| `desk:changed` | `deskId`, `day` | ID sah dan hari aktif. Minta pembacaan ulang dari adaptor. Pesan tidak menentukan kepemilikan |
| `talk:request` | `peer`, `recipient` | Hanya diteruskan ke penerima yang berbeda dari pengirim. Tidak membuka panggilan |

Pengujian memakai poligon dari layer `ruang` dan peran zona sintetis. `sharedZone` mensyaratkan lantai dan poligon yang sama. Zona `meeting` memakai batas ruangan. Zona `proximity` juga memerlukan ambang jarak piksel dari pemanggil. Zona `quiet`, zona tumpang tindih dan area di luar zona tidak menghasilkan kecocokan. Kecocokan tidak menyatakan persetujuan berbicara.

## VoiceCallService

Implementasi `disabledVoice` mengembalikan `false` dari `joinRoom(zone)`, `toggleMic(enabled)` dan `shareScreen(enabled)`. Fungsi `leaveRoom()` aman dipanggil berulang. Simulasi tidak mengaktifkan mikrofon, kamera, berbagi layar, WebSocket atau WebRTC.

## Batas fase berikutnya

Saat fase 6 disetujui, tinjau penggantian sumber `subscribeUpdates` dan penanganan koneksi terputus. Identitas, hak akses ruangan, persetujuan, urutan pesan dan pembatasan frekuensi belum diimplementasikan. Validasi lokal dalam simulasi belum mencakup autentikasi server.

Jalankan `node tests/realtime.mjs` untuk uji kontrak atau `node --test "tests/*.mjs"` untuk seluruh regresi. Tidak diperlukan jaringan, token atau akun Google.
