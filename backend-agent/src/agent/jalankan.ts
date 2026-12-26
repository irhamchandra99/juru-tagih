import "server-only";
import { catatError } from "@juru-tagih/backend-data/api/respons";
import type { EventAgent, KodeError, TugasAgent } from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { APICallError, RetryError, stepCountIs, streamText } from "ai";
import { perbaruiTugasAgent } from "../queries/agent";
import { buatSemuaTool } from "../tools";
import { bersihkanDataRahasia } from "../tools/sanitasi";
import { ambilModel } from "./model";
import { buatSystemPrompt } from "./prompt";

const ENCODER = new TextEncoder();
const BATAS_LANGKAH_AGENT = 15;
const RINGKASAN_BAWAAN =
  "Tugas selesai diproses. Periksa log langkah dan kotak persetujuan untuk rinciannya.";

type DataEventAgent = {
  [E in EventAgent as E["event"]]: E["data"];
};

function formatSse(event: EventAgent["event"], data: unknown): Uint8Array {
  const aman = bersihkanDataRahasia(data);
  return ENCODER.encode(`event: ${event}\ndata: ${JSON.stringify(aman)}\n\n`);
}

function apakahErrorKuota(error: unknown, kedalaman = 0): boolean {
  if (kedalaman > 4 || error == null) return false;
  if (RetryError.isInstance(error)) {
    return (
      apakahErrorKuota(error.lastError, kedalaman + 1) ||
      error.errors.some((item) => apakahErrorKuota(item, kedalaman + 1))
    );
  }
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 429) return true;
    const gabungan = `${error.message} ${error.responseBody ?? ""}`.toLowerCase();
    return /resource_exhausted|quota|rate.?limit|too many requests|429/.test(
      gabungan,
    );
  }
  if (typeof error === "object") {
    if ("statusCode" in error && error.statusCode === 429) return true;
    if ("status" in error && error.status === 429) return true;
    if (
      "cause" in error &&
      error.cause !== error &&
      apakahErrorKuota(error.cause, kedalaman + 1)
    ) {
      return true;
    }
  }
  if (error instanceof Error) {
    return /resource_exhausted|quota|rate.?limit|too many requests/.test(
      error.message.toLowerCase(),
    );
  }
  return false;
}

function klasifikasiErrorAgent(error: unknown): {
  kode: KodeError;
  pesan: string;
} {
  if (apakahErrorKuota(error)) {
    return {
      kode: "kuota_ai_habis",
      pesan:
        "Kuota layanan AI sedang habis atau batas permintaan tercapai. Coba lagi beberapa saat lagi.",
    };
  }
  return {
    kode: "ai_gagal",
    pesan: "Agent gagal menyelesaikan tugas. Coba lagi.",
  };
}

/**
 * Menjalankan loop AI agent dengan Vercel AI SDK (`streamText`) dan mengirim
 * seluruh progres secara real-time melalui Server-Sent Events (SSE).
 */
export function buatStreamAgent(
  supabase: SupabaseClient,
  tugas: TugasAgent,
): ReadableStream<Uint8Array> {
  let streamTertutup = false;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      function kirimSse<T extends keyof DataEventAgent>(
        event: T,
        data: DataEventAgent[T],
      ) {
        if (streamTertutup) return;
        try {
          controller.enqueue(formatSse(event, data));
        } catch {
          streamTertutup = true;
        }
      }

      function tutupStream() {
        if (streamTertutup) return;
        streamTertutup = true;
        try {
          controller.close();
        } catch {
          // Stream sudah ditutup oleh client.
        }
      }

      let teksLangkah = "";
      let teksTerakhir = "";
      let rencanaTerkirim = false;
      let adaToolDiLangkah = false;

      function kirimRencanaJikaAda() {
        if (rencanaTerkirim) return;
        const teks = teksLangkah.trim();
        if (!teks) return;
        rencanaTerkirim = true;
        kirimSse("rencana", { teks });
      }

      kirimSse("tugas_dibuat", {
        tugas_id: tugas.id,
        instruksi: tugas.instruksi,
        status: "berjalan",
        dibuat_pada: tugas.dibuat_pada,
      });

      try {
        const { tools, ambilJumlahLangkah, ambilJumlahDraf } = buatSemuaTool(
          supabase,
          {
            tugasId: tugas.id,
            warungId: tugas.warung_id,
            onToolMulai: (info) => {
              kirimRencanaJikaAda();
              kirimSse("tool_mulai", {
                urutan: info.urutan,
                nama_tool: info.nama_tool,
                input: info.input ?? null,
              });
            },
            onToolSelesai: (info) => {
              kirimSse("tool_selesai", {
                urutan: info.urutan,
                nama_tool: info.nama_tool,
                hasil: info.hasil ?? null,
              });
            },
          },
        );

        const hasilStream = streamText({
          model: ambilModel(),
          system: buatSystemPrompt(),
          prompt: tugas.instruksi,
          tools,
          stopWhen: stepCountIs(BATAS_LANGKAH_AGENT),
          onError: () => {
            // Error ditangani terpusat di blok catch lewat part.type === "error".
          },
        });

        for await (const part of hasilStream.fullStream) {
          switch (part.type) {
            case "start-step":
            case "reset-step":
              teksLangkah = "";
              adaToolDiLangkah = false;
              break;
            case "text-delta":
              teksLangkah += part.text;
              break;
            case "tool-input-start":
            case "tool-call":
              adaToolDiLangkah = true;
              kirimRencanaJikaAda();
              break;
            case "finish-step": {
              const teksBersih = teksLangkah.trim();
              if (teksBersih) {
                if (!rencanaTerkirim && adaToolDiLangkah) {
                  kirimRencanaJikaAda();
                } else if (!adaToolDiLangkah) {
                  teksTerakhir = teksBersih;
                }
              }
              break;
            }
            case "error":
              throw part.error;
            case "abort":
              throw new Error("Eksekusi agent dibatalkan.");
            default:
              break;
          }
        }

        let ringkasan = teksTerakhir;
        if (!ringkasan) {
          try {
            const teksAkhir = (await hasilStream.text).trim();
            if (teksAkhir) ringkasan = teksAkhir;
          } catch {
            // Pakai ringkasan bawaan bila langkah akhir tidak menghasilkan teks.
          }
        }
        if (!ringkasan) {
          ringkasan = RINGKASAN_BAWAAN;
        }

        await perbaruiTugasAgent(supabase, tugas.id, {
          status: "selesai",
          ringkasan,
        });

        kirimSse("selesai", {
          tugas_id: tugas.id,
          status: "selesai",
          ringkasan,
          jumlah_langkah: ambilJumlahLangkah(),
          draf_dibuat: ambilJumlahDraf(),
        });
      } catch (error) {
        catatError("POST /api/agent stream", error);
        const { kode, pesan } = klasifikasiErrorAgent(error);

        try {
          await perbaruiTugasAgent(supabase, tugas.id, {
            status: "gagal",
            ringkasan: pesan,
          });
        } catch (errorPerbarui) {
          catatError("POST /api/agent perbarui gagal", errorPerbarui);
        }

        kirimSse("error", {
          tugas_id: tugas.id,
          kode,
          pesan,
        });
      } finally {
        tutupStream();
      }
    },
    cancel() {
      streamTertutup = true;
    },
  });
}
