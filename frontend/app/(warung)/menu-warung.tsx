"use client";

import { LembarMenu } from "@/components/lembar-menu";
import { MenuBawah } from "@/components/menu-bawah";
import { MenuSamping } from "@/components/menu-samping";
import { useDraf } from "@/components/penyedia-draf";

function useJumlahDraf() {
  const { keadaan } = useDraf();
  return keadaan.status === "berisi" ? keadaan.draf.length : 0;
}

export function MenuBawahWarung() {
  return <MenuBawah jumlahDraf={useJumlahDraf()} />;
}

export function MenuSampingWarung() {
  return (
    <MenuSamping jumlahDraf={useJumlahDraf()}>
      <LembarMenu
        awal="konfirmasi"
        pembuka={
          <button
            type="button"
            className="mt-6 flex h-12 w-full cursor-pointer items-center rounded-full px-4 text-left font-medium text-tinta hover:bg-white/25 focus-visible:outline-tinta"
          >
            Reset data demo
          </button>
        }
      />
    </MenuSamping>
  );
}
