import { ambilRiwayatPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";

import type { wajibSesi } from "@/lib/sesi";

export type Supabase = Awaited<ReturnType<typeof wajibSesi>>;

/** Riwayat beberapa pelanggan. Yang terhapus di tengah jalan dilewati. */
export async function ambilSemuaRiwayat(supabase: Supabase, id: string[]) {
  const hasil = await Promise.all(
    id.map((satu) => ambilRiwayatPelanggan(supabase, satu)),
  );
  return hasil.filter((r) => r !== null);
}
