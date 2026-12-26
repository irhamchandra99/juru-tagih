import "server-only";
import { ambilRingkasanPelanggan } from "../queries/pelanggan";
import { envSesi } from "../supabase/env";
import { buatClientSesi } from "../supabase/sesi";
import { balasData, balasError } from "./respons";

export async function GET() {
  if (!envSesi()) {
    return balasError(503, "layanan_belum_siap", "Database belum disiapkan.");
  }

  try {
    const supabase = await buatClientSesi();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims) {
      return balasError(401, "belum_masuk", "Silakan masuk dulu.");
    }
    return balasData(await ambilRingkasanPelanggan(supabase));
  } catch (error) {
    console.error("GET /api/pelanggan gagal:", error);
    return balasError(500, "gagal_server", "Data pelanggan gagal dimuat. Coba lagi.");
  }
}
