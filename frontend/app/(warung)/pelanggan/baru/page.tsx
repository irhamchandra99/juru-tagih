import { ambilRingkasanPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";
import type { Metadata } from "next";

import { KepalaLayar } from "@/components/kepala-layar";
import { wajibSesi } from "@/lib/sesi";

import { FormulirPelanggan } from "./formulir-pelanggan";

export const metadata: Metadata = { title: "Halaman baru - Juru Tagih" };

export default async function PelangganBaru() {
  const supabase = await wajibSesi();
  const pelanggan = await ambilRingkasanPelanggan(supabase);

  return (
    <>
      <KepalaLayar judul="Halaman baru" kembali="/pelanggan" />
      <FormulirPelanggan
        pelanggan={pelanggan.map(({ id, nama }) => ({ id, nama }))}
      />
    </>
  );
}
