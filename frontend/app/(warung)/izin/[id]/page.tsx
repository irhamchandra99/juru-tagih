import { ambilRingkasanPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";
import type { Metadata } from "next";

import type { InfoPerOrang } from "@/lib/izin";
import { ambilSemuaRiwayat, type Supabase } from "@/lib/riwayat";
import { wajibSesi } from "@/lib/sesi";

import { RuangIzin } from "./ruang-izin";

export const metadata: Metadata = { title: "Izin - Juru Tagih" };

/**
 * Nomor WA dan jumlah telat tidak ada di draf. Pemilik drafnya baru diketahui
 * di browser, jadi yang diambil semua orang yang masih utang.
 */
async function ambilInfo(supabase: Supabase): Promise<InfoPerOrang> {
  try {
    const pelanggan = await ambilRingkasanPelanggan(supabase);
    const riwayat = await ambilSemuaRiwayat(
      supabase,
      pelanggan.filter((p) => p.total_sisa > 0).map((p) => p.id),
    );
    return Object.fromEntries(
      riwayat.map((r) => [
        r.id,
        { nomorWa: r.nomor_wa, jumlahTelat: r.jumlah_telat },
      ]),
    );
  } catch {
    // Hanya pelengkap. Suratnya tetap bisa dibaca dan diputuskan.
    return null;
  }
}

export default async function SatuIzin({ params }: PageProps<"/izin/[id]">) {
  const { id } = await params;
  const supabase = await wajibSesi();
  // Tidak ditunggu, supaya suratnya tampil lebih dulu.
  return <RuangIzin key={id} id={id} info={ambilInfo(supabase)} />;
}
