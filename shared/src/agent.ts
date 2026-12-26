import { z } from "zod";
import { skemaDrafDenganInfo } from "./draf";
import { skemaKodeError } from "./error";
import { skemaInputObjek, skemaInputTeks } from "./input";

export const skemaStatusTugas = z.enum(["berjalan", "selesai", "gagal"]);

/** Satu baris tabel tugas_agent. */
export const skemaTugasAgent = z.object({
  id: z.uuid(),
  warung_id: z.uuid(),
  instruksi: z.string(),
  status: skemaStatusTugas,
  ringkasan: z.string().nullable(),
  dibuat_pada: z.iso.datetime({ offset: true }),
});

/** Satu baris tabel langkah_agent. Bebas token_tagihan dan nomor_wa. */
export const skemaLangkahAgent = z.object({
  id: z.uuid(),
  tugas_id: z.uuid(),
  urutan: z.int().positive(),
  nama_tool: z.string(),
  input: z.unknown().nullable(),
  hasil: z.unknown().nullable(),
  dibuat_pada: z.iso.datetime({ offset: true }),
});

/** Isi POST /api/agent. */
export const skemaInputAgent = skemaInputObjek({
  instruksi: skemaInputTeks("Instruksi", 500),
});

/** Detail satu tugas agent beserta seluruh langkah dan draf terkait. */
export const skemaDetailTugasAgent = skemaTugasAgent.extend({
  langkah: z.array(skemaLangkahAgent),
  draf: z.array(skemaDrafDenganInfo),
});

/** Event SSE yang dikirim POST /api/agent. */
export const skemaEventAgent = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("tugas_dibuat"),
    data: z.object({
      tugas_id: z.uuid(),
      instruksi: z.string(),
      status: skemaStatusTugas,
      dibuat_pada: z.iso.datetime({ offset: true }),
    }),
  }),
  z.object({
    event: z.literal("rencana"),
    data: z.object({
      teks: z.string(),
    }),
  }),
  z.object({
    event: z.literal("tool_mulai"),
    data: z.object({
      urutan: z.int().positive(),
      nama_tool: z.string(),
      input: z.unknown().nullable(),
    }),
  }),
  z.object({
    event: z.literal("tool_selesai"),
    data: z.object({
      urutan: z.int().positive(),
      nama_tool: z.string(),
      hasil: z.unknown().nullable(),
    }),
  }),
  z.object({
    event: z.literal("selesai"),
    data: z.object({
      tugas_id: z.uuid(),
      status: z.literal("selesai"),
      ringkasan: z.string(),
      jumlah_langkah: z.int().nonnegative(),
      draf_dibuat: z.int().nonnegative(),
    }),
  }),
  z.object({
    event: z.literal("error"),
    data: z.object({
      tugas_id: z.uuid().nullable(),
      kode: skemaKodeError,
      pesan: z.string(),
    }),
  }),
]);

export type StatusTugas = z.infer<typeof skemaStatusTugas>;
export type TugasAgent = z.infer<typeof skemaTugasAgent>;
export type LangkahAgent = z.infer<typeof skemaLangkahAgent>;
export type InputAgent = z.infer<typeof skemaInputAgent>;
export type DetailTugasAgent = z.infer<typeof skemaDetailTugasAgent>;
export type EventAgent = z.infer<typeof skemaEventAgent>;
