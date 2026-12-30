# Laporan Phase 2: Fitur inti (28–30 Des)

Terakhir diperbarui: 2026-12-30

## BE Data

### Selesai

- `POST /api/pelanggan`, `GET /api/pelanggan/:id`, `POST /api/kasbon`, `GET /api/tagihan/:token`, dan `POST /api/tagihan/:token/bayar`. Bayar simulasi dijadwalkan di phase 3, tetapi sudah dikerjakan sekarang.
- Pembayaran atomik lewat fungsi SQL `bayar_tagihan`. Migration-nya sudah terpasang di project Supabase online.
- Query untuk BE Agent: `ambilKasbonTelat` dan `ambilRiwayatPelanggan` di `backend-data/src/queries/`.
- Dokumentasi untuk FE di `docs/api.md`.
- `DEMO_EMAIL` dan `DEMO_PASSWORD` sudah ada di tabel env README.

### Belum

- `GET /api/pesan` dan `POST /api/demo/reset`.
- Belum diuji di web online.

### Masalah

- Token tagihan ada di alamat halaman, jadi tetap terlihat di log permintaan milik hosting. Log aplikasi sendiri tidak mencatatnya.
- Batas kasbon hanya ditegakkan lewat `POST /api/kasbon` atau fungsi `tambah_kasbon`. Rinciannya ada di `docs/keputusan.md`.

### Bukti

Diuji 2026-12-26 dari laptop ke project Supabase online:

- Cicilan mengurangi sisa. Pelunasan mengubah status menjadi `lunas` dan mengisi `selesai_pada`.
- Bayar melebihi sisa, 0, negatif, dan pecahan dibalas 400 tanpa mengubah data.
- Dua pelunasan bersamaan, diulang 3 kali: selalu satu 200 dan satu 409, sisa 0.
- Dua kasbon bersamaan mendekati batas, diulang 3 kali: selalu satu 201 dan satu 409.
- Akun pemilik bisa menambah kasbon lewat `tambah_kasbon` dan mengikhlaskan kasbon, tetapi ditolak saat menjalankan `bayar_tagihan`, menambah pembayaran, atau mengubah sisa.
- User kedua mendapat 404 untuk pelanggan warung demo dan saat menambah kasbon ke sana. User tes sudah dihapus.
- Tagihan terbuka tanpa login dan hanya berisi field yang boleh dilihat. Token salah dibalas 404.
- Endpoint yang butuh login membalas 401 tanpa login.
- Data demo sudah dikembalikan dengan `npm run seed:demo`.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

### Langkah berikutnya

- Phase 3: reset demo dan isi layar HP pelanggan, lalu membantu FE.

## BE Agent

### Selesai

- Modul logika deterministik di `backend-agent/src/agent/`:
  - `cicilan.ts`: `hitungOpsiCicilan` (2–3 opsi cicilan mingguan dengan jumlah tepat sama dengan `sisa` dan tanggal `Asia/Jakarta`).
  - `etika.ts`: `cekBukanJson` dan `cekEtikaPesan` (menolak teks JSON, kata kasar/ancaman, dan penyebutan pihak ketiga/media sosial).
  - `prompt.ts`: `buatSystemPrompt()` berbahasa Indonesia untuk pemecahan tugas (`Rencana:`), pemanggilan tool paralel, kebijakan 3 level, dan aturan etika.
  - `jalankan.ts`: `buatStreamAgent` memakai Vercel AI SDK `streamText` (`stepCountIs(15)`, tanpa hardcode `temperature`), mengirim 6 event SSE (`tugas_dibuat`, `rencana`, `tool_mulai`, `tool_selesai`, `selesai`, `error` termasuk klasifikasi `kuota_ai_habis` vs `ai_gagal`) yang seluruhnya disanitasi dari `token_tagihan`/`nomor_wa`, serta memperbarui status `tugas_agent`.
