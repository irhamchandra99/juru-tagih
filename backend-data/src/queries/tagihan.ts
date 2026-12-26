import "server-only";
import {
  skemaHasilBayar,
  skemaTagihan,
  type HasilBayar,
  type Tagihan,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Bentuk token yang dibuat database. Yang lain pasti bukan token tagihan. */
export function tokenBenar(token: string) {
  return /^[0-9a-f]{64}$/.test(token);
}

type BarisTagihan = Omit<Tagihan, "nama_warung" | "nama_pelanggan"> & {
  pelanggan: { nama: string; warung: { nama: string } };
};

/**
 * Satu tagihan untuk halaman publik, atau null. Butuh client admin, karena
 * pembacanya tidak login. Hanya kolom yang boleh dilihat pelanggan yang diambil.
 */
export async function ambilTagihan(
  admin: SupabaseClient,
  token: string,
): Promise<Tagihan | null> {
  const { data, error } = await admin
    .from("kasbon")
    .select(
      `barang, nominal, sisa, janji_bayar, status,
       pelanggan!kasbon_pelanggan_id_fkey (nama, warung!pelanggan_warung_id_fkey (nama)),
       pembayaran (nominal, dibayar_pada)`,
    )
    .eq("token_tagihan", token)
    .order("dibayar_pada", { referencedTable: "pembayaran" })
    .maybeSingle<BarisTagihan>();
  if (error) throw error;
  if (!data) return null;

  const { pelanggan, ...kasbon } = data;
  return skemaTagihan.parse({
    ...kasbon,
    nama_pelanggan: pelanggan.nama,
    nama_warung: pelanggan.warung.nama,
  });
}

/**
 * Membayar lewat fungsi SQL bayar_tagihan yang atomik. Butuh client admin.
 * Melempar error berkode JT4xx kalau ditolak.
 */
export async function bayarTagihan(
  admin: SupabaseClient,
  token: string,
  nominal: number,
): Promise<HasilBayar> {
  const { data, error } = await admin.rpc("bayar_tagihan", {
    p_token: token,
    p_nominal: nominal,
  });
  if (error) throw error;
  return skemaHasilBayar.parse({
    simulasi: true,
    dibayar: nominal,
    sisa: data.sisa,
    status: data.status,
  });
}
