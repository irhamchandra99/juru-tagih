import "server-only";
import {
  skemaKasbon,
  skemaKasbonTelat,
  type InputKasbon,
  type Kasbon,
  type KasbonTelat,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Kasbon belum lunas yang sudah lewat janji bayar, urut dari level lalu
 * keterlambatan tertinggi.
 *
 * Pakai client sesi. Client admin melewati RLS dan mengembalikan semua warung.
 */
export async function ambilKasbonTelat(
  supabase: SupabaseClient,
): Promise<KasbonTelat[]> {
  const { data, error } = await supabase
    .from("rincian_kasbon")
    .select("*")
    .eq("status", "belum_lunas")
    .eq("telat", true)
    .order("level", { ascending: false })
    .order("hari_telat", { ascending: false })
    .order("id");
  if (error) throw error;
  return skemaKasbonTelat.array().parse(data);
}

/**
 * Menambah kasbon lewat fungsi SQL tambah_kasbon, yang memeriksa status dan
 * batas pelanggan. Melempar error berkode JT4xx kalau ditolak.
 */
export async function tambahKasbon(
  supabase: SupabaseClient,
  input: InputKasbon,
): Promise<Kasbon> {
  const { data, error } = await supabase.rpc("tambah_kasbon", {
    p_pelanggan_id: input.pelanggan_id,
    p_barang: input.barang,
    p_nominal: input.nominal,
    p_janji_bayar: input.janji_bayar,
  });
  if (error) throw error;
  return skemaKasbon.parse(data);
}
