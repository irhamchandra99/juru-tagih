import type { Metadata } from "next";

import { wajibSesi } from "@/lib/sesi";

import { DaftarIzin } from "./daftar-izin";

export const metadata: Metadata = { title: "Izin - Juru Tagih" };

export default async function Izin() {
  await wajibSesi();
  return <DaftarIzin />;
}
