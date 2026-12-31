const ZONA = "Asia/Jakarta";

const angkaBulat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const angkaRibu = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const angkaJuta = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

const tanggalPendek = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA,
  day: "numeric",
  month: "long",
});
const tanggalLengkap = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA,
  day: "numeric",
  month: "long",
  year: "numeric",
});
const tahun = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONA,
  year: "numeric",
});

/** 120000 menjadi "Rp120.000", -30000 menjadi "−Rp30.000". */
export function formatRupiah(nominal: number) {
  const tanda = nominal < 0 ? "−" : "";
  return `${tanda}Rp${angkaBulat.format(Math.abs(nominal))}`;
}

/** 120000 menjadi "120 rb", 1075000 menjadi "1,08 jt". Hanya untuk nota gantung. */
export function formatRupiahPendek(nominal: number) {
  const tanda = nominal < 0 ? "−" : "";
  const nilai = Math.abs(nominal);
  if (nilai < 1_000) return `${tanda}${angkaBulat.format(nilai)}`;
  // Mulai 999.950, pembulatan satu desimal menghasilkan "1.000 rb".
  if (nilai < 999_950) return `${tanda}${angkaRibu.format(nilai / 1_000)} rb`;
  return `${tanda}${angkaJuta.format(nilai / 1_000_000)} jt`;
}

/**
 * "22 Desember", ditambah tahun kalau bukan tahun ini menurut WIB.
 * Menerima tanggal saja ("2026-12-22") atau waktu lengkap dari API.
 */
export function formatTanggal(tanggal: string | Date, sekarang = new Date()) {
  const waktu = new Date(tanggal);
  const tahunIni = tahun.format(waktu) === tahun.format(sekarang);
  return (tahunIni ? tanggalPendek : tanggalLengkap).format(waktu);
}

/** "6280000000002" menjadi "0800-0000-0002". */
export function formatNomorWa(nomor: string) {
  const lokal = nomor.replace(/^\+?62/, "0");
  return lokal.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

const tanggalIso = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA });

/** Hari ini menurut WIB sebagai "YYYY-MM-DD", bentuk tanggal di API. */
export function tanggalHariIni() {
  return tanggalIso.format(new Date());
}

/**
 * Apakah waktunya ada di `jumlahHari` hari terakhir menurut kalender WIB.
 * Hari ini ikut dihitung, jadi 30 berarti hari ini dan 29 hari sebelumnya.
 */
export function dalamHariTerakhir(
  waktu: string | Date,
  jumlahHari: number,
  sekarang = new Date(),
) {
  const hariKe = (t: Date) => Date.parse(tanggalIso.format(t)) / 86_400_000;
  return hariKe(sekarang) - hariKe(new Date(waktu)) < jumlahHari;
}

const jam = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA,
  hour: "2-digit",
  minute: "2-digit",
});

/** "15.20", atau "28 Desember, 15.20" kalau bukan hari ini menurut WIB. */
export function formatJam(waktu: string, sekarang = new Date()) {
  const t = new Date(waktu);
  const hariIni = tanggalIso.format(t) === tanggalIso.format(sekarang);
  return hariIni ? jam.format(t) : `${formatTanggal(t)}, ${jam.format(t)}`;
}
