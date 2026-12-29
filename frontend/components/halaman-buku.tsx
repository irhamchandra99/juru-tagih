import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  /** Kelas untuk kertasnya, misalnya mengganti jarak dalam. */
  className?: string;
};

/**
 * Halaman buku ring. Tingginya mengikuti isi.
 * Beri jarak luar kiri 24px dan kanan 22px, karena ring dan sampul menonjol.
 */
export function HalamanBuku({ children, className }: Props) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="absolute top-1.5 -right-[5px] -bottom-[7px] left-[3px] rounded-[8px_22px_22px_8px] bg-biru-tua"
      />
      <span
        aria-hidden="true"
        className="absolute top-1 -right-0.5 -bottom-[3px] left-0.5 rounded-[6px_20px_20px_6px] bg-garis"
      />
      <div
        className={cn(
          "relative rounded-[6px_20px_20px_6px] bg-kertas pt-[18px] pr-5 pb-[18px] pl-9 text-tinta",
          className,
        )}
      >
        {children}
      </div>
      <span aria-hidden="true" className="ring-buku" />
    </div>
  );
}
