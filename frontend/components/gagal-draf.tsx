"use client";

import { useState } from "react";

import { KertasPesan } from "@/components/keadaan";
import { useDraf } from "@/components/penyedia-draf";
import { Tombol } from "@/components/tombol";

/** Daftar draf gagal dibaca, dengan tombol untuk mencoba lagi. */
export function GagalDraf({ pesan }: { pesan: string }) {
  const { muatUlang } = useDraf();
  const [mencoba, setMencoba] = useState(false);
  return (
    <KertasPesan gagal judul="Yang menunggu izin gagal dimuat" isi={pesan}>
      <Tombol
        labelProses={mencoba && "Mencoba lagi…"}
        onClick={async () => {
          setMencoba(true);
          await muatUlang();
          setMencoba(false);
        }}
      >
        Coba lagi
      </Tombol>
    </KertasPesan>
  );
}
