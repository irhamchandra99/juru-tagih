import "server-only";
import { skemaPelanggan } from "@juru-tagih/shared";
import { ambilPesan } from "../queries/pesan";
import { denganSesi } from "./bantu";
import { balasData, balasError } from "./respons";

export function GET(request: Request) {
  return denganSesi(
    "GET /api/pesan",
    "Pesan gagal dimuat. Coba lagi.",
    async (supabase) => {
      const id = new URL(request.url).searchParams.get("pelanggan_id") ?? undefined;
      if (id !== undefined && !skemaPelanggan.shape.id.safeParse(id).success) {
        return balasError(400, "input_tidak_valid", "Pelanggan tidak valid.");
      }
      return balasData(await ambilPesan(supabase, id));
    },
  );
}
