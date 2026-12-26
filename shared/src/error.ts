import { z } from "zod";

/** Kode error resmi seluruh endpoint Juru Tagih. */
export const skemaKodeError = z.enum([
  "belum_masuk",
  "input_tidak_valid",
  "tidak_ditemukan",
  "kasbon_selesai",
  "pelanggan_dihentikan",
  "melewati_batas",
  "bukan_akun_demo",
  "kasbon_belum_telat",
  "bukan_level_1",
  "di_luar_jam_kirim",
  "draf_belum_disetujui",
  "draf_ditolak",
  "draf_sudah_dikirim",
  "draf_tanpa_kasbon",
  "kuota_ai_habis",
  "ai_gagal",
  "layanan_belum_siap",
  "gagal_server",
]);

/** Bentuk error semua API. `kode` untuk program, `pesan` untuk ditampilkan. */
export const skemaError = z.strictObject({
  error: z.strictObject({
    kode: skemaKodeError,
    pesan: z.string(),
  }),
});

export type ResponsError = z.infer<typeof skemaError>;
export type KodeError = ResponsError["error"]["kode"];
