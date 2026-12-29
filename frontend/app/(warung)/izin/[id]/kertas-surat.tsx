"use client";

import type { DrafDenganInfo } from "@juru-tagih/shared";
import type { ReactNode } from "react";

import { LembarSobekan } from "@/components/lembar-sobekan";
import { Wajah } from "@/components/wajah";
import { formatRupiah } from "@/lib/format";

type Props = {
  draf: DrafDenganInfo;
  /** Baris nomor WA di bawah nama. */
  nomor?: ReactNode;
  /** Turus di samping sisa utang. */
  turus?: ReactNode;
  /** Isi surat, atau isiannya selama diubah. */
  children: ReactNode;
};

/** Surat di lembar sobekan, dengan wajah sebagai prangko. */
export function KertasSurat({ draf, nomor, turus, children }: Props) {
  return (
    <LembarSobekan>
      <div className="flex justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-tinta-redup">Untuk</p>
          <h2 className="line-clamp-3 text-[22px] leading-tight font-semibold wrap-anywhere">
            {draf.nama_pelanggan}
          </h2>
          {nomor}
        </div>
        <Prangko nama={draf.nama_pelanggan} />
      </div>
      <div className="mt-3.5">{children}</div>
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span className="font-semibold">Warung kamu</span>
        {draf.kasbon && (
          <span className="flex items-center gap-2 text-amber">
            {turus}
            {formatRupiah(draf.kasbon.sisa)}
          </span>
        )}
      </div>
    </LembarSobekan>
  );
}

function Prangko({ nama }: { nama: string }) {
  return (
    <span className="relative block size-[76px] shrink-0 rotate-4">
      <svg
        width="76"
        height="76"
        viewBox="0 0 76 76"
        aria-hidden="true"
        className="absolute inset-0 overflow-visible"
      >
        <rect
          width="76"
          height="76"
          fill="#FFFFFF"
          stroke="#3C80E5"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeDasharray="0 10.857"
          strokeDashoffset="-5.4"
        />
      </svg>
      <span className="absolute inset-[7px]">
        <Wajah nama={nama} ukuran={62} className="rounded-none" />
      </span>
    </span>
  );
}
