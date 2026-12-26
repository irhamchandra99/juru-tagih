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
          JT400: "Janji bayar tidak boleh sebelum hari ini.",
          JT404: "Pelanggan tidak ditemukan.",
          JT410: "Kasbon baru untuk pelanggan ini sedang dihentikan.",
          JT411: "Total utang akan melewati batas kasbon pelanggan ini.",
        });
        if (respons) return respons;
        throw error;
      }
    },
  );
}
