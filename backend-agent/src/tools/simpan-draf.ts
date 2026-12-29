import "server-only";
import {
  skemaDrafAksi,
  skemaJenisDraf,
  skemaLevelDraf,
  type DrafAksi,
  type JenisDraf,
  type LevelDraf,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";
import { cekBukanJson, cekEtikaPesan } from "../agent/etika";

export const skemaInputSimpanDraf = z.object({
  pelanggan_id: z.uuid(),
  kasbon_id: z.string().optional(),
  jenis: skemaJenisDraf,
  isi: z.string().min(1),
});

export type InputSimpanDraf = z.infer<typeof skemaInputSimpanDraf>;

export const DESKRIPSI_SIMPAN_DRAF =
  "Menyimpan draf pesan atau usulan tindakan berisiko ke Kotak Persetujuan pemilik warung dengan status menunggu. Isi wajib berupa teks bahasa Indonesia biasa (bukan JSON).";

const JENIS_PESAN = new Set<JenisDraf>([
  "pengingat_jam_tutup",
  "pesan_cicilan",
  "pesan_penagihan",
]);

const KOLOM_DRAF =
  "id, warung_id, tugas_id, pelanggan_id, kasbon_id, jenis, isi, level, status, dibuat_pada";

export type KonteksSimpanDraf = {
  tugasId: string;
  warungId: string;
  onDrafDibuat?: (drafId: string) => void;
  antreanDraf?: Map<string, Promise<unknown>>;
};

export type HasilSimpanDraf =
  | { tersimpan: false; alasan: string }
  | { tersimpan: true; duplikat: boolean; draf: DrafAksi };

type ParameterSimpanDrafMenunggu = {
  warungId: string;
  tugasId: string;
  pelangganId: string;
  kasbonId: string | null;
  jenis: JenisDraf;
  isi: string;
  level: LevelDraf;
  onDrafDibuat?: (drafId: string) => void;
  antreanDraf?: Map<string, Promise<unknown>>;
};

/**
 * Menjalankan operasi secara berurutan per kunci antrean dalam satu proses
 * agar pemanggilan tool paralel tidak menciptakan draf atau pesan ganda.
 */
export async function denganKunciAntrean<T>(
  antrean: Map<string, Promise<unknown>> | undefined,
  kunci: string,
  tugas: () => Promise<T>,
): Promise<T> {
  if (!antrean) {
    return tugas();
  }

  const sebelumnya = antrean.get(kunci) ?? Promise.resolve();
  let lepaskan!: () => void;
  const giliran = new Promise<void>((resolve) => {
    lepaskan = resolve;
  });
  const berikutnya = sebelumnya.then(() => giliran);
  antrean.set(kunci, berikutnya);

  await sebelumnya;
  try {
    return await tugas();
  } finally {
    lepaskan();
    if (antrean.get(kunci) === berikutnya) {
      antrean.delete(kunci);
    }
  }
}

/**
 * Menyimpan draf baru berstatus `menunggu` ke `draf_aksi`, atau mengembalikan
 * draf `menunggu` yang sudah ada di warung yang sama (lintas tugas, aman saat
 * tombol "Coba lagi" membuat tugas baru).
 * - Untuk `tindakan_berisiko`: satu draf `menunggu` per `(warung_id, pelanggan_id, jenis)`.
 * - Untuk draf pesan lain: satu draf `menunggu` per `(warung_id, pelanggan_id, kasbon_id, jenis)`.
 * Dipakai oleh tool `simpanDraf` dan fallback jam tutup di `kirimPesan`.
 */
export async function simpanAtauAmbilDrafMenunggu(
  supabase: SupabaseClient,
  parameter: ParameterSimpanDrafMenunggu,
): Promise<{ tersimpan: true; duplikat: boolean; draf: DrafAksi }> {
  const adalahTindakanBerisiko = parameter.jenis === "tindakan_berisiko";
  const kunci = adalahTindakanBerisiko
    ? ["draf", parameter.warungId, parameter.pelangganId, parameter.jenis].join(
        ":",
      )
    : [
        "draf",
        parameter.warungId,
        parameter.pelangganId,
        parameter.kasbonId ?? "null",
        parameter.jenis,
      ].join(":");

  return denganKunciAntrean(parameter.antreanDraf, kunci, async () => {
    let queryAda = supabase
      .from("draf_aksi")
      .select(KOLOM_DRAF)
      .eq("warung_id", parameter.warungId)
      .eq("pelanggan_id", parameter.pelangganId)
      .eq("jenis", parameter.jenis)
      .eq("status", "menunggu")
      .order("dibuat_pada", { ascending: true })
      .limit(1);

    if (!adalahTindakanBerisiko) {
      queryAda =
        parameter.kasbonId !== null
          ? queryAda.eq("kasbon_id", parameter.kasbonId)
          : queryAda.is("kasbon_id", null);
    }

    const { data: daftarAda, error: errorCek } = await queryAda;
    if (errorCek) throw errorCek;

    if (daftarAda && daftarAda.length > 0) {
      return {
        tersimpan: true,
        duplikat: true,
        draf: skemaDrafAksi.parse(daftarAda[0]),
      };
    }

    const { data: baru, error: errorSimpan } = await supabase
      .from("draf_aksi")
      .insert({
        warung_id: parameter.warungId,
        tugas_id: parameter.tugasId,
        pelanggan_id: parameter.pelangganId,
        kasbon_id: parameter.kasbonId,
        jenis: parameter.jenis,
        isi: parameter.isi,
        level: parameter.level,
        status: "menunggu",
      })
      .select(KOLOM_DRAF)
      .single();

    if (errorSimpan) throw errorSimpan;

    const draf = skemaDrafAksi.parse(baru);
    parameter.onDrafDibuat?.(draf.id);
    return {
      tersimpan: true,
      duplikat: false,
      draf,
    };
  });
}

async function cariKasbonDefaultPelanggan(
  supabase: SupabaseClient,
  pelangganId: string,
): Promise<string | null> {
  const { data: telatTertua, error: errorTelat } = await supabase
    .from("rincian_kasbon")
    .select("id")
    .eq("pelanggan_id", pelangganId)
    .eq("status", "belum_lunas")
    .eq("telat", true)
    .order("janji_bayar", { ascending: true })
    .order("dibuat_pada", { ascending: true })
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle<{ id: string }>();

  if (errorTelat) throw errorTelat;
  if (telatTertua) return telatTertua.id;

  const { data: belumLunasTertua, error: errorBelumLunas } = await supabase
    .from("rincian_kasbon")
    .select("id")
    .eq("pelanggan_id", pelangganId)
    .eq("status", "belum_lunas")
    .order("janji_bayar", { ascending: true })
    .order("dibuat_pada", { ascending: true })
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle<{ id: string }>();

  if (errorBelumLunas) throw errorBelumLunas;
  return belumLunasTertua?.id ?? null;
}

/**
 * Validasi konten, level otoritatif dari DB, resolusi kasbon_id, dan simpan
 * draf berstatus `menunggu` dengan pencegahan duplikat.
 */
export async function eksekusiSimpanDraf(
  supabase: SupabaseClient,
  konteks: KonteksSimpanDraf,
  input: InputSimpanDraf,
): Promise<HasilSimpanDraf> {
  const isiBersih = input.isi.trim();

  const cekJson = cekBukanJson(isiBersih);
  if (!cekJson.lolos) {
    return { tersimpan: false, alasan: cekJson.alasan };
  }

  if (JENIS_PESAN.has(input.jenis)) {
    const cekEtika = cekEtikaPesan(isiBersih);
    if (!cekEtika.lolos) {
      return { tersimpan: false, alasan: cekEtika.alasan };
    }
  }

  const { data: ringkasan, error: errorRingkasan } = await supabase
    .from("ringkasan_pelanggan")
    .select("id, level")
    .eq("id", input.pelanggan_id)
    .maybeSingle<{ id: string; level: number }>();

  if (errorRingkasan) throw errorRingkasan;
  if (!ringkasan) {
    return { tersimpan: false, alasan: "Pelanggan tidak ditemukan." };
  }

  const parsedLevel = skemaLevelDraf.safeParse(ringkasan.level);
  if (!parsedLevel.success) {
    return {
      tersimpan: false,
      alasan:
        "Pelanggan ini berada di level 0 (belum pernah telat) sehingga tidak dapat dibuatkan draf penagihan.",
    };
  }

  let kasbonIdAkhir: string | null = null;
  const kasbonIdMasuk = input.kasbon_id?.trim() || undefined;

  if (kasbonIdMasuk) {
    const validUuid = z.uuid().safeParse(kasbonIdMasuk);
    if (!validUuid.success) {
      return {
        tersimpan: false,
        alasan: "Format kasbon_id harus berupa UUID yang valid.",
      };
    }

    const { data: kasbon, error: errorKasbon } = await supabase
      .from("rincian_kasbon")
      .select("id, pelanggan_id, status")
      .eq("id", validUuid.data)
      .maybeSingle<{ id: string; pelanggan_id: string; status: string }>();

    if (errorKasbon) throw errorKasbon;
    if (!kasbon) {
      return { tersimpan: false, alasan: "Kasbon tidak ditemukan." };
    }
    if (kasbon.pelanggan_id !== input.pelanggan_id) {
      return {
        tersimpan: false,
        alasan: "Kasbon tersebut bukan milik pelanggan yang dipilih.",
      };
    }
    if (kasbon.status !== "belum_lunas") {
      return {
        tersimpan: false,
        alasan: "Kasbon tersebut sudah lunas atau diikhlaskan.",
      };
    }

    kasbonIdAkhir = kasbon.id;
  } else {
    kasbonIdAkhir = await cariKasbonDefaultPelanggan(
      supabase,
      input.pelanggan_id,
    );

    if (!kasbonIdAkhir && JENIS_PESAN.has(input.jenis)) {
      return {
        tersimpan: false,
        alasan:
          "Pelanggan ini tidak memiliki kasbon belum lunas untuk dibuatkan draf pesan.",
      };
    }
  }

  return simpanAtauAmbilDrafMenunggu(supabase, {
    warungId: konteks.warungId,
    tugasId: konteks.tugasId,
    pelangganId: input.pelanggan_id,
    kasbonId: kasbonIdAkhir,
    jenis: input.jenis,
    isi: isiBersih,
    level: parsedLevel.data,
    onDrafDibuat: konteks.onDrafDibuat,
    antreanDraf: konteks.antreanDraf,
  });
}

/** Tool AI SDK: menyimpan draf aksi berstatus menunggu ke Kotak Persetujuan. */
export function buatToolSimpanDraf(
  supabase: SupabaseClient,
  konteks: KonteksSimpanDraf,
) {
  return tool({
    description: DESKRIPSI_SIMPAN_DRAF,
    inputSchema: skemaInputSimpanDraf,
    execute: (input) => eksekusiSimpanDraf(supabase, konteks, input),
  });
}
