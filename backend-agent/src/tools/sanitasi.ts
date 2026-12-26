import "server-only";
import {
  skemaKasbonPelanggan,
  skemaKasbonTelat,
  skemaRiwayatPelanggan,
  type KasbonTelat,
  type RiwayatPelanggan,
} from "@juru-tagih/shared";

const KUNCI_TERLARANG = new Set(["token_tagihan", "nomor_wa"]);

/** Skema kasbon telat yang aman dikirim ke LLM (tanpa token_tagihan). */
export const skemaKasbonTelatAman = skemaKasbonTelat.omit({
  token_tagihan: true,
});

const skemaKasbonPelangganAman = skemaKasbonPelanggan.omit({
  token_tagihan: true,
});

/** Skema riwayat pelanggan aman untuk LLM (tanpa nomor_wa dan token_tagihan). */
export const skemaRiwayatPelangganAman = skemaRiwayatPelanggan
  .omit({ nomor_wa: true, kasbon: true })
  .extend({ kasbon: skemaKasbonPelangganAman.array() });

export type KasbonTelatAman = Omit<KasbonTelat, "token_tagihan">;
export type RiwayatPelangganAman = Omit<
  RiwayatPelanggan,
  "nomor_wa" | "kasbon"
> & {
  kasbon: Array<Omit<RiwayatPelanggan["kasbon"][number], "token_tagihan">>;
};

/**
 * Membuang field rahasia (`token_tagihan`, `nomor_wa`) secara rekursif
 * sebelum data dikirim ke model AI, disimpan ke `langkah_agent`, atau
 * dikirim lewat SSE.
 */
export function bersihkanDataRahasia(nilai: unknown): unknown {
  if (Array.isArray(nilai)) {
    return nilai.map(bersihkanDataRahasia);
  }
  if (nilai !== null && typeof nilai === "object") {
    const hasil: Record<string, unknown> = {};
    for (const [kunci, isi] of Object.entries(nilai)) {
      if (KUNCI_TERLARANG.has(kunci)) continue;
      hasil[kunci] = bersihkanDataRahasia(isi);
    }
    return hasil;
  }
  return nilai;
}
