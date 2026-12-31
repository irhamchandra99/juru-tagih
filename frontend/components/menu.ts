export type AlamatMenu =
  | "/beranda"
  | "/pelanggan"
  | "/agent"
  | "/izin"
  | "/pembeli";

/** Menu aktif juga untuk halaman di dalamnya, misalnya /pelanggan/[id]. */
export function menuAktif(lokasi: string, alamat: AlamatMenu) {
  return lokasi === alamat || lokasi.startsWith(`${alamat}/`);
}

export type PropsMenu = {
  /** Jumlah draf yang menunggu izin. */
  jumlahDraf?: number;
  /** Menimpa alamat yang sedang dibuka. Hanya untuk halaman contoh. */
  lokasi?: string;
};
