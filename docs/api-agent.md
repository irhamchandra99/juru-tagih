# API BE Agent

Semua endpoint BE Agent yang sudah siap dipakai FE. Skema Zod dan tipenya bisa diimpor dari `@juru-tagih/shared`, termasuk di komponen client (`"use client"`).

Semua contoh memakai data fiktif.

## Aturan umum

- Endpoint JSON memakai format yang sama dengan BE Data: berhasil `{ "data": ... }`, gagal `{ "error": { "kode": "...", "pesan": "..." } }`.
- Khusus `POST /api/agent` yang lolos validasi awal membalas stream **Server-Sent Events (`text/event-stream`)**. Error sebelum stream dimulai tetap dibalas JSON biasa.
- Pakai `kode` untuk logika program. `pesan` sudah berbahasa Indonesia dan boleh langsung ditampilkan.
- Body dikirim sebagai JSON. Isian yang tidak dikenal ditolak dengan `400 input_tidak_valid`.
- Sesi login memakai cookie Supabase (sama dengan BE Data). Browser mengirimnya otomatis lewat `fetch` ke alamat yang sama.
- Demi keamanan, `token_tagihan` dan `nomor_wa` tidak pernah muncul di event SSE, `langkah_agent`, `GET /api/agent/:id`, `GET /api/draf`, maupun `PATCH /api/draf/:id`.

