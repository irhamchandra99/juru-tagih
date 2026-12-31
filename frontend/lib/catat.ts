import {
  skemaInputKasbon,
  skemaInputPelanggan,
  skemaKasbon,
  skemaPelanggan,
  skemaRingkasanPelanggan,
  skemaRiwayatPelanggan,
  type InputKasbon,
  type RingkasanPelanggan,
  type StatusPelanggan,
} from "@juru-tagih/shared";

import { panggilApi } from "@/lib/api";
import { rapikanNama } from "@/lib/nama";

/** Bagian skema Zod yang dipakai di sini. */
type SkemaIsian = {
  safeParse(nilai: unknown): {
    success: boolean;
    error?: { issues: { message: string }[] };
  };
};

/** Pesan dari skema di shared untuk satu isian, atau undefined kalau benar. */
export function pesanIsian(skema: SkemaIsian, nilai: unknown) {
  return skema.safeParse(nilai).error?.issues[0]?.message;
}

export type IsianPelanggan = {
  nama: string;
  nomorWa: string;
  batas: number | null;
};

/** Yang masih kurang dari pelanggan baru, untuk label tombol simpan. */
export function kurangPelanggan({ nama, nomorWa, batas }: IsianPelanggan) {
  const { shape } = skemaInputPelanggan;
  if (!nama.trim()) return "Tulis namanya dulu";
  if (pesanIsian(shape.nama, nama)) return "Periksa namanya";
  if (!nomorWa.trim()) return "Isi nomor WA-nya";
  if (pesanIsian(shape.nomor_wa, nomorWa)) return "Periksa nomor WA-nya";
  if (batas === null) return "Isi batas kasbonnya";
  if (pesanIsian(shape.batas_kasbon, batas)) return "Periksa batas kasbonnya";
  return null;
}

/** Yang masih kurang dari kasbonnya sendiri. */
export function kurangKasbon({
  barang,
  nominal,
  janji,
  hariIni,
}: {
  barang: string;
  nominal: number | null;
  janji: string;
  hariIni: string;
}) {
  const { shape } = skemaInputKasbon;
  if (!barang.trim()) return "Tulis barangnya";
  if (pesanIsian(shape.barang, barang)) return "Periksa barangnya";
  if (!nominal) return "Isi jumlahnya";
  if (pesanIsian(shape.nominal, nominal)) return "Periksa jumlahnya";
  if (!janji) return "Pilih tanggal janjinya";
  if (pesanIsian(shape.janji_bayar, janji) || janji < hariIni) {
    return "Periksa tanggal janjinya";
  }
  return null;
}

export type PilihanJanji = "1-minggu" | "2-minggu" | "1-bulan" | "tanggal";

/** Tanggal janji "YYYY-MM-DD" dari hari ini. */
export function hitungJanji(
  pilihan: Exclude<PilihanJanji, "tanggal">,
  hariIni: string,
) {
  const t = new Date(`${hariIni}T00:00:00Z`);
  if (pilihan === "1-bulan") {
    const hari = t.getUTCDate();
    t.setUTCMonth(t.getUTCMonth() + 1);
    // 31 Januari menjadi akhir Februari, bukan awal Maret.
    if (t.getUTCDate() !== hari) t.setUTCDate(0);
  } else {
    t.setUTCDate(t.getUTCDate() + (pilihan === "1-minggu" ? 7 : 14));
  }
  return t.toISOString().slice(0, 10);
}

export type RincianPelanggan = {
  sisa: number;
  batas: number;
  status: StatusPelanggan;
  kasbon: Omit<InputKasbon, "pelanggan_id">[];
  idKasbon: string[];
};

/** Batas dan status satu orang. Token tagihan dan nomor WA tidak ikut disimpan. */
export async function ambilRincian(
  id: string,
  signal?: AbortSignal,
): Promise<RincianPelanggan> {
  const r = await panggilApi(`/api/pelanggan/${id}`, {
    skema: skemaRiwayatPelanggan,
    signal,
  });
  return {
    sisa: r.total_sisa,
    batas: r.batas_kasbon,
    status: r.status,
    kasbon: r.kasbon.map(({ barang, nominal, janji_bayar }) => ({
      barang,
      nominal,
      janji_bayar,
    })),
    idKasbon: r.kasbon.map((k) => k.id),
  };
}

/**
 * Menyimpan pelanggan baru. `dikenal` diisi kalau percobaan sebelumnya putus
 * tanpa jawaban jelas: pelanggan yang ternyata sudah masuk dipakai lagi.
 */
export async function simpanPelanggan(
  { nama, nomorWa, batas }: IsianPelanggan,
  dikenal?: { id: string }[],
): Promise<RingkasanPelanggan> {
  if (dikenal) {
    const daftar = await panggilApi("/api/pelanggan", {
      skema: skemaRingkasanPelanggan.array(),
    });
    const idLama = new Set(dikenal.map((p) => p.id));
    const sudah = daftar.find(
      (p) => !idLama.has(p.id) && rapikanNama(p.nama) === rapikanNama(nama),
    );
    if (sudah) return sudah;
  }
  const baru = await panggilApi("/api/pelanggan", {
    method: "POST",
    body: { nama, nomor_wa: nomorWa, batas_kasbon: batas },
    skema: skemaPelanggan,
  });
  return {
    id: baru.id,
    nama: baru.nama,
    total_sisa: 0,
    jumlah_telat: 0,
    level: 0,
  };
}

/** Menyimpan kasbon. `idLama` bekerja seperti `dikenal` di simpanPelanggan. */
export async function simpanKasbon(input: InputKasbon, idLama?: string[]) {
  if (idLama) {
    const { kasbon, idKasbon } = await ambilRincian(input.pelanggan_id);
    const sudah = kasbon.some(
      (k, i) =>
        !idLama.includes(idKasbon[i]) &&
        k.barang === input.barang.trim() &&
        k.nominal === input.nominal &&
        k.janji_bayar === input.janji_bayar,
    );
    if (sudah) return;
  }
  await panggilApi("/api/kasbon", {
    method: "POST",
    body: input,
    skema: skemaKasbon,
  });
}
