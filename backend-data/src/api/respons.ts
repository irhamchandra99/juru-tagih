import "server-only";
import type { KodeError, ResponsError } from "@juru-tagih/shared";
import { artikanErrorSql, kodeDatabase } from "../queries/error-sql";

// Respons di sini bergantung pada sesi atau token, jadi tidak boleh disimpan cache.
const headers = { "Cache-Control": "private, no-store" };

export function balasData(data: unknown, status = 200) {
  return Response.json({ data }, { status, headers });
}

export function balasError(status: number, kode: KodeError, pesan: string) {
  const isi: ResponsError = { error: { kode, pesan } };
  return Response.json(isi, { status, headers });
}

/**
 * Mencatat error server. Isi error Postgres (`details`) dan pesannya sengaja
 * tidak dicatat karena bisa memuat satu baris kasbon, termasuk tokennya.
 */
export function catatError(label: string, error: unknown) {
  const nama = error instanceof Error ? error.name : typeof error;
  console.error(`${label} gagal: ${nama} ${kodeDatabase(error) ?? "tanpa kode"}`);
}

/**
 * Menerjemahkan penolakan fungsi SQL menjadi respons. `pesan` mengganti pesan
 * bawaan untuk kode tertentu. Null berarti error lain, yaitu gagal server.
 */
export function balasErrorSql(
  error: unknown,
  pesan: Partial<Record<KodeError, string>> = {},
) {
  const penolakan = artikanErrorSql(error);
  if (!penolakan) return null;
  const { status, kode } = penolakan;
  return balasError(status, kode, pesan[kode] ?? penolakan.pesan);
}
