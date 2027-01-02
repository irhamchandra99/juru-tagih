import "server-only";
import { catatError } from "@juru-tagih/backend-data/api/respons";
import {
  APICallError,
  EmptyResponseBodyError,
  InvalidResponseDataError,
  LoadAPIKeyError,
  NoSuchModelError,
  RetryError,
} from "ai";

export type KategoriErrorAi =
  | "kuota"
  | "timeout"
  | "jaringan"
  | "provider"
  | "batal"
  | "lainnya";

export type HasilKlasifikasiErrorAi = {
  status: 429 | 502 | 504;
  kode: "kuota_ai_habis" | "ai_gagal";
  pesan: string;
  kategori: KategoriErrorAi;
};

const BATAS_KEDALAMAN_ERROR = 5;

const KODE_TIMEOUT = new Set([
  "ETIMEDOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_CONNECT_TIMEOUT",
]);

const KODE_JARINGAN = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
  "EAI_AGAIN",
  "UND_ERR_SOCKET",
]);

const NAMA_ERROR_PROVIDER = new Set([
  "APICallError",
  "NoSuchModelError",
  "LoadAPIKeyError",
  "EmptyResponseBodyError",
  "InvalidResponseDataError",
  "StreamProviderError",
]);

const POLA_KUOTA =
  /resource_exhausted|quota|rate.?limit|too many requests|\b429\b/i;
const POLA_TIMEOUT =
  /timeout|timed out|deadline.?exceeded|etimedout|und_err_headers_timeout|und_err_body_timeout/i;
const POLA_BATAL = /\baborted\b|dibatalkan|\bcancell?ed\b/i;
const POLA_JARINGAN =
  /fetch failed|econnrefused|enotfound|econnreset|socket hang up|network error/i;

function kumpulkanSimpulError(error: unknown): unknown[] {
  const hasil: unknown[] = [];
  const sudahDikunjungi = new Set<object>();

  function telusuri(simpul: unknown, kedalaman: number) {
    if (simpul == null || kedalaman > BATAS_KEDALAMAN_ERROR) return;
    if (typeof simpul === "object") {
      if (sudahDikunjungi.has(simpul)) return;
      sudahDikunjungi.add(simpul);
    }

    hasil.push(simpul);

    if (RetryError.isInstance(simpul)) {
      telusuri(simpul.lastError, kedalaman + 1);
      for (const item of simpul.errors) {
        telusuri(item, kedalaman + 1);
      }
      return;
    }

    if (typeof simpul === "object") {
      const catatan = simpul as Record<string, unknown>;
      if ("cause" in catatan) telusuri(catatan.cause, kedalaman + 1);
      if ("error" in catatan) telusuri(catatan.error, kedalaman + 1);
      if ("lastError" in catatan) telusuri(catatan.lastError, kedalaman + 1);
      if ("errors" in catatan && Array.isArray(catatan.errors)) {
        for (const item of catatan.errors) {
          telusuri(item, kedalaman + 1);
        }
      }
    }
  }

  telusuri(error, 0);
  return hasil;
}

function bacaStatusHttp(simpul: unknown): number | undefined {
  if (APICallError.isInstance(simpul)) {
    const s = simpul.statusCode;
    if (typeof s === "number" && Number.isInteger(s) && s >= 100 && s <= 599) {
      return s;
    }
  }
  if (typeof simpul === "object" && simpul !== null) {
    const catatan = simpul as Record<string, unknown>;
    for (const kunci of ["statusCode", "status"] as const) {
      const nilai = catatan[kunci];
      if (
        typeof nilai === "number" &&
        Number.isInteger(nilai) &&
        nilai >= 100 &&
        nilai <= 599
      ) {
        return nilai;
      }
    }
  }
  return undefined;
}

function ambilStatusHttpAman(simpulDaftar: unknown[]): number | undefined {
  for (const simpul of simpulDaftar) {
    if (APICallError.isInstance(simpul)) {
      const s = bacaStatusHttp(simpul);
      if (s !== undefined) return s;
    }
  }
  for (const simpul of simpulDaftar) {
    const s = bacaStatusHttp(simpul);
    if (s !== undefined) return s;
  }
  return undefined;
}

