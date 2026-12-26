import "server-only";
import type { KodeError, ResponsError } from "@juru-tagih/shared";

// Respons di sini bergantung pada sesi atau token, jadi tidak boleh disimpan cache.
const headers = { "Cache-Control": "private, no-store" };

export function balasData(data: unknown, status = 200) {
  return Response.json({ data }, { status, headers });
}

export function balasError(status: number, kode: KodeError, pesan: string) {
  const isi: ResponsError = { error: { kode, pesan } };
  return Response.json(isi, { status, headers });
}

/** Properti `code` dari error Postgres atau PostgREST, kalau ada. */
export function kodeDatabase(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : undefined;
}

/**
 * Mencatat error server. Isi error Postgres (`details`) dan pesannya sengaja
 * tidak dicatat karena bisa memuat satu baris kasbon, termasuk tokennya.
 */
export function catatError(label: string, error: unknown) {
  const nama = error instanceof Error ? error.name : typeof error;
  console.error(`${label} gagal: ${nama} ${kodeDatabase(error) ?? "tanpa kode"}`);
}

// Kode error dari fungsi SQL bayar_tagihan dan tambah_kasbon.
const ERROR_SQL = {
  JT400: [400, "input_tidak_valid"],
  JT404: [404, "tidak_ditemukan"],
  JT409: [409, "kasbon_selesai"],
  JT410: [409, "pelanggan_dihentikan"],
  JT411: [409, "melewati_batas"],
} as const satisfies Record<string, readonly [number, KodeError]>;

/**
 * Menerjemahkan error fungsi SQL menjadi respons dengan pesan dari handler.
 * Mengembalikan null untuk error lain, yang harus dianggap gagal server.
 */
export function balasErrorSql(
  error: unknown,
  pesan: Partial<Record<keyof typeof ERROR_SQL, string>>,
) {
  const kode = kodeDatabase(error) as keyof typeof ERROR_SQL;
  const teks = pesan[kode];
  if (!teks) return null;
  const [status, kodeError] = ERROR_SQL[kode];
  return balasError(status, kodeError, teks);
}
