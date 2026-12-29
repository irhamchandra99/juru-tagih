"use client";

import { useRef, useState, type PointerEvent, type UIEvent } from "react";

import { Wajah } from "@/components/wajah";
import type { OrangUtang } from "@/lib/beranda";
import { cn } from "@/lib/utils";

const PER_TAMPILAN = 5;

type Props = {
  orang: OrangUtang[];
  idTerpilih: string;
  onPilih: (id: string) => void;
};

/** Lima wajah per tampilan. Gesernya selalu berhenti di tepi satu wajah. */
export function BarisWajah({ orang, idTerpilih, onPilih }: Props) {
  const [tampilan, setTampilan] = useState(0);
  const seret = useRef<{ x: number; awal: number; jauh: boolean } | null>(null);
  const jumlahTampilan = Math.ceil(orang.length / PER_TAMPILAN);

  function catatGeser(e: UIEvent<HTMLUListElement>) {
    const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget;
    const diUjung = scrollWidth - clientWidth - scrollLeft < 2;
    setTampilan(
      diUjung
        ? jumlahTampilan - 1
        : Math.min(Math.round(scrollLeft / clientWidth), jumlahTampilan - 1),
    );
  }

  // Layar sentuh sudah bisa menggeser sendiri. Ini hanya untuk mouse.
  function mulaiSeret(e: PointerEvent<HTMLUListElement>) {
    seret.current =
      e.pointerType === "mouse" && e.button === 0
        ? { x: e.clientX, awal: e.currentTarget.scrollLeft, jauh: false }
        : null;
  }
  function seretMouse(e: PointerEvent<HTMLUListElement>) {
    const s = seret.current;
    if (!s || e.buttons === 0) return;
    const jarak = e.clientX - s.x;
    if (Math.abs(jarak) > 5) s.jauh = true;
    if (!s.jauh) return;
    e.currentTarget.style.scrollSnapType = "none";
    e.currentTarget.scrollLeft = s.awal - jarak;
  }
  function lepasSeret(e: PointerEvent<HTMLUListElement>) {
    e.currentTarget.style.scrollSnapType = "";
  }

  return (
    <div className="px-4">
      <ul
        aria-label="Yang masih utang"
        onScroll={catatGeser}
        onPointerDown={mulaiSeret}
        onPointerMove={seretMouse}
        onPointerUp={lepasSeret}
        onPointerLeave={lepasSeret}
        onClickCapture={(e) => {
          // Klik di akhir seretan bukan pilihan.
          if (seret.current?.jauh) {
            e.preventDefault();
            e.stopPropagation();
          }
          seret.current = null;
        }}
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
                className="flex h-full w-full cursor-pointer flex-col items-center gap-[7px] rounded-[12px] pt-1 text-[13px] tracking-[-0.02em] text-white select-none focus-visible:outline-white focus-visible:-outline-offset-2"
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
      {jumlahTampilan > 1 && (
        <div aria-hidden="true" className="mt-1 flex justify-center gap-1.5">
          {Array.from({ length: jumlahTampilan }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full",
                i === tampilan ? "bg-white" : "bg-white/45",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
