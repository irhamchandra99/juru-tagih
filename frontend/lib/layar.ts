"use client";

import { useSyncExternalStore } from "react";

/** Sama dengan `lg:` di Tailwind. */
const LAPTOP = "(min-width: 64rem)";

function dengarkan(kabari: () => void) {
  const media = window.matchMedia(LAPTOP);
  media.addEventListener("change", kabari);
  return () => media.removeEventListener("change", kabari);
}

/** Untuk isi yang tidak boleh ada di HP, bukan sekadar disembunyikan. */
export function useLaptop() {
  return useSyncExternalStore(
    dengarkan,
    () => window.matchMedia(LAPTOP).matches,
    () => false,
  );
}
