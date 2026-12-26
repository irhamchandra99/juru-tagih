import { z } from "zod";
import { skemaInputObjek, skemaInputTeks } from "./input";
import { skemaStatusKasbon } from "./kasbon";
import { skemaStatusPelanggan } from "./pelanggan";
import { skemaPesan } from "./pesan";
import { skemaInputRupiah } from "./uang";

export const skemaStatusDraf = z.enum([
  "menunggu",
  "disetujui",
  "ditolak",
  "dijalankan",
]);

export const skemaJenisDraf = z.enum([
  "pengingat_jam_tutup",
  "pesan_cicilan",
  "tindakan_berisiko",
  "pesan_penagihan",
]);

export const skemaTindakanBerisiko = z.enum([
  "stop_kasbon",
  "turunkan_batas",
  "minta_bayar_sebagian",
  "tagih_langsung",
  "ikhlaskan",
]);

export const skemaLevelDraf = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

/** Satu baris tabel draf_aksi. `isi` selalu teks bahasa Indonesia bersih. */
export const skemaDrafAksi = z.object({
  id: z.uuid(),
  warung_id: z.uuid(),
  tugas_id: z.uuid(),
  pelanggan_id: z.uuid(),
  kasbon_id: z.uuid().nullable(),
  jenis: skemaJenisDraf,
  isi: z.string(),
  level: skemaLevelDraf,
  status: skemaStatusDraf,
  dibuat_pada: z.iso.datetime({ offset: true }),
});

/** Ringkasan kasbon di draf tanpa token_tagihan. */
export const skemaKasbonRingkasDraf = z.object({
  id: z.uuid(),
  barang: z.string(),
  nominal: z.int().positive(),
  sisa: z.int().nonnegative(),
  janji_bayar: z.iso.date(),
  status: skemaStatusKasbon,
  hari_telat: z.int().nonnegative(),
});

/** Draf di GET /api/draf dan GET /api/agent/:id, lengkap untuk UI. */
export const skemaDrafDenganInfo = skemaDrafAksi.extend({
  nama_pelanggan: z.string(),
  status_pelanggan: skemaStatusPelanggan,
  batas_kasbon: z.int().nonnegative(),
  peringatan_jam: z.boolean(),
  kasbon: skemaKasbonRingkasDraf.nullable(),
  kasbon_belum_lunas: z.array(skemaKasbonRingkasDraf),
});

/** Isi PATCH /api/draf/:id. */
export const skemaInputKeputusanDraf = skemaInputObjek({
  keputusan: z.enum(
    ["setujui", "tolak"],
    "Keputusan harus 'setujui' atau 'tolak'.",
  ),
  isi: skemaInputTeks("Isi pesan", 2000).optional(),
  tindakan: skemaTindakanBerisiko.optional(),
  batas_baru: skemaInputRupiah("Batas kasbon baru", 0).optional(),
  kasbon_id: z.uuid("Kasbon tidak valid.").optional(),
}).superRefine((data, ctx) => {
  if (data.tindakan === "turunkan_batas" && data.batas_baru === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["batas_baru"],
      message: "Batas kasbon baru wajib diisi untuk tindakan turunkan batas.",
    });
  }
  if (data.batas_baru !== undefined && data.tindakan !== "turunkan_batas") {
    ctx.addIssue({
      code: "custom",
      path: ["batas_baru"],
      message: "Batas kasbon baru hanya berlaku untuk tindakan turunkan batas.",
    });
  }
  if (data.keputusan === "tolak" && data.tindakan !== undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["tindakan"],
      message: "Tindakan tidak boleh diisi saat menolak draf.",
    });
  }
});

/** Respons PATCH /api/draf/:id. */
export const skemaHasilKeputusanDraf = z.object({
  draf: skemaDrafAksi,
  pesan: skemaPesan.nullable(),
  tindakan_dijalankan: z.string().nullable(),
});

export type StatusDraf = z.infer<typeof skemaStatusDraf>;
export type JenisDraf = z.infer<typeof skemaJenisDraf>;
export type TindakanBerisiko = z.infer<typeof skemaTindakanBerisiko>;
export type LevelDraf = z.infer<typeof skemaLevelDraf>;
export type DrafAksi = z.infer<typeof skemaDrafAksi>;
export type KasbonRingkasDraf = z.infer<typeof skemaKasbonRingkasDraf>;
export type DrafDenganInfo = z.infer<typeof skemaDrafDenganInfo>;
export type InputKeputusanDraf = z.infer<typeof skemaInputKeputusanDraf>;
export type HasilKeputusanDraf = z.infer<typeof skemaHasilKeputusanDraf>;
