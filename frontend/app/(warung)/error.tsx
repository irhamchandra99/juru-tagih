"use client";

import { KertasPesan } from "@/components/keadaan";
import { Tombol } from "@/components/tombol";

/** Untuk halaman yang datanya gagal dibaca di server. */
export default function GagalMemuat({ retry }: { retry: () => void }) {
  return (
    <div className="pt-20">
      <KertasPesan
        gagal
        judul="Halaman ini gagal dimuat"
        isi="Catatanmu tidak berubah. Coba lagi sebentar lagi."
      >
        <Tombol onClick={() => retry()}>Coba lagi</Tombol>
      </KertasPesan>
    </div>
  );
}
