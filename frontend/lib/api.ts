import { skemaError, type KodeError } from "@juru-tagih/shared";

/** Error dari API. `pesan` boleh ditampilkan, `kode` untuk logika. */
export class GalatApi extends Error {
  readonly kode: KodeError;
  readonly pesan: string;

  constructor(kode: KodeError, pesan: string) {
    super(pesan);
    this.name = "GalatApi";
    this.kode = kode;
    this.pesan = pesan;
  }
}

const PESAN_UMUM = "Ada gangguan di server. Coba lagi.";

/** Error jaringan sebelum server menjawab. */
export function galatSambungan() {
  return new GalatApi(
    "gagal_server",
    "Tidak bisa tersambung. Periksa internetmu, lalu coba lagi.",
  );
}

/** Error dari isi respons yang gagal. */
export function galatDariIsi(isi: unknown) {
  const galat = skemaError.safeParse(isi);
  return galat.success
    ? new GalatApi(galat.data.error.kode, galat.data.error.pesan)
    : new GalatApi("gagal_server", PESAN_UMUM);
}

/** Bagian skema Zod yang dipakai di sini. Skemanya sendiri ada di shared. */
type Skema<T> = {
  safeParse(
    isi: unknown,
  ): { success: true; data: T } | { success: false; error: unknown };
};

type Opsi = {
  method?: "GET" | "POST" | "PATCH";
  /** Dikirim sebagai JSON. */
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * Memanggil API sendiri dan mengembalikan isi `data`, atau melempar GalatApi.
 * Tanpa skema, isinya tidak diperiksa dan bertipe unknown.
 */
export async function panggilApi(alamat: string, opsi?: Opsi): Promise<unknown>;
export async function panggilApi<T>(
  alamat: string,
  opsi: Opsi & { skema: Skema<T> },
): Promise<T>;
export async function panggilApi<T>(
  alamat: string,
  { method = "GET", body, signal, skema }: Opsi & { skema?: Skema<T> } = {},
): Promise<unknown> {
  let respons: Response;
  try {
    respons = await fetch(alamat, {
      method,
      signal,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw galatSambungan();
  }

  const isi: unknown = await respons.json().catch(() => null);

  if (!respons.ok) throw galatDariIsi(isi);

  if (typeof isi !== "object" || isi === null || !("data" in isi)) {
    throw new GalatApi("gagal_server", PESAN_UMUM);
  }
  if (!skema) return isi.data;

  const hasil = skema.safeParse(isi.data);
  if (!hasil.success) throw new GalatApi("gagal_server", PESAN_UMUM);
  return hasil.data;
}

/** Teks yang aman ditampilkan untuk error apa pun. */
export function pesanGalat(error: unknown) {
  return error instanceof GalatApi ? error.pesan : PESAN_UMUM;
}
