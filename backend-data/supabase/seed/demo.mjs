// Mengisi akun dan warung demo. Aman dijalankan berulang: hanya data milik
// warung demo yang dihapus, lalu diisi ulang. Jalankan: npm run seed:demo
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function wajib(nama) {
  const nilai = process.env[nama];
  if (!nilai) {
    console.error(`${nama} belum diisi di frontend/.env.local.`);
    process.exit(1);
  }
  return nilai;
}

const url = wajib("NEXT_PUBLIC_SUPABASE_URL");
const secret = wajib("SUPABASE_SECRET_KEY");
const email = wajib("DEMO_EMAIL").toLowerCase();
const password = wajib("DEMO_PASSWORD");

const supabase = createClient(url, secret, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function periksa({ data, error }) {
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// Tanggal relatif dari hari ini di zona Asia/Jakarta
// ---------------------------------------------------------------------------

const hariIni = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
}).format(new Date());

function tanggal(selisihHari) {
  const t = new Date(`${hariIni}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + selisihHari);
  return t.toISOString().slice(0, 10);
}

const waktu = (selisihHari) => `${tanggal(selisihHari)}T10:00:00+07:00`;

// ---------------------------------------------------------------------------
// Skenario. Angka hari relatif dari hari ini, negatif berarti sudah lewat.
// `selesai` adalah hari lunas atau diikhlaskan. `cicilan` berisi [hari, nominal].
//
// Kasbon yang belum jatuh tempo diberi janji 45 hari lagi, supaya level tidak
// berubah sendiri kalau seed tidak diulang sampai penjurian.
// Semua nama dan nomor fiktif. Nomor 6280000000xxx bukan nomor asli.
// ---------------------------------------------------------------------------

const SKENARIO = [
  {
    nama: "Bu Sari",
    nomor_wa: "6280000000001",
    batas_kasbon: 300_000,
    harapan: { jumlah_telat: 1, level: 1 },
    kasbon: [
      { barang: "Beras 5 kg", nominal: 75_000, dibuat: -60, janji: -46, selesai: -48 },
      { barang: "Minyak goreng 2 liter", nominal: 38_000, dibuat: -35, janji: -21, selesai: -22 },
      { barang: "Telur 1 kg dan gula 1 kg", nominal: 48_000, dibuat: -12, janji: -3 },
    ],
  },
  {
    nama: "Pak Budi",
    nomor_wa: "6280000000002",
    batas_kasbon: 500_000,
    harapan: { jumlah_telat: 3, level: 2 },
    kasbon: [
      { barang: "Rokok dan kopi", nominal: 90_000, dibuat: -90, janji: -76, selesai: -70 },
      { barang: "Gas 3 kg dan mi instan 1 dus", nominal: 140_000, dibuat: -55, janji: -41, selesai: -33 },
      {
        barang: "Beras 10 kg dan minyak goreng",
        nominal: 200_000,
        dibuat: -28,
        janji: -14,
        cicilan: [[-10, 50_000], [-4, 30_000]],
      },
    ],
  },
  {
    nama: "Pak Joko",
    nomor_wa: "6280000000003",
    batas_kasbon: 750_000,
    harapan: { jumlah_telat: 5, level: 3 },
    kasbon: [
      { barang: "Pulsa dan rokok", nominal: 110_000, dibuat: -150, janji: -136, selesai: -110 },
      { barang: "Sabun dan sampo", nominal: 45_000, dibuat: -120, janji: -106, selesai: -80, diikhlaskan: true },
      { barang: "Beras 10 kg", nominal: 150_000, dibuat: -75, janji: -61 },
      { barang: "Gas 3 kg dan telur 2 kg", nominal: 80_000, dibuat: -50, janji: -36 },
      { barang: "Rokok 1 slop", nominal: 270_000, dibuat: -30, janji: -16 },
    ],
  },
  {
    nama: "Bu Rina",
    nomor_wa: "6280000000004",
    batas_kasbon: 300_000,
    harapan: { jumlah_telat: 0, level: 0 },
    kasbon: [
      { barang: "Susu dan roti", nominal: 52_000, dibuat: -40, janji: -26, selesai: -30 },
      { barang: "Beras 5 kg", nominal: 75_000, dibuat: -20, janji: -6, selesai: -6 },
    ],
  },
  {
    nama: "Pak Dedi",
    nomor_wa: "6280000000005",
    batas_kasbon: 400_000,
    harapan: { jumlah_telat: 0, level: 0 },
    kasbon: [
      { barang: "Kopi dan gula", nominal: 40_000, dibuat: -45, janji: -31, selesai: -35 },
      { barang: "Beras 10 kg", nominal: 150_000, dibuat: -5, janji: 45 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Akun demo
// ---------------------------------------------------------------------------

async function cariUser() {
  const perPage = 1000;
  for (let page = 1; ; page++) {
    const { users } = periksa(await supabase.auth.admin.listUsers({ page, perPage }));
    const user = users.find((u) => u.email?.toLowerCase() === email);
    if (user || users.length < perPage) return user;
  }
}

async function siapkanUser() {
  const ada = await cariUser();
  if (!ada) {
    const { user } = periksa(
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { demo: true },
      }),
    );
    return user.id;
  }
  // Penanda ini hanya bisa dipasang server. Tanpanya, akun bukan buatan seed.
  if (ada.app_metadata?.demo !== true) {
    throw new Error(
      "DEMO_EMAIL sudah dipakai akun lain yang bukan akun demo. Data tidak diubah.",
    );
  }
  periksa(await supabase.auth.admin.updateUserById(ada.id, { password }));
  return ada.id;
}

// ---------------------------------------------------------------------------
// Isi warung
// ---------------------------------------------------------------------------

const userId = await siapkanUser();

const warung = periksa(
  await supabase
    .from("warung")
    .upsert({ user_id: userId, nama: "Warung Demo Juru Tagih" }, { onConflict: "user_id" })
    .select("id")
    .single(),
);

// Data turunan (kasbon, pembayaran, langkah, draf, pesan) ikut terhapus.
periksa(await supabase.from("tugas_agent").delete().eq("warung_id", warung.id));
periksa(await supabase.from("pelanggan").delete().eq("warung_id", warung.id));

const pelanggan = [];
const kasbon = [];
const pembayaran = [];

for (const p of SKENARIO) {
  const pelangganId = randomUUID();
  pelanggan.push({
    id: pelangganId,
    warung_id: warung.id,
    nama: p.nama,
    nomor_wa: p.nomor_wa,
    batas_kasbon: p.batas_kasbon,
  });

  for (const k of p.kasbon) {
    const kasbonId = randomUUID();
    const lunas = k.selesai !== undefined && !k.diikhlaskan;
    const bayar = lunas ? [[k.selesai, k.nominal]] : (k.cicilan ?? []);
    const terbayar = bayar.reduce((jumlah, [, nominal]) => jumlah + nominal, 0);

    kasbon.push({
      id: kasbonId,
      pelanggan_id: pelangganId,
      barang: k.barang,
      nominal: k.nominal,
      sisa: k.nominal - terbayar,
      janji_bayar: tanggal(k.janji),
      status: lunas ? "lunas" : k.diikhlaskan ? "diikhlaskan" : "belum_lunas",
      selesai_pada: k.selesai === undefined ? null : waktu(k.selesai),
      dibuat_pada: waktu(k.dibuat),
    });
    for (const [hari, nominal] of bayar) {
      pembayaran.push({ kasbon_id: kasbonId, nominal, dibayar_pada: waktu(hari) });
    }
  }
}

periksa(await supabase.from("pelanggan").insert(pelanggan));
periksa(await supabase.from("kasbon").insert(kasbon));
periksa(await supabase.from("pembayaran").insert(pembayaran));

// ---------------------------------------------------------------------------
// Pastikan level hasil hitungan database sesuai skenario
// ---------------------------------------------------------------------------

const hasil = periksa(
  await supabase
    .from("ringkasan_pelanggan")
    .select("nama, total_sisa, jumlah_telat, level")
    .eq("warung_id", warung.id)
    .order("level", { ascending: false }),
);
console.table(hasil);

const salah = SKENARIO.filter(({ nama, harapan }) => {
  const h = hasil.find((baris) => baris.nama === nama);
  return h?.jumlah_telat !== harapan.jumlah_telat || h?.level !== harapan.level;
});
if (salah.length > 0 || hasil.length !== SKENARIO.length) {
  console.error("Level tidak sesuai skenario:", salah.map((p) => p.nama).join(", "));
  process.exit(1);
}
console.log(
  `Seed selesai: ${pelanggan.length} pelanggan, ${kasbon.length} kasbon, ${pembayaran.length} pembayaran.`,
);
