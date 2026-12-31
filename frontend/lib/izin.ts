import type {
  DrafDenganInfo,
  HasilKeputusanDraf,
  TindakanBerisiko,
} from "@juru-tagih/shared";

import { formatRupiah } from "@/lib/format";

/** Yang tidak ada di draf. Sengaja tanpa token_tagihan. */
export type InfoOrang = { nomorWa: string; jumlahTelat: number };

/** Kunci: id pelanggan. Null kalau gagal dibaca, dan halamannya tetap jalan. */
export type InfoPerOrang = Record<string, InfoOrang> | null;

const jamWib = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Jam kirim 08.00.00 sampai 20.00.00 WIB, sama dengan aturan di database. */
export function dalamJamKirim(sekarang = new Date()) {
  const jam = jamWib.format(sekarang);
  return jam >= "08:00:00" && jam <= "20:00:00";
}

export function totalSisa(draf: DrafDenganInfo) {
  return draf.kasbon_belum_lunas.reduce((jumlah, k) => jumlah + k.sisa, 0);
}

/** Fakta dari data untuk menilai surat, bukan alasan dari agent. */
export function faktaSurat(draf: DrafDenganInfo, info?: InfoOrang) {
  const fakta: string[] = [];
  if (info && info.jumlahTelat > 0) {
    fakta.push(`${draf.nama_pelanggan} sudah ${info.jumlahTelat} kali lewat janji.`);
  }
  const { kasbon } = draf;
  if (kasbon?.status === "belum_lunas") {
    if (kasbon.hari_telat > 0) {
      fakta.push(`Kasbon ini telat ${kasbon.hari_telat} hari.`);
    }
    const masuk = kasbon.nominal - kasbon.sisa;
    fakta.push(
      masuk > 0
        ? `Sudah dicicil ${formatRupiah(masuk)} dari ${formatRupiah(kasbon.nominal)}.`
        : "Belum ada cicilan yang masuk.",
    );
  }
  return fakta.join(" ");
}

/** Kenapa surat ini tidak bisa dikirim, atau null kalau bisa. */
export function halanganSurat({ kasbon }: DrafDenganInfo) {
  if (!kasbon) return "Surat ini tidak terhubung ke satu kasbon.";
  if (kasbon.status === "lunas") return "Kasbonnya sudah lunas.";
  if (kasbon.status === "diikhlaskan") return "Kasbonnya sudah diikhlaskan.";
  return null;
}

type Pilihan = {
  nilai: TindakanBerisiko;
  label: string;
  keterangan: string;
  /** Tidak ada gunanya dipilih, dan `keterangan` menjelaskan alasannya. */
  mati: boolean;
};

export function susunPilihan(draf: DrafDenganInfo): Pilihan[] {
  const distop = draf.status_pelanggan === "dihentikan";
  const tanpaBatas = draf.batas_kasbon === 0;
  const tanpaKasbon = draf.kasbon_belum_lunas.length === 0;
  const SELESAI = "Tidak ada kasbon yang belum lunas";
  return [
    {
      nilai: "stop_kasbon",
      label: "Stop kasbon baru",
      keterangan: distop ? "Sudah distop" : "Utang lama tetap ditagih",
      mati: distop,
    },
    {
      nilai: "turunkan_batas",
      label: "Turunkan batas",
      keterangan: `Sekarang ${formatRupiah(draf.batas_kasbon)}`,
      mati: tanpaBatas,
    },
    {
      nilai: "minta_bayar_sebagian",
      label: "Minta bayar sebagian",
      keterangan: tanpaKasbon ? SELESAI : "Kirim pesan sopan (simulasi)",
      mati: tanpaKasbon,
    },
    {
      nilai: "tagih_langsung",
      label: "Temui langsung",
      keterangan: "Dicatat saja, tidak ada pesan terkirim",
      mati: false,
    },
    {
      nilai: "ikhlaskan",
      label: "Ikhlaskan",
      keterangan: tanpaKasbon ? SELESAI : "Utang tidak ditagih lagi",
      mati: tanpaKasbon,
    },
  ];
}

/** Keputusan yang sudah dijawab berhasil oleh server. */
export type Putusan = {
  /** Draf sebelum diputuskan, karena sesudahnya hilang dari daftar. */
  draf: DrafDenganInfo;
  hasil: HasilKeputusanDraf;
  batasBaru?: number;
  kasbonId?: string;
};

/** Judul dan penjelasan untuk halaman hasil. */
export function jelaskanPutusan({ draf, hasil, batasBaru, kasbonId }: Putusan): {
  judul: string;
  isi: string;
} {
  const nama = draf.nama_pelanggan;
  switch (hasil.tindakan_dijalankan) {
    case null:
      return {
        judul:
          draf.jenis === "tindakan_berisiko"
            ? "Semua pilihan ditolak"
            : "Surat ditolak",
        isi: `Tidak ada yang dikirim ke ${nama}, dan kasbonnya tidak berubah.`,
      };
    case "stop_kasbon":
      return {
        judul: "Kasbon baru distop",
        isi: `${nama} tidak bisa menambah kasbon. Utang lamanya tetap tercatat.`,
      };
    case "turunkan_batas":
      return {
        judul: "Batas diturunkan",
        isi: `Batas kasbon ${nama} sekarang ${formatRupiah(batasBaru ?? 0)}.`,
      };
    case "tagih_langsung":
      return {
        judul: "Temui langsung",
        isi: `Pilihanmu tercatat. Tidak ada pesan yang dikirim ke ${nama}.`,
      };
    case "ikhlaskan": {
      const kasbon = draf.kasbon_belum_lunas.find((k) => k.id === kasbonId);
      return {
        judul: "Utang diikhlaskan",
        isi: kasbon
          ? `${kasbon.barang}, ${formatRupiah(kasbon.sisa)}, tidak ditagih lagi ke ${nama}.`
          : `Kasbonnya tidak ditagih lagi ke ${nama}.`,
      };
    }
    default:
      return {
        judul: `Terkirim ke ${nama}`,
        isi: "Simulasi, jadi tidak masuk ke WhatsApp asli.",
      };
  }
}
