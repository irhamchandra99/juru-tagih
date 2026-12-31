"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

/**
 * Menggeser deretan dengan menyeret mouse. Layar sentuh sudah bisa menggeser
 * sendiri. Pasang hasilnya di elemen yang bergulir ke samping.
 */
export function useSeret<T extends HTMLElement>() {
  const seret = useRef<{ x: number; awal: number; jauh: boolean } | null>(null);

  function lepas(e: PointerEvent<T>) {
    e.currentTarget.style.scrollSnapType = "";
  }

  return {
    onPointerDown(e: PointerEvent<T>) {
      seret.current =
        e.pointerType === "mouse" && e.button === 0
          ? { x: e.clientX, awal: e.currentTarget.scrollLeft, jauh: false }
          : null;
    },
    onPointerMove(e: PointerEvent<T>) {
      const s = seret.current;
      if (!s || e.buttons === 0) return;
      const jarak = e.clientX - s.x;
      if (Math.abs(jarak) > 5) s.jauh = true;
      if (!s.jauh) return;
      e.currentTarget.style.scrollSnapType = "none";
      e.currentTarget.scrollLeft = s.awal - jarak;
    },
    onPointerUp: lepas,
    onPointerLeave: lepas,
    onClickCapture(e: MouseEvent<T>) {
      // Klik di akhir seretan bukan pilihan.
      if (seret.current?.jauh) {
        e.preventDefault();
        e.stopPropagation();
      }
      seret.current = null;
    },
  };
}
