import type { Metadata } from "next";

import { ambilInfoPerOrang } from "@/lib/info-izin";
import { wajibSesi } from "@/lib/sesi";

import { RuangAgent } from "./ruang-agent";

export const metadata: Metadata = { title: "Agent - Juru Tagih" };

export default async function Agent() {
  const supabase = await wajibSesi();
  // Tidak ditunggu, karena hanya dipakai panel izin di laptop.
  return <RuangAgent info={ambilInfoPerOrang(supabase)} />;
}