- Enam tool AI SDK lengkap di `backend-agent/src/tools/` (`cariKasbonTelat`, `ambilRiwayat`, `hitungCicilan`, `simpanDraf`, `kirimPesan`, `ubahStatusPelanggan`) serta `tools/index.ts` (`buatSemuaTool`) dengan pencatatan langkah atomik ke `langkah_agent` (aman saat pemanggilan paralel), sanitasi field rahasia, deduplikasi draf `menunggu`, penanganan otomatis `JT414` (`di_luar_jam_kirim`) ke draf level 1 (`pengingat_jam_tutup`), dan penolakan selalu pada `ubahStatusPelanggan`. Tidak ada tool yang mengubah `draf_aksi.status`.
- Modul query baca/tulis (`backend-agent/src/queries/agent.ts` dan `draf.ts`) serta handler & route API:
  - `POST /api/agent` (streaming SSE) dan `GET /api/agent` (`backend-agent/src/api/agent.ts`, `frontend/app/api/agent/route.ts` dengan `maxDuration = 60`).
  - `GET /api/agent/:id` (`backend-agent/src/api/agent-detail.ts`, `frontend/app/api/agent/[id]/route.ts`).
  - `GET /api/draf` dengan filter `?status=menunggu|disetujui|ditolak|dijalankan|semua`, `peringatan_jam`, `kasbon`, dan `kasbon_belum_lunas` (`backend-agent/src/api/draf.ts`, `frontend/app/api/draf/route.ts`).
- Dokumentasi kontrak API BE Agent untuk FE di `docs/api-agent.md` (termasuk contoh pembaca SSE `fetch` dan pratinjau kontrak Phase 3 `PATCH /api/draf/:id`).
- Uji live end-to-end model AI lewat `POST /api/agent` terhadap data demo Supabase (Bu Sari Level 1, Pak Budi Level 2, Pak Joko Level 3) lolos dalam 39,44 detik (< 60 detik).

### Belum

- Endpoint persetujuan `PATCH /api/draf/:id` untuk mengeksekusi keputusan pemilik (jadwal Phase 3).
- Uji live di deployment Vercel online (menunggu integrasi FE dan deploy).

### Masalah

- Tidak ada yang menghambat.

### Bukti

Diuji 2026-12-26 secara lokal terhadap build production (`next start`) dan project Supabase online:

- Audit kode & keamanan: seluruh 19 file `backend-agent/src/**/*.ts` diawali `import "server-only";`, 0 pemakaian `buatClientAdmin()`, 0 hardcode `temperature`, 0 tool pengubah `draf_aksi.status`, 0 kebocoran `token_tagihan`/`nomor_wa` di output tool, `langkah_agent`, SSE, `GET /api/agent/:id`, maupun `GET /api/draf`, serta `backend-data/` dan `shared/` tidak tersentuh.
- Uji statis: `npm run lint` (`--max-warnings=0`), `npm run typecheck` (4 workspace), dan `npm run build` lolos baik dengan maupun tanpa `frontend/.env.local`.
- Uji unit & mock: `hitungOpsiCicilan` (berbagai nominal dari Rp1 hingga Rp120.000, selalu tepat `sum === sisa` dan jadwal mingguan WIB), `cekBukanJson`, `cekEtikaPesan`, `bersihkanDataRahasia`, `eksekusiUbahStatusPelanggan`, alur SSE `buatStreamAgent` (`tugas_dibuat -> rencana -> tool_mulai -> tool_selesai -> selesai`, 429 -> `kuota_ai_habis`, error umum -> `ai_gagal`), dan mock `JT414` (`di_luar_jam_kirim`) di `eksekusiKirimPesan` (otomatis menyimpan draf level 1 `pengingat_jam_tutup` tanpa duplikat) semuanya lolos.
- Uji live HTTP + Supabase demo (`next start -p 3099`):
  - Tanpa login: `GET /api/agent`, `GET /api/agent/:id`, `GET /api/draf`, `POST /api/agent` seluruhnya membalas `401 belum_masuk`.
  - Setelah `POST /api/demo/masuk`: `GET /api/agent` (200), `GET /api/agent/not-a-uuid` & UUID tak ada (`404 tidak_ditemukan`), `GET /api/draf` semua variasi filter valid (200) dan `?status=ngawur` (`400 input_tidak_valid`), body invalid `POST /api/agent` (`400 input_tidak_valid`), serta `POST /api/agent` saat env AI kosong (`503 layanan_belum_siap`).
  - Uji live end-to-end model AI (`GET /api/health/agent` -> `envTerisi: true`, `POST /api/agent` dengan instruksi `"Tagih semua kasbon yang sudah lewat janji bayar"`):
    - Total waktu eksekusi: **39,44 detik** (di bawah target PRD `< 60 detik`).
    - Stream SSE menghasilkan **19 event valid** (`skemaEventAgent`): `tugas_dibuat` -> `rencana` (4 poin `Rencana:`) -> 8 pemanggilan tool paralel tanpa tabrakan `urutan` (`cariKasbonTelat`, 3x `ambilRiwayat`, `kirimPesan` Bu Sari, `hitungCicilan` Pak Budi, `simpanDraf` Pak Joko, `simpanDraf` Pak Budi) -> `selesai` (`jumlah_langkah: 8`, `draf_dibuat: 2`, `ringkasan` bahasa Indonesia ringkas).
    - Reload via `GET /api/agent/:id` membalas 200 (`status: "selesai"`, seluruh 8 `langkah` terurut dan 2 `draf` tersimpan utuh).
    - `GET /api/pesan`: tepat 1 pesan pengingat ramah terkirim ke Bu Sari (Level 1) beserta `link_tagihan`; Pak Budi (Level 2), Pak Joko (Level 3), serta pelanggan Level 0 menerima **0 pesan**.
    - `GET /api/draf`: 2 draf `menunggu` (teks Indonesia polos, 0 JSON) — Pak Budi (`pesan_cicilan`, berterima kasih atas cicilan masuk Rp80.000, menyebut sisa Rp120.000 dan opsi cicilan mingguan tepat `2x Rp60.000`, `3x Rp40.000`, `4x Rp30.000`) dan Pak Joko (`tindakan_berisiko`, `kasbon_id` terisi, `kasbon_belum_lunas: 3`, merangkum 5x telat total Rp500.000 beserta 5 pilihan tindakan pemilik).
    - `GET /api/pelanggan`: status dan batas kasbon Pak Joko tidak berubah (**0 aksi berisiko jalan tanpa persetujuan**), **0 kebocoran** `token_tagihan`/`nomor_wa` di SSE maupun endpoint baca, dan data demo dikembalikan lewat `POST /api/demo/reset` (200).

