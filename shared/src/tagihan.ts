import { z } from "zod";
import { skemaInputObjek } from "./input";
import { skemaPembayaran, skemaStatusKasbon } from "./kasbon";
import { skemaInputRupiah } from "./uang";

/**
 * Isi halaman tagihan publik. strictObject menjaga supaya data lain, misalnya
 * nomor WA atau level, tidak pernah ikut terkirim.
 */
export const skemaTagihan = z.strictObject({
  nama_warung: z.string(),
  nama_pelanggan: z.string(),
  barang: z.string(),
  nominal: z.int().positive(),
  sisa: z.int().nonnegative(),
  janji_bayar: z.iso.date(),
  status: skemaStatusKasbon,
  pembayaran: z.array(skemaPembayaran.strict()),
});

/** Isi POST /api/tagihan/:token/bayar. */
export const skemaInputBayar = skemaInputObjek({
  nominal: skemaInputRupiah("Nominal", 1),
});

export const skemaHasilBayar = z.strictObject({
  simulasi: z.literal(true),
  dibayar: z.int().positive(),
  sisa: z.int().nonnegative(),
  status: skemaStatusKasbon,
});

export type Tagihan = z.infer<typeof skemaTagihan>;
export type InputBayar = z.infer<typeof skemaInputBayar>;
export type HasilBayar = z.infer<typeof skemaHasilBayar>;
