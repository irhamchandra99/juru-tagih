import { z } from "zod";

export const skemaStatusKasbon = z.enum(["belum_lunas", "lunas", "diikhlaskan"]);

/** Satu baris tabel kasbon. Uang dalam rupiah. */
export const skemaKasbon = z.object({
  id: z.uuid(),
  pelanggan_id: z.uuid(),
  barang: z.string(),
  nominal: z.int().positive(),
  sisa: z.int().nonnegative(),
  janji_bayar: z.iso.date(),
  status: skemaStatusKasbon,
  selesai_pada: z.iso.datetime({ offset: true }).nullable(),
  token_tagihan: z.string(),
  dibuat_pada: z.iso.datetime({ offset: true }),
});

export type StatusKasbon = z.infer<typeof skemaStatusKasbon>;
export type Kasbon = z.infer<typeof skemaKasbon>;
