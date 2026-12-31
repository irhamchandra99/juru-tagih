import type {
  Level,
  RingkasanPelanggan,
  RiwayatPelanggan,
  StatusKasbon,
} from "@juru-tagih/shared";

import { susunOrangUtang } from "@/lib/beranda";

/** Satu baris di daftar pelanggan. Tanpa token_tagihan dan nomor_wa. */
export type BarisPelanggan = {
  id: string;
  nama: string;
  sisa: number;
  level: Level;
  jumlahTelat: number;
  hariTelat: number;
  /** Null kalau tidak punya kasbon yang belum lunas. */
  janjiTerdekat: string | null;
};

/** Yang masih utang di atas, dari yang paling lama telat. Sisanya urut nama. */
export function susunDaftarPelanggan(
  pelanggan: RingkasanPelanggan[],
  riwayatUtang: RiwayatPelanggan[],
): BarisPelanggan[] {
  const utang = susunOrangUtang(riwayatUtang);
  const idUtang = new Set(utang.map((o) => o.id));
  const lainnya = pelanggan
    .filter((p) => !idUtang.has(p.id))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
    .map((p) => ({
      id: p.id,
      nama: p.nama,
      sisa: 0,
      level: p.level,
      jumlahTelat: p.jumlah_telat,
      hariTelat: 0,
      janjiTerdekat: null,
    }));
  return [...utang, ...lainnya];
}

export type BarisRiwayat = {
  kunci: string;
  nominal: number;
  waktu: string;
} & (
  | { jenis: "kasbon"; barang: string; status: StatusKasbon }
  | { jenis: "pembayaran"; melunasi: boolean }
);

/** Kasbon dan pembayaran menjadi satu daftar, terbaru di atas. */
export function susunRiwayat(riwayat: RiwayatPelanggan): BarisRiwayat[] {
  return (
    riwayat.kasbon
      .flatMap((k): BarisRiwayat[] => [
        {
          kunci: k.id,
          jenis: "kasbon",
          barang: k.barang,
          status: k.status,
          nominal: k.nominal,
          waktu: k.dibuat_pada,
        },
        // Pembayaran dari server sudah urut dari yang paling lama.
        ...k.pembayaran.map((b, i) => ({
          kunci: `${k.id}-${i}`,
          jenis: "pembayaran" as const,
          nominal: b.nominal,
          waktu: b.dibayar_pada,
          melunasi: k.status === "lunas" && i === k.pembayaran.length - 1,
        })),
      ])
      // Dibalik dulu, supaya di waktu yang sama pembayaran ada di atas kasbonnya.
      .reverse()
      .sort((a, b) => Date.parse(b.waktu) - Date.parse(a.waktu))
  );
}

/**
 * Yang sudah dibayar dari kasbon yang belum lunas saja. Null kalau tidak ada
 * kasbon yang belum lunas.
 */
export function hitungKemajuan(riwayat: RiwayatPelanggan) {
  const terbuka = riwayat.kasbon.filter((k) => k.status === "belum_lunas");
  if (terbuka.length === 0) return null;
  const total = terbuka.reduce((jumlah, k) => jumlah + k.nominal, 0);
  const sisa = terbuka.reduce((jumlah, k) => jumlah + k.sisa, 0);
  return { total, dibayar: total - sisa };
}

/** Arti level untuk pemilik. Level dan jumlah telatnya dihitung database. */
export function jelaskanLevel(level: Level, jumlahTelat: number) {
  switch (level) {
    case 0:
      return "Belum pernah telat.";
    case 1:
      return "Pernah sekali telat, cukup diingatkan.";
    case 2:
      return `Pernah ${jumlahTelat} kali telat, jadi surat tagihannya menunggu izinmu.`;
    case 3:
      return `Sudah ${jumlahTelat} kali telat, jadi kamu yang menentukan tindakannya.`;
  }
}