function bacaTeksError(simpul: unknown): string {
  const bagian: string[] = [];
  if (APICallError.isInstance(simpul)) {
    if (simpul.message) bagian.push(simpul.message);
    if (simpul.responseBody) bagian.push(simpul.responseBody);
    return bagian.join(" ");
  }
  if (simpul instanceof Error) {
    if (simpul.name) bagian.push(simpul.name);
    if (simpul.message) bagian.push(simpul.message);
    return bagian.join(" ");
  }
  if (typeof simpul === "object" && simpul !== null) {
    const catatan = simpul as Record<string, unknown>;
    for (const kunci of ["name", "message", "responseBody"] as const) {
      if (typeof catatan[kunci] === "string") {
        bagian.push(catatan[kunci]);
      }
    }
    return bagian.join(" ");
  }
  return typeof simpul === "string" ? simpul : "";
}

function bacaNamaError(simpul: unknown): string | undefined {
  if (simpul instanceof Error) return simpul.name;
  if (
    typeof simpul === "object" &&
    simpul !== null &&
    "name" in simpul &&
    typeof simpul.name === "string"
  ) {
    return simpul.name;
  }
  return undefined;
}

function bacaKodeError(simpul: unknown): string | undefined {
  if (
    typeof simpul === "object" &&
    simpul !== null &&
    "code" in simpul &&
    typeof simpul.code === "string"
  ) {
    return simpul.code.toUpperCase();
  }
  return undefined;
}

function klasifikasiDariSimpul(
  simpulDaftar: unknown[],
): HasilKlasifikasiErrorAi {
  // 1. Kuota / rate limit (429 / RESOURCE_EXHAUSTED).
  for (const simpul of simpulDaftar) {
    if (bacaStatusHttp(simpul) === 429) {
      return {
        status: 429,
        kode: "kuota_ai_habis",
        kategori: "kuota",
        pesan:
          "Kuota layanan AI sedang habis atau batas permintaan tercapai. Tunggu sebentar lalu coba lagi.",
      };
    }
    if (POLA_KUOTA.test(bacaTeksError(simpul))) {
      return {
        status: 429,
        kode: "kuota_ai_habis",
        kategori: "kuota",
        pesan:
          "Kuota layanan AI sedang habis atau batas permintaan tercapai. Tunggu sebentar lalu coba lagi.",
      };
    }
  }

  // 2. Timeout (55 detik / HTTP 408 / 504 / TimeoutError / kode socket timeout).
  for (const simpul of simpulDaftar) {
    const status = bacaStatusHttp(simpul);
    const nama = bacaNamaError(simpul);
    const kode = bacaKodeError(simpul);
    if (
      status === 408 ||
      status === 504 ||
      nama === "TimeoutError" ||
      (kode !== undefined && KODE_TIMEOUT.has(kode)) ||
      POLA_TIMEOUT.test(bacaTeksError(simpul))
    ) {
      return {
        status: 504,
        kode: "ai_gagal",
        kategori: "timeout",
        pesan:
          "Layanan AI terlalu lama merespons (timeout). Coba lagi beberapa saat lagi.",
      };
    }
  }

  // 3. Pembatalan eksplisit (AbortError / client memutus koneksi).
  for (const simpul of simpulDaftar) {
    const nama = bacaNamaError(simpul);
    const kode = bacaKodeError(simpul);
    if (
      nama === "AbortError" ||
      kode === "ABORT_ERR" ||
      (RetryError.isInstance(simpul) && simpul.reason === "abort") ||
      POLA_BATAL.test(bacaTeksError(simpul))
    ) {
      return {
        status: 504,
        kode: "ai_gagal",
        kategori: "batal",
        pesan: "Eksekusi agent dibatalkan sebelum selesai. Coba jalankan lagi.",
      };
    }
  }

  // 4. Gangguan jaringan.
  for (const simpul of simpulDaftar) {
    const kode = bacaKodeError(simpul);
    if (
      (kode !== undefined && KODE_JARINGAN.has(kode)) ||
      POLA_JARINGAN.test(bacaTeksError(simpul))
    ) {
      return {
        status: 502,
        kode: "ai_gagal",
        kategori: "jaringan",
        pesan:
          "Layanan AI sedang mengalami gangguan sementara. Coba lagi beberapa saat lagi.",
      };
    }
  }

  // 5. Gangguan provider / model AI (APICallError, NoSuchModelError, 5xx, dll).
  for (const simpul of simpulDaftar) {
    const status = bacaStatusHttp(simpul);
    const nama = bacaNamaError(simpul);
    if (
      APICallError.isInstance(simpul) ||
      NoSuchModelError.isInstance(simpul) ||
      LoadAPIKeyError.isInstance(simpul) ||
      EmptyResponseBodyError.isInstance(simpul) ||
      InvalidResponseDataError.isInstance(simpul) ||
      RetryError.isInstance(simpul) ||
      (status !== undefined && status >= 500) ||
      (nama !== undefined && NAMA_ERROR_PROVIDER.has(nama))
    ) {
      return {
        status: 502,
        kode: "ai_gagal",
        kategori: "provider",
        pesan:
          "Layanan AI sedang mengalami gangguan sementara. Coba lagi beberapa saat lagi.",
      };
    }
  }

  // 6. Fallback aman.
  return {
    status: 502,
    kode: "ai_gagal",
    kategori: "lainnya",
    pesan: "Agent gagal menyelesaikan tugas. Coba lagi.",
  };
}

