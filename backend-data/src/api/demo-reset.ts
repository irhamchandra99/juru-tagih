import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { isiWarungDemo } from "../demo/isi-demo.mjs";
import { buatClientAdmin } from "../supabase/admin";
import { envAdmin } from "../supabase/env";
import { denganSesi } from "./bantu";
import { balasData, balasError, balasErrorSql } from "./respons";

/** Mengembalikan warung milik akun demo yang sedang login ke kondisi awal. */
export function POST() {
  return denganSesi(
    "POST /api/demo/reset",
    "Data demo gagal dikembalikan. Coba lagi.",
    async (supabase) => {
      if (!envAdmin()) {
        return balasError(503, "layanan_belum_siap", "Database belum disiapkan.");
      }

      // getUser bertanya ke server Supabase, jadi penanda demo selalu terbaru.
      // Isi token di cookie bisa tertinggal.
      const { data, error } = await supabase.auth.getUser();
      if (isAuthRetryableFetchError(error)) throw error;
      if (!data.user) {
        return balasError(401, "belum_masuk", "Silakan masuk dulu.");
      }
      if (data.user.app_metadata.demo !== true) {
        return balasError(403, "bukan_akun_demo", "Hanya untuk akun demo.");
      }

      try {
        await isiWarungDemo(buatClientAdmin(), data.user.id);
      } catch (gagal) {
        const respons = balasErrorSql(gagal);
        if (respons) return respons;
        throw gagal;
      }
      return balasData({ reset: true });
    },
  );
}
