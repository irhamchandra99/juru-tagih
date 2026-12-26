import { z } from "zod";
import { skemaInputObjek, skemaInputTeks } from "./input";
import { skemaLevel } from "./level";
import { skemaInputRupiah } from "./uang";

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

export const skemaPembayaran = z.object({
  nominal: z.int().positive(),
  dibayar_pada: z.iso.datetime({ offset: true }),
});

/** Kasbon dengan penanda telat dari database. */
const skemaKasbonBertanda = skemaKasbon.extend({
  telat: z.boolean(),
  hari_telat: z.int().nonnegative(),
});

/** Kasbon di dalam riwayat satu pelanggan. */
export const skemaKasbonPelanggan = skemaKasbonBertanda.extend({
  pembayaran: z.array(skemaPembayaran),
});

/** Kasbon telat beserta nama dan level pelanggannya. */
export const skemaKasbonTelat = skemaKasbonBertanda.extend({
  nama_pelanggan: z.string(),
  level: skemaLevel,
});

/** Isi POST /api/kasbon. */
export const skemaInputKasbon = skemaInputObjek({
  pelanggan_id: z.uuid("Pelanggan tidak valid."),
  barang: skemaInputTeks("Barang", 200),
  nominal: skemaInputRupiah("Nominal", 1),
  janji_bayar: z.iso.date("Janji bayar harus berformat YYYY-MM-DD."),
});

export type Pembayaran = z.infer<typeof skemaPembayaran>;
export type KasbonPelanggan = z.infer<typeof skemaKasbonPelanggan>;
export type KasbonTelat = z.infer<typeof skemaKasbonTelat>;
export type InputKasbon = z.infer<typeof skemaInputKasbon>;
export type StatusKasbon = z.infer<typeof skemaStatusKasbon>;
export type Kasbon = z.infer<typeof skemaKasbon>;
