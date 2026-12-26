import "server-only";
import { skemaStatusKasbon } from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";
import { hitungOpsiCicilan, type OpsiCicilan } from "../agent/cicilan";

export const skemaInputHitungCicilan = z.object({
  kasbon_id: z.uuid(),
});

export type InputHitungCicilan = z.infer<typeof skemaInputHitungCicilan>;

export const DESKRIPSI_HITUNG_CICILAN =
  "Menghitung pilihan jadwal cicilan mingguan secara akurat dari sisa utang terbaru di database untuk satu kasbon yang belum lunas.";

const skemaKasbonUntukCicilan = z.object({
  id: z.uuid(),
  pelanggan_id: z.uuid(),
  nama_pelanggan: z.string(),
  barang: z.string(),
  nominal: z.int().positive(),
  sisa: z.int().nonnegative(),
  janji_bayar: z.iso.date(),
  status: skemaStatusKasbon,
  hari_telat: z.int().nonnegative(),
});

export type HasilHitungCicilan =
  | { berhasil: false; alasan: string }
  | {
      berhasil: true;
      kasbon_id: string;
      pelanggan_id: string;
      nama_pelanggan: string;
      barang: string;
      nominal: number;
      sisa: number;
      janji_bayar: string;
      hari_telat: number;
      opsi: OpsiCicilan[];
    };

/**
 * Membaca sisa kasbon terbaru dari view rincian_kasbon (RLS berlaku) tanpa
 * token_tagihan lalu menghitung opsi cicilan mingguan deterministik.
 */
export async function eksekusiHitungCicilan(
  supabase: SupabaseClient,
  input: InputHitungCicilan,
): Promise<HasilHitungCicilan> {
  const { data, error } = await supabase
    .from("rincian_kasbon")
    .select(
      "id, pelanggan_id, nama_pelanggan, barang, nominal, sisa, janji_bayar, status, hari_telat",
    )
    .eq("id", input.kasbon_id)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    return {
      berhasil: false,
      alasan: "Kasbon tidak ditemukan.",
    };
  }

  const kasbon = skemaKasbonUntukCicilan.parse(data);
  if (kasbon.status !== "belum_lunas") {
    return {
      berhasil: false,
      alasan:
        "Kasbon sudah lunas atau diikhlaskan sehingga tidak perlu jadwal cicilan.",
    };
  }

  const opsi = hitungOpsiCicilan(kasbon.sisa);
  if (opsi.length === 0) {
    return {
      berhasil: false,
      alasan: "Sisa utang kasbon sudah 0 sehingga tidak perlu jadwal cicilan.",
    };
  }

  return {
    berhasil: true,
    kasbon_id: kasbon.id,
    pelanggan_id: kasbon.pelanggan_id,
    nama_pelanggan: kasbon.nama_pelanggan,
    barang: kasbon.barang,
    nominal: kasbon.nominal,
    sisa: kasbon.sisa,
    janji_bayar: kasbon.janji_bayar,
    hari_telat: kasbon.hari_telat,
    opsi,
  };
}

/** Tool AI SDK: menghitung pilihan cicilan mingguan dari sisa utang kasbon. */
export function buatToolHitungCicilan(supabase: SupabaseClient) {
  return tool({
    description: DESKRIPSI_HITUNG_CICILAN,
    inputSchema: skemaInputHitungCicilan,
    execute: (input) => eksekusiHitungCicilan(supabase, input),
  });
}
