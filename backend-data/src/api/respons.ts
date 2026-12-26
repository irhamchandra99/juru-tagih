import "server-only";
import type { KodeError, ResponsError } from "@juru-tagih/shared";

// Respons di sini bergantung pada sesi, jadi tidak boleh disimpan cache.
const headers = { "Cache-Control": "private, no-store" };

export function balasData(data: unknown) {
  return Response.json({ data }, { headers });
}

export function balasError(status: number, kode: KodeError, pesan: string) {
  const isi: ResponsError = { error: { kode, pesan } };
  return Response.json(isi, { status, headers });
}