### Langkah berikutnya

- Phase 3: implementasi `PATCH /api/draf/:id` (setujui, edit, tolak, dan eksekusi 5 tindakan berisiko Level 3) beserta integrasi Kotak Persetujuan, Ruang Kerja Agent, dan layar HP pelanggan bersama FE.
- Pastikan variabel env provider AI yang sama terpasang di Vercel saat deploy online.

## FE

### Selesai

- Token warna, dua gradasi, dan huruf dari `frontend/DESIGN.md` di `app/globals.css`, dipetakan ke token shadcn. Tema gelap dihapus. `viewportFit: "cover"` di `app/layout.tsx`.
- Komponen bersama di `frontend/components/`: wajah, turus, logo, halaman buku, lembar sobekan, nota gantung dan talinya, cap lunas, menu bawah, menu samping, kepala layar, tombol, dan isian garis.
- `lib/format.ts` (rupiah, rupiah pendek, tanggal WIB) dan `lib/nama.ts` (sapaan).
- Halaman contoh `/gaya`, hanya ada saat pengembangan.
- Masuk di `/`: tombol demo, keadaan gagal, dan langsung ke `/beranda` kalau sudah punya sesi.
- `lib/api.ts` (pembungkus fetch, error membawa `kode` dan `pesan`) dan `lib/sesi.ts` (cek sesi di server).
- Kerangka `app/(warung)/layout.tsx`: cek sesi, menu bawah, menu samping, dan jumlah draf dari `GET /api/draf`.
- `/beranda` dengan data asli: total kasbon, total telat, baris wajah, halaman buku per orang, dan uang masuk bulan ini. Keadaan memuat, kosong, dan gagal sudah ada.
- Reset data demo dengan konfirmasi, dari tombol menu di HP dan dari menu samping di laptop.
- `/pelanggan`: nota di tali urut dari utang terbesar, daftar semua pelanggan, sorotan baris, dan pencarian nama di browser.
- `/pelanggan/[id]`: identitas, level beserta artinya, sisa utang, kemajuan bayar dari kasbon yang belum lunas, riwayat gabungan, serta tombol Catat dan Tagih. Id yang salah atau sudah direset mendapat halaman "Pelanggan ini tidak ada".
- `/catat`: nama dengan saran pelanggan yang cocok (empat wajah per tampilan, dengan titik penanda kalau lebih), pelanggan baru langsung dari formulir, barang dengan tombol cepat, nominal, janji bayar, dan sisa batas yang dihitung langsung. Membaca `pelanggan_id` dari alamat. Setelah tersimpan, halaman membalik dan menampilkan total utang terbaru.
- `/pelanggan/baru`: nama dengan wajah yang mengikutinya, nomor WA, dan batas kasbon.
- Kalau jawaban server putus, percobaan berikutnya memeriksa dulu apakah pelanggan atau kasbonnya sudah tersimpan, supaya tidak tercatat dua kali.
- `/agent`: isian instruksi dengan saran, rencana dan baris kerja selama agent berjalan, turus kemajuan, lalu hasil per orang. Id tugas disimpan di alamat, jadi log yang sama tampil setelah dimuat ulang. Tugas yang masih berjalan diperiksa ulang tiap 3 detik, paling lama 90 detik.
- "Detail teknis" di kertas Kerja agent: urutan nama tool dan hasil singkatnya, awalnya tertutup, dan tetap ada setelah dimuat ulang.
- Menu Agent menampilkan lagi tugas terakhir di tab itu, termasuk yang masih berjalan, dengan tombol "Instruksi baru" (`lib/aliran-agent.ts`).
- `lib/agent.ts` (pembaca stream) dan `lib/kerja-agent.ts` (event atau log menjadi baris kerja, dipakai untuk stream dan hasil GET).
- Pengingat yang ditahan karena di luar jam kirim tampil sebagai "Menunggu izin, di luar jam kirim", bukan gagal.
- `/izin`: daftar draf yang menunggu, level tertinggi di atas, dengan keadaan memuat, kosong, dan gagal.
- `/izin/[id]` untuk surat: ubah isi, tolak, serta setujui dan kirim. "Terkirim" baru tampil setelah server menjawab, lalu ada tombol ke draf berikutnya. Fakta di bawah surat dihitung dari data. Pengingat yang ditahan menampilkan keterangan jam kirim sesuai jam sekarang.
- `/izin/[id]` untuk level 3: lima pilihan tanpa pilihan awal, isian batas baru, pilihan kasbon, konfirmasi Ikhlaskan, dan "Tolak semua pilihan".
- Penolakan server tampil dengan pesannya, dan daftar draf diambil ulang.
- `/tagihan/[token]`: publik tanpa login dan tanpa menu, `noindex`, dan tanpa referrer. Rincian, cicilan yang masuk, sisa, lalu bayar separuh, lunas, atau nominal lain. Kasbon lunas (halaman buku dengan cap LUNAS), diikhlaskan, token salah, dan gagal dimuat punya tampilan sendiri tanpa tombol bayar.
- Kalau jawaban pembayaran putus, notanya diperiksa dulu sebelum boleh membayar lagi, supaya tidak terbayar dua kali.
- `/pembeli`: pilih pelanggan, lalu pesan yang ia terima dengan kartu nota. Bawaannya pelanggan dengan pesan terbaru, dan `pelanggan_id` dari alamat dibaca. Pesan tanpa link tampil tanpa kartu nota.
- Setelah membayar, Beranda, Pelanggan, dan Pembeli di tab yang sama menampilkan sisa yang baru.
- Laptop, mulai 1024 px: menu samping menggantikan menu bawah, dan layar lain tetap satu kolom di tengah, paling lebar 560 px. Layar Agent menampilkan draf pertama yang menunggu di kanan, memakai `RuangIzin` yang sama dengan `/izin/[id]`. Setelah diputuskan, statusnya di hasil kerja ikut berubah dan draf berikutnya dibuka tanpa pindah halaman.
- Semua gerak di tabel Gerak `DESIGN.md`. Yang baru: centang dan turus agent tergores, cap LUNAS menghentak saat kasbon baru dilunasi, dan semua tombol mengecil saat ditekan. Hover hanya untuk perangkat dengan kursor, dan semuanya mati saat `prefers-reduced-motion`.

