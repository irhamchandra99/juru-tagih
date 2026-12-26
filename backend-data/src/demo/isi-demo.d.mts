import type { SupabaseClient } from "@supabase/supabase-js";

type KasbonSkenario = {
  barang: string;
  nominal: number;
  dibuat: number;
  janji: number;
  selesai?: number;
  diikhlaskan?: boolean;
  cicilan?: [hari: number, nominal: number][];
};

export const SKENARIO: {
  nama: string;
  nomor_wa: string;
  batas_kasbon: number;
  harapan: { jumlah_telat: number; level: number };
  kasbon: KasbonSkenario[];
}[];

/**
 * Mengganti seluruh isi warung demo dalam satu transaksi dan mengembalikan id
 * warungnya. Butuh client admin. Ditolak kalau userId bukan akun demo.
 */
export function isiWarungDemo(
  admin: SupabaseClient,
  userId: string,
): Promise<string>;
