import "server-only";
import { ambilKasbonTelat } from "@juru-tagih/backend-data/queries/kasbon";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";
import { skemaKasbonTelatAman, type KasbonTelatAman } from "./sanitasi";

export const skemaInputCariKasbonTelat = z.object({});

export const DESKRIPSI_CARI_KASBON_TELAT =
  "Mengambil seluruh kasbon belum lunas yang sudah melewati tanggal janji bayar, terurut dari level pelanggan dan keterlambatan tertinggi.";

export type HasilCariKasbonTelat = {
  jumlah: number;
  daftar: KasbonTelatAman[];
};

/** Mengambil daftar kasbon telat dari database tanpa field rahasia token_tagihan. */
export async function eksekusiCariKasbonTelat(
  supabase: SupabaseClient,
): Promise<HasilCariKasbonTelat> {
  const mentah = await ambilKasbonTelat(supabase);
  const daftar = skemaKasbonTelatAman.array().parse(mentah);
  return { jumlah: daftar.length, daftar };
}

/** Tool AI SDK: mencari kasbon belum lunas yang sudah lewat janji bayar. */
export function buatToolCariKasbonTelat(
  supabase: SupabaseClient,
  catatLangkah?: (
    namaTool: string,
    input: unknown,
    hasil: unknown,
  ) => void | Promise<void>,
) {
  return tool({
    description: DESKRIPSI_CARI_KASBON_TELAT,
    inputSchema: skemaInputCariKasbonTelat,
    execute: async (input) => {
      const hasil = await eksekusiCariKasbonTelat(supabase);
      await catatLangkah?.("cariKasbonTelat", input, hasil);
      return hasil;
    },
  });
}
