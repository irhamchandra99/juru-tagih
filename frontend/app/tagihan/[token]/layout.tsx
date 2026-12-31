import type { Metadata } from "next";
import type { ReactNode } from "react";

/** Alamatnya memuat token, jadi tidak boleh masuk pencarian atau terkirim ke situs lain. */
export const metadata: Metadata = {
  title: "Nota kasbon",
  description: "Rincian kasbon. Pembayaran di halaman ini simulasi.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Halaman publik: tanpa login, tanpa menu, dan tanpa data warung lainnya. */
export default function LayoutTagihan({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-svh">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[500px] bg-(image:--gradasi)"
      />
      <main className="relative mx-auto w-full max-w-[480px] pt-(--jarak-atas) pb-[calc(var(--jarak-menu)+136px)] lg:pb-12">
        {children}
      </main>
    </div>
  );
}
