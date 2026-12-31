import { ambilRingkasanPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";
import type { Metadata } from "next";

import { KertasPesan } from "@/components/keadaan";
import { TautanTombol } from "@/components/tombol";
import { susunDaftarPelanggan } from "@/lib/pelanggan";
import { ambilSemuaRiwayat } from "@/lib/riwayat";
import { wajibSesi } from "@/lib/sesi";

import { DaftarPelanggan } from "./daftar-pelanggan";

export const metadata: Metadata = { title: "Pelanggan - Juru Tagih" };

export default async function Pelanggan() {
  const supabase = await wajibSesi();
  const pelanggan = await ambilRingkasanPelanggan(supabase);

  if (pelanggan.length === 0) {
    return (
      <>
        <h1 className="flex min-h-11 items-center px-4 text-[26px] font-semibold tracking-[-0.03em] text-white">
          Pelanggan
        </h1>
        <div className="pt-6">
          <KertasPesan judul="Belum ada pelanggan">
            <TautanTombol href="/pelanggan/baru">
              Tambah pelanggan pertama
            </TautanTombol>
          </KertasPesan>
        </div>
      </>
    );
  }

  const utang = await ambilSemuaRiwayat(
    supabase,
    pelanggan.filter((p) => p.total_sisa > 0).map((p) => p.id),
  );
  return <DaftarPelanggan pelanggan={susunDaftarPelanggan(pelanggan, utang)} />;
}
