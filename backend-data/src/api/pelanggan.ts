import "server-only";
import { skemaInputPelanggan } from "@juru-tagih/shared";
import { ambilRingkasanPelanggan, tambahPelanggan } from "../queries/pelanggan";
import { ambilWarungId } from "../queries/warung";
import { bacaInput, denganSesi } from "./bantu";
import { balasData, balasError } from "./respons";

export function GET() {
  return denganSesi(
    "GET /api/pelanggan",
    "Data pelanggan gagal dimuat. Coba lagi.",
    async (supabase) => balasData(await ambilRingkasanPelanggan(supabase)),
  );
}

export function POST(request: Request) {
  return denganSesi(
    "POST /api/pelanggan",
    "Pelanggan gagal disimpan. Coba lagi.",
    async (supabase) => {
      const input = await bacaInput(request, skemaInputPelanggan);
      if (input.respons) return input.respons;

      const warungId = await ambilWarungId(supabase);
      if (!warungId) {
        return balasError(404, "tidak_ditemukan", "Akun ini belum punya warung.");
      }
      return balasData(await tambahPelanggan(supabase, warungId, input.data), 201);
    },
  );
}
