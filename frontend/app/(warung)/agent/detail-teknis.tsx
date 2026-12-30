"use client";

import { useId, useState } from "react";

import { susunRincianTool, type KerjaAgent } from "@/lib/kerja-agent";
import { cn } from "@/lib/utils";

/** Urutan tool yang dipanggil agent. Awalnya tertutup. */
export function DetailTeknis({ kerja }: { kerja: KerjaAgent }) {
  const [terbuka, setTerbuka] = useState(false);
  const idIsi = useId();

  return (
    <div className="mt-1 -mb-2">
      <button
        type="button"
        aria-expanded={terbuka}
        aria-controls={terbuka ? idIsi : undefined}
        onClick={() => setTerbuka(!terbuka)}
        className="-ml-2 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] px-2 text-sm font-medium text-tinta-redup transition duration-120 active:scale-97"
      >
        Detail teknis
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(terbuka && "rotate-180")}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {terbuka && (
        <ol id={idIsi} className="mt-1.5 mb-2 space-y-2 text-xs text-tinta-redup">
          {susunRincianTool(kerja).map(({ urutan, nama_tool, hasil }) => (
            <li key={urutan} className="flex gap-2">
              <span className="w-4 shrink-0 text-right tabular-nums">
                {urutan}
              </span>
              <span className="min-w-0 wrap-anywhere">
                <span className="block font-medium text-tinta">{nama_tool}</span>
                {hasil}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
