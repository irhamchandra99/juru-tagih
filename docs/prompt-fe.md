# Langkah dan prompt frontend

Dipakai di Claude Code, dibuka dari folder `juru-tagih`. Kerjakan berurutan, satu prompt satu sesi. Ketik `/clear` sebelum prompt berikutnya supaya konteksnya bersih.

| Langkah | Hasil | Target |
| --- | --- | --- |
| 0 | Kode terbaru, env lengkap | 29 Des |
| 1 | Warna dan komponen dasar | 29 Des |
| 2 | Masuk, menu, Beranda, reset demo | 30 Des |
| 3 | Pelanggan dan halaman pelanggan | 30 Des |
| 4 | Catat dan tambah pelanggan | 31 Des |
| 5 | Agent | 31 Des |
| 6 | Izin dan pilih tindakan | 1 Jan |
| 7 | Tagihan, lunas, pembeli | 2 Jan |
| 8 | Laptop dan animasi | 3 Jan |
| 9 | Uji penuh dan perbaikan | 4–5 Jan |

Kalau waktunya mepet, yang boleh dipotong adalah animasi di langkah 8. Langkah 2, 5, 6, dan 7 tidak boleh dilewati, karena itu alur yang direkam di video.

## Setelah tiap langkah

1. Lihat sendiri hasilnya di browser, lebar HP. Bandingkan dengan gambar di `docs/desain/`.
2. Kalau ada yang salah, tulis bagian mana dan harusnya bagaimana, di sesi yang sama.
3. Kalau sudah cocok, commit dan push:

```powershell
git add frontend docs
git status
git commit -m "feat(fe): <isi langkah>"
git push -u origin fe-dasar
```

Periksa `git status` sebelum commit. `frontend/.env.local` tidak boleh muncul di sana.

## Langkah 0: siapkan (kamu, bukan AI)

```powershell
cd E:\Kuliah\TechLeague\juru-tagih
git status
git fetch origin
git merge --ff-only origin/main
npm install
npm run dev
```

- Kalau `git merge` menolak, berhenti dan jangan dipaksa. Kirim pesan errornya.
- Isi `GOOGLE_GENERATIVE_AI_API_KEY` dan `GEMINI_MODEL` di `frontend/.env.local`. Minta ke Rafif lewat chat pribadi. Langkah 1–4 bisa jalan tanpa ini, langkah 5 tidak bisa.
- Buka <http://localhost:3000/api/health/data>. Harus tertulis `"envTerisi":true`.

## Langkah 1: warna dan komponen dasar

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md. Lihat semua gambar di docs/desain/.

Tugas: buat fondasi tampilan, belum ada halaman yang memakai data.

