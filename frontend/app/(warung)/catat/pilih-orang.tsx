"use client";

import type { RingkasanPelanggan } from "@juru-tagih/shared";

import { TitikTampilan, useTampilan } from "@/components/titik-tampilan";
import { Wajah } from "@/components/wajah";
import { formatRupiah } from "@/lib/format";
import { rapikanNama } from "@/lib/nama";
import { useSeret } from "@/lib/seret";

const PER_TAMPILAN = 4;

type Props = {
  orang: RingkasanPelanggan[];
  onPilih: (orang: RingkasanPelanggan) => void;
};

/**
 * Pelanggan yang cocok dengan nama yang sedang diketik, empat wajah per
 * tampilan. Gesernya selalu berhenti di tepi satu wajah.
 */
export function PilihOrang({ orang, onPilih }: Props) {
  const { tampilan, jumlah, onScroll } = useTampilan(orang.length, PER_TAMPILAN);
  const seret = useSeret<HTMLUListElement>();
  const nama = orang.map((p) => rapikanNama(p.nama));

  return (
    <div className="-mx-2 mt-2.5">
      <ul
        {...seret}
        aria-label="Pelanggan yang cocok"
        onScroll={onScroll}
        className="geser flex snap-x snap-mandatory overflow-y-hidden select-none"
      >
        {orang.map((p, i) => {
          // Dua orang bernama sama dibedakan dari kasbonnya.
          const kembar = nama.indexOf(nama[i]) !== nama.lastIndexOf(nama[i]);
          return (
            <li key={p.id} className="w-1/4 shrink-0 snap-start">
              <button
                type="button"
                onClick={() => onPilih(p)}
                className="flex min-h-[70px] w-full cursor-pointer flex-col items-center gap-[3px] rounded-[12px] text-[13px] leading-[1.45] font-medium transition duration-120 active:scale-97 focus-visible:-outline-offset-2"
              >
                <Wajah nama={p.nama} ukuran={46} />
                <span className="max-w-full truncate px-0.5">{p.nama}</span>
                {kembar && (
                  <span className="max-w-full truncate px-0.5 text-xs font-normal text-tinta-redup">
                    {formatRupiah(p.total_sisa)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <TitikTampilan jumlah={jumlah} tampilan={tampilan} warna="biru" />
    </div>
  );
}
