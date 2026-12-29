"use client";

import { useState, type UIEvent } from "react";

import { cn } from "@/lib/utils";

/** Tampilan ke berapa dari deretan yang digeser per beberapa isi sekaligus. */
export function useTampilan(jumlahIsi: number, perTampilan: number) {
  const [tampilan, setTampilan] = useState(0);
  const jumlah = Math.ceil(jumlahIsi / perTampilan);

  function onScroll(e: UIEvent<HTMLElement>) {
    const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget;
    const diUjung = scrollWidth - clientWidth - scrollLeft < 2;
    setTampilan(
      diUjung
        ? jumlah - 1
        : Math.min(Math.round(scrollLeft / clientWidth), jumlah - 1),
    );
  }

  return { tampilan, jumlah, onScroll };
}

const WARNA = {
  putih: ["bg-white", "bg-white/45"],
  biru: ["bg-biru", "bg-garis-isian"],
};

/** Titik penanda di bawah deretan. Hanya muncul kalau lebih dari satu tampilan. */
export function TitikTampilan({
  jumlah,
  tampilan,
  warna,
}: {
  jumlah: number;
  tampilan: number;
  warna: keyof typeof WARNA;
}) {
  if (jumlah <= 1) return null;
  const [aktif, lainnya] = WARNA[warna];
  return (
    <div aria-hidden="true" className="mt-1 flex justify-center gap-1.5">
      {Array.from({ length: jumlah }, (_, i) => (
        <span
          key={i}
          className={cn(
            "size-1.5 rounded-full",
            i === tampilan ? aktif : lainnya,
          )}
        />
      ))}
    </div>
  );
}
