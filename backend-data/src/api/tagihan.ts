import "server-only";
import { ambilTagihan, tokenBenar } from "../queries/tagihan";
import { buatClientAdmin } from "../supabase/admin";
import { envAdmin } from "../supabase/env";
import { balasData, balasError, catatError } from "./respons";

/** Halaman publik: tidak perlu login, cukup token. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (!envAdmin()) {
    return balasError(503, "layanan_belum_siap", "Database belum disiapkan.");
  }

  try {
    const { token } = await params;
    const tagihan = tokenBenar(token)
      ? await ambilTagihan(buatClientAdmin(), token)
      : null;
    return tagihan
      ? balasData(tagihan)
      : balasError(404, "tidak_ditemukan", "Tagihan tidak ditemukan.");
  } catch (error) {
    catatError("GET /api/tagihan/:token", error);
    return balasError(500, "gagal_server", "Tagihan gagal dimuat. Coba lagi.");
  }
}
