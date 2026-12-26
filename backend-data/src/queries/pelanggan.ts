import "server-only";
import {
  skemaRingkasanPelanggan,
  type RingkasanPelanggan,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Semua pelanggan yang boleh dibaca client. Level dihitung di database. */
export async function ambilRingkasanPelanggan(
  supabase: SupabaseClient,
): Promise<RingkasanPelanggan[]> {
  const { data, error } = await supabase
    .from("ringkasan_pelanggan")
    .select("id, nama, total_sisa, jumlah_telat, level")
    .order("level", { ascending: false })
    .order("nama");
  if (error) throw error;
  return skemaRingkasanPelanggan.array().parse(data);
}
