"use client";

import { useEffect, useRef } from "react";

import { TitikTampilan, useTampilan } from "@/components/titik-tampilan";
import { Wajah } from "@/components/wajah";
import { useSeret } from "@/lib/seret";
import { cn } from "@/lib/utils";

const PER_TAMPILAN = 5;

type Props = {
  orang: { id: string; nama: string }[];
  /** Nama deretan untuk pembaca layar. */
  label: string;
  idTerpilih: string;
  onPilih: (id: string) => void;
};

/** Lima wajah per tampilan. Gesernya selalu berhenti di tepi satu wajah. */
export function BarisWajah({ orang, label, idTerpilih, onPilih }: Props) {
  const { tampilan, jumlah, onScroll } = useTampilan(orang.length, PER_TAMPILAN);
  const seret = useSeret<HTMLUListElement>();
  const deret = useRef<HTMLUListElement>(null);

  // Yang terpilih sejak awal bisa ada di tampilan berikutnya.
  useEffect(() => {
    const terpilih = deret.current?.querySelector('[aria-pressed="true"]');
    terpilih?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);

  return (
    <div className="px-4">
      <ul
        ref={deret}
        aria-label={label}
        onScroll={onScroll}
        {...seret}
        className="geser flex h-[90px] snap-x snap-mandatory overflow-y-hidden"
      >
        {orang.map(({ id, nama }) => {
          const terpilih = id === idTerpilih;
          return (
            <li key={id} className="w-1/5 shrink-0 snap-start">
              <button
                type="button"
                aria-pressed={terpilih}
                onClick={() => onPilih(id)}
                className="flex h-full w-full cursor-pointer flex-col items-center gap-[7px] rounded-[12px] pt-1 text-[13px] tracking-[-0.02em] text-white transition duration-120 active:scale-97 select-none focus-visible:outline-white focus-visible:-outline-offset-2"
              >
                <Wajah
                  nama={nama}
                  ukuran={56}
                  className={
                    terpilih
                      ? "ring-[3.5px] ring-kuning"
                      : "ring-2 ring-white/55"
                  }
                />
                <span
                  className={cn(
                    "max-w-full truncate px-px",
                    terpilih ? "font-bold" : "font-medium",
                  )}
                >
                  {nama}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <TitikTampilan jumlah={jumlah} tampilan={tampilan} warna="putih" />
    </div>
  );
}
