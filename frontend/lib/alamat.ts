/**
 * Alamat yang membawa isian awal. Halaman tujuan membacanya dari
 * `searchParams` dengan nama yang sama.
 */

/** /catat dengan pelanggan yang sudah terpilih. */
export function alamatCatat(pelangganId: string) {
  return `/catat?${new URLSearchParams({ pelanggan_id: pelangganId })}`;
}

/**
 * /agent dengan formulirnya, dan instruksi kalau diisi. Agent belum boleh
 * berjalan. Tanpa `?instruksi=`, /agent menampilkan kerja terakhir di tab itu.
 */
export function alamatAgent(instruksi = "") {
  return `/agent?${new URLSearchParams({ instruksi })}`;
}

/** Nota publik yang dibuka dari /pembeli, supaya tombol tutupnya kembali ke sana. */
export function alamatNota(linkTagihan: string, pelangganId: string) {
  return `${linkTagihan}?${new URLSearchParams({ dari: pelangganId })}`;
}

/** /pembeli dengan pesan milik satu pelanggan. */
export function alamatPembeli(pelangganId: string) {
  return `/pembeli?${new URLSearchParams({ pelanggan_id: pelangganId })}`;
}