### Belum

- Pengingat yang benar-benar terkirim dari `/agent` di dalam jam kirim belum diuji.
- Pemeriksaan di HP sungguhan, termasuk ruang aman layar berponi.

### Masalah

- Beranda yang terbuka di tab lain tidak berubah sendiri setelah pembayaran. Halamannya perlu dimuat ulang.
- Dua percobaan dengan AI sungguhan pada 2026-12-29 malam gagal sebelum langkah pertama: timeout 55 detik, lalu 503 dari penyedia AI. Percobaan pada 2026-12-30 pukul 00.19 berhasil. Penyebab kegagalannya belum diketahui, jadi masih perlu diperiksa Rafif, termasuk model yang dipakai.
- "Coba lagi" setelah agent gagal di tengah menjalankan instruksinya dari awal. Pengingat yang sudah terkirim bisa terkirim lagi, dan draf yang sudah ada bisa dobel, karena server hanya mencegah draf dobel dalam satu tugas.
- Permintaan untuk Rafif: surat cicilan dari AI menulis tanggal sebagai "2027-01-06". Seharusnya "6 Januari", karena surat ini dibaca pelanggan.
- Pelanggan yang kasbonnya distop belum bisa diaktifkan lagi dari aplikasi, dan batas yang diturunkan belum bisa dinaikkan. Belum ada endpoint-nya.
- Permintaan untuk Irham: nomor WA dan jumlah telat untuk satu draf. Sekarang halaman Izin membaca riwayat semua orang yang masih utang, tanpa menunda tampilnya surat.
- Permintaan untuk Rafif: simpan `kode` error di tugas yang gagal. Sekarang hanya pesannya yang tersimpan, jadi setelah dimuat ulang FE mengenali kuota habis dari kata "kuota".
- Permintaan untuk Irham: query nama warung. `ambilWarungId` hanya mengembalikan id, jadi Beranda, Izin, dan Pembeli sementara menulis "Warung kamu". Halaman tagihan sudah memakai nama aslinya.
- Permintaan untuk Irham: query pembayaran satu warung untuk satu bulan. Sekarang Beranda membaca riwayat semua pelanggan, empat query per orang.
- Permintaan untuk Irham: `batas_kasbon` dan `status` di `GET /api/pelanggan`. Sekarang Catat mengambil `GET /api/pelanggan/:id` setiap kali orangnya dipilih, dan respons itu ikut membawa token tagihan ke browser walaupun langsung dibuang.

