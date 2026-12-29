import "server-only";
import {
  skemaDetailTugasAgent,
  skemaTugasAgent,
  type DetailTugasAgent,
  type StatusTugas,
  type TugasAgent,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { bersihkanDataRahasia } from "../tools/sanitasi";
import { ambilDrafBerdasarkanId, ambilDrafTugas } from "./draf";

const skemaUuid = z.uuid();

function kumpulkanIdDrafDariLangkah(langkah: Array<{ hasil: unknown }>): string[] {
  const ids: string[] = [];
  for (const item of langkah) {
    if (typeof item.hasil !== "object" || item.hasil === null) continue;
    const draf = (item.hasil as Record<string, unknown>).draf;
    if (typeof draf !== "object" || draf === null) continue;
    const parsed = skemaUuid.safeParse((draf as Record<string, unknown>).id);
    if (parsed.success) ids.push(parsed.data);
  }
  return ids;
}

const KOLOM_TUGAS = "id, warung_id, instruksi, status, ringkasan, dibuat_pada";
const KOLOM_LANGKAH =
  "id, tugas_id, urutan, nama_tool, input, hasil, dibuat_pada";

type BarisTugas = {
  id: string;
  warung_id: string;
  instruksi: string;
  status: string;
  ringkasan: string | null;
  dibuat_pada: string;
};

type BarisLangkah = {
  id: string;
  tugas_id: string;
  urutan: number;
  nama_tool: string;
  input: unknown;
  hasil: unknown;
  dibuat_pada: string;
};

/** Membuat baris baru tugas_agent dengan status berjalan. */
export async function buatTugasAgent(
  supabase: SupabaseClient,
  warungId: string,
  instruksi: string,
): Promise<TugasAgent> {
  const { data, error } = await supabase
    .from("tugas_agent")
    .insert({
      warung_id: warungId,
      instruksi,
      status: "berjalan",
      ringkasan: null,
    })
    .select(KOLOM_TUGAS)
    .single();
  if (error) throw error;
  return skemaTugasAgent.parse(data);
}

/** Memperbarui status dan ringkasan satu tugas_agent. */
export async function perbaruiTugasAgent(
  supabase: SupabaseClient,
  tugasId: string,
  pembaruan: { status: StatusTugas; ringkasan: string | null },
): Promise<void> {
  const { error } = await supabase
    .from("tugas_agent")
    .update({
      status: pembaruan.status,
      ringkasan: pembaruan.ringkasan,
    })
    .eq("id", tugasId);
  if (error) throw error;
}

/** Mengambil daftar tugas agent terbaru milik warung yang sedang login. */
export async function ambilDaftarTugas(
  supabase: SupabaseClient,
  batas = 20,
): Promise<TugasAgent[]> {
  const { data, error } = await supabase
    .from("tugas_agent")
    .select(KOLOM_TUGAS)
    .order("dibuat_pada", { ascending: false })
    .order("id", { ascending: true })
    .limit(batas);
  if (error) throw error;
  return skemaTugasAgent.array().parse(data);
}

/**
 * Mengambil detail satu tugas agent beserta seluruh langkah dan draf terkait.
 * Mengembalikan null kalau tidak ditemukan atau milik warung lain.
 */
export async function ambilDetailTugas(
  supabase: SupabaseClient,
  tugasId: string,
): Promise<DetailTugasAgent | null> {
  const { data: tugas, error: errorTugas } = await supabase
    .from("tugas_agent")
    .select(KOLOM_TUGAS)
    .eq("id", tugasId)
    .maybeSingle<BarisTugas>();
  if (errorTugas) throw errorTugas;
  if (!tugas) return null;

  const [hasilLangkah, draf] = await Promise.all([
    supabase
      .from("langkah_agent")
      .select(KOLOM_LANGKAH)
      .eq("tugas_id", tugasId)
      .order("urutan", { ascending: true })
      .overrideTypes<BarisLangkah[], { merge: false }>(),
    ambilDrafTugas(supabase, tugasId),
  ]);
  if (hasilLangkah.error) throw hasilLangkah.error;

  const langkah = (hasilLangkah.data ?? []).map((item) => ({
    id: item.id,
    tugas_id: item.tugas_id,
    urutan: item.urutan,
    nama_tool: item.nama_tool,
    input:
      item.input === null || item.input === undefined
        ? null
        : bersihkanDataRahasia(item.input),
    hasil:
      item.hasil === null || item.hasil === undefined
        ? null
        : bersihkanDataRahasia(item.hasil),
    dibuat_pada: item.dibuat_pada,
  }));

  const drafIdSudahAda = new Set(draf.map((item) => item.id));
  const idDrafTambahan = kumpulkanIdDrafDariLangkah(langkah).filter(
    (id) => !drafIdSudahAda.has(id),
  );
  const drafTambahan =
    idDrafTambahan.length > 0
      ? await ambilDrafBerdasarkanId(supabase, idDrafTambahan)
      : [];
  const semuaDraf =
    drafTambahan.length > 0
      ? [...draf, ...drafTambahan].sort(
          (a, b) =>
            b.dibuat_pada.localeCompare(a.dibuat_pada) ||
            a.id.localeCompare(b.id),
        )
      : draf;

  return skemaDetailTugasAgent.parse({
    ...tugas,
    langkah,
    draf: semuaDraf,
  });
}
