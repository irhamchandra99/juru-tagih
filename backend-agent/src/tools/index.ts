import "server-only";
import { catatError } from "@juru-tagih/backend-data/api/respons";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import {
  DESKRIPSI_AMBIL_RIWAYAT,
  eksekusiAmbilRiwayat,
  skemaInputAmbilRiwayat,
} from "./ambil-riwayat";
import {
  DESKRIPSI_CARI_KASBON_TELAT,
  eksekusiCariKasbonTelat,
  skemaInputCariKasbonTelat,
} from "./cari-kasbon-telat";
import {
  DESKRIPSI_HITUNG_CICILAN,
  eksekusiHitungCicilan,
  skemaInputHitungCicilan,
} from "./hitung-cicilan";
import {
  DESKRIPSI_KIRIM_PESAN,
  eksekusiKirimPesan,
  skemaInputKirimPesan,
} from "./kirim-pesan";
import { bersihkanDataRahasia } from "./sanitasi";
import {
  DESKRIPSI_SIMPAN_DRAF,
  eksekusiSimpanDraf,
  skemaInputSimpanDraf,
  type KonteksSimpanDraf,
} from "./simpan-draf";
import {
  DESKRIPSI_UBAH_STATUS_PELANGGAN,
  eksekusiUbahStatusPelanggan,
  skemaInputUbahStatusPelanggan,
} from "./ubah-status-pelanggan";

export type KonteksTool = {
  tugasId: string;
  warungId: string;
  onToolMulai?: (info: {
    urutan: number;
    nama_tool: string;
    input: unknown;
  }) => void;
  onToolSelesai?: (info: {
    urutan: number;
    nama_tool: string;
    hasil: unknown;
  }) => void;
  onDrafDibuat?: (drafId: string) => void;
};

/**
 * Membangun seluruh 6 tool agent dengan pembungkus pencatatan langkah atomik ke
 * `langkah_agent`, sanitasi field rahasia (`token_tagihan`, `nomor_wa`), serta
 * penghitung langkah dan draf baru untuk satu eksekusi tugas agent.
 */
export function buatSemuaTool(supabase: SupabaseClient, konteks: KonteksTool) {
  let penghitungUrutan = 0;
  const drafDibuatIds = new Set<string>();
  const antreanDraf = new Map<string, Promise<unknown>>();

  const konteksDraf: KonteksSimpanDraf = {
    tugasId: konteks.tugasId,
    warungId: konteks.warungId,
    antreanDraf,
    onDrafDibuat: (drafId) => {
      if (!drafDibuatIds.has(drafId)) {
        drafDibuatIds.add(drafId);
        try {
          konteks.onDrafDibuat?.(drafId);
        } catch {
          // Callback pengamat tidak boleh menggagalkan pembuatan draf.
        }
      }
    },
  };

  async function jalankanDenganLog<TInput, THasil>(
    namaTool: string,
    input: TInput,
    eksekutor: (input: TInput) => Promise<THasil> | THasil,
  ): Promise<THasil | { error: string }> {
    // Naikkan urutan secara sinkron sebelum await pertama agar pemanggilan tool
    // paralel tidak pernah bertabrakan di constraint unique (tugas_id, urutan).
    const urutan = ++penghitungUrutan;
    const inputAman = bersihkanDataRahasia(input);

    let langkahId: string | null = null;
    try {
      const { data, error } = await supabase
        .from("langkah_agent")
        .insert({
          tugas_id: konteks.tugasId,
          urutan,
          nama_tool: namaTool,
          input: inputAman ?? null,
          hasil: null,
        })
        .select("id")
        .single<{ id: string }>();

      if (error) {
        catatError(`langkah_agent insert (${namaTool})`, error);
      } else {
        langkahId = data.id;
      }
    } catch (error) {
      catatError(`langkah_agent insert (${namaTool})`, error);
    }

    try {
      konteks.onToolMulai?.({
        urutan,
        nama_tool: namaTool,
        input: inputAman ?? null,
      });
    } catch {
      // Stream SSE bisa sudah ditutup klien; tetap lanjutkan eksekusi dan log DB.
    }

    let hasilMentah: THasil | { error: string };
    try {
      hasilMentah = await eksekutor(input);
    } catch (error) {
      catatError(`tool ${namaTool}`, error);
      hasilMentah = { error: "Eksekusi tool gagal." };
    }

    const hasilAman = bersihkanDataRahasia(hasilMentah) as
      | THasil
      | { error: string };

    if (langkahId) {
      try {
        const { error } = await supabase
          .from("langkah_agent")
          .update({ hasil: hasilAman })
          .eq("id", langkahId);

        if (error) {
          catatError(`langkah_agent update (${namaTool})`, error);
        }
      } catch (error) {
        catatError(`langkah_agent update (${namaTool})`, error);
      }
    }

    try {
      konteks.onToolSelesai?.({
        urutan,
        nama_tool: namaTool,
        hasil: hasilAman,
      });
    } catch {
      // Stream SSE bisa sudah ditutup klien.
    }

    return hasilAman;
  }

  const tools = {
    cariKasbonTelat: tool({
      description: DESKRIPSI_CARI_KASBON_TELAT,
      inputSchema: skemaInputCariKasbonTelat,
      execute: (input) =>
        jalankanDenganLog("cariKasbonTelat", input, () =>
          eksekusiCariKasbonTelat(supabase),
        ),
    }),
    ambilRiwayat: tool({
      description: DESKRIPSI_AMBIL_RIWAYAT,
      inputSchema: skemaInputAmbilRiwayat,
      execute: (input) =>
        jalankanDenganLog("ambilRiwayat", input, (arg) =>
          eksekusiAmbilRiwayat(supabase, arg),
        ),
    }),
    hitungCicilan: tool({
      description: DESKRIPSI_HITUNG_CICILAN,
      inputSchema: skemaInputHitungCicilan,
      execute: (input) =>
        jalankanDenganLog("hitungCicilan", input, (arg) =>
          eksekusiHitungCicilan(supabase, arg),
        ),
    }),
    simpanDraf: tool({
      description: DESKRIPSI_SIMPAN_DRAF,
      inputSchema: skemaInputSimpanDraf,
      execute: (input) =>
        jalankanDenganLog("simpanDraf", input, (arg) =>
          eksekusiSimpanDraf(supabase, konteksDraf, arg),
        ),
    }),
    kirimPesan: tool({
      description: DESKRIPSI_KIRIM_PESAN,
      inputSchema: skemaInputKirimPesan,
      execute: (input) =>
        jalankanDenganLog("kirimPesan", input, (arg) =>
          eksekusiKirimPesan(supabase, konteksDraf, arg),
        ),
    }),
    ubahStatusPelanggan: tool({
      description: DESKRIPSI_UBAH_STATUS_PELANGGAN,
      inputSchema: skemaInputUbahStatusPelanggan,
      execute: (input) =>
        jalankanDenganLog("ubahStatusPelanggan", input, (arg) =>
          eksekusiUbahStatusPelanggan(arg),
        ),
    }),
  };

  return {
    tools,
    ambilJumlahLangkah: () => penghitungUrutan,
    ambilJumlahDraf: () => drafDibuatIds.size,
  };
}
