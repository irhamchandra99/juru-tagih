import "server-only";
import { denganSesi } from "@juru-tagih/backend-data/api/bantu";
import { balasData, balasError } from "@juru-tagih/backend-data/api/respons";
import { skemaStatusDraf } from "@juru-tagih/shared";
import { z } from "zod";
import { ambilDaftarDraf } from "../queries/draf";

const skemaFilterStatusDraf = z.union([skemaStatusDraf, z.literal("semua")]);

export function GET(request: Request) {
  return denganSesi(
    "GET /api/draf",
    "Daftar draf gagal dimuat. Coba lagi.",
    async (supabase) => {
      const statusMentah =
        new URL(request.url).searchParams.get("status") ?? "menunggu";
      const hasilFilter = skemaFilterStatusDraf.safeParse(statusMentah);
      if (!hasilFilter.success) {
        return balasError(
          400,
          "input_tidak_valid",
          "Filter status draf tidak valid.",
        );
      }
      return balasData(await ambilDaftarDraf(supabase, hasilFilter.data));
    },
  );
}
