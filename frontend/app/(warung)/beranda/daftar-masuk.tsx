"use client";

import { useId, useState, type ReactNode } from "react";

const BARIS_AWAL = 5;

/** Lima pembayaran terbaru. Sisanya dibuka lewat tombol di bawahnya. */
export function DaftarMasuk({ baris }: { baris: ReactNode[] }) {
  const [semua, setSemua] = useState(false);
  const id = useId();

  return (
    <>
      <ul id={id} className="mt-1">
        {semua ? baris : baris.slice(0, BARIS_AWAL)}
      </ul>
      {baris.length > BARIS_AWAL && (
        <button
          type="button"
          aria-expanded={semua}
          aria-controls={id}
          onClick={() => setSemua(!semua)}
          className="flex h-11 w-full cursor-pointer items-center justify-center font-medium text-biru underline transition duration-120 active:scale-97"
        >
          {semua
            ? `Tampilkan ${BARIS_AWAL} terbaru`
            : `Lihat ${baris.length - BARIS_AWAL} lainnya`}
        </button>
      )}
    </>
  );
}
