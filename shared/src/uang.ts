import { z } from "zod";

/** Batas atas satu nominal, supaya jumlahnya tetap aman sebagai number. */
export const MAKS_RUPIAH = 1_000_000_000;

/** Rupiah dari pengguna: bilangan bulat, tanpa pecahan dan tanpa teks. */
export function skemaInputRupiah(nama: string, minimal: 0 | 1) {
  return z
    .int(`${nama} harus berupa angka bulat.`)
    .min(minimal, `${nama} minimal ${minimal}.`)
    .max(MAKS_RUPIAH, `${nama} terlalu besar.`);
}
