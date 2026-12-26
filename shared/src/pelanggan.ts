import { z } from "zod";
import { skemaInputObjek, skemaInputTeks } from "./input";
import { skemaKasbonPelanggan } from "./kasbon";
import { skemaLevel } from "./level";
import { skemaInputRupiah } from "./uang";

export const skemaStatusPelanggan = z.enum(["aktif", "dihentikan"]);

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

/** Isi POST /api/pelanggan. Nomor 08xx atau +628xx diubah menjadi 628xx. */
export const skemaInputPelanggan = skemaInputObjek({
  nama: skemaInputTeks("Nama", 100),
  nomor_wa: z
    .string("Nomor WA wajib diisi.")
    .transform((nomor) => nomor.replace(/[\s-]/g, "").replace(/^(\+62|0)/, "62"))
    .pipe(
      z.string().regex(/^628\d{7,11}$/, "Nomor WA harus diawali 08 atau 628."),
    ),
  batas_kasbon: skemaInputRupiah("Batas kasbon", 0),
});

/** Pelanggan beserta hitungan telat dan seluruh kasbonnya. */
export const skemaRiwayatPelanggan = skemaPelanggan.extend({
  total_sisa: z.int().nonnegative(),
  jumlah_telat: z.int().nonnegative(),
  level: skemaLevel,
  kasbon: z.array(skemaKasbonPelanggan),
});

export type InputPelanggan = z.infer<typeof skemaInputPelanggan>;
export type RiwayatPelanggan = z.infer<typeof skemaRiwayatPelanggan>;
export type StatusPelanggan = z.infer<typeof skemaStatusPelanggan>;
export type Pelanggan = z.infer<typeof skemaPelanggan>;
export type RingkasanPelanggan = z.infer<typeof skemaRingkasanPelanggan>;
export type DaftarPelanggan = z.infer<typeof skemaDaftarPelanggan>;
