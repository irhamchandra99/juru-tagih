// Mengisi akun dan warung demo. Aman dijalankan berulang: hanya data milik
// warung demo yang dihapus, lalu diisi ulang. Jalankan: npm run seed:demo
import { createClient } from "@supabase/supabase-js";
import { isiWarungDemo, SKENARIO } from "../../src/demo/isi-demo.mjs";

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

const warungId = await isiWarungDemo(supabase, await siapkanUser());

// ---------------------------------------------------------------------------
// Pastikan level hasil hitungan database sesuai skenario
// ---------------------------------------------------------------------------

const hasil = periksa(
  await supabase
    .from("ringkasan_pelanggan")
    .select("nama, total_sisa, jumlah_telat, level")
    .eq("warung_id", warungId)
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
console.log(`Seed selesai: ${hasil.length} pelanggan.`);