| Endpoint | Login | Berhasil |
| --- | --- | --- |
| [`POST /api/agent`](#post-apiagent) | Ya | 200 (`text/event-stream`) |
| [`GET /api/agent`](#get-apiagent) | Ya | 200 (JSON) |
| [`GET /api/agent/:id`](#get-apiagentid) | Ya | 200 (JSON) |
| [`GET /api/draf`](#get-apidraf) | Ya | 200 (JSON) |
| [`PATCH /api/draf/:id`](#patch-apidrafid) | Ya | 200 (JSON) |
| [`GET /api/health/agent`](#get-apihealthagent) | Tidak | 200 (JSON) |

### Daftar kode error

| Konteks | Status | `kode` | Arti |
| --- | --- | --- | --- |
| HTTP JSON | 400 | `input_tidak_valid` | Body atau query tidak valid, teks JSON, atau melanggar etika pesan. `pesan` menjelaskan bagian yang salah |
| HTTP JSON | 401 | `belum_masuk` | Belum login atau sesi habis |
| HTTP JSON | 404 | `tidak_ditemukan` | Warung, tugas, draf, atau kasbon tidak ditemukan (atau milik warung lain) |
| HTTP JSON | 409 | `draf_ditolak` | Draf sudah ditolak sebelumnya |
| HTTP JSON | 409 | `draf_sudah_dikirim` | Draf sudah dijalankan atau sedang diproses (misalnya akibat klik ganda) |
| HTTP JSON | 409 | `draf_tanpa_kasbon` | Draf tidak menyangkut satu kasbon sehingga tidak bisa mengirim pesan atau mengikhlaskan |
| HTTP JSON | 409 | `kasbon_selesai` | Kasbon target sudah lunas atau sudah diikhlaskan |
| HTTP JSON | 500 | `gagal_server` | Gangguan server. Tampilkan tombol coba lagi |
| HTTP JSON | 503 | `layanan_belum_siap` | Env database atau konfigurasi model AI di server belum diisi |
| Event SSE `error` | 200 (stream) | `ai_gagal` | Model AI gagal, timeout 55 detik, dibatalkan, atau gangguan jaringan/provider. `tugas_agent` otomatis ditandai `"gagal"`; tampilkan tombol coba lagi |
| Event SSE `error` | 200 (stream) | `kuota_ai_habis` | Kuota / batas permintaan AI habis (429 / `RESOURCE_EXHAUSTED`). `tugas_agent` otomatis ditandai `"gagal"`; tampilkan pesan jelas dan tombol coba lagi |

## POST /api/agent

Menjalankan satu instruksi penagihan oleh AI agent dan mengirim rencana serta tiap langkah tool secara bertahap lewat SSE (`text/event-stream`). Batas eksekusi route: `maxDuration = 60` detik, dengan pengaman timeout internal agent **55 detik** (serta propagasi pembatalan jika klien memutus koneksi) dan maksimal 15 langkah agent per instruksi.

### Permintaan

| Isian | Aturan |
| --- | --- |
| `instruksi` | Wajib, teks non-kosong, paling panjang 500 karakter |

```json
{ "instruksi": "Tagih semua kasbon telat" }
```

### Error sebelum stream (HTTP JSON)

Kalau pemeriksaan awal gagal, server langsung membalas JSON `{ "error": { "kode", "pesan" } }` dan tidak membuka stream:

- `400 input_tidak_valid`: body bukan JSON valid, `instruksi` kosong/melebihi 500 karakter, atau ada field tak dikenal.
- `401 belum_masuk`: belum login.
- `404 tidak_ditemukan`: akun belum punya warung (`"Akun ini belum punya warung."`).
- `503 layanan_belum_siap`: env Supabase atau env provider AI belum terisi.
- `500 gagal_server`: gagal membuat catatan tugas di database.

### Format stream SSE

Header respons saat berhasil:

```text
HTTP/1.1 200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: private, no-cache, no-transform
Connection: keep-alive
```

Setiap event dikirim dengan format standar SSE (dipisahkan baris kosong `\n\n`):

```text
event: <nama_event>
data: <json_satu_baris>

```

Tipe lengkap semua event tersedia di `@juru-tagih/shared` sebagai `EventAgent` dan `skemaEventAgent`.

### Daftar 6 event SSE

#### 1. `tugas_dibuat`

Selalu menjadi event pertama setelah baris `tugas_agent` dibuat di database. Simpan `tugas_id` supaya halaman bisa memuat ulang log lewat `GET /api/agent/:id`.

```text
event: tugas_dibuat
data: {"tugas_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","instruksi":"Tagih semua kasbon telat","status":"berjalan","dibuat_pada":"2026-12-26T04:00:00+00:00"}
```

#### 2. `rencana`

Dikirim sekali saat agent menuliskan rencana kerja sebelum/bersamaan dengan pemanggilan tool pertamanya.

```text
event: rencana
data: {"teks":"Rencana:\n- Cari semua kasbon yang melewati janji bayar\n- Cek riwayat dan level tiap pelanggan\n- Kirim pengingat otomatis untuk level 1, siapkan draf cicilan level 2, dan draf tindakan berisiko level 3"}
```

#### 3. `tool_mulai`

Dikirim setiap kali agent mulai memanggil sebuah tool. `urutan` bertambah urut mulai dari `1` (aman meskipun beberapa tool dipanggil paralel).

```text
event: tool_mulai
data: {"urutan":1,"nama_tool":"cariKasbonTelat","input":{}}
```

#### 4. `tool_selesai`

Dikirim segera setelah tool selesai dijalankan dan hasilnya tersimpan ke tabel `langkah_agent`. Field rahasia (`token_tagihan`, `nomor_wa`) selalu dibuang sebelum dikirim.

```text
event: tool_selesai
data: {"urutan":1,"nama_tool":"cariKasbonTelat","hasil":{"jumlah":3,"daftar":[{"id":"44444444-4444-4444-8444-444444444444","pelanggan_id":"11111111-1111-4111-8111-111111111111","nama_pelanggan":"Pak Budi","barang":"Beras 10 kg dan minyak goreng","nominal":200000,"sisa":120000,"janji_bayar":"2026-12-12","status":"belum_lunas","selesai_pada":null,"dibuat_pada":"2026-11-28T03:00:00+00:00","telat":true,"hari_telat":14,"level":2}]}}
```

#### 5. `selesai`

Event penutup saat seluruh langkah agent selesai dan status `tugas_agent` sudah diperbarui menjadi `"selesai"` di database. Setelah event ini, stream ditutup.

```text
event: selesai
data: {"tugas_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","status":"selesai","ringkasan":"Pengingat ramah untuk Bu Sari sudah dikirim. Draf pesan cicilan untuk Pak Budi dan draf pilihan tindakan untuk Pak Joko sudah masuk kotak persetujuan.","jumlah_langkah":8,"draf_dibuat":2}
```

#### 6. `error`

Event penutup jika eksekusi model AI gagal di tengah stream, melampaui pengaman timeout internal **55 detik**, dibatalkan oleh klien, atau terkena batas kuota/gangguan provider (setelah seluruh kandidat model cadangan di `GEMINI_FALLBACK_MODEL` / provider cadangan yang dikonfigurasi juga gagal atau sisa waktu di bawah 12 detik). Sebelum event ini dikirim dan stream ditutup, server selalu memperbarui baris `tugas_agent` menjadi `status: "gagal"` dengan `ringkasan` berisi pesan error bahasa Indonesia yang aman sehingga tugas tidak pernah tertinggal di status `"berjalan"`.

Kode yang dikirim pada event `error`:

- `"kuota_ai_habis"`: kuota habis atau batas permintaan (429 / `RESOURCE_EXHAUSTED`).
- `"ai_gagal"`: timeout 55 detik, eksekusi dibatalkan, gangguan jaringan/provider AI, atau kegagalan eksekusi lainnya.

```text
event: error
data: {"tugas_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","kode":"ai_gagal","pesan":"Layanan AI terlalu lama merespons (timeout). Coba lagi beberapa saat lagi."}
```

### Contoh membaca stream SSE di browser (`fetch`)

`EventSource` bawaan browser hanya mendukung `GET`, jadi gunakan `fetch` dengan `POST` lalu baca `response.body` secara bertahap:

```ts
import { skemaEventAgent, type EventAgent, type ResponsError } from "@juru-tagih/shared";

export async function jalankanAgent(
  instruksi: string,
  onEvent: (event: EventAgent) => void,
) {
  const res = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ instruksi }),
  });

  if (!res.ok) {
    const gagal = (await res.json()) as ResponsError;
    throw new Error(gagal.error.pesan);
  }
  if (!res.body) throw new Error("Stream respons tidak tersedia.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blok = buffer.split("\n\n");
    buffer = blok.pop() ?? "";

    for (const potongan of blok) {
      let namaEvent = "";
      const barisData: string[] = [];

      for (const baris of potongan.split("\n")) {
        if (baris.startsWith("event:")) namaEvent = baris.slice(6).trim();
        if (baris.startsWith("data:")) barisData.push(baris.slice(5).trim());
      }
      if (!namaEvent || barisData.length === 0) continue;

      const parsed = skemaEventAgent.safeParse({
        event: namaEvent,
        data: JSON.parse(barisData.join("\n")),
      });
      if (parsed.success) onEvent(parsed.data);
    }
  }
}
```

## GET /api/agent

Daftar tugas agent terbaru milik warung yang login, urut dari paling baru (maksimal 20 tugas). Berguna untuk menampilkan riwayat tugas atau mengambil `tugas_id` terakhir saat ruang kerja dibuka ulang.

```json
{
  "data": [
    {
      "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "instruksi": "Tagih semua kasbon telat",
      "status": "selesai",
      "ringkasan": "Pengingat ramah untuk Bu Sari sudah dikirim. Draf untuk Pak Budi dan Pak Joko sudah masuk kotak persetujuan.",
      "dibuat_pada": "2026-12-26T04:00:00+00:00"
    }
  ]
}
```

- `status` bernilai `berjalan`, `selesai`, atau `gagal`.
- `ringkasan` bernilai `null` selama tugas masih `berjalan`.

Error: 401.

## GET /api/agent/:id

Detail satu tugas agent beserta seluruh log langkah (`langkah`, urut `urutan` naik) dan semua draf terkait tugas tersebut (`draf`, termasuk draf `menunggu` dari tugas sebelumnya yang dipakai ulang saat *"Coba lagi"* dengan status terbarunya di database).

> **Catatan idempotensi saat "Coba lagi":** Jika tugas sebelumnya gagal di tengah lalu dijalankan ulang sebagai tugas baru, `simpanDraf` (dan fallback `pengingat_jam_tutup`) memakai ulang draf berstatus `menunggu` yang sudah ada lintas tugas (`duplikat: true`) alih-alih membuat draf ganda, dan `kirimPesan` tidak mengirim ulang pengingat Level 1 otomatis yang sudah terkirim untuk kasbon yang sama pada hari WIB yang sama (`terkirim: true, duplikat: true`).

```json
{
  "data": {
    "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "warung_id": "33333333-3333-4333-8333-333333333333",
    "instruksi": "Tagih semua kasbon telat",
    "status": "selesai",
    "ringkasan": "Pengingat ramah untuk Bu Sari sudah dikirim. Draf untuk Pak Budi dan Pak Joko sudah masuk kotak persetujuan.",
    "dibuat_pada": "2026-12-26T04:00:00+00:00",
    "langkah": [
      {
        "id": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        "urutan": 1,
        "nama_tool": "cariKasbonTelat",
        "input": {},
        "hasil": { "jumlah": 3, "daftar": [] },
        "dibuat_pada": "2026-12-26T04:00:01+00:00"
      }
    ],
    "draf": [
      {
        "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        "warung_id": "33333333-3333-4333-8333-333333333333",
        "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        "pelanggan_id": "11111111-1111-4111-8111-111111111111",
        "kasbon_id": "44444444-4444-4444-8444-444444444444",
        "jenis": "pesan_cicilan",
        "isi": "Halo Pak Budi, terima kasih atas cicilan yang sudah dibayarkan. Untuk sisa kasbon beras dan minyak goreng sebesar Rp120.000, apakah nyaman dicicil 2x Rp60.000 (2 Jan dan 9 Jan) atau 3x Rp40.000?",
        "level": 2,
        "status": "menunggu",
        "dibuat_pada": "2026-12-26T04:00:06+00:00",
        "nama_pelanggan": "Pak Budi",
        "status_pelanggan": "aktif",
        "batas_kasbon": 500000,
        "peringatan_jam": false,
        "kasbon": {
          "id": "44444444-4444-4444-8444-444444444444",
          "barang": "Beras 10 kg dan minyak goreng",
          "nominal": 200000,
          "sisa": 120000,
          "janji_bayar": "2026-12-12",
          "status": "belum_lunas",
          "hari_telat": 14
        },
        "kasbon_belum_lunas": [
          {
            "id": "44444444-4444-4444-8444-444444444444",
            "barang": "Beras 10 kg dan minyak goreng",
            "nominal": 200000,
            "sisa": 120000,
            "janji_bayar": "2026-12-12",
            "status": "belum_lunas",
            "hari_telat": 14
          }
        ]
      }
    ]
  }
}
```

### Perilaku saat halaman dimuat ulang (reload)

- Setiap pemanggilan tool langsung dicatat ke `langkah_agent` dan setiap draf langsung disimpan ke `draf_aksi` selama stream berlangsung.
- Untuk mempertahankan log setelah browser di-reload, simpan `tugas_id` dari event `tugas_dibuat` (misalnya di query URL) atau ambil tugas paling baru dari `GET /api/agent`, lalu panggil `GET /api/agent/:id`.
- Jika `id` bukan UUID yang valid atau milik warung lain, endpoint membalas `404 tidak_ditemukan`.
- Catatan: event `rencana` bersifat sementara saat streaming dan tidak disimpan terpisah di tabel; setelah reload, seluruh `langkah`, `draf`, dan `ringkasan` tetap tampil lengkap.

Error: 401, 404.

## GET /api/draf

Daftar draf di Kotak Persetujuan milik warung aktif, urut dari yang paling baru.

### Query parameter

| Parameter | Nilai yang diizinkan | Bawaan |
| --- | --- | --- |
| `status` | `menunggu`, `disetujui`, `ditolak`, `dijalankan`, `semua` | `menunggu` |

Jika `status` diisi nilai lain (misalnya `?status=ngawur`), server membalas `400 input_tidak_valid`.

### Respons

```json
{
  "data": [
    {
      "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "kasbon_id": "44444444-4444-4444-8444-444444444444",
      "jenis": "pesan_cicilan",
      "isi": "Halo Pak Budi, terima kasih atas cicilan yang sudah dibayarkan. Untuk sisa kasbon beras dan minyak goreng sebesar Rp120.000, apakah nyaman dicicil 2x Rp60.000 atau 3x Rp40.000?",
      "level": 2,
      "status": "menunggu",
      "dibuat_pada": "2026-12-26T04:00:06+00:00",
      "nama_pelanggan": "Pak Budi",
      "status_pelanggan": "aktif",
      "batas_kasbon": 500000,
      "peringatan_jam": false,
      "kasbon": {
        "id": "44444444-4444-4444-8444-444444444444",
        "barang": "Beras 10 kg dan minyak goreng",
        "nominal": 200000,
        "sisa": 120000,
        "janji_bayar": "2026-12-12",
        "status": "belum_lunas",
        "hari_telat": 14
      },
      "kasbon_belum_lunas": [
        {
          "id": "44444444-4444-4444-8444-444444444444",
          "barang": "Beras 10 kg dan minyak goreng",
          "nominal": 200000,
          "sisa": 120000,
          "janji_bayar": "2026-12-12",
          "status": "belum_lunas",
          "hari_telat": 14
        }
      ]
    },
    {
      "id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "88888888-8888-4888-8888-888888888888",
      "jenis": "tindakan_berisiko",
      "isi": "Pak Joko sudah 5 kali telat dengan total sisa kasbon Rp350.000. Pilihan tindakan:\n1. Stop kasbon baru\n2. Turunkan batas kasbon\n3. Minta bayar sebagian\n4. Tagih langsung\n5. Ikhlaskan",
      "level": 3,
      "status": "menunggu",
      "dibuat_pada": "2026-12-26T04:00:07+00:00",
      "nama_pelanggan": "Pak Joko",
      "status_pelanggan": "aktif",
      "batas_kasbon": 500000,
      "peringatan_jam": false,
      "kasbon": {
        "id": "88888888-8888-4888-8888-888888888888",
        "barang": "Rokok dan sembako",
        "nominal": 200000,
        "sisa": 200000,
        "janji_bayar": "2026-12-05",
        "status": "belum_lunas",
        "hari_telat": 21
      },
      "kasbon_belum_lunas": [
        {
          "id": "88888888-8888-4888-8888-888888888888",
          "barang": "Rokok dan sembako",
          "nominal": 200000,
          "sisa": 200000,
          "janji_bayar": "2026-12-05",
          "status": "belum_lunas",
          "hari_telat": 21
        },
        {
          "id": "99999999-9999-4999-8999-999999999999",
          "barang": "Gas elpiji dan kopi",
          "nominal": 150000,
          "sisa": 150000,
          "janji_bayar": "2026-12-10",
          "status": "belum_lunas",
          "hari_telat": 16
        }
      ]
    }
  ]
}
```

Penjelasan field penting:

- `jenis`:
  - `pengingat_jam_tutup`: draf level 1 yang otomatis ditahan karena agent berjalan di luar pukul 08.00-20.00 WIB.
  - `pesan_cicilan`: draf level 2 berisi pesan sopan dan tawaran jadwal cicilan.
  - `tindakan_berisiko`: draf level 3 berisi ringkasan utang dan 5 pilihan tindakan pemilik.
  - `pesan_penagihan`: draf pesan penagihan umum yang perlu persetujuan pemilik.
- `peringatan_jam`: `true` jika `jenis === "pengingat_jam_tutup"`. Tampilkan badge/peringatan jam kirim (di luar 08.00-20.00 WIB) di UI Kotak Persetujuan.
- `isi`: selalu teks bahasa Indonesia polos (tidak pernah berupa JSON).
- `kasbon`: rincian satu kasbon utama terkait `kasbon_id` (tanpa `token_tagihan`), atau `null` bila `kasbon_id` kosong.
- `kasbon_belum_lunas`: seluruh kasbon berstatus `belum_lunas` milik pelanggan tersebut, urut dari `hari_telat` tertinggi. Memudahkan tampilan ringkasan level 3 dan pemilihan `kasbon_id` saat mengirim keputusan ke `PATCH /api/draf/:id`.

Error: 400, 401.

## PATCH /api/draf/:id

Memproses keputusan pemilik warung di Kotak Persetujuan untuk satu draf berstatus `menunggu`: menyetujui (dengan atau tanpa edit teks pesan), menolak, atau menjalankan salah satu dari 5 tindakan berisiko untuk draf Level 3.

Skema permintaan dan respons tersedia di `@juru-tagih/shared` sebagai `skemaInputKeputusanDraf` (`InputKeputusanDraf`) dan `skemaHasilKeputusanDraf` (`HasilKeputusanDraf`).

### Permintaan

| Isian | Aturan |
| --- | --- |
| `keputusan` | Wajib: `"setujui"` atau `"tolak"` |
| `isi` | Opsional, teks pesan bahasa Indonesia polos hasil edit pemilik (1–2000 karakter). Divalidasi bukan JSON dan lolos pemeriksaan etika sebelum dikirim |
| `tindakan` | Wajib saat `keputusan: "setujui"` pada draf `jenis: "tindakan_berisiko"` (Level 3): `"stop_kasbon"`, `"turunkan_batas"`, `"minta_bayar_sebagian"`, `"tagih_langsung"`, atau `"ikhlaskan"`. Dilarang diisi saat `keputusan: "tolak"` atau pada draf pesan (`pengingat_jam_tutup`, `pesan_cicilan`, `pesan_penagihan`) |
| `batas_baru` | Wajib dan hanya boleh diisi saat `tindakan: "turunkan_batas"` (bilangan bulat rupiah, minimal `0`, maksimal `1.000.000.000`) |
| `kasbon_id` | Opsional, UUID kasbon spesifik milik pelanggan yang sama (dipakai pada `minta_bayar_sebagian` atau `ikhlaskan`; jika dikosongkan memakai `draf.kasbon_id`) |

Catatan penting untuk UI:

- Nonaktifkan tombol Setujui/Tolak selama permintaan berjalan. Di server, transisi status draf bersifat atomik (`menunggu` -> `disetujui`/`ditolak` -> `dijalankan`) sehingga klik ganda otomatis ditolak dengan `409 draf_sudah_dikirim` atau `409 draf_ditolak` tanpa mengirim pesan dua kali.
- Pengiriman pesan yang disetujui pemilik tidak dibatasi jam kirim 08.00–20.00 WIB (termasuk untuk draf `pengingat_jam_tutup`).

### Contoh 1: Setujui draf pesan

#### Tanpa mengedit `isi` (memakai teks bawaan dari draf)

Permintaan:

```json
{
  "keputusan": "setujui"
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "kasbon_id": "44444444-4444-4444-8444-444444444444",
      "jenis": "pesan_cicilan",
      "isi": "Halo Pak Budi, terima kasih atas cicilan yang sudah dibayarkan. Untuk sisa kasbon beras dan minyak goreng sebesar Rp120.000, apakah nyaman dicicil 2x Rp60.000 atau 3x Rp40.000?",
      "level": 2,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:06+00:00"
    },
    "pesan": {
      "id": "66666666-6666-4666-8666-666666666666",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "kasbon_id": "44444444-4444-4444-8444-444444444444",
      "draf_id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "isi": "Halo Pak Budi, terima kasih atas cicilan yang sudah dibayarkan. Untuk sisa kasbon beras dan minyak goreng sebesar Rp120.000, apakah nyaman dicicil 2x Rp60.000 atau 3x Rp40.000?",
      "dikirim_pada": "2026-12-26T04:05:00+00:00"
    },
    "tindakan_dijalankan": "kirim_pesan"
  }
}
```

#### Dengan mengedit `isi` sebelum mengirim

Permintaan:

```json
{
  "keputusan": "setujui",
  "isi": "Halo Pak Budi, terima kasih cicilannya. Untuk sisanya Rp120.000, boleh dicicil Rp60.000 minggu depan ya."
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "kasbon_id": "44444444-4444-4444-8444-444444444444",
      "jenis": "pesan_cicilan",
      "isi": "Halo Pak Budi, terima kasih cicilannya. Untuk sisanya Rp120.000, boleh dicicil Rp60.000 minggu depan ya.",
      "level": 2,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:06+00:00"
    },
    "pesan": {
      "id": "66666666-6666-4666-8666-666666666666",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "kasbon_id": "44444444-4444-4444-8444-444444444444",
      "draf_id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "isi": "Halo Pak Budi, terima kasih cicilannya. Untuk sisanya Rp120.000, boleh dicicil Rp60.000 minggu depan ya.",
      "dikirim_pada": "2026-12-26T04:05:00+00:00"
    },
    "tindakan_dijalankan": "kirim_pesan"
  }
}
```

### Contoh 2: Tolak draf

Tidak ada pesan yang dikirim dan tidak ada perubahan pada data pelanggan maupun kasbon.

Permintaan:

```json
{
  "keputusan": "tolak"
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "11111111-1111-4111-8111-111111111111",
      "kasbon_id": "44444444-4444-4444-8444-444444444444",
      "jenis": "pesan_cicilan",
      "isi": "Halo Pak Budi, terima kasih atas cicilan yang sudah dibayarkan. Untuk sisa kasbon beras dan minyak goreng sebesar Rp120.000, apakah nyaman dicicil 2x Rp60.000 atau 3x Rp40.000?",
      "level": 2,
      "status": "ditolak",
      "dibuat_pada": "2026-12-26T04:00:06+00:00"
    },
    "pesan": null,
    "tindakan_dijalankan": null
  }
}
```

### Contoh 3: Lima tindakan Level 3 (`jenis: "tindakan_berisiko"`)

#### 3a. `stop_kasbon`

Mengubah `pelanggan.status` menjadi `"dihentikan"` sehingga pelanggan tidak bisa menambah kasbon baru. Tidak ada pesan dikirim.

Permintaan:

```json
{
  "keputusan": "setujui",
  "tindakan": "stop_kasbon"
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "88888888-8888-4888-8888-888888888888",
      "jenis": "tindakan_berisiko",
      "isi": "Pak Joko sudah 5 kali telat dengan total sisa kasbon Rp500.000. Pilihan tindakan:\n1. Stop kasbon baru\n2. Turunkan batas kasbon\n3. Minta bayar sebagian\n4. Tagih langsung\n5. Ikhlaskan",
      "level": 3,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:07+00:00"
    },
    "pesan": null,
    "tindakan_dijalankan": "stop_kasbon"
  }
}
```

#### 3b. `turunkan_batas`

Mengubah `pelanggan.batas_kasbon` menjadi `batas_baru` (wajib diisi, bilangan bulat rupiah `>= 0`). Tidak ada pesan dikirim.

Permintaan:

```json
{
  "keputusan": "setujui",
  "tindakan": "turunkan_batas",
  "batas_baru": 200000
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "88888888-8888-4888-8888-888888888888",
      "jenis": "tindakan_berisiko",
      "isi": "Pak Joko sudah 5 kali telat dengan total sisa kasbon Rp500.000. Pilihan tindakan:\n1. Stop kasbon baru\n2. Turunkan batas kasbon\n3. Minta bayar sebagian\n4. Tagih langsung\n5. Ikhlaskan",
      "level": 3,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:07+00:00"
    },
    "pesan": null,
    "tindakan_dijalankan": "turunkan_batas"
  }
}
```

#### 3c. `minta_bayar_sebagian`

Mengirim pesan sopan meminta pembayaran sebagian ke layar HP pelanggan (simulasi):

- `isi` opsional: jika diisi, pesan dikirim menggunakan teks tersebut (setelah lolos validasi bukan JSON dan etika). Jika **`isi` tidak diisi**, server **tidak** mengirim teks analisis 5 pilihan dari `draf.isi`, melainkan menyusun pesan bahasa Indonesia yang sopan secara otomatis berdasarkan nama pelanggan, barang, dan sisa utang kasbon target.
- `kasbon_id` opsional: jika dikosongkan memakai `draf.kasbon_id`. Jika diisi UUID kasbon `belum_lunas` lain milik pelanggan tersebut (dari `kasbon_belum_lunas`), server mengirim pesan terkait kasbon yang dipilih dan tetap menandai draf asli menjadi `"dijalankan"`.

Permintaan (tanpa `isi` dan memilih kasbon spesifik):

```json
{
  "keputusan": "setujui",
  "tindakan": "minta_bayar_sebagian",
  "kasbon_id": "99999999-9999-4999-8999-999999999999"
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "88888888-8888-4888-8888-888888888888",
      "jenis": "tindakan_berisiko",
      "isi": "Pak Joko sudah 5 kali telat dengan total sisa kasbon Rp500.000. Pilihan tindakan:\n1. Stop kasbon baru\n2. Turunkan batas kasbon\n3. Minta bayar sebagian\n4. Tagih langsung\n5. Ikhlaskan",
      "level": 3,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:07+00:00"
    },
    "pesan": {
      "id": "66666666-6666-4666-8666-666666666667",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "99999999-9999-4999-8999-999999999999",
      "draf_id": "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      "isi": "Halo Pak Joko, untuk kasbon Gas elpiji dan kopi dengan sisa Rp150.000, apakah berkenan membayar sebagian dulu sesuai kemampuan? Link tagihannya terlampir ya, terima kasih.",
      "dikirim_pada": "2026-12-26T04:06:00+00:00"
    },
    "tindakan_dijalankan": "minta_bayar_sebagian"
  }
}
```

#### 3d. `tagih_langsung`

Mencatat bahwa pemilik memilih menagih langsung secara tatap muka. Tidak ada pesan dikirim dan tidak ada perubahan pada data pelanggan maupun kasbon.

Permintaan:

```json
{
  "keputusan": "setujui",
  "tindakan": "tagih_langsung"
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "88888888-8888-4888-8888-888888888888",
      "jenis": "tindakan_berisiko",
      "isi": "Pak Joko sudah 5 kali telat dengan total sisa kasbon Rp500.000. Pilihan tindakan:\n1. Stop kasbon baru\n2. Turunkan batas kasbon\n3. Minta bayar sebagian\n4. Tagih langsung\n5. Ikhlaskan",
      "level": 3,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:07+00:00"
    },
    "pesan": null,
    "tindakan_dijalankan": "tagih_langsung"
  }
}
```

#### 3e. `ikhlaskan`

Mengubah status kasbon target menjadi `"diikhlaskan"` **tanpa mengubah nilai `sisa`** pada tabel `kasbon` (kasbon yang `diikhlaskan` tidak lagi dihitung ke `total_sisa` pelanggan). `kasbon_id` opsional; jika dikosongkan memakai `draf.kasbon_id`. Tidak ada pesan dikirim.

Permintaan:

```json
{
  "keputusan": "setujui",
  "tindakan": "ikhlaskan",
  "kasbon_id": "88888888-8888-4888-8888-888888888888"
}
```

Respons 200:

```json
{
  "data": {
    "draf": {
      "id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "warung_id": "33333333-3333-4333-8333-333333333333",
      "tugas_id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "pelanggan_id": "77777777-7777-4777-8777-777777777777",
      "kasbon_id": "88888888-8888-4888-8888-888888888888",
      "jenis": "tindakan_berisiko",
      "isi": "Pak Joko sudah 5 kali telat dengan total sisa kasbon Rp500.000. Pilihan tindakan:\n1. Stop kasbon baru\n2. Turunkan batas kasbon\n3. Minta bayar sebagian\n4. Tagih langsung\n5. Ikhlaskan",
      "level": 3,
      "status": "dijalankan",
      "dibuat_pada": "2026-12-26T04:00:07+00:00"
    },
    "pesan": null,
    "tindakan_dijalankan": "ikhlaskan"
  }
}
```

### Error `PATCH /api/draf/:id`

- `400 input_tidak_valid`: body bukan JSON valid, field asing, `keputusan` tidak valid, `isi` kosong / > 2000 karakter / berformat JSON / melanggar etika pesan, `tindakan` kosong pada draf level 3 atau diisi pada draf pesan / saat `tolak`, `batas_baru` tidak valid untuk `turunkan_batas`, atau `kasbon_id` bukan UUID.
- `401 belum_masuk`: belum login atau sesi habis.
- `404 tidak_ditemukan`: `id` draf bukan UUID valid, draf tidak ditemukan atau milik warung lain, atau `kasbon_id` tidak ditemukan pada pelanggan tersebut.
- `409 draf_ditolak`: draf sudah pernah ditolak.
- `409 draf_sudah_dikirim`: draf sudah dijalankan atau sedang diproses (termasuk saat tombol diklik ganda bersamaan).
- `409 draf_tanpa_kasbon`: draf tidak memiliki `kasbon_id` saat mengirim pesan atau menjalankan `ikhlaskan` / `minta_bayar_sebagian`.
- `409 kasbon_selesai`: kasbon target sudah berstatus `lunas` atau `diikhlaskan`.
- `500 gagal_server`: gangguan server.
- `503 layanan_belum_siap`: env database server belum disiapkan.

## GET /api/health/agent

Pemeriksaan konfigurasi env provider AI di server. Respons tidak memakai bungkus `data`.

```json
{ "package": "@juru-tagih/backend-agent", "envTerisi": true }
```
