import {
  skemaDrafAksi,
  skemaKasbonTelat,
  skemaPelanggan,
  skemaPesan,
  skemaRingkasanPelanggan,
  type DetailTugasAgent,
  type DrafAksi,
  type EventAgent,
  type JenisDraf,
  type KodeError,
  type LevelDraf,
  type StatusDraf,
  type StatusTugas,
} from "@juru-tagih/shared";

import { formatRupiah } from "@/lib/format";

/** Satu panggilan tool, dari event stream maupun dari GET /api/agent/:id. */
export type Langkah = {
  urutan: number;
  nama_tool: string;
  input: unknown;
  hasil: unknown;
  selesai: boolean;
};

type DrafRingkas = {
  id: string;
  pelanggan_id: string;
  jenis: JenisDraf;
  level: LevelDraf;
  status: StatusDraf;
};

export type KerjaAgent = {
  /** Null sampai server membuat tugasnya. */
  tugasId: string | null;
  instruksi: string;
  dibuatPada: string | null;
  status: StatusTugas;
  /** Hanya ada selama stream. Server tidak menyimpannya. */
  rencana: string | null;
  ringkasan: string | null;
  langkah: Langkah[];
  /** Draf dari server, dengan status terbarunya. Kosong selama stream. */
  draf: (DrafRingkas & { nama_pelanggan: string })[];
  galat: { kode: KodeError; pesan: string } | null;
};

export function kerjaBaru(instruksi: string): KerjaAgent {
  return {
    tugasId: null,
    instruksi,
    dibuatPada: null,
    status: "berjalan",
    rencana: null,
    ringkasan: null,
    langkah: [],
    draf: [],
    galat: null,
  };
}

export function terapkanEvent(
  kerja: KerjaAgent,
  { event, data }: EventAgent,
): KerjaAgent {
  switch (event) {
    case "tugas_dibuat":
      return {
        ...kerja,
        tugasId: data.tugas_id,
        instruksi: data.instruksi,
        dibuatPada: data.dibuat_pada,
      };
    case "rencana":
      return { ...kerja, rencana: data.teks };
    case "tool_mulai":
    case "tool_selesai": {
      const lama = kerja.langkah.find((l) => l.urutan === data.urutan);
      const baru: Langkah = {
        urutan: data.urutan,
        nama_tool: data.nama_tool,
        input: "input" in data ? data.input : lama?.input,
        hasil: "hasil" in data ? data.hasil : lama?.hasil,
        selesai: event === "tool_selesai" || Boolean(lama?.selesai),
      };
      return {
        ...kerja,
        langkah: [...kerja.langkah.filter((l) => l !== lama), baru].sort(
          (a, b) => a.urutan - b.urutan,
        ),
      };
    }
    case "selesai":
      return { ...kerja, status: "selesai", ringkasan: data.ringkasan };
    case "error":
      return {
        ...kerja,
        status: "gagal",
        galat: { kode: data.kode, pesan: data.pesan },
      };
  }
}

export function kerjaDariDetail(tugas: DetailTugasAgent): KerjaAgent {
  const pesan = tugas.ringkasan ?? "Agent berhenti sebelum selesai.";
  return {
    tugasId: tugas.id,
    instruksi: tugas.instruksi,
    dibuatPada: tugas.dibuat_pada,
    status: tugas.status,
    rencana: null,
    ringkasan: tugas.ringkasan,
    langkah: tugas.langkah.map((l) => ({
      urutan: l.urutan,
      nama_tool: l.nama_tool,
      input: l.input,
      hasil: l.hasil,
      selesai: l.hasil !== null,
    })),
    draf: tugas.draf,
    // Server hanya menyimpan pesannya, jadi kodenya dikenali dari situ.
    galat:
      tugas.status === "gagal"
        ? { kode: /kuota/i.test(pesan) ? "kuota_ai_habis" : "ai_gagal", pesan }
        : null,
  };
}

const JUDUL: Record<string, string> = {
  cariKasbonTelat: "Cari yang telat",
  ambilRiwayat: "Cek riwayat bayar",
  kirimPesan: "Ingatkan yang baru sekali",
  hitungCicilan: "Hitung cicilan",
  simpanDraf: "Siapkan yang perlu izinmu",
};

