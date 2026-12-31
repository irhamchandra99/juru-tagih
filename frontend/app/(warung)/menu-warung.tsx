"use client";

import { usePathname } from "next/navigation";

import { LembarMenu } from "@/components/lembar-menu";
import { MenuBawah } from "@/components/menu-bawah";
import { MenuSamping } from "@/components/menu-samping";
import { useDraf } from "@/components/penyedia-draf";

function useJumlahDraf() {
  const { keadaan } = useDraf();
  return keadaan.status === "berisi" ? keadaan.draf.length : 0;
}

/** Catat, Halaman baru, dan halaman satu pelanggan memakai tempat menu untuk tombolnya. */
export function MenuBawahWarung() {
  const jumlahDraf = useJumlahDraf();
  const lokasi = usePathname();
  if (lokasi === "/catat" || lokasi.startsWith("/pelanggan/")) return null;
  return <MenuBawah jumlahDraf={jumlahDraf} />;
}

export function MenuSampingWarung() {
  return (
    <MenuSamping jumlahDraf={useJumlahDraf()}>
      <LembarMenu
        awal="konfirmasi"
        pembuka={
          <button
            type="button"
            className="mt-6 flex h-12 w-full cursor-pointer items-center rounded-full px-4 text-left font-medium text-tinta transition duration-120 active:scale-97 hover:bg-white/25 focus-visible:outline-tinta"
          >
            Reset data demo
          </button>
        }
      />
    </MenuSamping>
  );
}
