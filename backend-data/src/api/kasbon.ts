import "server-only";
import { skemaInputKasbon } from "@juru-tagih/shared";
import { tambahKasbon } from "../queries/kasbon";
import { bacaInput, denganSesi } from "./bantu";
import { balasData, balasErrorSql } from "./respons";

export function POST(request: Request) {
  return denganSesi(
    "POST /api/kasbon",
    "Kasbon gagal disimpan. Coba lagi.",
    async (supabase) => {
      const input = await bacaInput(request, skemaInputKasbon);
      if (input.respons) return input.respons;

      try {
        return balasData(await tambahKasbon(supabase, input.data), 201);
      } catch (error) {
        const respons = balasErrorSql(error, {
          input_tidak_valid: "Janji bayar tidak boleh sebelum hari ini.",
          tidak_ditemukan: "Pelanggan tidak ditemukan.",
        });
        if (respons) return respons;
        throw error;
      }
    },
  );
}
