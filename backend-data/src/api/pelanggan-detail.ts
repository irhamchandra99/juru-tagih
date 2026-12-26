import "server-only";
import { skemaPelanggan } from "@juru-tagih/shared";
import { ambilRiwayatPelanggan } from "../queries/pelanggan";
import { denganSesi } from "./bantu";
import { balasData, balasError } from "./respons";

export function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return denganSesi(
    "GET /api/pelanggan/:id",
    "Data pelanggan gagal dimuat. Coba lagi.",
    async (supabase) => {
      const { id } = await params;
      const pelanggan = skemaPelanggan.shape.id.safeParse(id).success
        ? await ambilRiwayatPelanggan(supabase, id)
        : null;
      return pelanggan
        ? balasData(pelanggan)
        : balasError(404, "tidak_ditemukan", "Pelanggan tidak ditemukan.");
    },
  );
}
