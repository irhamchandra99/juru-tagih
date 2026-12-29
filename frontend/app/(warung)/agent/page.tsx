import type { Metadata } from "next";

import { wajibSesi } from "@/lib/sesi";

import { RuangAgent } from "./ruang-agent";

export const metadata: Metadata = { title: "Agent - Juru Tagih" };

export default async function Agent() {
  await wajibSesi();
  return <RuangAgent />;
}