### Bukti

Diuji 2026-12-29 secara lokal:

- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.
- `/gaya` membalas 200 di server dev dan 404 di `next start`.
- `/gaya` dilihat di Chrome headless pada lebar 360, 390, dan 1280 px: tanpa geser samping, tanpa error di console, dan semua tombol serta tautan minimal 44 px.
- Nota bisa dipilih, tombol nonaktif selama memproses, dan wajah berubah mengikuti nama yang diketik.

Masuk, Beranda, dan reset diuji 2026-12-29 di Chrome headless:

- Dengan project Supabase online: masuk, Beranda, dan reset berjalan. Total Rp818.000, telat Rp668.000, dan uang masuk Rp193.000 sama dengan hitungan dari API. Setelah reset, id berganti dan lencana Izin hilang.
- Tanpa sesi, `/beranda` kembali ke `/`. Dengan sesi, `/` langsung ke `/beranda`.
- `token_tagihan` dan `nomor_wa` tidak ada di HTML Beranda.
- Dengan Supabase tiruan lokal: 0, 1, 6, dan 30 orang, server lambat, server gagal, draf gagal, masuk gagal, dan reset ditolak. Baris wajah selalu berhenti dengan lima wajah utuh.
- Dilihat pada lebar 360, 390, dan 1280 px tanpa geser samping.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

Pelanggan dan halaman pelanggan diuji 2026-12-29 di Chrome headless:

- Dengan project Supabase online: kelima pelanggan demo tampil sesuai data, ketuk nota menyorot barisnya, ketuk baris membuka halamannya, dan pencarian berjalan. `token_tagihan` tidak ada di HTML.
- Kemajuan Pak Budi Rp80.000 dari Rp200.000, dan "Sabun dan sampo" Pak Joko tertulis "Diikhlaskan".
- Dengan Supabase tiruan lokal: nama 100 karakter dengan dan tanpa spasi, utang Rp2.999.999.999, telat 12 kali, pelanggan distop, pelanggan tanpa kasbon, draf yang menunggu, 0, 1, dan 30 orang, server lambat, server gagal, dan draf gagal.
- Dilihat pada lebar 360, 390, dan 1280 px tanpa geser samping, dan semua tombol minimal 44 px.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

