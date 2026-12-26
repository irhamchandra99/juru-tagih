import { z } from "zod";

export const skemaStatusPelanggan = z.enum(["aktif", "dihentikan"]);

export const skemaLevel = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

/** Satu baris tabel pelanggan. Uang dalam rupiah. */
export const skemaPelanggan = z.object({
  id: z.uuid(),
  warung_id: z.uuid(),
  nama: z.string(),
  nomor_wa: z.string(),
  batas_kasbon: z.int().nonnegative(),
  status: skemaStatusPelanggan,
  dibuat_pada: z.iso.datetime({ offset: true }),
});

/** Satu pelanggan di GET /api/pelanggan. */
export const skemaRingkasanPelanggan = z.object({
  id: z.uuid(),
  nama: z.string(),
  total_sisa: z.int().nonnegative(),
  jumlah_telat: z.int().nonnegative(),
  level: skemaLevel,
});

export const skemaDaftarPelanggan = z.object({
  data: z.array(skemaRingkasanPelanggan),
});

export type StatusPelanggan = z.infer<typeof skemaStatusPelanggan>;
export type Level = z.infer<typeof skemaLevel>;
export type Pelanggan = z.infer<typeof skemaPelanggan>;
export type RingkasanPelanggan = z.infer<typeof skemaRingkasanPelanggan>;
export type DaftarPelanggan = z.infer<typeof skemaDaftarPelanggan>;
