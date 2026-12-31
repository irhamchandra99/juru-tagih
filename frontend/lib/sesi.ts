import { buatClientSesi } from "@juru-tagih/backend-data/supabase/sesi";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

/**
 * Client Supabase milik pengguna yang login, atau null. Layout dan halaman
 * dalam satu permintaan memakai hasil yang sama.
 */
export const ambilSesi = cache(async () => {
  // Di luar try, supaya halaman tidak pernah dibuat statis saat build.
  await connection();
  try {
    const supabase = await buatClientSesi();
    const { data } = await supabase.auth.getClaims();
    return data?.claims ? supabase : null;
  } catch {
    // Env kosong atau Supabase tidak terjangkau. Halaman Masuk yang menjelaskan.
    return null;
  }
});

/**
 * Seperti ambilSesi, tetapi kembali ke halaman Masuk kalau belum login.
 * Panggil di setiap halaman, karena layout tidak dijalankan ulang saat
 * berpindah halaman.
 */
export async function wajibSesi() {
  const supabase = await ambilSesi();
  if (!supabase) redirect("/");
  return supabase;
}
