import type { ReactNode } from "react";

import { KepalaBeranda } from "./kepala-beranda";

/**
 * Kepalanya di sini, bukan di page dan loading, supaya menu yang dibuka selagi
 * memuat tidak tertutup saat datanya datang.
 */
export default function LayoutBeranda({ children }: { children: ReactNode }) {
  return (
    <>
      <KepalaBeranda />
      {children}
    </>
  );
}
