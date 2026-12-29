"use client";

import { skemaInputAgent } from "@juru-tagih/shared";
import { useState } from "react";

import { pesanIsian } from "@/lib/catat";

/** Isian instruksi berikutnya di bawah hasil. */
export function SuruhLagi({
  onJalankan,
}: {
  onJalankan: (instruksi: string) => void;
}) {
  const [instruksi, setInstruksi] = useState("");
  const kosong = !instruksi.trim();
  const galat = kosong
    ? undefined
    : pesanIsian(skemaInputAgent.shape.instruksi, instruksi);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!kosong && !galat) onJalankan(instruksi.trim());
      }}
      className="mx-4 mt-3.5"
    >
      <div className="flex h-14 items-center gap-2 rounded-full bg-kertas pr-1.5 pl-5 shadow-[0_4px_14px_rgba(10,47,134,0.1)] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-biru">
        <input
          aria-label="Suruh agent"
          placeholder="Suruh apa lagi?"
          autoComplete="off"
          enterKeyHint="go"
          value={instruksi}
          onChange={(e) => setInstruksi(e.target.value)}
          aria-invalid={galat ? true : undefined}
          aria-describedby={galat ? "galat-suruh" : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-tinta-redup"
        />
        <button
          type="submit"
          aria-label="Jalankan"
          disabled={kosong || galat !== undefined}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-biru text-white transition duration-120 active:scale-97 disabled:cursor-default disabled:bg-garis disabled:text-tinta-mati"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </button>
      </div>
      {galat && (
        <p id="galat-suruh" className="mt-2 px-5 text-sm text-merah">
          {galat}
        </p>
      )}
    </form>
  );
}
