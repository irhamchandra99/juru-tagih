"use client";

import { NotaGantung, type DataNota } from "@/components/nota-gantung";
import { useSeret } from "@/lib/seret";

/** Tinggi tali di tengah nota ke-i. Lengkungannya sama dengan `.tali-nota`. */
function tinggiTali(i: number) {
  const jarak = (((38 + 76 * i) % 380) - 190) / 190;
  return 40 - 14 * jarak * jarak;
}

type Props = {
  /** Keterangan untuk pembaca layar. */
  label: string;
  nota: DataNota[];
  idTerpilih?: string;
  onPilih?: (id: string) => void;
};

/**
 * Deretan nota di tali. Bisa digeser ke samping kalau tidak muat. Nota berayun
 * saat pertama tampil dan saat diketuk.
 */
export function TaliNota({ label, nota, idTerpilih, onPilih }: Props) {
  const seret = useSeret<HTMLDivElement>();
  return (
    <div className="geser ujung-pudar" {...seret}>
      <ul
        aria-label={label}
        className="tali-nota flex w-max min-w-full items-start gap-2.5 px-2.5 pb-5"
      >
        {nota.map(({ id, ...data }, i) => (
          <li key={id} style={{ marginTop: tinggiTali(i) - 24 }}>
            <NotaGantung
              {...data}
              berayun
              terpilih={id === idTerpilih}
              onPilih={onPilih && (() => onPilih(id))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