1. Terapkan warna, gradasi, dan huruf dari DESIGN.md ke app/globals.css dan app/layout.tsx. Hapus tema gelap. Pasang viewportFit "cover".
2. Buat semua komponen di tabel Komponen DESIGN.md. Ambil SVG dan ukurannya dari docs/desain/*.html, jangan menggambar ulang.
3. Buat lib/format.ts untuk rupiah, rupiah pendek, dan tanggal Indonesia di zona Asia/Jakarta.
4. Buat halaman sementara app/gaya/page.tsx yang menampilkan semua komponen dalam beberapa variasi: turus 1 sampai 7, wajah untuk 5 nama demo dan 6 nama lain, nota gantung dengan utang kecil dan besar, halaman buku pendek dan panjang. Halaman ini harus membalas 404 di production.

Sebelum menulis kode, sebutkan rencana dan daftar berkasnya dalam 10 baris, lalu langsung kerjakan.

Selesai kalau: lint, typecheck, dan build lolos, dan /gaya sudah dilihat pada lebar 360, 390, dan 1280. Bandingkan dengan gambar, lalu sebutkan perbedaan yang masih ada.
```

## Langkah 2: Masuk, menu, Beranda, reset demo

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md. Lihat docs/desain/masuk.png dan beranda.png. Baca bagian demo/masuk, pelanggan, dan demo/reset di docs/api.md.

Tugas:
1. Halaman / sesuai masuk.png. Tombol "Coba warung demo" memanggil POST /api/demo/masuk lalu ke /beranda. Kalau sudah punya sesi, langsung ke /beranda.
2. lib/api.ts sesuai AGENTS.md.
3. app/(warung)/layout.tsx: cek sesi, kalau belum masuk kembali ke /. Pasang menu bawah yang melayang. Angka di menu Izin diambil dari GET /api/draf.
4. /beranda sesuai beranda.png, dengan data asli:
   - Total kasbon dan total yang telat. Total telat dijumlahkan dari sisa kasbon yang belum lunas dan sudah telat, bukan dari total_sisa.
   - Baris wajah: hanya yang masih utang. Urut dari hari telat terbanyak, lalu janji bayar terdekat. Lima orang per tampilan, bisa digeser, tidak ada yang terpotong. Titik penanda hanya muncul kalau lebih dari lima.
   - Halaman buku milik orang yang dipilih. Isi dan tombolnya mengikuti level: level 3 ke pilihan tindakan, level 2 ke surat, kalau drafnya sudah ada. Kalau belum ada draf, tombolnya "Suruh agent nagih" ke /agent.
   - "Sudah masuk bulan ini" dari pembayaran bulan berjalan, terbaru di atas.
5. Tombol menu di kanan atas membuka lembar berisi "Reset data demo" dengan konfirmasi.

Perhatikan bagian "Beda gambar dan aplikasi" di DESIGN.md.

Selesai kalau: masuk, lihat Beranda, dan reset berjalan dengan data asli, keadaan memuat, kosong, dan gagal sudah ada, serta lint, typecheck, dan build lolos.
```

## Langkah 3: Pelanggan dan halaman pelanggan

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md. Lihat docs/desain/pelanggan.png dan halaman-pelanggan.png. Baca bagian pelanggan di docs/api.md.

Tugas:
1. /pelanggan: judul jumlah orang yang masih utang, nota di tali urut dari utang terbesar dan bisa digeser, lalu daftar semua pelanggan. Ketuk nota menyorot barisnya. Ketuk baris membuka halamannya. Pencarian nama bekerja di browser.
2. /pelanggan/[id]: nama, nomor WA, sisa utang, turus, dan hari telat. Di bawahnya riwayat gabungan kasbon dan pembayaran, terbaru di atas.
   - Kemajuan bayar dihitung dari kasbon yang belum lunas saja.
   - Kasbon yang diikhlaskan ditulis "Diikhlaskan", bukan "Lunas".
   - Pelanggan berstatus dihentikan diberi keterangan "Kasbon baru distop", dan tombol Catat dinonaktifkan dengan alasannya.
3. Tombol "Catat" membuka /catat dengan pelanggan ini sudah terpilih.
4. Tombol "Tagih" membuka draf yang menunggu kalau ada. Kalau tidak, buka /agent dengan instruksi "Tagih kasbon Pak Budi" sudah terisi, tetapi belum dijalankan.

Selesai kalau: kelima pelanggan demo tampil benar, nama panjang tidak merusak tampilan, dan lint, typecheck, serta build lolos.
```

## Langkah 4: Catat dan tambah pelanggan

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md. Lihat docs/desain/catat.png, catat-terisi.png, dan tambah-pelanggan.png. Baca POST /api/pelanggan dan POST /api/kasbon di docs/api.md.

Tugas:
1. /catat:
   - Nama ditulis dulu. Saat mengetik, pelanggan yang cocok muncul dengan wajahnya.
   - Kalau namanya belum ada, muncul isian nomor WA dan batas kasbon. Saat disimpan, buat pelanggan dulu, lalu kasbonnya. Kalau pelanggan berhasil tetapi kasbon gagal, jangan membuat pelanggan dua kali saat dicoba lagi.
   - Isian barang dengan tombol cepat Telur, Beras, Gas. Nominal memakai inputMode numeric dan tampil sebagai rupiah.
   - Janji bayar: 1 minggu, 2 minggu, 1 bulan, atau pilih tanggal. Bawaannya 2 minggu.
   - Sisa batas dihitung langsung. Kalau melewati batas, tampilkan sebelum dikirim, dan tetap tangani balasan melewati_batas dan pelanggan_dihentikan dari server.
   - Tombol simpan menyebut apa yang masih kurang.
   - Setelah tersimpan, halaman membalik dan menampilkan total utang terbaru.
2. /pelanggan/baru sesuai gambar, tanpa pilihan gambar.
3. Validasi memakai skema dari @juru-tagih/shared, jangan menulis aturan sendiri.

Selesai kalau: pelanggan lama, pelanggan baru, dan kasbon yang melewati batas sudah dicoba di browser, menekan simpan dua kali cepat tidak membuat dua kasbon, dan lint, typecheck, serta build lolos. Setelah mencoba, reset data demo.
```

## Langkah 5: Agent

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md, terutama bagian Layar Agent. Lihat docs/desain/agent.png. Baca POST /api/agent, GET /api/agent, dan GET /api/agent/:id di docs/api-agent.md. Bentuk hasil tiap tool ada di backend-agent/src/tools/, hanya untuk dibaca.

Tugas:
1. lib/agent.ts: pembaca stream SSE memakai skemaEventAgent dari @juru-tagih/shared. Tahan terhadap potongan yang terbelah di tengah dan bisa dibatalkan.
2. Fungsi murni yang mengubah daftar event atau langkah menjadi baris kerja, dengan tool yang sama digabung. Dipakai untuk stream dan untuk hasil GET, supaya tampilannya sama setelah halaman dimuat ulang.
3. /agent:
   - Isian instruksi dengan saran "Tagih semua kasbon yang telat". Agent hanya jalan setelah tombolnya ditekan.
   - Setelah tugas_dibuat, simpan id di alamat (?tugas=...). Muat ulang menampilkan log yang sama.
   - Rencana, baris kerja, turus kemajuan, lalu hasil per orang: level 3 "Mau diapakan?", level 2 "Surat siap dicek", level 1 "Pengingat terkirim".
   - Kalau halaman dimuat ulang saat status masih berjalan, periksa ulang tiap 3 detik sampai selesai atau gagal, paling lama 90 detik.
   - Gagal: tampilkan pesan dari server dan "Coba lagi". Bedakan kuota_ai_habis dan ai_gagal.
4. Nama tool tidak ditampilkan. Catat keputusan ini di docs/keputusan.md, karena berbeda dari PRD.

Uji dulu dengan urutan event buatan: normal, tanpa kasbon telat, gagal di tengah, dan pengingat yang ditahan karena jam. Setelah itu baru satu kali dengan AI sungguhan supaya kuotanya hemat.

Selesai kalau: satu instruksi menghasilkan draf Pak Budi dan Pak Joko, log tetap ada setelah dimuat ulang, dan lint, typecheck, serta build lolos.
```

## Langkah 6: Izin dan pilih tindakan

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md. Lihat docs/desain/izin.png dan pilihan.png. Baca GET /api/draf dan PATCH /api/draf/:id di docs/api-agent.md.

Tugas:
1. /izin: daftar draf yang menunggu, level tertinggi di atas. Kosong: "Tidak ada yang perlu diputuskan".
2. /izin/[id] untuk draf pesan:
   - Surat di lembar sobekan, tombol "Ubah isi surat", "Tolak", dan "Setujui dan kirim".
   - Draf dengan peringatan_jam menampilkan bahwa sekarang di luar jam kirim 08.00–20.00.
   - Saat disetujui dan server menjawab berhasil, surat terbang lalu muncul "Terkirim", dengan tombol ke draf berikutnya kalau ada. Jangan tampilkan "Terkirim" sebelum server menjawab.
3. /izin/[id] untuk tindakan_berisiko: lima pilihan radio sesuai gambar. Tidak ada yang terpilih di awal.
   - turunkan_batas meminta batas baru.
   - minta_bayar_sebagian dan ikhlaskan meminta kasbon yang mana.
   - ikhlaskan meminta konfirmasi dengan menyebut barang dan jumlahnya.
   - Sediakan juga "Tolak semua pilihan".
4. Tangani draf_ditolak, draf_sudah_dikirim, dan kasbon_selesai dengan pesan server, lalu segarkan daftarnya.

Selesai kalau: setujui, ubah lalu setujui, tolak, dan kelima tindakan sudah dicoba, menekan dua kali cepat hanya mengirim sekali, draf yang ditolak tidak menghasilkan pesan, dan lint, typecheck, serta build lolos.
```

## Langkah 7: Tagihan, lunas, dan HP pembeli

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md. Lihat docs/desain/pembeli.png, tagihan.png, dan lunas.png. Baca tagihan dan pesan di docs/api.md.

Tugas:
1. /tagihan/[token]: publik, tanpa login dan tanpa menu. Rincian, cicilan yang sudah masuk, sisa, lalu pilihan bayar: separuh sisa, langsung lunas, atau nominal lain. Selalu tertulis "simulasi".
   - Token salah menampilkan "Nota tidak ditemukan" tanpa rincian lain.
   - Kasbon lunas dan diikhlaskan punya tampilan sendiri, tanpa tombol bayar.
   - Tandai halaman noindex.
2. Setelah lunas: halaman buku dengan cap LUNAS.
3. /pembeli: pilih pelanggan, lalu pesan yang ia terima dengan kartu nota yang membuka link_tagihan. Bawaannya pelanggan dengan pesan terbaru. Judulnya jelas menyebut simulasi. Pesan dengan link_tagihan null tampil tanpa kartu nota.
4. Setelah membayar, Beranda dan Pelanggan menampilkan sisa yang baru.

Selesai kalau: alur penuh berjalan, yaitu suruh agent, setujui surat Pak Budi, buka di Pembeli, bayar dua kali sampai lunas, dan Beranda ikut berubah. Tagihan juga sudah dibuka di jendela penyamaran. Lint, typecheck, dan build lolos.
```

## Langkah 8: laptop dan animasi

```text
Baca CLAUDE.md, frontend/AGENTS.md, dan frontend/DESIGN.md, bagian Lebar dan Gerak. Lihat docs/desain/laptop.png.

Tugas:
1. Mulai lebar 1024 px: menu samping menggantikan menu bawah. Layar Agent menampilkan kerja agent di tengah dan draf pertama yang menunggu di kanan. Panel kanan memakai komponen yang sama dengan /izin/[id], bukan salinan.
2. Layar lain di laptop tetap rapi: isi di tengah, lebar terbatas, tidak melar.
3. Pasang gerak dari tabel Gerak DESIGN.md. Hover hanya untuk perangkat dengan kursor. Semuanya mati saat prefers-reduced-motion.

Selesai kalau: sudah dilihat pada 360, 390, 768, 1024, dan 1440 px, tidak ada geser samping yang tidak disengaja, dan lint, typecheck, serta build lolos.
```

## Langkah 9: uji penuh

```text
Baca CLAUDE.md, frontend/AGENTS.md, frontend/DESIGN.md, dan bagian "Fitur dan syarat selesai" di docs/PRD.md.

Tugas: uji dulu, jangan langsung memperbaiki.

1. Jalankan alur penuh dari Masuk sampai kasbon lunas, lalu reset, sebanyak 2 kali di lokal.
2. Periksa tiap syarat selesai di PRD. Tandai lolos, gagal, atau belum bisa diuji, beserta buktinya.
3. Coba yang rusak: koneksi putus saat agent bekerja, sesi habis, token salah, menekan tombol dua kali, nama 100 karakter, nominal terbesar.
4. Periksa aksesibilitas: urutan Tab, label isian, kontras, ukuran area sentuh.
5. Pastikan halaman /gaya tidak bisa dibuka di production, dan tidak ada secret atau token di kode dan console.

Beri aku daftar masalah, diurutkan dari yang paling mengganggu demo. Tunggu aku memilih mana yang diperbaiki.
```

Setelah itu, ulangi alur penuh **5 kali berturut-turut di web yang sudah online**, dan sekali dari HP. Kode dikunci 5 Januari malam, supaya 6 Januari tinggal mengumpulkan.
