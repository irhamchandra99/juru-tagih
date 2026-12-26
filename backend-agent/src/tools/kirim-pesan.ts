import "server-only";
import { kirimPengingat } from "@juru-tagih/backend-data/queries/pesan";
import type { DrafAksi, KodeError, Pesan } from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";
import { cekBukanJson, cekEtikaPesan } from "../agent/etika";
import {
  simpanAtauAmbilDrafMenunggu,
  type KonteksSimpanDraf,
} from "./simpan-draf";

export const skemaInputKirimPesan = z.object({
  kasbon_id: z.uuid(),
  isi: z.string().min(1),
});

export type InputKirimPesan = z.infer<typeof skemaInputKirimPesan>;

export const DESKRIPSI_KIRIM_PESAN =
  "Mengirim pesan pengingat ramah otomatis ke layar HP pelanggan (simulasi). Hanya diizinkan untuk pelanggan Level 1 pada pukul 08.00-20.00 WIB; jika di luar jam tersebut akan otomatis masuk Kotak Persetujuan sebagai draf peringatan jam.";

export type HasilKirimPesan =
  | {
      terkirim: true;
      ditahan_ke_draf: false;
      pesan: Pesan;
      keterangan: string;
    }
  | {
      terkirim: false;
      ditahan_ke_draf: true;
      duplikat: boolean;
      kode: "di_luar_jam_kirim";
      draf: DrafAksi;
      alasan: string;
    }
  | {
      terkirim: false;
      ditahan_ke_draf: false;
      kode: KodeError | "etika_ditolak";
      alasan: string;
    };

/**
 * Mengirim pengingat otomatis Level 1 lewat `kirimPengingat`.
 * - Menolak teks JSON atau melanggar etika sebelum menyentuh database.
 * - Jika ditolak karena `di_luar_jam_kirim` (JT414), otomatis menyimpan draf
 *   Level 1 berjenis `pengingat_jam_tutup` agar pemilik bisa menyetujuinya.
 * - Penolakan lain (misal `bukan_level_1`) mengarahkan agent memakai `simpanDraf`.
 */
export async function eksekusiKirimPesan(
  supabase: SupabaseClient,
  konteks: KonteksSimpanDraf,
  input: InputKirimPesan,
): Promise<HasilKirimPesan> {
  const isiBersih = input.isi.trim();

  const cekJson = cekBukanJson(isiBersih);
  if (!cekJson.lolos) {
    return {
      terkirim: false,
      ditahan_ke_draf: false,
      kode: "etika_ditolak",
      alasan: cekJson.alasan,
    };
  }

  const cekEtika = cekEtikaPesan(isiBersih);
  if (!cekEtika.lolos) {
    return {
      terkirim: false,
      ditahan_ke_draf: false,
      kode: "etika_ditolak",
      alasan: cekEtika.alasan,
    };
  }

  const hasil = await kirimPengingat(supabase, input.kasbon_id, isiBersih);

  if (hasil.terkirim) {
    return {
      terkirim: true,
      ditahan_ke_draf: false,
      pesan: hasil.pesan,
      keterangan:
        "Pengingat ramah Level 1 berhasil dikirim ke layar HP pelanggan (simulasi).",
    };
  }

  if (hasil.kode === "di_luar_jam_kirim") {
    const { data: kasbon, error: errorKasbon } = await supabase
      .from("kasbon")
      .select("id, pelanggan_id")
      .eq("id", input.kasbon_id)
      .maybeSingle<{ id: string; pelanggan_id: string }>();

    if (errorKasbon) throw errorKasbon;
    if (!kasbon) {
      return {
        terkirim: false,
        ditahan_ke_draf: false,
        kode: "tidak_ditemukan",
        alasan: "Kasbon tidak ditemukan.",
      };
    }

    const hasilDraf = await simpanAtauAmbilDrafMenunggu(supabase, {
      warungId: konteks.warungId,
      tugasId: konteks.tugasId,
      pelangganId: kasbon.pelanggan_id,
      kasbonId: kasbon.id,
      jenis: "pengingat_jam_tutup",
      isi: isiBersih,
      level: 1,
      onDrafDibuat: konteks.onDrafDibuat,
      antreanDraf: konteks.antreanDraf,
    });

    return {
      terkirim: false,
      ditahan_ke_draf: true,
      duplikat: hasilDraf.duplikat,
      kode: "di_luar_jam_kirim",
      draf: hasilDraf.draf,
      alasan:
        "Sekarang di luar jam kirim otomatis (08.00-20.00 WIB). Pengingat Level 1 ini sudah otomatis dimasukkan ke Kotak Persetujuan sebagai draf dengan peringatan jam. Jangan mencoba mengirim ulang dan jangan memanggil simpanDraf lagi untuk pengingat ini.",
    };
  }

  if (hasil.kode === "bukan_level_1") {
    return {
      terkirim: false,
      ditahan_ke_draf: false,
      kode: hasil.kode,
      alasan: `${hasil.alasan} Pesan untuk pelanggan Level 2 atau Level 3 wajib disetujui pemilik terlebih dahulu. Gunakan tool simpanDraf untuk menyimpannya ke Kotak Persetujuan.`,
    };
  }

  return {
    terkirim: false,
    ditahan_ke_draf: false,
    kode: hasil.kode,
    alasan: `${hasil.alasan} Jika ingin mengajukan pesan ke pemilik warung, gunakan tool simpanDraf.`,
  };
}

/** Tool AI SDK: mengirim pengingat otomatis khusus Level 1 (simulasi). */
export function buatToolKirimPesan(
  supabase: SupabaseClient,
  konteks: KonteksSimpanDraf,
) {
  return tool({
    description: DESKRIPSI_KIRIM_PESAN,
    inputSchema: skemaInputKirimPesan,
    execute: (input) => eksekusiKirimPesan(supabase, konteks, input),
  });
}
