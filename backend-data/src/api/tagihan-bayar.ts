import "server-only";
import { skemaInputBayar } from "@juru-tagih/shared";
import { bayarTagihan, tokenBenar } from "../queries/tagihan";
import { buatClientAdmin } from "../supabase/admin";
import { envAdmin } from "../supabase/env";
import { bacaInput } from "./bantu";
import { balasData, balasError, balasErrorSql, catatError } from "./respons";

/** Pembayaran simulasi. Tidak ada uang sungguhan yang berpindah. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (!envAdmin()) {
    return balasError(503, "layanan_belum_siap", "Database belum disiapkan.");
  }

  try {
    const { token } = await params;
    if (!tokenBenar(token)) {
      return balasError(404, "tidak_ditemukan", "Tagihan tidak ditemukan.");
    }
    const input = await bacaInput(request, skemaInputBayar);
    if (input.respons) return input.respons;

    return balasData(
      await bayarTagihan(buatClientAdmin(), token, input.data.nominal),
    );
  } catch (error) {
    const respons = balasErrorSql(error, {
      input_tidak_valid: "Nominal tidak boleh melebihi sisa utang.",
      tidak_ditemukan: "Tagihan tidak ditemukan.",
      kasbon_selesai: "Tagihan ini sudah selesai, jadi tidak perlu dibayar lagi.",
    });
    if (respons) return respons;
    catatError("POST /api/tagihan/:token/bayar", error);
    return balasError(500, "gagal_server", "Pembayaran gagal diproses. Coba lagi.");
  }
}
