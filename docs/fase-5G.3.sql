-- SIREJA V2, 5G.3. Rancangan PostgreSQL untuk ditinjau, belum diterapkan.
-- Tanpa data, akun, hak aplikasi, fungsi impor atau koneksi ke sistem lain.
-- Pemeriksaan fase ini hanya mengurai teks SQL. Lihat fase-5G.3.md.
BEGIN;

CREATE SCHEMA sireja;
REVOKE ALL ON SCHEMA sireja FROM PUBLIC;

CREATE TABLE sireja.pegawai (
    pegawai_id text PRIMARY KEY CHECK (btrim(pegawai_id) <> '' AND pegawai_id = btrim(pegawai_id)),
    nama_tampil text NOT NULL CHECK (btrim(nama_tampil) <> ''),
    aktif boolean NOT NULL DEFAULT false
);

-- Hanya identitas yang telah dipetakan dan disetujui. Token lama tidak disalin.
CREATE TABLE sireja.identitas_sso (
    penerbit text NOT NULL CHECK (btrim(penerbit) <> ''),
    subjek text NOT NULL CHECK (btrim(subjek) <> ''),
    pegawai_id text NOT NULL REFERENCES sireja.pegawai,
    PRIMARY KEY (penerbit, subjek),
    UNIQUE (pegawai_id, penerbit)
);

CREATE TABLE sireja.hak_akses (
    pegawai_id text NOT NULL REFERENCES sireja.pegawai,
    peran text NOT NULL CHECK (peran IN ('pegawai', 'editor', 'pengelola_akses')),
    PRIMARY KEY (pegawai_id, peran)
);

-- Validasi daftar kolom dan batas JSON V1/V2 400 unit UTF-16 dilakukan di layanan.
CREATE TABLE sireja.profil (
    pegawai_id text PRIMARY KEY REFERENCES sireja.pegawai,
    avatar jsonb NOT NULL CHECK (jsonb_typeof(avatar) = 'object' AND NOT (avatar ? 'note')),
    versi bigint NOT NULL DEFAULT 1 CHECK (versi > 0),
    diperbarui_pada timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE TABLE sireja.meja (
    meja_id text PRIMARY KEY CHECK (meja_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    lantai smallint NOT NULL CHECK (lantai IN (1, 2)),
    ruang text NOT NULL CHECK (btrim(ruang) <> ''),
    aktif boolean NOT NULL DEFAULT false
);

CREATE TABLE sireja.reservasi (
    reservasi_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pegawai_id text NOT NULL REFERENCES sireja.pegawai,
    meja_id text NOT NULL REFERENCES sireja.meja,
    dipesan_pada timestamptz NOT NULL DEFAULT statement_timestamp(),
    tanggal_wib date GENERATED ALWAYS AS ((dipesan_pada AT TIME ZONE 'Asia/Jakarta')::date) STORED,
    status text NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'batal')),
    dibatalkan_pada timestamptz,
    catatan text CHECK (char_length(catatan) BETWEEN 1 AND 48),
    -- Kunci stabil per baris dalam ekspor beku atau per perintah pesan baru.
    referensi_impor text UNIQUE CHECK (btrim(referensi_impor) <> ''),
    permintaan_id uuid,
    UNIQUE (pegawai_id, permintaan_id),
    CHECK ((referensi_impor IS NULL) <> (permintaan_id IS NULL)),
    CHECK (dibatalkan_pada IS NULL OR dibatalkan_pada >= dipesan_pada),
    CHECK ((status = 'aktif' AND dibatalkan_pada IS NULL) OR
           (status = 'batal' AND catatan IS NULL AND
            (dibatalkan_pada IS NOT NULL OR referensi_impor IS NOT NULL)))
);

-- Riwayat batal tidak menghalangi pemesanan ulang. Baris lama tetap terkait harinya.
CREATE UNIQUE INDEX satu_meja_per_pegawai
    ON sireja.reservasi (tanggal_wib, pegawai_id) WHERE status = 'aktif';
CREATE UNIQUE INDEX satu_pegawai_per_meja
    ON sireja.reservasi (tanggal_wib, meja_id) WHERE status = 'aktif';

-- Tidak menyimpan nilai cookie, token SSO, kata sandi atau koordinat.
CREATE TABLE sireja.sesi (
    sid_verifikasi bytea PRIMARY KEY CHECK (octet_length(sid_verifikasi) > 0),
    pegawai_id text NOT NULL REFERENCES sireja.pegawai,
    mulai timestamptz NOT NULL DEFAULT statement_timestamp(),
    aktivitas_terakhir timestamptz NOT NULL,
    berakhir timestamptz NOT NULL,
    editor_sampai timestamptz,
    dicabut_pada timestamptz,
    CHECK (berakhir > mulai AND berakhir <= mulai + interval '8 hours'),
    CHECK (aktivitas_terakhir >= mulai AND aktivitas_terakhir < berakhir),
    CHECK (editor_sampai IS NULL OR (editor_sampai > mulai AND editor_sampai <= berakhir)),
    CHECK (dicabut_pada IS NULL OR dicabut_pada >= mulai)
);
CREATE INDEX sesi_pegawai ON sireja.sesi (pegawai_id) WHERE dicabut_pada IS NULL;

CREATE TABLE sireja.audit (
    audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    terjadi_pada timestamptz NOT NULL DEFAULT statement_timestamp(),
    korelasi_id uuid NOT NULL,
    pelaku_id text REFERENCES sireja.pegawai,
    jenis text NOT NULL CHECK (jenis IN ('masuk', 'keluar', 'cabut_sesi', 'ubah_akses',
        'pesan', 'batal', 'ubah_profil', 'ubah_catatan', 'impor')),
    hasil text NOT NULL CHECK (hasil IN ('berhasil', 'ditolak', 'gagal')),
    reservasi_id uuid REFERENCES sireja.reservasi
);

REVOKE ALL ON ALL TABLES IN SCHEMA sireja FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA sireja FROM PUBLIC;
COMMIT;
