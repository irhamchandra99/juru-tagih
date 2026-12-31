import { ambilRingkasanPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";
import type { Metadata } from "next";

import { KepalaLayar } from "@/components/kepala-layar";
import { wajibSesi } from "@/lib/sesi";

import { CatatKasbon } from "./catat-kasbon";

export const metadata: Metadata = { title: "Catat kasbon - Juru Tagih" };

export default async function Catat({ searchParams }: PageProps<"/catat">) {
  const { pelanggan_id: idAwal } = await searchParams;
  const supabase = await wajibSesi();
  const pelanggan = await ambilRingkasanPelanggan(supabase);
  // Id dari sebelum reset tidak ditemukan, jadi formulirnya mulai kosong.
  const awal = pelanggan.find((p) => p.id === idAwal);

  return (
    <>
      <KepalaLayar
        judul="Catat kasbon"
        kembali={awal ? `/pelanggan/${awal.id}` : "/beranda"}
      />
      <CatatKasbon pelanggan={pelanggan} awal={awal} />
    </>
  );
}
