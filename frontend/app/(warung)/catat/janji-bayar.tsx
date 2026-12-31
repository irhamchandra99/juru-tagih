"use client";

import { useId, useState } from "react";

import { IsianGaris } from "@/components/isian-garis";
import { PilihanPil } from "@/components/pilihan-pil";
import { hitungJanji, type PilihanJanji } from "@/lib/catat";
import { formatTanggal } from "@/lib/format";

const PILIHAN: { nilai: PilihanJanji; label: string }[] = [
  { nilai: "1-minggu", label: "1 minggu" },
  { nilai: "2-minggu", label: "2 minggu" },
  { nilai: "1-bulan", label: "1 bulan" },
  { nilai: "tanggal", label: "Pilih tanggal" },
];

type Props = {
  pilihan: PilihanJanji;
  /** Tanggal "YYYY-MM-DD", kosong kalau belum dipilih. */
  janji: string;
  hariIni: string;
  onUbah: (pilihan: PilihanJanji, tanggal: string) => void;
};

/** Baris janji bayar. Pilihannya muncul setelah nilainya diketuk. */
export function JanjiBayar({ pilihan, janji, hariIni, onUbah }: Props) {
  const [terbuka, setTerbuka] = useState(false);
  const idPilihan = useId();
  const label = PILIHAN.find((p) => p.nilai === pilihan)?.label;
  const tanggal = janji && formatTanggal(janji);

  return (
    <>
      <div className="flex min-h-[34px] items-center justify-between gap-2">
        <span className="shrink-0 text-tinta-redup">Janji bayar</span>
        <button
          type="button"
          aria-expanded={terbuka}
          aria-controls={terbuka ? idPilihan : undefined}
          onClick={() => setTerbuka(!terbuka)}
          className="-my-[5px] -mr-2 min-h-11 cursor-pointer rounded-[10px] px-2 transition duration-120 active:scale-97 text-right font-semibold text-biru"
        >
          <span className="sr-only">Ganti janji bayar, sekarang </span>
          {pilihan === "tanggal" ? (
            tanggal || label
          ) : (
            <>
              {label}, <span className="whitespace-nowrap">{tanggal}</span>
            </>
          )}
        </button>
      </div>
      {terbuka && (
        <div id={idPilihan} className="mt-1.5 mb-3">
          <PilihanPil
            legenda="Janji bayar"
            sembunyikanLegenda
            pilihan={PILIHAN}
            nilai={pilihan}
            // Pindah ke "Pilih tanggal" berangkat dari tanggal yang sekarang.
            onPilih={(nilai) =>
              onUbah(
                nilai,
                nilai === "tanggal" ? janji : hitungJanji(nilai, hariIni),
              )
            }
            kelasPilihan="grid-cols-2"
          />
          {pilihan === "tanggal" && (
            <IsianGaris
              label="Tanggal janjinya"
              type="date"
              min={hariIni}
              value={janji}
              onChange={(e) => onUbah("tanggal", e.target.value)}
              galat={
                janji && janji < hariIni
                  ? "Paling cepat hari ini."
                  : undefined
              }
              className="mt-3"
            />
          )}
        </div>
      )}
    </>
  );
}