/** Teks dari AI tanpa tanda Markdown dan nama tool. */
export function rapikanTeksAi(teks: string) {
  let hasil = teks.replace(/^\s*\**rencana\s*:?\**\s*:?/i, "");
  for (const [tool, judul] of Object.entries(JUDUL)) {
    hasil = hasil.replaceAll(tool, judul.toLowerCase());
  }
  return hasil
    .replaceAll("ubahStatusPelanggan", "ubah status pelanggan")
    .replace(/\*\*|`/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const skemaDaftarTelat = skemaKasbonTelat
  .pick({ id: true, pelanggan_id: true, nama_pelanggan: true, sisa: true })
  .array();
const skemaOrang = skemaPelanggan.pick({ id: true, nama: true });
const skemaRingkasRiwayat = skemaRingkasanPelanggan.pick({
  jumlah_telat: true,
  total_sisa: true,
});
const skemaDraf = skemaDrafAksi.pick({
  id: true,
  pelanggan_id: true,
  jenis: true,
  level: true,
  status: true,
});
const skemaTerkirim = skemaPesan.pick({ id: true, pelanggan_id: true });

function isi(nilai: unknown, kunci: string): unknown {
  return typeof nilai === "object" && nilai !== null
    ? (nilai as Record<string, unknown>)[kunci]
    : undefined;
}

/** Semua yang bisa dibaca dari hasil tool, dikumpulkan sekali. */
function bacaLangkah({ langkah, draf: drafServer }: KerjaAgent) {
  const nama = new Map<string, string>();
  const pemilikKasbon = new Map<string, string>();
  const draf = new Map<string, DrafRingkas>();
  const terkirim = new Map<string, string>();
  let telat: { id: string; sisa: number }[] | null = null;

  for (const { nama_tool, hasil } of langkah) {
    if (nama_tool === "cariKasbonTelat") {
      const daftar = skemaDaftarTelat.safeParse(isi(hasil, "daftar"));
      if (!daftar.success) continue;
      telat = daftar.data.map((k) => ({ id: k.pelanggan_id, sisa: k.sisa }));
      for (const k of daftar.data) {
        nama.set(k.pelanggan_id, k.nama_pelanggan);
        pemilikKasbon.set(k.id, k.pelanggan_id);
      }
    }
    const orang = skemaOrang.safeParse(isi(hasil, "pelanggan"));
    if (orang.success) nama.set(orang.data.id, orang.data.nama);
    // simpanDraf, juga kirimPesan yang ditahan karena di luar jam kirim.
    const satuDraf = skemaDraf.safeParse(isi(hasil, "draf"));
    if (satuDraf.success) draf.set(satuDraf.data.id, satuDraf.data);
    const pesan = skemaTerkirim.safeParse(isi(hasil, "pesan"));
    if (pesan.success) terkirim.set(pesan.data.id, pesan.data.pelanggan_id);
  }
  for (const d of drafServer) {
    draf.set(d.id, d);
    nama.set(d.pelanggan_id, d.nama_pelanggan);
  }

  /** Orang yang dituju satu panggilan, walaupun panggilannya gagal. */
  function orangDari({ input, hasil }: Langkah) {
    const id =
      isi(hasil, "pelanggan_id") ??
      isi(isi(hasil, "pelanggan"), "id") ??
      isi(input, "pelanggan_id") ??
      pemilikKasbon.get(String(isi(input, "kasbon_id")));
    return typeof id === "string" ? id : null;
  }

  return { nama, draf: [...draf.values()], terkirim, telat, orangDari };
}

type Bacaan = ReturnType<typeof bacaLangkah>;

const daftarKata = new Intl.ListFormat("id-ID", { type: "conjunction" });

/** "Pak Budi dan Pak Joko". Yang namanya tidak diketahui cukup dihitung. */
function sebutNama(id: Iterable<string | null>, { nama }: Bacaan) {
  const unik = [...new Set(id)];
  const dikenal = unik.flatMap((satu) => nama.get(satu ?? "") ?? []);
  return dikenal.length === unik.length
    ? daftarKata.format(dikenal)
    : `${unik.length} orang`;
}

export type BarisKerja = {
  tool: string;
  judul: string;
  /** `berhenti`: belum selesai waktu agentnya berhenti. */
  status: "dikerjakan" | "selesai" | "gagal" | "berhenti";
  keterangan: string;
};

function jelaskan(
  tool: string,
  langkah: Langkah[],
  baca: Bacaan,
): { keterangan: string; gagal?: boolean } {
  const orang = (l: Langkah[]) => sebutNama(l.map(baca.orangDari), baca);

  switch (tool) {
    case "cariKasbonTelat": {
      if (!baca.telat) return { keterangan: "Belum berhasil", gagal: true };
      if (baca.telat.length === 0) return { keterangan: "Tidak ada yang telat" };
      const jumlah = new Set(baca.telat.map((k) => k.id)).size;
      const total = baca.telat.reduce((hasil, k) => hasil + k.sisa, 0);
      return { keterangan: `${jumlah} orang, ${formatRupiah(total)}` };
    }
    case "ambilRiwayat": {
      const ada = langkah.filter((l) => isi(l.hasil, "ditemukan") === true);
      if (ada.length === 0) return { keterangan: "Belum berhasil", gagal: true };
      return { keterangan: `${new Set(ada.map(baca.orangDari)).size} orang` };
    }
    case "hitungCicilan": {
      const ada = langkah.filter((l) => isi(l.hasil, "berhasil") === true);
      if (ada.length === 0) return { keterangan: "Belum berhasil", gagal: true };
      return { keterangan: orang(ada) };
    }
    case "kirimPesan": {
      const terkirim = langkah.filter((l) => isi(l.hasil, "terkirim") === true);
      // Di luar jam kirim bukan kegagalan. Pesannya menunggu izin pemilik.
      const ditahan = langkah.filter(
        (l) => isi(l.hasil, "ditahan_ke_draf") === true,
      );
      const gagal = belumTertangani(langkah, baca);
      const bagian: string[] = [];
      if (terkirim.length > 0) bagian.push(orang(terkirim));
      if (ditahan.length > 0) {
        bagian.push(
          terkirim.length + gagal.length > 0
            ? `${orang(ditahan)} menunggu izin, di luar jam kirim`
            : "Menunggu izin, di luar jam kirim",
        );
      }
      if (gagal.length > 0) bagian.push(`${orang(gagal)} belum terkirim`);
      return {
        // Semua ditolak lalu dibuatkan surat oleh agent.
        keterangan: bagian.join(". ") || "Dialihkan ke surat yang perlu izin",
        gagal: gagal.length > 0 && terkirim.length + ditahan.length === 0,
      };
    }
    default: {
      const tersimpan = langkah.filter(
        (l) => isi(l.hasil, "tersimpan") === true,
      );
      const gagal = belumTertangani(langkah, baca);
      const bagian: string[] = [];
      if (tersimpan.length > 0) bagian.push(orang(tersimpan));
      if (gagal.length > 0) bagian.push(`${orang(gagal)} belum tersimpan`);
      return {
        keterangan: bagian.join(". "),
        gagal: tersimpan.length === 0,
      };
    }
  }
}

/** Panggilan yang orangnya tidak mendapat pesan maupun surat sama sekali. */
function belumTertangani(langkah: Langkah[], baca: Bacaan) {
  const tertangani = new Set([
    ...baca.terkirim.values(),
    ...baca.draf.map((d) => d.pelanggan_id),
  ]);
  return langkah.filter((l) => !tertangani.has(baca.orangDari(l) ?? ""));
}

/** Panggilan tool yang sama digabung menjadi satu baris, urut dari yang pertama. */
export function susunBarisKerja(kerja: KerjaAgent): BarisKerja[] {
  const baca = bacaLangkah(kerja);
  const kelompok = new Map<string, Langkah[]>();
  for (const l of kerja.langkah) {
    // ubahStatusPelanggan selalu ditolak server, jadi tidak ada yang terjadi.
    if (!Object.hasOwn(JUDUL, l.nama_tool)) continue;
    kelompok.set(l.nama_tool, [...(kelompok.get(l.nama_tool) ?? []), l]);
  }

  return [...kelompok].map(([tool, langkah]): BarisKerja => {
    const dasar = { tool, judul: JUDUL[tool] };
    if (langkah.some((l) => !l.selesai)) {
      return kerja.status === "berjalan"
        ? { ...dasar, status: "dikerjakan", keterangan: "Sedang dikerjakan…" }
        : { ...dasar, status: "berhenti", keterangan: "Belum selesai" };
    }
    const { keterangan, gagal } = jelaskan(tool, langkah, baca);
    return { ...dasar, status: gagal ? "gagal" : "selesai", keterangan };
  });
}

export type RincianTool = {
  urutan: number;
  nama_tool: string;
  hasil: string;
};

/**
 * Hasil satu panggilan tool dalam satu kalimat. Hanya kolom yang disebut di
 * sini yang ditampilkan, jadi id, token, dan nomor WA tidak bisa ikut.
 */
function ringkasHasil(langkah: Langkah, baca: Bacaan): string {
  const { nama_tool, hasil } = langkah;
  if (isi(hasil, "error") !== undefined) return "gagal";
  const nama = baca.nama.get(baca.orangDari(langkah) ?? "");
  const untuk = (teks: string) => (nama ? `${nama}: ${teks}` : teks);

  switch (nama_tool) {
    case "cariKasbonTelat": {
      const daftar = skemaDaftarTelat.safeParse(isi(hasil, "daftar"));
      if (!daftar.success) return "gagal";
      if (daftar.data.length === 0) return "tidak ada yang telat";
      const orang = new Set(daftar.data.map((k) => k.pelanggan_id)).size;
      const total = daftar.data.reduce((jumlah, k) => jumlah + k.sisa, 0);
      return `${daftar.data.length} kasbon, ${orang} orang, ${formatRupiah(total)}`;
    }
    case "ambilRiwayat": {
      if (isi(hasil, "ditemukan") !== true) return untuk("tidak ditemukan");
      const riwayat = skemaRingkasRiwayat.safeParse(isi(hasil, "pelanggan"));
      return untuk(
        riwayat.success
          ? `telat ${riwayat.data.jumlah_telat} kali, sisa ${formatRupiah(riwayat.data.total_sisa)}`
          : "riwayat ditemukan",
      );
    }
    case "hitungCicilan": {
      if (isi(hasil, "berhasil") !== true) return untuk("tidak bisa dihitung");
      const opsi = isi(hasil, "opsi");
      return untuk(
        Array.isArray(opsi) ? `${opsi.length} pilihan cicilan` : "sudah dihitung",
      );
    }
    case "kirimPesan":
      if (isi(hasil, "terkirim") === true) return untuk("terkirim (simulasi)");
      return untuk(
        isi(hasil, "ditahan_ke_draf") === true
          ? "jadi draf, di luar jam kirim"
          : "tidak terkirim",
      );
    case "simpanDraf":
      if (isi(hasil, "tersimpan") !== true) return untuk("draf tidak tersimpan");
      return untuk(
        isi(hasil, "duplikat") === true ? "draf sudah ada" : "draf tersimpan",
      );
    case "ubahStatusPelanggan":
      return untuk("ditolak, harus lewat izin pemilik");
    default:
      return "selesai";
  }
}

/** Setiap panggilan tool sesuai urutannya, tanpa digabung. */
export function susunRincianTool(kerja: KerjaAgent): RincianTool[] {
  const baca = bacaLangkah(kerja);
  return kerja.langkah.map((l) => ({
    urutan: l.urutan,
    nama_tool: l.nama_tool,
    hasil: l.selesai
      ? ringkasHasil(l, baca)
      : kerja.status === "berjalan"
        ? "sedang berjalan…"
        : "belum selesai",
  }));
}

export type HasilOrang = {
  kunci: string;
  nama: string;
  level: LevelDraf;
} & (
  | { jenis: "terkirim" }
  | { jenis: "draf"; drafId: string; jenisDraf: JenisDraf; status: StatusDraf }
);

/**
 * Hasil per orang, keputusan paling berat di atas. `putusan` adalah draf yang
 * diputuskan di layar yang sama, jadi statusnya lebih baru dari `kerja`.
 */
export function susunHasilOrang(
  kerja: KerjaAgent,
  putusan: DrafAksi[],
): HasilOrang[] {
  const baca = bacaLangkah(kerja);
  const statusBaru = new Map(putusan.map((d) => [d.id, d.status]));
  const sebut = (id: string) => baca.nama.get(id) ?? "Pelanggan";
  return [
    ...baca.draf.map(
      (d): HasilOrang => ({
        kunci: d.id,
        nama: sebut(d.pelanggan_id),
        level: d.level,
        jenis: "draf",
        drafId: d.id,
        jenisDraf: d.jenis,
        status: statusBaru.get(d.id) ?? d.status,
      }),
    ),
    ...[...baca.terkirim].map(
      ([id, pelangganId]): HasilOrang => ({
        kunci: id,
        nama: sebut(pelangganId),
        level: 1,
        jenis: "terkirim",
      }),
    ),
  ].sort((a, b) => b.level - a.level || a.nama.localeCompare(b.nama, "id"));
}

/** Agent sudah mencari dan memang tidak ada yang telat. */
export function tanpaYangTelat(kerja: KerjaAgent) {
  return bacaLangkah(kerja).telat?.length === 0;
}
