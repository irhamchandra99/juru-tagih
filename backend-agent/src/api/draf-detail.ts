import "server-only";
import { bacaInput, denganSesi } from "@juru-tagih/backend-data/api/bantu";
import { balasData, balasError } from "@juru-tagih/backend-data/api/respons";
import { skemaDrafAksi, skemaInputKeputusanDraf } from "@juru-tagih/shared";
import { prosesKeputusanDraf } from "../approval/proses-draf";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return denganSesi(
    "PATCH /api/draf/:id",
    "Keputusan draf gagal diproses. Coba lagi.",
    async (supabase) => {
      const { id } = await params;
      if (!skemaDrafAksi.shape.id.safeParse(id).success) {
        return balasError(404, "tidak_ditemukan", "Draf tidak ditemukan.");
      }

      const input = await bacaInput(request, skemaInputKeputusanDraf);
      if (input.respons) return input.respons;

      const hasil = await prosesKeputusanDraf(supabase, id, input.data);
      if (!hasil.ok) {
        return balasError(hasil.status, hasil.kode, hasil.pesan);
      }

      return balasData(hasil.data);
    },
  );
}
