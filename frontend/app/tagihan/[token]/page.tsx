import { catatError } from "@juru-tagih/backend-data/api/respons";
import {
  ambilTagihan,
  tokenBenar,
} from "@juru-tagih/backend-data/queries/tagihan";
import { buatClientAdmin } from "@juru-tagih/backend-data/supabase/admin";
import { skemaPelanggan } from "@juru-tagih/shared";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { alamatPembeli } from "@/lib/alamat";

import { NotaGagal } from "./nota-gagal";
import { RuangNota } from "./ruang-nota";

/**
 * Pembacanya tidak login, jadi client admin memang diperlukan. Error ditangkap
 * di sini karena isi error database bisa memuat token.
 */
async function bacaTagihan(token: string) {
  // Sisa utang harus selalu yang terbaru, jadi halaman ini tidak boleh statis.
  await connection();
  if (!tokenBenar(token)) return null;
  try {
    return await ambilTagihan(buatClientAdmin(), token);
  } catch (error) {
    catatError("Halaman tagihan", error);
    return "gagal";
  }
}

export default async function HalamanTagihan({
  params,
  searchParams,
}: PageProps<"/tagihan/[token]">) {
  const [{ token }, { dari }] = await Promise.all([params, searchParams]);
  const tagihan = await bacaTagihan(token);
  if (!tagihan) notFound();
  if (tagihan === "gagal") return <NotaGagal />;

  // Hanya ada kalau dibuka dari layar HP pembeli milik pemilik warung.
  const asal = skemaPelanggan.shape.id.safeParse(dari);
  return (
    <RuangNota
      tagihan={tagihan}
      tutup={asal.success ? alamatPembeli(asal.data) : undefined}
    />
  );
}
