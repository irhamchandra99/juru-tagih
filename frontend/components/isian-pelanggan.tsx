"use client";

import { skemaInputPelanggan } from "@juru-tagih/shared";
import { useState } from "react";

import { IsianGaris } from "@/components/isian-garis";
import { IsianRupiah } from "@/components/isian-rupiah";
import { PilihanPil } from "@/components/pilihan-pil";
import { pesanIsian } from "@/lib/catat";

const BATAS = [
  { nilai: "200000", label: "200 rb" },
  { nilai: "400000", label: "400 rb" },
  { nilai: "750000", label: "750 rb" },
  { nilai: "lain", label: "Lain" },
];

/** Batas yang terpilih saat isian dibuka. */
export const BATAS_AWAL = 200_000;

/** Nomor WA dan batas kasbon untuk pelanggan baru. */
export function IsianPelanggan({
  nomorWa,
  onNomorWa,
  batas,
  onBatas,
  className,
}: {
  nomorWa: string;
  onNomorWa: (nomor: string) => void;
  batas: number | null;
  onBatas: (batas: number | null) => void;
  className?: string;
}) {
  const [waSelesai, setWaSelesai] = useState(false);
  const [lain, setLain] = useState(
    () => !BATAS.some((b) => b.nilai === String(batas)),
  );
  const { shape } = skemaInputPelanggan;

  return (
    <div className={className}>
      <IsianGaris
        label="Nomor WA"
        inputMode="tel"
        autoComplete="off"
        placeholder="08…"
        value={nomorWa}
        onChange={(e) => onNomorWa(e.target.value)}
        // Nomor yang belum selesai diketik belum disalahkan.
        onFocus={() => setWaSelesai(false)}
        onBlur={() => setWaSelesai(true)}
        keterangan="Agent kirim pengingat ke nomor ini"
        galat={
          waSelesai && nomorWa.trim()
            ? pesanIsian(shape.nomor_wa, nomorWa)
            : undefined
        }
      />
      <PilihanPil
        legenda="Paling banyak boleh ngutang"
        pilihan={BATAS}
        nilai={lain ? "lain" : String(batas)}
        onPilih={(nilai) => {
          setLain(nilai === "lain");
          onBatas(nilai === "lain" ? null : Number(nilai));
        }}
        kelasPilihan="grid-cols-4"
        className="mt-[22px]"
      />
      {lain && (
        <IsianRupiah
          label="Batasnya"
          nilai={batas}
          onUbah={onBatas}
          galat={
            batas === null ? undefined : pesanIsian(shape.batas_kasbon, batas)
          }
          className="mt-4"
        />
      )}
    </div>
  );
}
