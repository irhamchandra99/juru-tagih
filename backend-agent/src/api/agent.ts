import "server-only";
import { bacaInput, denganSesi } from "@juru-tagih/backend-data/api/bantu";
import { balasData, balasError } from "@juru-tagih/backend-data/api/respons";
import { skemaInputAgent } from "@juru-tagih/shared";
import { generateText, stepCountIs } from "ai";
import { ambilModel, envAgentSiap } from "../agent/model";
import { buatToolCariKasbonTelat } from "../tools/cari-kasbon-telat";
import { bersihkanDataRahasia } from "../tools/sanitasi";

const SYSTEM_PROMPT_PHASE_1 = [
  "Kamu adalah asisten penagihan kasbon warung Juru Tagih.",
  "Untuk setiap instruksi tentang kasbon atau penagihan, panggil tool cariKasbonTelat terlebih dahulu untuk membaca data nyata dari database.",
  "Jangan pernah mengarang nama pelanggan, barang, atau nominal utang.",
  "Setelah membaca hasil tool, berikan ringkasan singkat dan sopan dalam bahasa Indonesia tentang siapa saja yang telat beserta level dan sisa utangnya.",
].join(" ");

type LangkahAwal = {
  urutan: number;
  nama_tool: string;
  input: unknown;
  hasil: unknown;
};

/**
 * Versi awal POST /api/agent (Phase 1): menerima 1 instruksi, memanggil tool
 * cariKasbonTelat lewat model AI aktif, lalu mengembalikan ringkasan dan log langkah.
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

      const langkah: LangkahAwal[] = [];
      let urutan = 0;

      const hasil = await generateText({
        model: ambilModel(),
        system: SYSTEM_PROMPT_PHASE_1,
        prompt: input.data.instruksi,
        tools: {
          cariKasbonTelat: buatToolCariKasbonTelat(
            supabase,
            (namaTool, inputTool, hasilTool) => {
              urutan += 1;
              langkah.push({
                urutan,
                nama_tool: namaTool,
                input: bersihkanDataRahasia(inputTool),
                hasil: bersihkanDataRahasia(hasilTool),
              });
            },
          ),
        },
        stopWhen: stepCountIs(5),
      });

      return balasData({
        instruksi: input.data.instruksi,
        ringkasan: hasil.text,
        langkah,
      });
    },
  );
}
