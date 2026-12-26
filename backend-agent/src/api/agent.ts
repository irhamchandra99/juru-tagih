import "server-only";
import { bacaInput, denganSesi } from "@juru-tagih/backend-data/api/bantu";
import { balasData, balasError } from "@juru-tagih/backend-data/api/respons";
import { ambilWarungId } from "@juru-tagih/backend-data/queries/warung";
import { skemaInputAgent } from "@juru-tagih/shared";
import { buatStreamAgent } from "../agent/jalankan";
import { envAgentSiap } from "../agent/model";
import { ambilDaftarTugas, buatTugasAgent } from "../queries/agent";

const HEADER_SSE = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "private, no-cache, no-transform",
  Connection: "keep-alive",
};

/** Mengambil daftar tugas agent terbaru milik warung pengguna yang login. */
export function GET() {
  return denganSesi(
    "GET /api/agent",
    "Gagal memuat daftar tugas agent.",
    async (supabase) => {
      const daftar = await ambilDaftarTugas(supabase);
      return balasData(daftar);
    },
  );
}

/**
 * Menjalankan instruksi AI agent untuk warung aktif dan mengirim progres
 * langkah demi langkah lewat stream SSE (`text/event-stream`).
 */
export function POST(request: Request) {
  return denganSesi(
    "POST /api/agent",
    "Agent gagal dijalankan. Coba lagi.",
    async (supabase) => {
      const input = await bacaInput(request, skemaInputAgent);
      if (input.respons) return input.respons;

      if (!envAgentSiap()) {
        return balasError(
          503,
          "layanan_belum_siap",
          "Layanan AI belum disiapkan. Isi konfigurasi model di server dulu.",
        );
      }

      const warungId = await ambilWarungId(supabase);
      if (!warungId) {
        return balasError(
          404,
          "tidak_ditemukan",
          "Akun ini belum punya warung.",
        );
      }

      const tugas = await buatTugasAgent(
        supabase,
        warungId,
        input.data.instruksi,
      );

      return new Response(buatStreamAgent(supabase, tugas, request.signal), {
        status: 200,
        headers: HEADER_SSE,
      });
    },
  );
}
