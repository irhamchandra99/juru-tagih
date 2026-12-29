import type { ReactNode } from "react";

import { HalamanBuku } from "@/components/halaman-buku";
import { cn } from "@/lib/utils";

/** Halaman buku kosong bergaris, dipakai selama data dimuat. */
export function KertasMemuat({ baris = 5 }: { baris?: number }) {
  return (
    <div role="status" className="mr-[22px] ml-6">
      <span className="sr-only">Memuat…</span>
      <HalamanBuku>
        <div aria-hidden="true">
          {Array.from({ length: baris }, (_, i) => (
            <div key={i} className="h-9 border-b-[1.5px] border-garis" />
          ))}
        </div>
      </HalamanBuku>
    </div>
  );
}

/** Satu kalimat dan satu tombol, untuk keadaan kosong atau gagal. */
export function KertasPesan({
  judul,
  isi,
  gagal = false,
  children,
}: {
  judul: string;
  isi?: string;
  gagal?: boolean;
  children: ReactNode;
}) {
  return (
    <div role={gagal ? "alert" : undefined} className="mr-[22px] ml-6">
      <HalamanBuku className="flex flex-col gap-4 py-6">
        <div>
          <h2 className={cn("text-lg font-semibold", gagal && "text-merah")}>
            {judul}
          </h2>
          {isi && <p className="mt-1 text-base">{isi}</p>}
        </div>
        {children}
      </HalamanBuku>
    </div>
  );
}
