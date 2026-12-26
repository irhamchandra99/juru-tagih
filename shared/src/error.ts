import { z } from "zod";

/** Bentuk error semua API. `kode` untuk program, `pesan` untuk ditampilkan. */
export const skemaError = z.strictObject({
  error: z.strictObject({
    kode: z.enum([
      "belum_masuk",
      "input_tidak_valid",
      "tidak_ditemukan",
      "kasbon_selesai",
      "pelanggan_dihentikan",
      "melewati_batas",
      "layanan_belum_siap",
      "gagal_server",
    ]),
    pesan: z.string(),
  }),
});

export type ResponsError = z.infer<typeof skemaError>;
export type KodeError = ResponsError["error"]["kode"];
