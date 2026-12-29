import type { DrafDenganInfo } from "@juru-tagih/shared";

/** Draf milik satu orang. Keputusan berisiko didahulukan, lalu yang terbaru. */
export function drafMilik(draf: DrafDenganInfo[], pelangganId: string) {
  const milikOrang = draf.filter((d) => d.pelanggan_id === pelangganId);
  return (
    milikOrang.find((d) => d.jenis === "tindakan_berisiko") ?? milikOrang[0]
  );
}
