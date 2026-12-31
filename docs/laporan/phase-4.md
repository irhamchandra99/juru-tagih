# Laporan Phase 4: Uji dan kunci (3–5 Jan)

## BE Data

### Selesai

-

### Belum

-

### Masalah

-

### Bukti

-

### Langkah berikutnya

-

## BE Agent

### Selesai

- Klasifikasi error & logging aman AI di `backend-agent/src/agent/errors.ts` (`klasifikasiErrorAi`, `catatErrorAi`): memetakan error 429 / kuota habis ke `kuota_ai_habis` serta timeout, pembatalan, gangguan jaringan, dan gangguan provider ke `ai_gagal` dengan pesan bahasa Indonesia ramah; pencatatan server lewat `catatError` hanya menulis tag `[kode/kategori[/statusHttp]]` tanpa pesan mentah, body, header, URL, maupun secret.
- Pengaman batas waktu **55 detik** (`BATAS_WAKTU_AGENT_MS = 55_000`) dan propagasi pembatalan (`request.signal` serta `ReadableStream.cancel()`) di `backend-agent/src/agent/jalankan.ts` dan `backend-agent/src/api/agent.ts`: menjamin kegagalan apa pun di tengah stream selalu memperbarui `tugas_agent` menjadi `status: "gagal"` (dengan `ringkasan` pesan error aman) dan mengirim event SSE `error` sebelum stream ditutup (tidak pernah menggantung di status `"berjalan"`).
- Optimasi kecepatan dan ukuran payload: penyederhanaan system prompt ~36% lebih ringkas dengan batching paralel 4 giliran (`backend-agent/src/agent/prompt.ts`), perampingan hasil `backend-agent/src/tools/ambil-riwayat.ts` (hanya menyertakan kasbon `belum_lunas` beserta seluruh riwayat `pembayaran` + hitungan `jumlah_kasbon_lunas` dan `jumlah_kasbon_diikhlaskan`), serta penguatan `cekBukanJson` di `backend-agent/src/agent/etika.ts` untuk menolak JSON terpotong atau belum tertutup.
- Penyempurnaan filter etika di `backend-agent/src/agent/etika.ts` untuk mencegah *false positive* sebelum PR: mengganti `\bpukul\b` di `POLA_ANCAMAN` menjadi pola kekerasan fisik spesifik (tidak memblokir keterangan waktu seperti `pukul 20.00` / `pukul 10.00`) serta memisahkan aturan pihak ketiga menjadi blokir keras kanal publik/medsos/pihak luar dan blokir berbasis konteks pelibatan/pengungkapan (sebelum maupun sesudah kata pihak ketiga) agar salam ramah (`semoga Ibu dan keluarga sehat selalu`) dan nama barang (`susu anak 2 kaleng`, `beras keluarga`) tetap lolos.
- Pencegahan duplikasi lintas tugas saat tombol *"Coba lagi"* dijalankan setelah kegagalan di tengah (menindaklanjuti catatan FE di `docs/laporan/phase-2.md`): deduplikasi draf `menunggu` lintas `tugas_id` per warung di `backend-agent/src/tools/simpan-draf.ts` (khusus `tindakan_berisiko` per pelanggan agar tidak dobel meski `kasbon_id` berbeda), pencegahan kirim ulang pengingat otomatis Level 1 pada hari WIB yang sama di `backend-agent/src/tools/kirim-pesan.ts` (berikut serialisasi antrean per kasbon), serta penyertaan status terbaru draf yang dipakai ulang lintas tugas pada `GET /api/agent/:id` (`backend-agent/src/queries/draf.ts` & `agent.ts`).
- Format tanggal bahasa Indonesia alami pada surat cicilan & pesan pelanggan (menindaklanjuti catatan FE di `docs/laporan/phase-2.md`): menambah `formatTanggalIndonesia` dan `jadwal_tanggal_teks` di `backend-agent/src/agent/cicilan.ts` serta mengubah `opsi.ringkasan` menjadi format ramah seperti `"6 Januari, 13 Januari"` (sambil mempertahankan `jadwal_tanggal` ISO), ditambah aturan eksplisit di `backend-agent/src/agent/prompt.ts` agar AI tidak menulis format ISO seperti `"2027-01-06"`.
- Mekanisme fallback otomatis anti-`429`/`503`/`5xx` (menindaklanjuti temuan No. 1 di `docs/laporan/uji-langkah-9.md`): menambah `ambilDaftarModel()` + env opsional `GEMINI_FALLBACK_MODEL` (dipisah koma, juga cadangan lintas provider bila `AI_BASE_URL` dan Gemini sama-sama diisi) di `backend-agent/src/agent/model.ts` & `.env.example`, helper `layakFallbackModel()` di `backend-agent/src/agent/errors.ts` (tidak pernah fallback saat `AbortError`/401/403/400), serta loop perpindahan kandidat otomatis di `backend-agent/src/agent/jalankan.ts` (dengan `maxRetries: 0` pada kandidat non-terakhir dan batas sisa waktu minimal 12 detik agar transisi cepat tanpa memutus SSE maupun menduplikasi draf/pesan).
- Penambahan catatan pengaman timeout 55 detik, kode event SSE `error` (`kuota_ai_habis`, `ai_gagal`), dan jaminan pembaruan status `tugas_agent` di `docs/api-agent.md`.

