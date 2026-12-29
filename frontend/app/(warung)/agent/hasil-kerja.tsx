"use client";

import { TautanTombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import {
  rapikanTeksAi,
  susunHasilOrang,
  tanpaYangTelat,
  type HasilOrang,
  type KerjaAgent,
} from "@/lib/kerja-agent";
import { cn } from "@/lib/utils";

/** Hasil per orang. Kalau tidak ada, jawaban agent yang ditampilkan. */
export function HasilKerja({ kerja }: { kerja: KerjaAgent }) {
  const hasil = susunHasilOrang(kerja);

  if (hasil.length === 0) {
    if (kerja.status !== "selesai") return null;
    return (
      <div className="mx-4 mt-6 rounded-[20px] bg-kertas px-4 py-4">
        <p className="text-base wrap-anywhere whitespace-pre-line">
          {tanpaYangTelat(kerja)
            ? "Tidak ada kasbon yang telat, jadi tidak ada yang perlu ditagih."
            : rapikanTeksAi(kerja.ringkasan ?? "Agent tidak menyiapkan apa pun.")}
        </p>
      </div>
    );
  }

  return (
    <ul
      aria-label="Hasil kerja agent"
      className="mx-4 mt-6 divide-y divide-garis rounded-[20px] bg-kertas px-4 py-1.5"
    >
      {hasil.map((h) => (
        <Baris key={h.kunci} hasil={h} />
      ))}
    </ul>
  );
}

function jelaskan(h: HasilOrang): [teks: string, warna: string, tombol?: string] {
  if (h.jenis === "terkirim") {
    return ["Pengingat terkirim (simulasi)", "text-hijau"];
  }
  if (h.status === "ditolak") return ["Sudah kamu tolak", "text-tinta-redup"];
  if (h.status !== "menunggu") return ["Sudah kamu setujui", "text-hijau"];
  if (h.jenisDraf === "tindakan_berisiko") {
    return ["Mau diapakan?", "text-merah", "Pilih"];
  }
  if (h.jenisDraf === "pengingat_jam_tutup") {
    return ["Menunggu izin, di luar jam kirim", "text-amber", "Cek"];
  }
  return ["Surat siap dicek", "text-amber", "Cek"];
}

function Baris({ hasil: h }: { hasil: HasilOrang }) {
  const [teks, warna, tombol] = jelaskan(h);
  return (
    <li className="flex min-h-[66px] items-center gap-3 py-2">
      <Wajah nama={h.nama} ukuran={46} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{h.nama}</p>
        <p className={cn("text-sm", warna)}>{teks}</p>
      </div>
      {h.jenis === "draf" && tombol ? (
        <TautanTombol
          href={`/izin/${h.drafId}`}
          ukuran="sedang"
          aria-label={`${tombol}, ${h.nama}`}
        >
          {tombol}
        </TautanTombol>
      ) : (
        warna === "text-hijau" && (
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-hijau-pucat text-hijau">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        )
      )}
    </li>
  );
}
