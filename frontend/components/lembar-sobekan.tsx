import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  /** Kelas untuk kertasnya, misalnya mengganti jarak dalam. */
  className?: string;
};

/** Lembar yang disobek dari buku, untuk sesuatu yang dikirim ke pelanggan. */
export function LembarSobekan({ children, className }: Props) {
  return (
    <div className="drop-shadow-[0_10px_20px_rgba(6,32,110,0.2)]">
      <div aria-hidden="true" className="tepi-sobekan" />
      <div
        className={cn(
          "rounded-b-[6px] bg-kertas px-[22px] pt-3 pb-5 text-tinta",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