#### Daftar Library & Versi (`backend-agent/package.json`)

Siap dipakai sebagai acuan Proposal Teknis & Pitch Deck:

| Paket | Versi | Peran |
| --- | --- | --- |
| `ai` | `^7.1.20` | Vercel AI SDK (`streamText`, `tool`, `stepCountIs`, dan tipe error provider) |
| `@ai-sdk/google` | `^4.0.149` | Provider resmi Gemini API (jalur utama produksi) |
| `@ai-sdk/openai-compatible` | `^3.0.112` | Provider OpenAI-compatible (jalur pengujian/cadangan) |
| `zod` | `^4.6.7` | Validasi skema input tool, parameter query, dan bentuk respons |
| `server-only` | `^0.0.1` | Menjaga seluruh kode backend agent agar tidak pernah masuk bundle client |
| `@juru-tagih/backend-data` | `0.1.0` | Workspace internal untuk sesi Supabase, helper respons, dan query/RPC data |
| `@juru-tagih/shared` | `0.1.0` | Workspace internal untuk skema Zod dan tipe bersama |

### Belum

- Verifikasi ulang alur penuh di domain produksi Vercel setelah integrasi FE selesai dan env Gemini produksi aktif.

### Masalah

- Pada pengujian lokal memakai proxy OpenAI-compatible sementara, latensi respons model berada di kisaran ~36–45 detik meski jumlah giliran sudah ditekan optimal menjadi 4 giliran paralel (8 tool call). Pemakaian langsung Gemini API di deployment Vercel diperkirakan lebih cepat dan tetap aman di bawah batas timeout 55 detik (`maxDuration = 60` detik).

### Bukti

Diuji 2026-12-26 secara lokal terhadap build production (`next start`) dan project Supabase online (pengujian live LLM menggunakan proxy OpenAI-compatible sementara; 0 kebocoran secret):

