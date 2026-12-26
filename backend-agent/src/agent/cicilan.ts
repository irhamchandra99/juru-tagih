import "server-only";

export type OpsiCicilan = {
  jumlah_kali: number;
  nominal_per_bayar: number[];
  jadwal_tanggal: string[];
  total: number;
  ringkasan: string;
};

const FORMAT_TANGGAL_JAKARTA = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function formatRupiah(nominal: number): string {
  return `Rp${nominal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function tanggalJakartaIso(tanggal: Date): string {
  const bagian = FORMAT_TANGGAL_JAKARTA.formatToParts(tanggal);
  const tahun = bagian.find((p) => p.type === "year")?.value ?? "1970";
  const bulan = bagian.find((p) => p.type === "month")?.value ?? "01";
  const hari = bagian.find((p) => p.type === "day")?.value ?? "01";
  return `${tahun}-${bulan}-${hari}`;
}

function tambahHariJakarta(tanggalDasar: Date, jumlahHari: number): string {
  const iso = tanggalJakartaIso(tanggalDasar);
  const [tahun, bulan, hari] = iso.split("-").map(Number);
  const hasil = new Date(Date.UTC(tahun, bulan - 1, hari + jumlahHari));
  const y = String(hasil.getUTCFullYear()).padStart(4, "0");
  const m = String(hasil.getUTCMonth() + 1).padStart(2, "0");
  const d = String(hasil.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function tentukanKelipatan(sisa: number): number {
  if (sisa >= 50_000) return 5_000;
  if (sisa >= 10_000) return 1_000;
  if (sisa >= 1_000) return 100;
  return 1;
}

function tentukanDaftarKali(sisa: number): number[] {
  if (sisa >= 20_000) return [2, 3, 4];
  if (sisa >= 3_000) return [2, 3];
  if (sisa >= 2) return [1, 2];
  return [1];
}

function bagiNominal(sisa: number, jumlahKali: number): number[] {
  if (jumlahKali <= 1) return [sisa];

  const kelipatan = tentukanKelipatan(sisa);
  const minimalTiapBayar = sisa >= jumlahKali * 1_000 ? 1_000 : 1;
  const rataRata = sisa / jumlahKali;

  const kandidatAwal = [
    Math.round(rataRata / kelipatan) * kelipatan,
    Math.floor(rataRata / kelipatan) * kelipatan,
    Math.floor(rataRata),
  ];

  let nominalAwal = Math.floor(rataRata);
  for (const kandidat of kandidatAwal) {
    const nominalTerakhir = sisa - kandidat * (jumlahKali - 1);
    if (kandidat >= minimalTiapBayar && nominalTerakhir >= minimalTiapBayar) {
      nominalAwal = kandidat;
      break;
    }
  }

  const hasil: number[] = [];
  for (let i = 0; i < jumlahKali - 1; i += 1) {
    hasil.push(nominalAwal);
  }
  hasil.push(sisa - nominalAwal * (jumlahKali - 1));
  return hasil;
}

function buatRingkasan(
  nominalPerBayar: number[],
  jadwalTanggal: string[],
): string {
  const jumlahKali = nominalPerBayar.length;
  if (jumlahKali === 1) {
    return `1x pelunasan ${formatRupiah(nominalPerBayar[0])} pada ${jadwalTanggal[0]}`;
  }

  const awal = nominalPerBayar[0];
  const terakhir = nominalPerBayar[jumlahKali - 1];
  const semuaSama = nominalPerBayar.every((nilai) => nilai === awal);

  if (semuaSama) {
    return `${jumlahKali}x cicilan mingguan ${formatRupiah(awal)} (${jadwalTanggal.join(", ")})`;
  }

  return `${jumlahKali}x cicilan mingguan: ${jumlahKali - 1}x ${formatRupiah(awal)} lalu ${formatRupiah(terakhir)} (${jadwalTanggal.join(", ")})`;
}

/**
 * Menghitung 2-3 opsi cicilan mingguan secara deterministik tanpa matematika LLM.
 * Jumlah seluruh cicilan dijamin tepat sama dengan `sisa`, dengan jadwal mingguan
 * (+7, +14, ...) berformat YYYY-MM-DD di zona Asia/Jakarta.
 */
export function hitungOpsiCicilan(
  sisa: number,
  tanggalDasar: Date = new Date(),
): OpsiCicilan[] {
  if (!Number.isInteger(sisa) || sisa <= 0) {
    return [];
  }

  return tentukanDaftarKali(sisa).map((jumlahKali) => {
    const nominalPerBayar = bagiNominal(sisa, jumlahKali);
    const jadwalTanggal = Array.from({ length: jumlahKali }, (_, indeks) =>
      tambahHariJakarta(tanggalDasar, (indeks + 1) * 7),
    );

    return {
      jumlah_kali: jumlahKali,
      nominal_per_bayar: nominalPerBayar,
      jadwal_tanggal: jadwalTanggal,
      total: sisa,
      ringkasan: buatRingkasan(nominalPerBayar, jadwalTanggal),
    };
  });
}
