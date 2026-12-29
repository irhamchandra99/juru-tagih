"use client";

import type { ChangeEvent, ComponentProps } from "react";

import { IsianGaris } from "@/components/isian-garis";
import { formatRupiah } from "@/lib/format";

type Props = Omit<
  ComponentProps<typeof IsianGaris>,
  "value" | "onChange" | "inputMode" | "type"
> & {
  nilai: number | null;
  onUbah: (nilai: number | null) => void;
};

/** Isian uang. Diketik sebagai angka, tampil sebagai "Rp30.000". */
export function IsianRupiah({ nilai, onUbah, ...props }: Props) {
  function ubah(e: ChangeEvent<HTMLInputElement>) {
    const isian = e.currentTarget;
    const kursor = isian.selectionStart ?? isian.value.length;
    const digitKanan = isian.value.slice(kursor).replace(/\D/g, "").length;
    // Sepuluh digit sudah melewati nominal terbesar. Skema yang menolaknya.
    const digit = isian.value.replace(/\D/g, "").slice(0, 10);
    onUbah(digit ? Number(digit) : null);

    // Titik ribuan berpindah, jadi kursor dikembalikan ke digit yang sama
    // setelah React menulis nilai barunya.
    queueMicrotask(() => {
      if (document.activeElement !== isian) return;
      let posisi = isian.value.length;
      for (let sisa = digitKanan; sisa > 0 && posisi > 0; posisi--) {
        if (/\d/.test(isian.value[posisi - 1])) sisa--;
      }
      if (digitKanan > 0 && isian.value[posisi - 1] === ".") posisi--;
      isian.setSelectionRange(posisi, posisi);
    });
  }

  return (
    <IsianGaris
      autoComplete="off"
      placeholder="Rp0"
      {...props}
      inputMode="numeric"
      value={nilai === null ? "" : formatRupiah(nilai)}
      onChange={ubah}
    />
  );
}