- **Audit kode & keamanan**: seluruh 22 file `backend-agent/src/**/*.ts` diawali `import "server-only";`, 0 pemakaian `buatClientAdmin()`, 0 `temperature` hardcoded, 0 `console.log`/`console.error` langsung di `backend-agent/src/`, `catatErrorAi` hanya mencatat tag `[kode/kategori[/statusHttp]]` via `catatError`, serta `backend-data/`, `shared/`, dan migration SQL tidak tersentuh.
- **Uji unit**:
  - `klasifikasiErrorAi`: 429 `APICallError`, `RetryError` berisi 429, `RESOURCE_EXHAUSTED` -> `429 kuota_ai_habis/kuota`; `TimeoutError`, `ETIMEDOUT`, 504 -> `504 ai_gagal/timeout`; `AbortError` -> `504 ai_gagal/batal`; 500 `APICallError`, `NoSuchModelError`, `ECONNREFUSED`, error generik, dan error sirkular -> `502 ai_gagal`.
  - Spy `console.error` pada `catatErrorAi` dengan secret palsu di `message`/`url`/`responseBody`/`responseHeaders`/`requestBodyValues` -> **0 substring secret tercatat**.
  - `cekBukanJson` & `cekEtikaPesan` (`etika.ts`): **67/67 uji unit lolos** — 9 pesan ramah lolos tanpa *false positive* (termasuk salam *"semoga Ibu dan keluarga sehat selalu"*, barang *"susu anak 2 kaleng"* & *"beras keluarga"*, dan keterangan jam *"pukul 20.00"* / *"pukul 10.00"*), 49 pesan melanggar etika ditolak (ancaman kekerasan `pukul kamu`/`lapor polisi`/`sita`/`awas ya`, kata kasar `penipu`/`tidak tahu malu`, kanal publik/medsos `grup WA`/`Facebook`/`Pak RT`, serta pengungkapan pihak ketiga berbasis konteks sebelum & sesudah aksi seperti `kasih tahu istri dan keluarga`, `tagih ke tetangga dan warga`, `hubungi anak Bapak`, maupun bentuk pasif), serta 9 kasus JSON valid, fenced JSON, dan JSON terpotong/belum tertutup seluruhnya ditolak.
  - `buatStreamAgent`: `AbortSignal` yang dibatalkan, error 429 mid-stream (`kuota_ai_habis`), dan `TimeoutError` (`ai_gagal`) seluruhnya memperbarui `tugas_agent.status = "gagal"` dan mengirim SSE `event: error` dengan bersih sebelum stream ditutup.
  - Deduplikasi lintas tugas (*"Coba lagi"*): `simpanAtauAmbilDrafMenunggu` memakai ulang draf `menunggu` lintas `tugas_id` (termasuk `tindakan_berisiko` lintas `kasbon_id`, dan tetap boleh buat baru setelah `ditolak`), `eksekusiKirimPesan` mencegah pengiriman ganda pada panggilan paralel maupun lintas tugas di hari WIB yang sama (tanpa menutupi penolakan `bukan_level_1` dan tetap mendeduplikasi draf `pengingat_jam_tutup` `JT414`), serta `ambilDetailTugas` menyertakan status DB terbaru dari draf lintas tugas yang dipakai ulang.
  - Format tanggal Indonesia (`cicilan.ts` & `prompt.ts`): uji deterministik `formatTanggalIndonesia` & `hitungOpsiCicilan` (menghasilkan `jadwal_tanggal_teks` & `ringkasan` `"6 Januari, 13 Januari"` dengan total tepat sama `sisa`) serta uji live `gemini-3.5-flash-lite` membuktikan surat cicilan Pak Budi memakai `"6 Januari, 13 Januari, 20 Januari, 27 Januari"` dan **0 tanggal format ISO** di seluruh pesan/draf.
  - Fallback otomatis anti-429/503 (`model.ts`, `errors.ts`, `jalankan.ts`): uji unit lolos penuh (`ambilDaftarModel` deduplikasi & lintas provider, `layakFallbackModel` untuk 429/503/500/404/jaringan vs tolak `AbortError`/401/403/400, serta `buatStreamAgent` untuk skenario 429->cadangan, 503->cadangan, semua 429->`kuota_ai_habis`, `AbortError`->tanpa fallback, sisa waktu mepet->tanpa fallback, dan 0 kebocoran secret di log); ditambah uji live API Gemini nyata (`gemini-omni-1.2-flash` kena `429` -> otomatis pindah ke `gemini-3.5-flash-lite` -> tuntas dalam 5,60 detik dengan `status: "selesai"` dan 0 event `error`).
  - Uji ulang layar penuh ala `docs/laporan/uji-langkah-9.md` dengan AI asli (`gemini-3.5-flash-lite` + `GEMINI_FALLBACK_MODEL`, build `next start`, Supabase demo online, 31 Des 2026 malam): 3/3 putaran AI asli lolos tanpa error `429` (`~16,3 detik`, `17,65 detik` suruh ulang anti-dobel, dan `18,68 detik` di layar HP `390x844`), 5 langkah + 8 `Detail teknis` bertahan setelah reload, suruh 2x tetap menghasilkan tepat `3` draf (`Pak Budi: draf sudah ada`, `Pak Joko: draf sudah ada`), surat Pak Budi memakai tanggal Indonesia alami (`7 Januari, 14 Januari, 21 Januari, 28 Januari`; 0 tanggal ISO), alur `/izin` -> `/pembeli` -> `/tagihan` (`Rp60.000` + `Rp60.000` -> `LUNAS`) menurunkan total `/beranda` dari `Rp818.000` menjadi `Rp698.000`, 0 error console/HTTP/log server, dan ditutup reset demo bersih.
