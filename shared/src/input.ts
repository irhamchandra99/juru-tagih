import { z } from "zod";

/** Teks wajib isi. Spasi di awal dan akhir dibuang. */
export function skemaInputTeks(nama: string, maksimal: number) {
  return z
    .string(`${nama} wajib diisi.`)
    .trim()
    .min(1, `${nama} wajib diisi.`)
    .max(maksimal, `${nama} maksimal ${maksimal} karakter.`);
}

/** Objek input API. Isian yang tidak dikenal ditolak, bukan diabaikan. */
export function skemaInputObjek<T extends z.core.$ZodLooseShape>(isi: T) {
  return z.strictObject(isi, {
    error: (masalah) =>
      masalah.code === "unrecognized_keys"
        ? "Ada isian yang tidak dikenal."
        : "Data yang dikirim harus berupa objek JSON.",
  });
}
