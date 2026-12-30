import type { Level, RiwayatPelanggan } from "@juru-tagih/shared";

import { dalamHariTerakhir } from "@/lib/format";

/** Isi halaman buku satu orang. Sengaja tanpa token_tagihan dan nomor_wa. */
export type OrangUtang = {
  id: string;
  nama: string;
  sisa: number;
  level: Level;
  jumlahTelat: number;
  /** Dari kasbon belum lunas yang paling lama telat. 0 berarti belum telat. */
  hariTelat: number;
  janjiTerdekat: string;
};

export type UangMasuk = {
  kunci: string;
  nama: string;
  nominal: number;
  dibayarPada: string;
  /** Pembayaran terakhir dari kasbon yang sudah lunas. */
  melunasi: boolean;
};

function kasbonTerbuka(riwayat: RiwayatPelanggan) {
  return riwayat.kasbon.filter((k) => k.status === "belum_lunas");
}

/** Yang masih utang, urut dari hari telat terbanyak, lalu janji terdekat. */
export function susunOrangUtang(riwayat: RiwayatPelanggan[]): OrangUtang[] {
  return riwayat
    .flatMap((r) => {
      const terbuka = kasbonTerbuka(r);
      if (terbuka.length === 0) return [];
      return {
        id: r.id,
        nama: r.nama,
        sisa: r.total_sisa,
        level: r.level,
        jumlahTelat: r.jumlah_telat,
        hariTelat: Math.max(
          ...terbuka.map((k) => (k.telat ? k.hari_telat : 0)),
        ),
        janjiTerdekat: terbuka.map((k) => k.janji_bayar).sort()[0],
      };
    })
    .sort(
      (a, b) =>
        b.hariTelat - a.hariTelat ||
        a.janjiTerdekat.localeCompare(b.janjiTerdekat) ||
        a.nama.localeCompare(b.nama, "id"),
    );
}

/** Jumlah sisa dari kasbon yang belum lunas dan sudah telat saja. */
export function hitungTotalTelat(riwayat: RiwayatPelanggan[]) {
  return riwayat
    .flatMap(kasbonTerbuka)
    .reduce((jumlah, k) => jumlah + (k.telat ? k.sisa : 0), 0);
}

/** Pembayaran 30 hari terakhir menurut WIB, terbaru di atas. */
export function susunUangMasuk(
  riwayat: RiwayatPelanggan[],
  sekarang = new Date(),
): UangMasuk[] {
  return riwayat
    .flatMap((r) =>
      r.kasbon.flatMap((k) =>
        // Pembayaran dari server sudah urut dari yang paling lama.
        k.pembayaran.map((b, i) => ({
          kunci: `${k.id}-${i}`,
          nama: r.nama,
          nominal: b.nominal,
          dibayarPada: b.dibayar_pada,
          melunasi: k.status === "lunas" && i === k.pembayaran.length - 1,
        })),
      ),
    )
    .filter((b) => dalamHariTerakhir(b.dibayarPada, 30, sekarang))
    .sort((a, b) => Date.parse(b.dibayarPada) - Date.parse(a.dibayarPada));
}
