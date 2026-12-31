"use client";

import { HalamanBuku } from "@/components/halaman-buku";
import { TurusKemajuan } from "@/components/turus-kemajuan";
import {
  rapikanTeksAi,
  susunBarisKerja,
  type BarisKerja,
  type KerjaAgent,
} from "@/lib/kerja-agent";
import { cn } from "@/lib/utils";

import { DetailTeknis } from "./detail-teknis";

function kalimatStatus(kerja: KerjaAgent, baris: BarisKerja[]) {
  const selesai = baris.filter((b) => b.status === "selesai").length;
  if (kerja.status === "selesai") return `${selesai} langkah selesai`;
  if (kerja.status === "gagal") {
    return selesai > 0
      ? `Berhenti setelah ${selesai} langkah`
      : "Berhenti sebelum mulai";
  }
  const kini = baris.find((b) => b.status === "dikerjakan");
  if (kini) return `${kini.judul}…`;
  return baris.length === 0
    ? "Menyusun rencana…"
    : "Memikirkan langkah berikutnya…";
}

/** Log kerja agent, sama untuk yang sedang berjalan dan yang dimuat ulang. */
export function KertasKerja({
  kerja,
  tanpaKabar,
}: {
  kerja: KerjaAgent;
  /** Server tidak bisa ditanya, jadi keadaan terbarunya tidak diketahui. */
  tanpaKabar: boolean;
}) {
  const baris = susunBarisKerja(kerja);
  const berjalan = kerja.status === "berjalan" && !tanpaKabar;

  return (
    <div className="mt-5 mr-[22px] ml-6">
      <HalamanBuku className="pt-4 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Kerja agent</h2>
            <p aria-live="polite" className="text-sm text-tinta-redup">
              {tanpaKabar ? "Belum ada kabar terbaru" : kalimatStatus(kerja, baris)}
            </p>
          </div>
          <TurusKemajuan
            jumlah={baris.filter((b) => b.status === "selesai").length}
            selesai={kerja.status === "selesai"}
          />
        </div>

        {berjalan && (
          <p className="mt-3 border-t-[1.5px] border-garis pt-3 text-sm wrap-anywhere whitespace-pre-line">
            {kerja.rencana
              ? rapikanTeksAi(kerja.rencana)
              : "Agent sedang membaca catatanmu. Biasanya selesai kurang dari satu menit."}
          </p>
        )}

        {baris.length > 0 && (
          <ol className="mt-3 border-t-[1.5px] border-garis">
            {baris.map((b) => (
              <Baris key={b.tool} baris={b} />
            ))}
          </ol>
        )}

        {kerja.langkah.length > 0 && <DetailTeknis kerja={kerja} />}
      </HalamanBuku>
    </div>
  );
}

function Baris({ baris: { judul, status, keterangan } }: { baris: BarisKerja }) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-garis py-1.5">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-[26px] shrink-0 items-center justify-center rounded-[8px] border-2 transition-colors duration-300",
          status === "selesai" && "border-biru bg-biru text-white",
          status === "dikerjakan" && "border-biru bg-biru-pucat text-biru",
          status === "gagal" && "border-merah bg-merah-pucat text-merah",
          status === "berhenti" && "border-garis-isian text-tinta-redup",
        )}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Selalu ada, supaya tergoresnya hanya saat langkahnya selesai. */}
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            pathLength={1}
            className={cn("gores", status !== "selesai" && "belum-gores")}
          />
          {status === "dikerjakan" && <path d="M6 12h.01M12 12h.01M18 12h.01" />}
          {status === "gagal" && <path d="M12 5v8M12 18.5h.01" />}
          {status === "berhenti" && <path d="M7 12h10" />}
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{judul}</span>
        <span
          className={cn(
            "block text-sm wrap-anywhere",
            status === "gagal" ? "text-merah" : "text-tinta-redup",
          )}
        >
          {keterangan}
        </span>
      </span>
    </li>
  );
}
