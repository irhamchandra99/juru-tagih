import "server-only";
import type { KodeError } from "@juru-tagih/shared";

type Penolakan = { status: number; kode: KodeError; pesan: string };

/** Arti semua kode error dari fungsi SQL. Pesannya aman ditampilkan. */
const DAFTAR: Record<string, Penolakan> = {
  JT400: { status: 400, kode: "input_tidak_valid", pesan: "Data tidak valid." },
  JT403: { status: 403, kode: "bukan_akun_demo", pesan: "Hanya untuk akun demo." },
  JT404: { status: 404, kode: "tidak_ditemukan", pesan: "Data tidak ditemukan." },
  JT409: {
    status: 409,
    kode: "kasbon_selesai",
    pesan: "Kasbon ini sudah lunas atau diikhlaskan.",
  },
  JT410: {
    status: 409,
    kode: "pelanggan_dihentikan",
    pesan: "Kasbon baru untuk pelanggan ini sedang dihentikan.",
  },
  JT411: {
    status: 409,
    kode: "melewati_batas",
    pesan: "Total utang akan melewati batas kasbon pelanggan ini.",
  },
  JT412: {
    status: 409,
    kode: "kasbon_belum_telat",
    pesan: "Kasbon ini belum lewat janji bayar.",
  },
  JT413: {
    status: 409,
    kode: "bukan_level_1",
    pesan: "Pengingat otomatis hanya untuk pelanggan level 1.",
  },
  JT414: {
    status: 409,
    kode: "di_luar_jam_kirim",
    pesan: "Pengingat otomatis hanya dikirim pukul 08.00-20.00 WIB.",
  },
  JT415: {
    status: 409,
    kode: "draf_belum_disetujui",
    pesan: "Draf ini belum disetujui.",
  },
  JT416: { status: 409, kode: "draf_ditolak", pesan: "Draf ini sudah ditolak." },
  JT417: {
    status: 409,
    kode: "draf_sudah_dikirim",
    pesan: "Draf ini sudah pernah dikirim.",
  },
  JT418: {
    status: 409,
    kode: "draf_tanpa_kasbon",
    pesan: "Draf ini tidak menyangkut satu kasbon, jadi tidak bisa dikirim sebagai pesan.",
  },
};

/** Properti `code` dari error Postgres atau PostgREST, kalau ada. */
export function kodeDatabase(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : undefined;
}

/** Arti error dari fungsi SQL, atau null kalau bukan penolakan yang dikenal. */
export function artikanErrorSql(error: unknown): Penolakan | null {
  const kode = kodeDatabase(error);
  return kode && Object.hasOwn(DAFTAR, kode) ? DAFTAR[kode] : null;
}
