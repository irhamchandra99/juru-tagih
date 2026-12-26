import "server-only";
import { catatError } from "@juru-tagih/backend-data/api/respons";
import { kirimPesanDraf } from "@juru-tagih/backend-data/queries/pesan";
import {
  skemaDrafAksi,
  skemaHasilKeputusanDraf,
  type DrafAksi,
  type HasilKeputusanDraf,
  type InputKeputusanDraf,
  type KodeError,
  type StatusDraf,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cekBukanJson, cekEtikaPesan } from "../agent/etika";

export type HasilProsesDraf =
  | { ok: true; data: HasilKeputusanDraf }
  | { ok: false; status: number; kode: KodeError; pesan: string };

type HasilGagal = Extract<HasilProsesDraf, { ok: false }>;

const KOLOM_DRAF =
  "id, warung_id, tugas_id, pelanggan_id, kasbon_id, jenis, isi, level, status, dibuat_pada";

function gagal(status: number, kode: KodeError, pesan: string): HasilGagal {
  return { ok: false, status, kode, pesan };
}

function formatRupiah(nominal: number): string {
  return `Rp${nominal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function buatPesanBayarSebagian(
  namaPelanggan: string,
  barang: string,
  sisa: number,
): string {
  return `Halo ${namaPelanggan}, kami dari warung ingin mengingatkan kasbon ${barang} dengan sisa ${formatRupiah(sisa)}. Jika belum bisa lunas sekaligus, boleh dibayar sebagian dulu sesuai kemampuan lewat tautan tagihan di bawah ini ya. Terima kasih banyak.`;
}

function penolakanStatusDraf(status: StatusDraf): HasilGagal {
  if (status === "ditolak") {
    return gagal(409, "draf_ditolak", "Draf ini sudah ditolak.");
  }
  if (status === "dijalankan") {
    return gagal(409, "draf_sudah_dikirim", "Draf ini sudah pernah dijalankan.");
  }
  return gagal(
    409,
    "draf_sudah_dikirim",
    "Draf ini sedang atau sudah diproses.",
  );
}

async function ambilDraf(
  supabase: SupabaseClient,
  drafId: string,
): Promise<DrafAksi | null> {
  const { data, error } = await supabase
    .from("draf_aksi")
    .select(KOLOM_DRAF)
    .eq("id", drafId)
    .maybeSingle();

  if (error) throw error;
  return data ? skemaDrafAksi.parse(data) : null;
}

async function penolakanStatusTerkini(
  supabase: SupabaseClient,
  drafId: string,
): Promise<HasilGagal> {
  const terbaru = await ambilDraf(supabase, drafId);
  if (!terbaru) {
    return gagal(404, "tidak_ditemukan", "Draf tidak ditemukan.");
  }
  if (terbaru.status !== "menunggu") {
    return penolakanStatusDraf(terbaru.status);
  }
  return gagal(
    409,
    "draf_sudah_dikirim",
    "Draf ini sedang atau sudah diproses.",
  );
}

async function klaimDrafMenunggu(
  supabase: SupabaseClient,
  drafId: string,
  isiBaru?: string,
): Promise<{ ok: true; draf: DrafAksi } | HasilGagal> {
  const pembaruan =
    isiBaru !== undefined
      ? { status: "disetujui" as const, isi: isiBaru }
      : { status: "disetujui" as const };

  const { data, error } = await supabase
    .from("draf_aksi")
    .update(pembaruan)
    .eq("id", drafId)
    .eq("status", "menunggu")
    .select(KOLOM_DRAF)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    return penolakanStatusTerkini(supabase, drafId);
  }

  return { ok: true, draf: skemaDrafAksi.parse(data) };
}

async function kembalikanDrafMenunggu(
  supabase: SupabaseClient,
  drafId: string,
  isiAsli?: string,
): Promise<void> {
  const pembaruan =
    isiAsli !== undefined
      ? { status: "menunggu" as const, isi: isiAsli }
      : { status: "menunggu" as const };

  const { error } = await supabase
    .from("draf_aksi")
    .update(pembaruan)
    .eq("id", drafId)
    .eq("status", "disetujui");

  if (error) {
    catatError("rollback draf_aksi ke menunggu", error);
  }
}

async function batalkanChildDraf(
  supabase: SupabaseClient,
  childDrafId: string,
): Promise<void> {
  const { error } = await supabase
    .from("draf_aksi")
    .update({ status: "ditolak" })
    .eq("id", childDrafId)
    .in("status", ["menunggu", "disetujui"]);

  if (error) {
    catatError("rollback child draf_aksi ke ditolak", error);
  }
}

async function selesaikanDraf(
  supabase: SupabaseClient,
  drafId: string,
): Promise<DrafAksi> {
  const { data, error } = await supabase
    .from("draf_aksi")
    .update({ status: "dijalankan" })
    .eq("id", drafId)
    .eq("status", "disetujui")
    .select(KOLOM_DRAF)
    .single();

  if (error) throw error;
  return skemaDrafAksi.parse(data);
}

function validasiIsiPesan(isi: string): HasilGagal | null {
  const hasilJson = cekBukanJson(isi);
  if (!hasilJson.lolos) {
    return gagal(400, "input_tidak_valid", hasilJson.alasan);
  }

  const hasilEtika = cekEtikaPesan(isi);
  if (!hasilEtika.lolos) {
    return gagal(400, "input_tidak_valid", hasilEtika.alasan);
  }

  return null;
}

async function prosesTolak(
  supabase: SupabaseClient,
  drafId: string,
): Promise<HasilProsesDraf> {
  const { data, error } = await supabase
    .from("draf_aksi")
    .update({ status: "ditolak" })
    .eq("id", drafId)
    .eq("status", "menunggu")
    .select(KOLOM_DRAF)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    return penolakanStatusTerkini(supabase, drafId);
  }

  return {
    ok: true,
    data: skemaHasilKeputusanDraf.parse({
      draf: skemaDrafAksi.parse(data),
      pesan: null,
      tindakan_dijalankan: null,
    }),
  };
}

async function prosesSetujuiDrafPesan(
  supabase: SupabaseClient,
  draf: DrafAksi,
  input: InputKeputusanDraf,
): Promise<HasilProsesDraf> {
  if (input.tindakan !== undefined) {
    return gagal(
      400,
      "input_tidak_valid",
      "Pilihan tindakan hanya berlaku untuk draf level 3.",
    );
  }

  const isiFinal = (input.isi ?? draf.isi).trim();
  const errorIsi = validasiIsiPesan(isiFinal);
  if (errorIsi) return errorIsi;

  if (!draf.kasbon_id) {
    return gagal(
      409,
      "draf_tanpa_kasbon",
      "Draf ini tidak menyangkut satu kasbon, jadi tidak bisa dikirim sebagai pesan.",
    );
  }

  const klaim = await klaimDrafMenunggu(supabase, draf.id, isiFinal);
  if (!klaim.ok) return klaim;

  try {
    const hasilKirim = await kirimPesanDraf(supabase, draf.id);
    if (!hasilKirim.terkirim) {
      if (hasilKirim.kode !== "draf_sudah_dikirim") {
        await kembalikanDrafMenunggu(supabase, draf.id, draf.isi);
      }
      return gagal(hasilKirim.status, hasilKirim.kode, hasilKirim.alasan);
    }

    const drafSelesai =
      (await ambilDraf(supabase, draf.id)) ??
      skemaDrafAksi.parse({ ...klaim.draf, status: "dijalankan" });

    return {
      ok: true,
      data: skemaHasilKeputusanDraf.parse({
        draf: drafSelesai,
        pesan: hasilKirim.pesan,
        tindakan_dijalankan: "kirim_pesan",
      }),
    };
  } catch (error) {
    await kembalikanDrafMenunggu(supabase, draf.id, draf.isi);
    throw error;
  }
}

async function prosesStopKasbon(
  supabase: SupabaseClient,
  draf: DrafAksi,
): Promise<HasilProsesDraf> {
  const klaim = await klaimDrafMenunggu(supabase, draf.id);
  if (!klaim.ok) return klaim;

  try {
    const { data: pelanggan, error } = await supabase
      .from("pelanggan")
      .update({ status: "dihentikan" })
      .eq("id", draf.pelanggan_id)
      .select("id")
      .maybeSingle<{ id: string }>();

    if (error) throw error;
    if (!pelanggan) {
      await kembalikanDrafMenunggu(supabase, draf.id);
      return gagal(404, "tidak_ditemukan", "Pelanggan tidak ditemukan.");
    }

    const drafSelesai = await selesaikanDraf(supabase, draf.id);
    return {
      ok: true,
      data: skemaHasilKeputusanDraf.parse({
        draf: drafSelesai,
        pesan: null,
        tindakan_dijalankan: "stop_kasbon",
      }),
    };
  } catch (error) {
    await kembalikanDrafMenunggu(supabase, draf.id);
    throw error;
  }
}

async function prosesTurunkanBatas(
  supabase: SupabaseClient,
  draf: DrafAksi,
  batasBaru: number | undefined,
): Promise<HasilProsesDraf> {
  if (batasBaru === undefined || !Number.isInteger(batasBaru) || batasBaru < 0) {
    return gagal(
      400,
      "input_tidak_valid",
      "Batas kasbon baru wajib diisi dengan angka bulat minimal 0.",
    );
  }

  const klaim = await klaimDrafMenunggu(supabase, draf.id);
  if (!klaim.ok) return klaim;

  try {
    const { data: pelanggan, error } = await supabase
      .from("pelanggan")
      .update({ batas_kasbon: batasBaru })
      .eq("id", draf.pelanggan_id)
      .select("id")
      .maybeSingle<{ id: string }>();

    if (error) throw error;
    if (!pelanggan) {
      await kembalikanDrafMenunggu(supabase, draf.id);
      return gagal(404, "tidak_ditemukan", "Pelanggan tidak ditemukan.");
    }

    const drafSelesai = await selesaikanDraf(supabase, draf.id);
    return {
      ok: true,
      data: skemaHasilKeputusanDraf.parse({
        draf: drafSelesai,
        pesan: null,
        tindakan_dijalankan: "turunkan_batas",
      }),
    };
  } catch (error) {
    await kembalikanDrafMenunggu(supabase, draf.id);
    throw error;
  }
}

async function prosesTagihLangsung(
  supabase: SupabaseClient,
  drafId: string,
): Promise<HasilProsesDraf> {
  const { data, error } = await supabase
    .from("draf_aksi")
    .update({ status: "dijalankan" })
    .eq("id", drafId)
    .eq("status", "menunggu")
    .select(KOLOM_DRAF)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    return penolakanStatusTerkini(supabase, drafId);
  }

  return {
    ok: true,
    data: skemaHasilKeputusanDraf.parse({
      draf: skemaDrafAksi.parse(data),
      pesan: null,
      tindakan_dijalankan: "tagih_langsung",
    }),
  };
}

async function prosesIkhlaskan(
  supabase: SupabaseClient,
  draf: DrafAksi,
  kasbonIdInput: string | undefined,
): Promise<HasilProsesDraf> {
  const targetKasbonId = kasbonIdInput ?? draf.kasbon_id;
  if (!targetKasbonId) {
    return gagal(
      409,
      "draf_tanpa_kasbon",
      "Draf ini tidak menyangkut satu kasbon. Pilih kasbon yang akan diikhlaskan.",
    );
  }

  const { data: kasbon, error: errorCek } = await supabase
    .from("kasbon")
    .select("id, pelanggan_id, status")
    .eq("id", targetKasbonId)
    .eq("pelanggan_id", draf.pelanggan_id)
    .maybeSingle<{ id: string; pelanggan_id: string; status: string }>();

  if (errorCek) throw errorCek;
  if (!kasbon) {
    return gagal(
      404,
      "tidak_ditemukan",
      "Kasbon tidak ditemukan untuk pelanggan ini.",
    );
  }
  if (kasbon.status !== "belum_lunas") {
    return gagal(
      409,
      "kasbon_selesai",
      "Kasbon ini sudah lunas atau diikhlaskan.",
    );
  }

  const klaim = await klaimDrafMenunggu(supabase, draf.id);
  if (!klaim.ok) return klaim;

  try {
    // Hanya ubah kolom `status`; `sisa` dibiarkan utuh dan `selesai_pada` diisi trigger DB.
    const { data: kasbonDiubah, error: errorUbah } = await supabase
      .from("kasbon")
      .update({ status: "diikhlaskan" })
      .eq("id", targetKasbonId)
      .eq("pelanggan_id", draf.pelanggan_id)
      .eq("status", "belum_lunas")
      .select("id")
      .maybeSingle<{ id: string }>();

    if (errorUbah) throw errorUbah;
    if (!kasbonDiubah) {
      await kembalikanDrafMenunggu(supabase, draf.id);
      return gagal(
        409,
        "kasbon_selesai",
        "Kasbon ini sudah lunas atau diikhlaskan.",
      );
    }

    const drafSelesai = await selesaikanDraf(supabase, draf.id);
    return {
      ok: true,
      data: skemaHasilKeputusanDraf.parse({
        draf: drafSelesai,
        pesan: null,
        tindakan_dijalankan: "ikhlaskan",
      }),
    };
  } catch (error) {
    await kembalikanDrafMenunggu(supabase, draf.id);
    throw error;
  }
}

async function prosesMintaBayarSebagian(
  supabase: SupabaseClient,
  draf: DrafAksi,
  input: InputKeputusanDraf,
): Promise<HasilProsesDraf> {
  const targetKasbonId = input.kasbon_id ?? draf.kasbon_id;
  if (!targetKasbonId) {
    return gagal(
      409,
      "draf_tanpa_kasbon",
      "Draf ini tidak menyangkut satu kasbon. Pilih kasbon yang akan ditagih sebagian.",
    );
  }

  const { data: kasbon, error: errorKasbon } = await supabase
    .from("rincian_kasbon")
    .select("id, barang, sisa, status, nama_pelanggan")
    .eq("id", targetKasbonId)
    .eq("pelanggan_id", draf.pelanggan_id)
    .maybeSingle<{
      id: string;
      barang: string;
      sisa: number;
      status: string;
      nama_pelanggan: string;
    }>();

  if (errorKasbon) throw errorKasbon;
  if (!kasbon) {
    return gagal(
      404,
      "tidak_ditemukan",
      "Kasbon tidak ditemukan untuk pelanggan ini.",
    );
  }
  if (kasbon.status !== "belum_lunas") {
    return gagal(
      409,
      "kasbon_selesai",
      "Kasbon ini sudah lunas atau diikhlaskan.",
    );
  }

  // Jangan pernah kirim `draf.isi` mentah (berisi analisis internal 5 opsi pemilik)
  // jika pemilik tidak menuliskan pesan khusus.
  const isiFinal =
    input.isi !== undefined
      ? input.isi.trim()
      : buatPesanBayarSebagian(kasbon.nama_pelanggan, kasbon.barang, kasbon.sisa);

  const errorIsi = validasiIsiPesan(isiFinal);
  if (errorIsi) return errorIsi;

  if (targetKasbonId === draf.kasbon_id) {
    const klaim = await klaimDrafMenunggu(supabase, draf.id, isiFinal);
    if (!klaim.ok) return klaim;

    try {
      const hasilKirim = await kirimPesanDraf(supabase, draf.id);
      if (!hasilKirim.terkirim) {
        if (hasilKirim.kode !== "draf_sudah_dikirim") {
          await kembalikanDrafMenunggu(supabase, draf.id, draf.isi);
        }
        return gagal(hasilKirim.status, hasilKirim.kode, hasilKirim.alasan);
      }

      const drafSelesai =
        (await ambilDraf(supabase, draf.id)) ??
        skemaDrafAksi.parse({ ...klaim.draf, status: "dijalankan" });

      return {
        ok: true,
        data: skemaHasilKeputusanDraf.parse({
          draf: drafSelesai,
          pesan: hasilKirim.pesan,
          tindakan_dijalankan: "minta_bayar_sebagian",
        }),
      };
    } catch (error) {
      await kembalikanDrafMenunggu(supabase, draf.id, draf.isi);
      throw error;
    }
  }

  // Pemilik memilih kasbon belum lunas lain (atau `draf.kasbon_id` semula null):
  // karena `authenticated` tidak punya hak UPDATE (kasbon_id), kirim pesan lewat
  // child `draf_aksi` baru agar `kirim_pesan_draf` mengaitkan tautan tagihan ke kasbon terpilih.
  const klaim = await klaimDrafMenunggu(supabase, draf.id);
  if (!klaim.ok) return klaim;

  let childDrafId: string | null = null;
  let sudahTerkirim = false;
  try {
    const { data: childBaru, error: errorChild } = await supabase
      .from("draf_aksi")
      .insert({
        warung_id: draf.warung_id,
        tugas_id: draf.tugas_id,
        pelanggan_id: draf.pelanggan_id,
        kasbon_id: targetKasbonId,
        jenis: "pesan_penagihan",
        isi: isiFinal,
        level: draf.level,
        status: "menunggu",
      })
      .select("id")
      .single<{ id: string }>();

    if (errorChild) throw errorChild;
    childDrafId = childBaru.id;

    const { error: errorSetujuiChild } = await supabase
      .from("draf_aksi")
      .update({ status: "disetujui" })
      .eq("id", childDrafId)
      .eq("status", "menunggu");

    if (errorSetujuiChild) throw errorSetujuiChild;

    const hasilKirim = await kirimPesanDraf(supabase, childDrafId);
    if (!hasilKirim.terkirim) {
      await batalkanChildDraf(supabase, childDrafId);
      await kembalikanDrafMenunggu(supabase, draf.id);
      return gagal(hasilKirim.status, hasilKirim.kode, hasilKirim.alasan);
    }

    sudahTerkirim = true;
    const drafSelesai = await selesaikanDraf(supabase, draf.id);
    return {
      ok: true,
      data: skemaHasilKeputusanDraf.parse({
        draf: drafSelesai,
        pesan: hasilKirim.pesan,
        tindakan_dijalankan: "minta_bayar_sebagian",
      }),
    };
  } catch (error) {
    if (!sudahTerkirim) {
      if (childDrafId) {
        await batalkanChildDraf(supabase, childDrafId);
      }
      await kembalikanDrafMenunggu(supabase, draf.id);
    }
    throw error;
  }
}

async function prosesSetujuiTindakanBerisiko(
  supabase: SupabaseClient,
  draf: DrafAksi,
  input: InputKeputusanDraf,
): Promise<HasilProsesDraf> {
  if (!input.tindakan) {
    return gagal(
      400,
      "input_tidak_valid",
      "Pilih salah satu tindakan untuk draf level 3.",
    );
  }

  switch (input.tindakan) {
    case "stop_kasbon":
      return prosesStopKasbon(supabase, draf);
    case "turunkan_batas":
      return prosesTurunkanBatas(supabase, draf, input.batas_baru);
    case "tagih_langsung":
      return prosesTagihLangsung(supabase, draf.id);
    case "ikhlaskan":
      return prosesIkhlaskan(supabase, draf, input.kasbon_id);
    case "minta_bayar_sebagian":
      return prosesMintaBayarSebagian(supabase, draf, input);
  }
}

/**
 * Memproses keputusan pemilik warung (`setujui` atau `tolak`) terhadap satu
 * draf di Kotak Persetujuan secara atomik menggunakan client sesi (RLS aktif).
 */
export async function prosesKeputusanDraf(
  supabase: SupabaseClient,
  drafId: string,
  input: InputKeputusanDraf,
): Promise<HasilProsesDraf> {
  const draf = await ambilDraf(supabase, drafId);
  if (!draf) {
    return gagal(404, "tidak_ditemukan", "Draf tidak ditemukan.");
  }

  if (draf.status !== "menunggu") {
    return penolakanStatusDraf(draf.status);
  }

  if (input.keputusan === "tolak") {
    return prosesTolak(supabase, draf.id);
  }

  if (draf.jenis === "tindakan_berisiko") {
    return prosesSetujuiTindakanBerisiko(supabase, draf, input);
  }

  return prosesSetujuiDrafPesan(supabase, draf, input);
}
