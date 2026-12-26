import "server-only";
import { denganSesi } from "@juru-tagih/backend-data/api/bantu";
import { balasData, balasError } from "@juru-tagih/backend-data/api/respons";
import { skemaTugasAgent } from "@juru-tagih/shared";
import { ambilDetailTugas } from "../queries/agent";

export function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return denganSesi(
    "GET /api/agent/:id",
    "Detail tugas agent gagal dimuat. Coba lagi.",
    async (supabase) => {
      const { id } = await params;
      const tugas = skemaTugasAgent.shape.id.safeParse(id).success
        ? await ambilDetailTugas(supabase, id)
        : null;
      return tugas
        ? balasData(tugas)
        : balasError(404, "tidak_ditemukan", "Tugas agent tidak ditemukan.");
    },
  );
}