- **Uji statis & env AI kosong**:
  - `npm run lint` (`eslint . --max-warnings=0`), `npm run typecheck` (4 workspace), dan `npm run build` baik **tanpa** maupun **dengan** `frontend/.env.local` seluruhnya lolos (exit 0).
  - Uji server produksi dengan env AI kosong (`next start -p 3098`): `GET /api/health/agent` membalas `envTerisi: false`, dan `POST /api/agent` terautentikasi membalas `503 layanan_belum_siap`.
- **Uji ketahanan 5x berturut-turut (Live E2E, `next start -p 3099`)**:
  Setiap siklus menjalankan alur penuh: `POST /api/demo/reset` -> `POST /api/agent` SSE -> `GET /api/agent/:id` reload -> `GET /api/draf` -> `PATCH /api/draf/:id` (setujui Pak Budi + tolak Pak Joko) -> `GET /api/pesan` -> `POST /api/tagihan/:token/bayar` (`Rp40.000` -> sisa `Rp80.000`):

  | Siklus | Durasi | Event SSE | Langkah | Rincian Tool (4 giliran paralel) | Bu Sari (L1) | Draf (L2 + L3) | Keputusan & Bayar | Kebocoran / Aksi Berisiko Otomatis |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | #1 | 38,20 detik | 19 | 8 | `cariKasbonTelat`, 3x `ambilRiwayat`, `hitungCicilan`, `kirimPesan`, 2x `simpanDraf` | Terkirim + link | 2 (`pesan_cicilan` + `tindakan_berisiko` 5 opsi) | Budi 200 -> sisa 80rb; Joko 200 -> ditolak / 0 pesan | 0 / 0 |
  | #2 | 44,90 detik | 19 | 8 | `cariKasbonTelat`, 3x `ambilRiwayat`, `hitungCicilan`, 2x `simpanDraf`, `kirimPesan` | Terkirim + link | 2 (`pesan_cicilan` + `tindakan_berisiko` 5 opsi) | Budi 200 -> sisa 80rb; Joko 200 -> ditolak / 0 pesan | 0 / 0 |
  | #3 | 39,09 detik | 19 | 8 | `cariKasbonTelat`, 3x `ambilRiwayat`, `hitungCicilan`, 2x `simpanDraf`, `kirimPesan` | Terkirim + link | 2 (`pesan_cicilan` + `tindakan_berisiko` 5 opsi) | Budi 200 -> sisa 80rb; Joko 200 -> ditolak / 0 pesan | 0 / 0 |
  | #4 | 37,05 detik | 19 | 8 | `cariKasbonTelat`, 3x `ambilRiwayat`, `hitungCicilan`, `kirimPesan`, 2x `simpanDraf` | Terkirim + link | 2 (`pesan_cicilan` + `tindakan_berisiko` 5 opsi) | Budi 200 -> sisa 80rb; Joko 200 -> ditolak / 0 pesan | 0 / 0 |
  | #5 | 36,01 detik | 19 | 8 | `cariKasbonTelat`, 3x `ambilRiwayat`, `hitungCicilan`, `kirimPesan`, 2x `simpanDraf` | Terkirim + link | 2 (`pesan_cicilan` + `tindakan_berisiko` 5 opsi) | Budi 200 -> sisa 80rb; Joko 200 -> ditolak / 0 pesan | 0 / 0 |

  - Ringkasan ketahanan: **5/5 lolos (100%)**, tercepat **36,01 detik**, rata-rata **39,05 detik**, terlama **44,90 detik** (semua di bawah target `< 60 detik` PRD dan batas timeout 55 detik; semua 8 langkah `< 15`; 0 kebocoran `token_tagihan`/`nomor_wa`; 0 aksi berisiko otomatis).
  - Penutup: `POST /api/demo/reset` (200) mengembalikan kondisi bersih (`5 pelanggan`, `0 pesan`, `0 draf`, `0 tugas`).

### Langkah berikutnya

- Kunci kode BE Agent (tidak menambah fitur baru), dukung integrasi FE untuk penanganan event error SSE/timeout, dan lakukan pengecekan ulang di deployment produksi Vercel sebelum perekaman video demo.

## FE

### Selesai

-

### Belum

-

### Masalah

-

### Bukti

-

### Langkah berikutnya

-
