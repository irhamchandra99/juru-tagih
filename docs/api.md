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
| [`GET /api/pesan`](#get-apipesan) | Ya | 200 |
| [`POST /api/demo/reset`](#post-apidemoreset) | Ya, akun demo | 200 |
| [`GET /api/health/data`](#get-apihealthdata) | Tidak | 200 |

Bagian terakhir, [Fungsi untuk BE Agent](#fungsi-untuk-be-agent), tidak dipakai FE.

### Daftar kode error

| Status | `kode` | Arti |
| --- | --- | --- |
| 400 | `input_tidak_valid` | Isian salah. `pesan` menjelaskan yang mana |
| 401 | `belum_masuk` | Belum login atau sesi habis |
| 403 | `bukan_akun_demo` | Reset hanya untuk akun demo |
| 404 | `tidak_ditemukan` | Tidak ada, atau milik warung lain |
| 409 | `kasbon_selesai` | Kasbon sudah lunas atau diikhlaskan |
| 409 | `pelanggan_dihentikan` | Pelanggan tidak boleh menambah kasbon |
| 409 | `melewati_batas` | Total utang akan melewati batas kasbon |
| 409 | `kasbon_belum_telat` | Kasbon belum lewat janji bayar |
| 409 | `bukan_level_1` | Pengingat otomatis hanya untuk level 1 |
| 409 | `di_luar_jam_kirim` | Di luar pukul 08.00-20.00 WIB |
| 409 | `draf_belum_disetujui` | Draf masih menunggu keputusan pemilik |
| 409 | `draf_ditolak` | Draf sudah ditolak |
| 409 | `draf_sudah_dikirim` | Draf sudah pernah dikirim |
| 409 | `draf_tanpa_kasbon` | Draf tidak menyangkut satu kasbon |
| 500 | `gagal_server` | Gangguan server. Tampilkan tombol coba lagi |
| 503 | `layanan_belum_siap` | Env server belum diisi |

Kode dari `kasbon_belum_telat` sampai `draf_tanpa_kasbon` berasal dari pengiriman pesan, jadi hanya muncul di endpoint BE Agent.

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

## GET /api/pesan

Isi layar HP pelanggan, pesan terbaru di atas. Tambahkan `?pelanggan_id=<uuid>` untuk satu pelanggan saja.

```json
{
  "data": [
    {
      "id": "66666666-6666-4666-8666-666666666666",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "nama_pelanggan": "Pak Budi",
      "isi": "Terima kasih atas cicilannya, Pak Budi.",
      "dikirim_pada": "2026-12-26T03:00:00+00:00",
      "link_tagihan": "/tagihan/TOKEN-CONTOH-PALSU"
    }
  ]
}
```

`link_tagihan` adalah path di web yang sama, atau `null` kalau pesan tidak menyangkut satu kasbon. Pelanggan yang tidak ada atau milik warung lain menghasilkan daftar kosong, bukan 404.

Error: 400 kalau `pelanggan_id` bukan UUID, 401.

## POST /api/demo/reset

Mengembalikan data demo ke kondisi awal, untuk tombol "Reset data demo". Tidak perlu body.

```json
{ "data": { "reset": true } }
```

- Semua pelanggan, kasbon, pembayaran, pesan, draf, dan tugas agent di warung demo diganti.
- `id` pelanggan dan kasbon serta link tagihan ikut berubah. Muat ulang data setelah reset, dan jangan menyimpan id lama.
- Kalau gagal, data sebelumnya tetap utuh.

Error: 401, 403 `bukan_akun_demo`.

## GET /api/health/data

Pemeriksaan env. Respons ini tidak memakai bungkus `data`.

```json
{ "package": "@juru-tagih/backend-data", "envTerisi": true }
```

## Fungsi untuk BE Agent

Semua fungsi menerima **client sesi** dari `buatClientSesi()` sebagai parameter pertama. Jangan memakai client admin: client itu melewati RLS, dan kedua fungsi pengiriman menolaknya.

### Aturan wajib

1. **Draf baru wajib berstatus `menunggu`.** Database menolak draf yang langsung dibuat dengan status lain. `warung_id` juga wajib diisi, ambil dari `ambilWarungId`.
2. **Agent tidak boleh punya tool untuk mengubah status draf.** Status hanya berubah lewat `PATCH /api/draf/:id` yang dipicu klik pemilik. Agent dan pemilik memakai sesi yang sama, jadi database tidak bisa membedakan keduanya. Aturan ini hanya bisa dijaga di kode BE Agent.
3. **Kalau `kirimPengingat` ditolak dengan `di_luar_jam_kirim` (JT414), simpan pesannya sebagai draf level 1** dengan `kasbon_id` yang sama, beserta peringatan jam. Jangan mencoba ulang sampai jamnya masuk.
4. **Data untuk Gemini tidak boleh memuat `token_tagihan` dan `nomor_wa`.** `ambilKasbonTelat` mengembalikan `token_tagihan`, dan `ambilRiwayatPelanggan` mengembalikan keduanya. Buang dulu sebelum menjadi hasil tool, karena hasil tool ikut terkirim ke Gemini. Jangan juga menyimpannya di `langkah_agent`.

Contoh membuang isian terlarang:

```ts
import { skemaKasbonTelat } from "@juru-tagih/shared";

const untukGemini = skemaKasbonTelat.omit({ token_tagihan: true }).array();
const hasil = untukGemini.parse(await ambilKasbonTelat(supabase));
```

### Daftar fungsi

| Fungsi | Import dari `@juru-tagih/backend-data/` | Parameter setelah client | Hasil |
| --- | --- | --- | --- |
| `ambilKasbonTelat` | `queries/kasbon` | - | `KasbonTelat[]`, urut dari level lalu keterlambatan tertinggi |
| `ambilRiwayatPelanggan` | `queries/pelanggan` | `pelangganId` | `RiwayatPelanggan`, atau `null` kalau tidak ditemukan |
| `ambilWarungId` | `queries/warung` | - | Id warung, atau `null` |
| `kirimPengingat` | `queries/pesan` | `kasbonId`, `isi` | `HasilKirim` |
| `kirimPesanDraf` | `queries/pesan` | `drafId` | `HasilKirim` |

`kirimPengingat` hanya untuk pelanggan level 1 dan tidak butuh persetujuan. Fungsi ini tidak membatasi jumlah pengingat untuk kasbon yang sama.

`kirimPesanDraf` mengirim isi draf yang sudah `disetujui`, lalu mengubah statusnya menjadi `dijalankan`. Keduanya terjadi bersamaan atau batal semuanya. Satu draf hanya bisa terkirim satu kali, dan jam kirim tidak dibatasi karena pemilik sendiri yang menyetujui.

### Hasil pengiriman

Penolakan dikembalikan sebagai hasil, bukan dilempar. Gangguan lain, misalnya database mati, tetap dilempar sebagai error.

```ts
type HasilKirim =
  | { terkirim: true; pesan: Pesan }
  | { terkirim: false; status: number; kode: KodeError; alasan: string };
```

`alasan` aman ditampilkan. Di handler API, hasil penolakan bisa langsung dibalas:

```ts
const hasil = await kirimPesanDraf(supabase, drafId);
if (!hasil.terkirim) return balasError(hasil.status, hasil.kode, hasil.alasan);
```

`balasError` ada di `@juru-tagih/backend-data/api/respons`.

### Kode penolakan

| SQL | Status | `kode` | `kirimPengingat` | `kirimPesanDraf` | Arti |
| --- | --- | --- | --- | --- | --- |
| JT400 | 400 | `input_tidak_valid` | Ya | Ya | Isi pesan kosong |
| JT404 | 404 | `tidak_ditemukan` | Ya | Ya | Kasbon atau draf tidak ada, atau milik warung lain |
| JT409 | 409 | `kasbon_selesai` | Ya | Ya | Kasbon sudah lunas atau diikhlaskan |
| JT412 | 409 | `kasbon_belum_telat` | Ya | - | Kasbon belum lewat janji bayar |
| JT413 | 409 | `bukan_level_1` | Ya | - | Level pelanggan bukan 1 |
| JT414 | 409 | `di_luar_jam_kirim` | Ya | - | Di luar pukul 08.00-20.00 WIB. Tepat 20.00.00 masih boleh |
| JT415 | 409 | `draf_belum_disetujui` | - | Ya | Draf masih `menunggu` |
| JT416 | 409 | `draf_ditolak` | - | Ya | Draf `ditolak` |
| JT417 | 409 | `draf_sudah_dikirim` | - | Ya | Draf `dijalankan` atau sudah punya pesan |
| JT418 | 409 | `draf_tanpa_kasbon` | - | Ya | `kasbon_id` draf kosong |
