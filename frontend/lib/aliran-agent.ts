"use client";

import { useSyncExternalStore } from "react";

import { jalankanAgent } from "@/lib/agent";
import { GalatApi, pesanGalat } from "@/lib/api";
import {
  kerjaBaru,
  terapkanEvent,
  type KerjaAgent,
} from "@/lib/kerja-agent";

/**
 * Agent yang dijalankan dari tab ini, dan id tugas terakhirnya. Disimpan di
 * luar komponen, supaya pindah layar tidak memutus alirannya dan kembali ke
 * layar Agent tidak menjalankan agent kedua.
 */
export type Aliran = {
  kerja: KerjaAgent;
  /** False setelah stream berakhir. Kerjanya bisa masih `berjalan` kalau putus. */
  mengalir: boolean;
};

const KUNCI = "juru-tagih:tugas-terakhir";

let aliran: Aliran | null = null;
let kendali: AbortController | null = null;
const pendengar = new Set<() => void>();

function kabari() {
  pendengar.forEach((satu) => satu());
}

function dengarkan(satu: () => void) {
  pendengar.add(satu);
  return () => {
    pendengar.delete(satu);
  };
}

function aturAliran(baru: Aliran | null) {
  aliran = baru;
  kabari();
}

// Browser bisa menolak penyimpanan. Tanpa itu, jejaknya saja yang hilang.
function bacaTugas() {
  try {
    return sessionStorage.getItem(KUNCI);
  } catch {
    return null;
  }
}

export function ingatTugas(id: string) {
  if (bacaTugas() === id) return;
  try {
    sessionStorage.setItem(KUNCI, id);
  } catch {
    return;
  }
  kabari();
}

/** Setelah reset, keluar, tugasnya tidak ada, atau pemilik memulai yang baru. */
export function lupakanTugas() {
  const lama = kendali;
  kendali = null;
  aliran = null;
  try {
    sessionStorage.removeItem(KUNCI);
  } catch {
    // Tidak ada yang tersimpan.
  }
  lama?.abort();
  kabari();
}

export function hentikanAliran() {
  kendali?.abort();
}

/** Melepas hasil stream yang sudah berakhir. Selanjutnya dibaca dari server. */
export function lepasAliran() {
  if (aliran && !aliran.mengalir) aturAliran(null);
}

export function useAliran() {
  return useSyncExternalStore(
    dengarkan,
    () => aliran,
    () => null,
  );
}

export function useTugasTerakhir() {
  return useSyncExternalStore(dengarkan, bacaTugas, () => null);
}

/** Menjalankan satu agent. Ditolak selama yang sebelumnya masih mengalir. */
export async function mulaiAliran(
  instruksi: string,
): Promise<"berakhir" | "belum_masuk" | "ditolak"> {
  if (kendali) return "ditolak";
  const milikku = new AbortController();
  kendali = milikku;

  let kerja = kerjaBaru(instruksi);
  let tuntas = true;
  aturAliran({ kerja, mengalir: true });
  try {
    tuntas = await jalankanAgent(
      instruksi,
      (event) => {
        // Sudah dilupakan, misalnya karena data demo direset.
        if (kendali !== milikku) return;
        kerja = terapkanEvent(kerja, event);
        aturAliran({ kerja, mengalir: true });
        if (event.event === "tugas_dibuat") ingatTugas(event.data.tugas_id);
      },
      milikku.signal,
    );
  } catch (error) {
    const galat =
      error instanceof GalatApi
        ? { kode: error.kode, pesan: error.pesan }
        : { kode: "gagal_server" as const, pesan: pesanGalat(error) };
    if (galat.kode === "belum_masuk") {
      if (kendali === milikku) lupakanTugas();
      return "belum_masuk";
    }
    kerja = { ...kerja, status: "gagal", galat };
  }
  if (kendali !== milikku) return "berakhir";
  kendali = null;

  if (!tuntas && !kerja.tugasId) {
    kerja = {
      ...kerja,
      status: "gagal",
      galat: {
        kode: "ai_gagal",
        pesan: "Sambungan terputus sebelum agent mulai bekerja.",
      },
    };
  }
  // Kalau tidak ada yang melihat, hasilnya dibaca dari server saat dibuka lagi.
  aturAliran(pendengar.size > 0 ? { kerja, mengalir: false } : null);
  return "berakhir";
}
