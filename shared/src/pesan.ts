import { z } from "zod";

/** Satu baris tabel pesan. draf_id kosong untuk pengingat level 1. */
export const skemaPesan = z.object({
  id: z.uuid(),
  pelanggan_id: z.uuid(),
  kasbon_id: z.uuid().nullable(),
  draf_id: z.uuid().nullable(),
  isi: z.string(),
  dikirim_pada: z.iso.datetime({ offset: true }),
});

/** Satu pesan di GET /api/pesan. */
export const skemaPesanTerkirim = z.object({
  id: z.uuid(),
  pelanggan_id: z.uuid(),
  nama_pelanggan: z.string(),
  isi: z.string(),
  dikirim_pada: z.iso.datetime({ offset: true }),
  link_tagihan: z.string().startsWith("/tagihan/").nullable(),
});

export type Pesan = z.infer<typeof skemaPesan>;
export type PesanTerkirim = z.infer<typeof skemaPesanTerkirim>;
