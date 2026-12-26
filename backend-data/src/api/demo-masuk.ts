import "server-only";
import { envSesi } from "../supabase/env";
import { buatClientSesi } from "../supabase/sesi";
import { balasData, balasError } from "./respons";

/** Masuk ke akun demo. Email dan password hanya dibaca di server. */
export async function POST() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!envSesi() || !email || !password) {
    return balasError(503, "layanan_belum_siap", "Akun demo belum disiapkan.");
  }

  try {
    const supabase = await buatClientSesi();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return balasData({ masuk: true });
  } catch (error) {
    console.error("POST /api/demo/masuk gagal:", error);
    return balasError(500, "gagal_server", "Gagal masuk ke akun demo. Coba lagi.");
  }
}
