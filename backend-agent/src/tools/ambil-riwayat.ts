import "server-only";
import { ambilRiwayatPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";
import {
  skemaRiwayatPelangganAman,
  type RiwayatPelangganAman,
} from "./sanitasi";

export const skemaInputAmbilRiwayat = z.object({
  pelanggan_id: z.uuid(),
});

export type InputAmbilRiwayat = z.infer<typeof skemaInputAmbilRiwayat>;

export const DESKRIPSI_AMBIL_RIWAYAT =
  "Mengambil riwayat pembayaran, daftar kasbon, jumlah keterlambatan, level pelanggan, serta ringkasan cicilan masuk untuk satu pelanggan (tanpa nomor WA maupun token tagihan).";

export type HasilAmbilRiwayat =
  | { ditemukan: false; alasan: string }
  | {
      ditemukan: true;
      pelanggan: RiwayatPelangganAman;
      jumlah_kasbon_telat_belum_lunas: number;
      total_sisa_kasbon_telat: number;
      total_terbayar_kasbon_telat: number;
      ada_cicilan_masuk: boolean;
    };

/**
 * Mengambil riwayat satu pelanggan beserta ringkasan cicilan masuk pada kasbon
 * telat yang belum lunas, tanpa nomor_wa dan tanpa token_tagihan.
 */
export async function eksekusiAmbilRiwayat(
  supabase: SupabaseClient,
  input: InputAmbilRiwayat,
): Promise<HasilAmbilRiwayat> {
  const mentah = await ambilRiwayatPelanggan(supabase, input.pelanggan_id);
  if (!mentah) {
    return {
      ditemukan: false,
      alasan: "Pelanggan tidak ditemukan.",
    };
  }

  const pelanggan = skemaRiwayatPelangganAman.parse(mentah);
  const kasbonTelatBelumLunas = pelanggan.kasbon.filter(
    (k) => k.status === "belum_lunas" && k.telat,
  );

  const totalSisaKasbonTelat = kasbonTelatBelumLunas.reduce(
    (jumlah, k) => jumlah + k.sisa,
    0,
  );
  const totalTerbayarKasbonTelat = kasbonTelatBelumLunas.reduce(
    (jumlah, k) =>
      jumlah + k.pembayaran.reduce((sub, bayar) => sub + bayar.nominal, 0),
    0,
  );

  return {
    ditemukan: true,
    pelanggan,
    jumlah_kasbon_telat_belum_lunas: kasbonTelatBelumLunas.length,
    total_sisa_kasbon_telat: totalSisaKasbonTelat,
    total_terbayar_kasbon_telat: totalTerbayarKasbonTelat,
    ada_cicilan_masuk: totalTerbayarKasbonTelat > 0,
  };
}

/** Tool AI SDK: mengambil riwayat pembayaran dan level satu pelanggan. */
export function buatToolAmbilRiwayat(supabase: SupabaseClient) {
  return tool({
    description: DESKRIPSI_AMBIL_RIWAYAT,
    inputSchema: skemaInputAmbilRiwayat,
    execute: (input) => eksekusiAmbilRiwayat(supabase, input),
  });
}
