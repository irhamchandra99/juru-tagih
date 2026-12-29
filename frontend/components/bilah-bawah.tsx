import type { ReactNode } from "react";

/** Tempat tombol di bawah layar, pengganti menu. Di laptop ikut di bawah isi. */
export function BilahBawah({ children }: { children: ReactNode }) {
  return (
    <div
      data-bilah
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-linear-to-b from-latar/0 to-latar to-[34px] pt-[34px] pb-(--jarak-menu) lg:static lg:bg-none lg:pb-0"
    >
      <div className="pointer-events-auto mx-auto w-full max-w-[480px] px-4 lg:max-w-none">
        {children}
      </div>
    </div>
  );
}
