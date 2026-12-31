import type { Metadata } from "next";

import { ambilInfoPerOrang } from "@/lib/info-izin";
import { wajibSesi } from "@/lib/sesi";

import { RuangIzin } from "./ruang-izin";

export const metadata: Metadata = { title: "Izin - Juru Tagih" };

export default async function SatuIzin({ params }: PageProps<"/izin/[id]">) {
  const { id } = await params;
  const supabase = await wajibSesi();
  // Tidak ditunggu, supaya suratnya tampil lebih dulu.
  return <RuangIzin key={id} id={id} info={ambilInfoPerOrang(supabase)} />;
}
