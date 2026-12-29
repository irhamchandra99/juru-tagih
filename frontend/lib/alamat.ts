/**
 * Alamat yang membawa isian awal. Halaman tujuan membacanya dari
 * `searchParams` dengan nama yang sama.
 */

/** /catat dengan pelanggan yang sudah terpilih. */
export function alamatCatat(pelangganId: string) {
  return `/catat?${new URLSearchParams({ pelanggan_id: pelangganId })}`;
}

/** /agent dengan instruksi yang sudah terisi. Agent belum boleh berjalan. */
export function alamatAgent(instruksi: string) {
  return `/agent?${new URLSearchParams({ instruksi })}`;
}

/** /pembeli dengan pesan milik satu pelanggan. */
export function alamatPembeli(pelangganId: string) {
  return `/pembeli?${new URLSearchParams({ pelanggan_id: pelangganId })}`;
}