Catat dan Tambah pelanggan diuji 2026-12-29 di Chrome headless dengan project Supabase online:

- Pelanggan lama, pelanggan baru, dan kasbon yang melewati batas. Total yang tepat sama dengan batas diterima. Penolakan `melewati_batas` dari server asli tampil, dan sisa batasnya ikut diperbarui.
- Menekan simpan dua kali cepat: satu permintaan dan satu kasbon di server.
- Pelanggan berhasil tetapi kasbon dibuat gagal: setelah "Coba lagi", tetap satu pelanggan dengan satu kasbon.
- Koneksi diputus setelah server menyimpan, untuk pelanggan dan untuk kasbon: setelah "Coba lagi", tetap satu.
- Dengan jawaban API yang diganti di browser: pelanggan distop, penolakan `pelanggan_dihentikan`, rincian lambat dan gagal, dan sesi habis.
- Nama 100 karakter, dua pelanggan bernama sama, nominal Rp1.000.000.000, dan `prefers-reduced-motion`.
- Dilihat pada lebar 360, 390, dan 1280 px tanpa geser samping, tanpa error di console, dan semua tombol minimal 44 px.
- Belum diuji: warung tanpa pelanggan, keadaan memuat dan gagal dari halaman servernya, dan keyboard HP sungguhan.
- Data demo sudah direset. `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

Agent diuji 2026-12-29 di Chrome headless:

- Dengan event buatan: normal, tanpa kasbon telat, jawaban tanpa hasil, gagal di tengah, kuota habis, tool yang ditolak, dan pengingat yang ditahan karena jam. Tampilan setelah dimuat ulang sama persis untuk semuanya.
- Stream dipotong per 1 byte dan di tengah huruf: tetap terbaca utuh. Dua klik cepat hanya mengirim satu permintaan.
- Stream putus, tombol Hentikan, server tidak terjangkau, tugas yang sudah direset, tugas yang macet, layanan belum siap, dan sesi habis.
- Dengan model tiruan lokal, tetapi tool, database, dan stream asli, pukul 23.31 WIB: satu instruksi menghasilkan draf Pak Budi dan Pak Joko, pengingat Bu Sari ditahan menjadi draf, dan log tetap ada setelah dimuat ulang.
- Dengan AI sungguhan, dua kali: keduanya gagal di layanan AI. Pesan server dan tombol "Coba lagi" tampil.
- Dengan AI sungguhan, 2026-12-30 pukul 00.19: berhasil. Pengingat Bu Sari ditahan karena di luar jam kirim.
- Belum diuji: pengingat yang benar-benar terkirim di dalam jam kirim.
- Dilihat pada lebar 360, 390, dan 1280 px tanpa geser samping dan tanpa error di console. `npm run lint`, `npm run typecheck`, dan `npm run build` lolos. Data demo sudah direset.

Izin dan pilihan tindakan diuji 2026-12-30 di Chrome headless:

- Dengan jawaban API tiruan di browser: setujui, ubah lalu setujui, tolak, kelima tindakan, dan tolak semua pilihan. Menekan dua kali cepat hanya mengirim satu permintaan.
- `draf_ditolak`, `draf_sudah_dikirim`, `kasbon_selesai`, surat berisi kata kasar, sesi habis, daftar gagal dimuat, dan sambungan putus setelah server menjalankan. Yang terakhir tidak pernah menampilkan "Terkirim", dan mencoba lagi tidak mengirim dua kali.
- 0 dan 30 draf, nama 100 karakter, surat 2.000 karakter, utang Rp3.000.000.000, `prefers-reduced-motion`, dan batas jam 08.00.00 serta 20.00.00.
- Dengan tiga draf asli dari agent di Supabase online: surat Pak Budi diubah lalu dikirim, menghasilkan satu pesan dengan isi yang baru. Pak Joko diminta membayar sebagian untuk kasbon lain, menghasilkan satu pesan. Pengingat Bu Sari ditolak, tidak ada pesan, dan menyetujuinya setelah itu dibalas 409.
- Tombol dan pesan galat surat ada di `BilahBawah`. Dengan Supabase dan API tiruan pada 360x640, 390x844, dan 1280x800, tombolnya tidak tertutup dan isi terbawah bisa digeser sampai terlihat penuh. Dicoba dengan peringatan jam, surat panjang, pesan galat, surat tanpa kasbon, dan saat isi diubah.
- Belum diuji dengan server asli dari halaman ini: stop kasbon, turunkan batas, temui langsung, dan ikhlaskan.
- Dilihat pada lebar 360, 390, dan 1280 px tanpa geser samping dan tanpa error di console. `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.
- Data demo belum direset, supaya pesan Pak Budi dan Pak Joko bisa dipakai untuk halaman Pembeli.

