"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

type Props<T extends string> = {
  /** Pertanyaan di atas pilihan. */
  legenda: string;
  /** Kalau pertanyaannya sudah tertulis di dekatnya. */
  sembunyikanLegenda?: boolean;
  pilihan: { nilai: T; label: string }[];
  nilai: T;
  onPilih: (nilai: T) => void;
  /** Kelas untuk pembungkus pilihan, misalnya jumlah kolom. */
  kelasPilihan?: string;
  className?: string;
};

/** Satu pilihan dari beberapa pil. Radio sungguhan, jadi bisa dipilih dengan panah. */
export function PilihanPil<T extends string>({
  legenda,
  sembunyikanLegenda = false,
  pilihan,
  nilai,
  onPilih,
  kelasPilihan,
  className,
}: Props<T>) {
  const nama = useId();
  return (
    <fieldset className={className}>
      <legend
        className={
          sembunyikanLegenda ? "sr-only" : "mb-2.5 text-sm text-tinta-redup"
        }
      >
        {legenda}
      </legend>
      <div className={cn("grid gap-1.5", kelasPilihan)}>
        {pilihan.map((p) => (
          <label
            key={p.nilai}
            className="relative flex h-[46px] cursor-pointer items-center justify-center rounded-full bg-biru-pucat font-semibold whitespace-nowrap transition duration-120 active:scale-97 has-checked:bg-biru has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-biru"
          >
            <input
              type="radio"
              name={nama}
              value={p.nilai}
              checked={p.nilai === nilai}
              onChange={() => onPilih(p.nilai)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {p.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
