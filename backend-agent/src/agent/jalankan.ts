import "server-only";
import { catatError } from "@juru-tagih/backend-data/api/respons";
import type { EventAgent, TugasAgent } from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { stepCountIs, streamText } from "ai";
import { perbaruiTugasAgent } from "../queries/agent";
import { buatSemuaTool } from "../tools";
import { bersihkanDataRahasia } from "../tools/sanitasi";
import { catatErrorAi, layakFallbackModel } from "./errors";
import { ambilDaftarModel, type KandidatModel } from "./model";
import { buatSystemPrompt } from "./prompt";

const ENCODER = new TextEncoder();
const BATAS_LANGKAH_AGENT = 15;
const BATAS_WAKTU_AGENT_MS = 55_000;
const SISA_WAKTU_MINIMAL_FALLBACK_MS = 12_000;
const RINGKASAN_BAWAAN =
  "Tugas selesai diproses. Periksa log langkah dan kotak persetujuan untuk rinciannya.";

export type OpsiStreamAgent = {
  daftarModel?: KandidatModel[];
  batasWaktuMs?: number;
  sisaWaktuMinimalFallbackMs?: number;
};

type DataEventAgent = {
  [E in EventAgent as E["event"]]: E["data"];
};

function formatSse(event: EventAgent["event"], data: unknown): Uint8Array {
  const aman = bersihkanDataRahasia(data);
  return ENCODER.encode(`event: ${event}\ndata: ${JSON.stringify(aman)}\n\n`);
}

function buatErrorTimeout(): Error {
  const error = new Error("Batas waktu eksekusi agent terlampaui.");
  error.name = "TimeoutError";
  return error;
}

function buatErrorBatal(): Error {
  const error = new Error("Eksekusi agent dibatalkan.");
  error.name = "AbortError";
  return error;
}

/**
 * Menjalankan loop AI agent dengan Vercel AI SDK (`streamText`) dan mengirim
 * seluruh progres secara real-time melalui Server-Sent Events (SSE).
 */
export function buatStreamAgent(
  supabase: SupabaseClient,
  tugas: TugasAgent,
  signal?: AbortSignal,
  opsi?: OpsiStreamAgent,
): ReadableStream<Uint8Array> {
  let streamTertutup = false;
  let karenaTimeout = false;
  const controllerAbort = new AbortController();
  const batasWaktuMs = opsi?.batasWaktuMs ?? BATAS_WAKTU_AGENT_MS;
  const sisaWaktuMinimalFallbackMs =
    opsi?.sisaWaktuMinimalFallbackMs ?? SISA_WAKTU_MINIMAL_FALLBACK_MS;

  function hentikanDenganAlasan(error: Error) {
    if (!controllerAbort.signal.aborted) {
      controllerAbort.abort(error);
    }
  }

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const waktuMulai = Date.now();
      const saatSinyalLuarBatal = () => {
        hentikanDenganAlasan(buatErrorBatal());
      };

      if (signal?.aborted) {
        saatSinyalLuarBatal();
      } else {
        signal?.addEventListener("abort", saatSinyalLuarBatal, { once: true });
      }

      const timerBatasWaktu = setTimeout(() => {
        karenaTimeout = true;
        hentikanDenganAlasan(buatErrorTimeout());
      }, batasWaktuMs);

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
        if (controllerAbort.signal.aborted) {
          throw karenaTimeout ? buatErrorTimeout() : buatErrorBatal();
        }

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

        const daftarModel = opsi?.daftarModel ?? ambilDaftarModel();
        if (daftarModel.length === 0) {
          throw new Error("Tidak ada kandidat model AI yang tersedia.");
        }

        let ringkasan = "";

        for (let indeks = 0; indeks < daftarModel.length; indeks += 1) {
          const kandidat = daftarModel[indeks];
          const masihAdaCadangan = indeks < daftarModel.length - 1;
          teksLangkah = "";
          teksTerakhir = "";
          adaToolDiLangkah = false;

          try {
            const hasilStream = streamText({
              model: kandidat.model,
              system: buatSystemPrompt(),
              prompt: tugas.instruksi,
              tools,
              stopWhen: stepCountIs(BATAS_LANGKAH_AGENT),
              maxRetries: masihAdaCadangan ? 0 : 1,
              abortSignal: controllerAbort.signal,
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
                  throw karenaTimeout ? buatErrorTimeout() : buatErrorBatal();
                default:
                  break;
              }
            }

            if (controllerAbort.signal.aborted) {
              throw karenaTimeout ? buatErrorTimeout() : buatErrorBatal();
            }

            ringkasan = teksTerakhir;
            if (!ringkasan) {
              try {
                const teksAkhir = (await hasilStream.text).trim();
                if (teksAkhir) ringkasan = teksAkhir;
              } catch {
                // Pakai ringkasan bawaan bila langkah akhir tidak menghasilkan teks.
              }
            }
            break;
          } catch (errorKandidat) {
            const sisaWaktuMs = batasWaktuMs - (Date.now() - waktuMulai);
            const bisaFallback =
              masihAdaCadangan &&
              !controllerAbort.signal.aborted &&
              !karenaTimeout &&
              sisaWaktuMs >= sisaWaktuMinimalFallbackMs &&
              layakFallbackModel(errorKandidat);

            if (!bisaFallback) {
              throw errorKandidat;
            }

            catatErrorAi(
              `POST /api/agent fallback (${kandidat.provider}:${kandidat.nama})`,
              errorKandidat,
            );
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
        const errorFinal = karenaTimeout ? buatErrorTimeout() : error;
        const hasilError = catatErrorAi("POST /api/agent stream", errorFinal);

        try {
          await perbaruiTugasAgent(supabase, tugas.id, {
            status: "gagal",
            ringkasan: hasilError.pesan,
          });
        } catch (errorPerbarui) {
          catatError("POST /api/agent perbarui gagal", errorPerbarui);
        }

        kirimSse("error", {
          tugas_id: tugas.id,
          kode: hasilError.kode,
          pesan: hasilError.pesan,
        });
      } finally {
        clearTimeout(timerBatasWaktu);
        signal?.removeEventListener("abort", saatSinyalLuarBatal);
        tutupStream();
      }
    },
    cancel() {
      streamTertutup = true;
      hentikanDenganAlasan(buatErrorBatal());
    },
  });
}