Tagihan, lunas, dan Pembeli diuji 2026-12-30 di Chrome headless:

- Dengan data asli: pesan Pak Budi dibuka di Pembeli, notanya dibayar Rp60.000 dua kali sampai lunas, dan setiap tombol bayar ditekan dua kali cepat. Yang tercatat tetap dua pembayaran. Total di Beranda dan Pelanggan turun dari Rp818.000 menjadi Rp698.000. Nota Pak Budi dan Pak Joko juga terbuka di jendela tanpa sesi login. Nota Pak Joko tidak dibayar.
- Langkah "suruh agent, setujui surat" memakai pesan yang sudah terkirim dari uji Izin, jadi tidak dijalankan ulang.
- Dengan Supabase tiruan: 0, 2, dan 12 cicilan, sisa Rp1 dan Rp1.000.000.000, nama dan barang panjang, diikhlaskan, token salah, database gagal, nominal melebihi sisa, kasbon dilunasi di tempat lain, jawaban pembayaran putus, 0 dan 31 pelanggan, serta pesan tanpa link.
- Token tidak muncul di log server. Halaman publik tidak memuat nomor WA.
- Dilihat pada 360x640, 390x844, dan 1280x800 tanpa geser samping dan tanpa error di console. `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.
- Data demo belum direset. Kasbon Pak Budi sekarang lunas.

Laptop dan gerak diuji 2026-12-30 di Chrome headless terhadap `next start`, dengan halaman dari Supabase online, sedangkan jawaban draf, agent, dan pembayaran diganti di browser:

- Semua layar dilihat pada 360, 390, 768, 1024, dan 1440 px: tanpa geser samping, tanpa error di console, dan hanya satu menu yang tampil.
- Panel Agent: kosong, gagal dimuat, memilih tindakan Pak Joko, lanjut ke surat Pak Budi, mengubah isinya, lalu menyetujui dengan dua klik cepat. Hanya satu permintaan yang terkirim per keputusan.
- Surat yang sedang diubah di panel tidak terganti waktu agent menambah draf yang levelnya lebih tinggi.
- Di bawah 1024 px panelnya tidak dibuat sama sekali, termasuk setelah jendela diperkecil.
- Lama gerak dibaca dari browser: 120, 280, 300, 350, 600, dan 700 ms sesuai tabel. Membuka log agent yang sudah selesai tidak memutar gerak. Dengan `prefers-reduced-motion`, hasil akhirnya langsung terlihat.
- Nama 100 karakter dan utang Rp3.000.000.000 di panel. Keduanya sempat melebihi kertas dan sudah diperbaiki, juga untuk `/izin/[id]`.
- Balikan halaman Catat (600 ms) tidak diubah dan tidak diuji ulang. Panel belum diuji dengan agent sungguhan, dan belum dibuka di laptop selain Chrome.

"Detail teknis" diuji 2026-12-30 di Chrome headless pada 360, 390, dan 1280 px dengan Supabase dan model tiruan:

- Dibuka dengan keyboard selama agent berjalan, dan isinya sama setelah halaman dimuat ulang. Tanpa geser samping.
- Token, nomor WA, dan id yang sengaja diselipkan ke hasil tool tidak tampil. Dicoba juga dengan tool yang gagal, ditahan karena jam, dan belum selesai.
- Belum diuji dengan AI sungguhan.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

Hasil uji penuh dan daftar masalahnya ada di `docs/laporan/uji-langkah-9.md`.

### Langkah berikutnya

- Uji `/agent` dengan AI sungguhan di dalam jam kirim.
- Reset data demo sebelum mengulang alur penuh.
