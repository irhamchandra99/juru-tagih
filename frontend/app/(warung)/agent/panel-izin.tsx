"use client";

import type { DrafAksi } from "@juru-tagih/shared";
import { useState } from "react";

import { GagalDraf } from "@/components/gagal-draf";
import { KertasMemuat } from "@/components/keadaan";
import { KepalaLayar } from "@/components/kepala-layar";
import { LembarSobekan } from "@/components/lembar-sobekan";
import { useDraf } from "@/components/penyedia-draf";
import { urutkanDraf } from "@/lib/draf";
import type { InfoPerOrang } from "@/lib/izin";

import { RuangIzin } from "../izin/[id]/ruang-izin";

type Props = {
  info: Promise<InfoPerOrang>;
  onDiputuskan: (draf: DrafAksi) => void;
};

/** Draf pertama yang menunggu, di kanan layar Agent. Isinya sama dengan /izin/[id]. */
export function PanelIzin({ info, onDiputuskan }: Props) {
  const { keadaan } = useDraf();
  const pertama =
    keadaan.status === "berisi" ? urutkanDraf(keadaan.draf)[0]?.id : undefined;
  // Ditahan sampai pemilik lanjut sendiri. Tanpa itu, draf baru dari agent
  // mengganti surat yang sedang diubah atau hasil yang sedang dibaca.
  const [id, setId] = useState<string | null>(null);
  if (id === null && pertama !== undefined) setId(pertama);

  if (id !== null) {
    return (
      <RuangIzin
        key={id}
        id={id}
        info={info}
        panel={{ onLanjut: setId, onDiputuskan }}
      />
    );
  }

  return (
    <>
      <KepalaLayar judul="Izin" tingkat="h2" />
      <div className="pt-5">
        {keadaan.status === "memuat" && <KertasMemuat baris={6} />}
        {keadaan.status === "gagal" && <GagalDraf pesan={keadaan.pesan} />}
        {keadaan.status === "berisi" && (
          <div className="px-[22px]">
            <LembarSobekan>
              <p className="text-base">
                Tidak ada yang perlu diputuskan. Surat yang butuh izinmu akan
                muncul di sini.
              </p>
            </LembarSobekan>
          </div>
        )}
      </div>
    </>
  );
}
