import {
  skemaHasilKeputusanDraf,
  type DrafDenganInfo,
  type InputKeputusanDraf,
  type JenisDraf,
} from "@juru-tagih/shared";

import { panggilApi } from "@/lib/api";

/** Draf milik satu orang. Keputusan berisiko didahulukan, lalu yang terbaru. */
export function drafMilik(draf: DrafDenganInfo[], pelangganId: string) {
  const milikOrang = draf.filter((d) => d.pelanggan_id === pelangganId);
  return (
    milikOrang.find((d) => d.jenis === "tindakan_berisiko") ?? milikOrang[0]
  );
}

/** Level tertinggi di atas. Di level yang sama, urutan server (terbaru) tetap. */
export function urutkanDraf(draf: DrafDenganInfo[]) {
  return [...draf].sort((a, b) => b.level - a.level);
}

/** Keterangan draf yang masih menunggu, beserta warna teksnya. */
export function keteranganDraf(jenis: JenisDraf): [teks: string, warna: string] {
  if (jenis === "tindakan_berisiko") return ["Mau diapakan?", "text-merah"];
  if (jenis === "pengingat_jam_tutup") {
    return ["Menunggu izin, di luar jam kirim", "text-amber"];
  }
  return ["Surat siap dicek", "text-amber"];
}

export function putuskanDraf(id: string, input: InputKeputusanDraf) {
  return panggilApi(`/api/draf/${id}`, {
    method: "PATCH",
    body: input,
    skema: skemaHasilKeputusanDraf,
  });
}