/**
 * Mengklasifikasikan error AI/provider menjadi kode resmi dan pesan bahasa
 * Indonesia yang aman ditampilkan ke pengguna tanpa membocorkan detail sensitif.
 */
export function klasifikasiErrorAi(error: unknown): HasilKlasifikasiErrorAi {
  return klasifikasiDariSimpul(kumpulkanSimpulError(error));
}

/**
 * Menentukan apakah error dari satu kandidat model layak dicoba ulang secara
 * otomatis ke model/provider cadangan berikutnya (mis. 429 kuota/rate limit,
 * 503/502/500 gangguan provider, gangguan jaringan, atau model 404).
 * Pembatalan klien (`batal`), error autentikasi (401/403), dan 400 tidak di-fallback.
 */
export function layakFallbackModel(error: unknown): boolean {
  const simpul = kumpulkanSimpulError(error);
  const hasil = klasifikasiDariSimpul(simpul);
  const statusHttp = ambilStatusHttpAman(simpul);

  if (hasil.kategori === "batal") return false;
  if (statusHttp === 400 || statusHttp === 401 || statusHttp === 403) {
    return false;
  }
  if (hasil.kategori === "kuota" || hasil.kategori === "jaringan") {
    return true;
  }
  if (hasil.kategori === "timeout") {
    return statusHttp === 408 || statusHttp === 504;
  }
  if (hasil.kategori === "provider") {
    for (const item of simpul) {
      if (LoadAPIKeyError.isInstance(item)) return false;
    }
    if (statusHttp !== undefined) {
      return statusHttp >= 500 || statusHttp === 404;
    }
    return true;
  }
  return false;
}

/**
 * Mencatat error AI secara aman lewat `catatError` (hanya kode, kategori, dan
 * status HTTP numerik; tanpa pesan mentah, body, header, URL, atau secret)
 * lalu mengembalikan hasil klasifikasinya.
 */
export function catatErrorAi(
  label: string,
  error: unknown,
): HasilKlasifikasiErrorAi {
  const simpul = kumpulkanSimpulError(error);
  const hasil = klasifikasiDariSimpul(simpul);
  const statusHttp = ambilStatusHttpAman(simpul);
  const penanda = statusHttp
    ? `${hasil.kode}/${hasil.kategori}/${statusHttp}`
    : `${hasil.kode}/${hasil.kategori}`;
  catatError(`${label} [${penanda}]`, error);
  return hasil;
}
