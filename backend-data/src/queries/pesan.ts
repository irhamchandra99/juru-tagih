import "server-only";
import {
  skemaPesan,
  skemaPesanTerkirim,
  type KodeError,
  type Pesan,
  type PesanTerkirim,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { artikanErrorSql } from "./error-sql";

type BarisPesan = {
  id: string;
  pelanggan_id: string;
  isi: string;
  dikirim_pada: string;
  pelanggan: { nama: string };
  kasbon: { token_tagihan: string } | null;
};

/** Pesan yang sudah terkirim, terbaru di atas. Pakai client sesi. */
export async function ambilPesan(
  supabase: SupabaseClient,
  pelangganId?: string,
): Promise<PesanTerkirim[]> {
  let query = supabase
    .from("pesan")
    .select(
      `id, pelanggan_id, isi, dikirim_pada,
       pelanggan!pesan_pelanggan_id_fkey (nama),
       kasbon!pesan_kasbon_id_pelanggan_id_fkey (token_tagihan)`,
    )
    .order("dikirim_pada", { ascending: false })
    .order("id");
  if (pelangganId) query = query.eq("pelanggan_id", pelangganId);

  const { data, error } = await query.overrideTypes<
    BarisPesan[],
    { merge: false }
  >();
  if (error) throw error;
  return skemaPesanTerkirim.array().parse(
    data.map(({ pelanggan, kasbon, ...pesan }) => ({
      ...pesan,
      nama_pelanggan: pelanggan.nama,
      link_tagihan: kasbon && `/tagihan/${kasbon.token_tagihan}`,
    })),
  );
}

/**
 * Penolakan adalah hasil yang wajar, jadi dikembalikan dan tidak dilempar.
 * Gangguan lain, misalnya database mati, tetap dilempar sebagai error.
 */
export type HasilKirim =
  | { terkirim: true; pesan: Pesan }
  | { terkirim: false; status: number; kode: KodeError; alasan: string };

async function kirim(
  supabase: SupabaseClient,
  fungsi: "kirim_pengingat" | "kirim_pesan_draf",
  parameter: Record<string, string>,
): Promise<HasilKirim> {
  const { data, error } = await supabase.rpc(fungsi, parameter);
  if (error) {
    const penolakan = artikanErrorSql(error);
    if (!penolakan) throw error;
    const { status, kode, pesan } = penolakan;
    return { terkirim: false, status, kode, alasan: pesan };
  }
  return { terkirim: true, pesan: skemaPesan.parse(data) };
}

/** Mengirim pengingat ramah level 1 tanpa persetujuan. Butuh client sesi. */
export function kirimPengingat(
  supabase: SupabaseClient,
  kasbonId: string,
  isi: string,
) {
  return kirim(supabase, "kirim_pengingat", { p_kasbon_id: kasbonId, p_isi: isi });
}

/**
 * Mengirim isi draf yang sudah disetujui pemilik, lalu menandainya dijalankan.
 * Satu draf hanya bisa terkirim satu kali. Butuh client sesi.
 */
export function kirimPesanDraf(supabase: SupabaseClient, drafId: string) {
  return kirim(supabase, "kirim_pesan_draf", { p_draf_id: drafId });
}
