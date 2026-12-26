import "server-only";
import {
  skemaPelanggan,
  skemaRingkasanPelanggan,
  skemaRiwayatPelanggan,
  type InputPelanggan,
  type Pelanggan,
  type RingkasanPelanggan,
  type RiwayatPelanggan,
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

export async function tambahPelanggan(
  supabase: SupabaseClient,
  warungId: string,
  input: InputPelanggan,
): Promise<Pelanggan> {
  const { data, error } = await supabase
    .from("pelanggan")
    .insert({ ...input, warung_id: warungId })
    .select()
    .single();
  if (error) throw error;
  return skemaPelanggan.parse(data);
}

type BarisPembayaran = {
  kasbon_id: string;
  nominal: number;
  dibayar_pada: string;
};

/**
 * Satu pelanggan beserta level, kasbon, pembayaran, dan penanda telat. Kasbon
 * terbaru di atas. Null kalau tidak ada atau milik warung lain.
 *
 * Pakai client sesi. Client admin melewati RLS.
 */
export async function ambilRiwayatPelanggan(
  supabase: SupabaseClient,
  pelangganId: string,
): Promise<RiwayatPelanggan | null> {
  const [pelanggan, ringkasan, kasbon, pembayaran] = await Promise.all([
    supabase.from("pelanggan").select("*").eq("id", pelangganId).maybeSingle(),
    supabase
      .from("ringkasan_pelanggan")
      .select("total_sisa, jumlah_telat, level")
      .eq("id", pelangganId)
      .maybeSingle(),
    supabase
      .from("rincian_kasbon")
      .select("*")
      .eq("pelanggan_id", pelangganId)
      .order("dibuat_pada", { ascending: false }),
    supabase
      .from("pembayaran")
      .select("kasbon_id, nominal, dibayar_pada, kasbon!inner ()")
      .eq("kasbon.pelanggan_id", pelangganId)
      .order("dibayar_pada")
      .overrideTypes<BarisPembayaran[], { merge: false }>(),
  ]);
  for (const { error } of [pelanggan, ringkasan, kasbon, pembayaran]) {
    if (error) throw error;
  }
  if (!pelanggan.data || !ringkasan.data) return null;

  return skemaRiwayatPelanggan.parse({
    ...pelanggan.data,
    ...ringkasan.data,
    kasbon: (kasbon.data ?? []).map((k) => ({
      ...k,
      pembayaran: (pembayaran.data ?? []).filter((b) => b.kasbon_id === k.id),
    })),
  });
}
