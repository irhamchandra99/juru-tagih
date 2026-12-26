# API BE Data

Semua endpoint BE Data yang sudah jadi. Skema Zod dan tipenya bisa diimpor dari `@juru-tagih/shared`, termasuk di komponen client.

Semua contoh memakai data fiktif dan token palsu.

## Aturan umum

- Berhasil: `{ "data": ... }`. Gagal: `{ "error": { "kode": "...", "pesan": "..." } }`.
- Pakai `kode` untuk logika program. `pesan` sudah berbahasa Indonesia dan boleh langsung ditampilkan.
- Body dikirim sebagai JSON. Isian yang tidak dikenal ditolak dengan 400.
- Uang selalu rupiah dalam bilangan bulat, paling besar 1.000.000.000 per isian.
- Tanggal memakai `YYYY-MM-DD` dan dihitung dalam zona Asia/Jakarta. Waktu memakai ISO 8601.
- Sesi login disimpan di cookie. Browser mengirimnya otomatis lewat `fetch` ke alamat yang sama.

| Endpoint | Login | Berhasil |
| --- | --- | --- |
| [`POST /api/demo/masuk`](#post-apidemomasuk) | Tidak | 200 |
| [`GET /api/pelanggan`](#get-apipelanggan) | Ya | 200 |
| [`POST /api/pelanggan`](#post-apipelanggan) | Ya | 201 |
| [`GET /api/pelanggan/:id`](#get-apipelangganid) | Ya | 200 |
| [`POST /api/kasbon`](#post-apikasbon) | Ya | 201 |
| [`GET /api/tagihan/:token`](#get-apitagihantoken) | Tidak | 200 |
| [`POST /api/tagihan/:token/bayar`](#post-apitagihantokenbayar) | Tidak | 200 |
| [`GET /api/health/data`](#get-apihealthdata) | Tidak | 200 |

### Daftar kode error

| Status | `kode` | Arti |
| --- | --- | --- |
| 400 | `input_tidak_valid` | Isian salah. `pesan` menjelaskan yang mana |
| 401 | `belum_masuk` | Belum login atau sesi habis |
| 404 | `tidak_ditemukan` | Tidak ada, atau milik warung lain |
| 409 | `kasbon_selesai` | Kasbon sudah lunas atau diikhlaskan |
| 409 | `pelanggan_dihentikan` | Pelanggan tidak boleh menambah kasbon |
| 409 | `melewati_batas` | Total utang akan melewati batas kasbon |
| 500 | `gagal_server` | Gangguan server. Tampilkan tombol coba lagi |
| 503 | `layanan_belum_siap` | Env server belum diisi |

Semua endpoint selain health bisa membalas 500 dan 503, jadi keduanya tidak diulang di bawah.

## POST /api/demo/masuk

Masuk ke akun demo, untuk tombol "Coba akun demo". Tidak perlu body. Cookie sesi dipasang otomatis.

```json
{ "data": { "masuk": true } }
```

## GET /api/pelanggan

Daftar pelanggan, urut dari level tertinggi lalu nama.

```json
{
  "data": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "nama": "Pak Budi",
      "total_sisa": 120000,
      "jumlah_telat": 3,
      "level": 2
    }
  ]
}
```

`level` bernilai 0 sampai 3. `total_sisa` hanya menghitung kasbon `belum_lunas`.

Error: 401.

## POST /api/pelanggan

| Isian | Aturan |
| --- | --- |
| `nama` | Wajib, paling panjang 100 karakter |
| `nomor_wa` | Diawali 08, 628, atau +628. Spasi dan tanda hubung boleh |
| `batas_kasbon` | Bilangan bulat, minimal 0 |

```json
{ "nama": "Bu Contoh", "nomor_wa": "0800-0000-0009", "batas_kasbon": 300000 }
```

Respons 201. Nomor disimpan dalam bentuk 628xx, dan warung diambil dari sesi.

```json
{
  "data": {
    "id": "22222222-2222-4222-8222-222222222222",
    "warung_id": "33333333-3333-4333-8333-333333333333",
    "nama": "Bu Contoh",
    "nomor_wa": "6280000000009",
    "batas_kasbon": 300000,
    "status": "aktif",
    "dibuat_pada": "2026-12-26T03:00:00+00:00"
  }
}
```

`status` bernilai `aktif` atau `dihentikan`.

Error: 400, 401, 404 kalau akun belum punya warung.

## GET /api/pelanggan/:id

Satu pelanggan beserta seluruh kasbonnya, kasbon terbaru di atas.

```json
{
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "warung_id": "33333333-3333-4333-8333-333333333333",
    "nama": "Pak Budi",
    "nomor_wa": "6280000000002",
    "batas_kasbon": 500000,
    "status": "aktif",
    "dibuat_pada": "2026-12-26T03:00:00+00:00",
    "total_sisa": 120000,
    "jumlah_telat": 3,
    "level": 2,
    "kasbon": [
      {
        "id": "44444444-4444-4444-8444-444444444444",
        "pelanggan_id": "11111111-1111-4111-8111-111111111111",
        "barang": "Beras 10 kg dan minyak goreng",
        "nominal": 200000,
        "sisa": 120000,
        "janji_bayar": "2026-12-12",
        "status": "belum_lunas",
        "selesai_pada": null,
        "token_tagihan": "TOKEN-CONTOH-PALSU",
        "dibuat_pada": "2026-11-28T03:00:00+00:00",
        "telat": true,
        "hari_telat": 14,
        "pembayaran": [
          { "nominal": 50000, "dibayar_pada": "2026-12-16T03:00:00+00:00" },
          { "nominal": 30000, "dibayar_pada": "2026-12-22T03:00:00+00:00" }
        ]
      }
    ]
  }
}
```

- Contoh di atas dipotong. `jumlah_telat` 3 berarti ada kasbon telat lain di daftar aslinya.
- `status` kasbon bernilai `belum_lunas`, `lunas`, atau `diikhlaskan`.
- `telat` juga bisa `true` untuk kasbon yang sudah lunas, kalau pelunasannya lewat janji bayar.
- `token_tagihan` dipakai untuk membuat link tagihan. Perlakukan seperti rahasia: siapa pun yang memegangnya bisa membuka tagihan itu.

Error: 401, 404.

## POST /api/kasbon

| Isian | Aturan |
| --- | --- |
| `pelanggan_id` | UUID pelanggan milik warung sendiri |
| `barang` | Wajib, paling panjang 200 karakter |
| `nominal` | Bilangan bulat, minimal 1 |
| `janji_bayar` | `YYYY-MM-DD`, paling cepat hari ini |

```json
{
  "pelanggan_id": "11111111-1111-4111-8111-111111111111",
  "barang": "Telur 1 kg",
  "nominal": 30000,
  "janji_bayar": "2027-01-10"
}
```

Respons 201. Sisa awal sama dengan nominal.

```json
{
  "data": {
    "id": "55555555-5555-4555-8555-555555555555",
    "pelanggan_id": "11111111-1111-4111-8111-111111111111",
    "barang": "Telur 1 kg",
    "nominal": 30000,
    "sisa": 30000,
    "janji_bayar": "2027-01-10",
    "status": "belum_lunas",
    "selesai_pada": null,
    "token_tagihan": "TOKEN-CONTOH-PALSU",
    "dibuat_pada": "2026-12-26T03:00:00+00:00"
  }
}
```

Error: 400, 401, 404, 409 `pelanggan_dihentikan`, 409 `melewati_batas`. Total utang yang tepat sama dengan batas masih diterima.

## GET /api/tagihan/:token

Rincian satu tagihan untuk halaman publik, tanpa login.

```json
{
  "data": {
    "nama_warung": "Warung Contoh",
    "nama_pelanggan": "Pak Budi",
    "barang": "Beras 10 kg dan minyak goreng",
    "nominal": 200000,
    "sisa": 120000,
    "janji_bayar": "2026-12-12",
    "status": "belum_lunas",
    "pembayaran": [
      { "nominal": 50000, "dibayar_pada": "2026-12-16T03:00:00+00:00" },
      { "nominal": 30000, "dibayar_pada": "2026-12-22T03:00:00+00:00" }
    ]
  }
}
```

Error: 404.

## POST /api/tagihan/:token/bayar

Pembayaran **simulasi**, tanpa login. Tampilkan label "simulasi" di halaman.

| Isian | Aturan |
| --- | --- |
| `nominal` | Bilangan bulat, dari 1 sampai sisa utang |

```json
{ "nominal": 50000 }
```

```json
{
  "data": { "simulasi": true, "dibayar": 50000, "sisa": 70000, "status": "belum_lunas" }
}
```

`status` menjadi `lunas` kalau `sisa` sudah 0.

Error: 400, 404, 409 `kasbon_selesai`.

Nonaktifkan tombol bayar selama permintaan berjalan. Dua cicilan yang terkirim dobel dianggap dua pembayaran, selama sisanya masih cukup.

## GET /api/health/data

Pemeriksaan env. Respons ini tidak memakai bungkus `data`.

```json
{ "package": "@juru-tagih/backend-data", "envTerisi": true }
```
