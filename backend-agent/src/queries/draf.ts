import "server-only";
import {
  skemaDrafDenganInfo,
  type DrafDenganInfo,
  type StatusDraf,
} from "@juru-tagih/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

type BarisDraf = {
  id: string;
  warung_id: string;
  tugas_id: string;
  pelanggan_id: string;
  kasbon_id: string | null;
  jenis: string;
  isi: string;
  level: number;
  status: string;
  dibuat_pada: string;
  pelanggan: {
    nama: string;
    status: string;
    batas_kasbon: number;
  };
};

type BarisKasbonRingkas = {
  id: string;
  pelanggan_id: string;
  barang: string;
  nominal: number;
  sisa: number;
  janji_bayar: string;
  status: string;
  hari_telat: number;
};

type KasbonRingkasTanpaPelanggan = Omit<BarisKasbonRingkas, "pelanggan_id">;

const KOLOM_DRAF = `id, warung_id, tugas_id, pelanggan_id, kasbon_id, jenis, isi, level, status, dibuat_pada,
  pelanggan!draf_aksi_pelanggan_id_warung_id_fkey (nama, status, batas_kasbon)`;

const KOLOM_KASBON_RINGKAS =
  "id, pelanggan_id, barang, nominal, sisa, janji_bayar, status, hari_telat";

/** Melengkapi baris draf dengan info pelanggan dan kasbon tanpa field rahasia. */
async function lengkapiDaftarDraf(
  supabase: SupabaseClient,
  barisDraf: BarisDraf[],
): Promise<DrafDenganInfo[]> {
  if (barisDraf.length === 0) return [];

  const pelangganIds = [...new Set(barisDraf.map((d) => d.pelanggan_id))];

  const { data: barisKasbon, error: errorKasbon } = await supabase
    .from("rincian_kasbon")
    .select(KOLOM_KASBON_RINGKAS)
    .in("pelanggan_id", pelangganIds)
    .order("hari_telat", { ascending: false })
    .order("id", { ascending: true })
    .overrideTypes<BarisKasbonRingkas[], { merge: false }>();
  if (errorKasbon) throw errorKasbon;

  const kasbonBerdasarkanId = new Map<string, KasbonRingkasTanpaPelanggan>();
  const kasbonBelumLunasPerPelanggan = new Map<
    string,
    KasbonRingkasTanpaPelanggan[]
  >();

  for (const baris of barisKasbon ?? []) {
    const { pelanggan_id: pelangganId, ...ringkas } = baris;
    kasbonBerdasarkanId.set(ringkas.id, ringkas);

    if (ringkas.status === "belum_lunas") {
      const daftar = kasbonBelumLunasPerPelanggan.get(pelangganId);
      if (daftar) {
        daftar.push(ringkas);
      } else {
        kasbonBelumLunasPerPelanggan.set(pelangganId, [ringkas]);
      }
    }
  }

  return skemaDrafDenganInfo.array().parse(
    barisDraf.map(({ pelanggan, ...draf }) => ({
      ...draf,
      nama_pelanggan: pelanggan.nama,
      status_pelanggan: pelanggan.status,
      batas_kasbon: pelanggan.batas_kasbon,
      peringatan_jam: draf.jenis === "pengingat_jam_tutup",
      kasbon: draf.kasbon_id
        ? (kasbonBerdasarkanId.get(draf.kasbon_id) ?? null)
        : null,
      kasbon_belum_lunas:
        kasbonBelumLunasPerPelanggan.get(draf.pelanggan_id) ?? [],
    })),
  );
}

/** Mengambil daftar draf untuk kotak persetujuan, terbaru di atas. */
export async function ambilDaftarDraf(
  supabase: SupabaseClient,
  statusFilter: StatusDraf | "semua" = "menunggu",
): Promise<DrafDenganInfo[]> {
  let query = supabase
    .from("draf_aksi")
    .select(KOLOM_DRAF)
    .order("dibuat_pada", { ascending: false })
    .order("id", { ascending: true });

  if (statusFilter !== "semua") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query.overrideTypes<
    BarisDraf[],
    { merge: false }
  >();
  if (error) throw error;

  return lengkapiDaftarDraf(supabase, data ?? []);
}

/** Mengambil seluruh draf yang dibuat dalam satu tugas agent. */
export async function ambilDrafTugas(
  supabase: SupabaseClient,
  tugasId: string,
): Promise<DrafDenganInfo[]> {
  const { data, error } = await supabase
    .from("draf_aksi")
    .select(KOLOM_DRAF)
    .eq("tugas_id", tugasId)
    .order("dibuat_pada", { ascending: false })
    .order("id", { ascending: true })
    .overrideTypes<BarisDraf[], { merge: false }>();
  if (error) throw error;

  return lengkapiDaftarDraf(supabase, data ?? []);
}

/** Mengambil detail draf berdasarkan daftar ID (mis. draf yang dipakai ulang lintas tugas). */
export async function ambilDrafBerdasarkanId(
  supabase: SupabaseClient,
  drafIds: string[],
): Promise<DrafDenganInfo[]> {
  const unik = [...new Set(drafIds)];
  if (unik.length === 0) return [];

  const { data, error } = await supabase
    .from("draf_aksi")
    .select(KOLOM_DRAF)
    .in("id", unik)
    .order("dibuat_pada", { ascending: false })
    .order("id", { ascending: true })
    .overrideTypes<BarisDraf[], { merge: false }>();
  if (error) throw error;

  return lengkapiDaftarDraf(supabase, data ?? []);
}
