"use client";

import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";

/** Lembar dari bawah layar, di laptop di tengah. Dipakai di dalam Dialog.Root. */
export function IsiLembar({ children }: { children: ReactNode }) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-tinta/45 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90svh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] bg-kertas px-6 pt-6 pb-(--jarak-menu) text-tinta outline-none transition duration-200 data-ending-style:translate-y-full data-starting-style:translate-y-full lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:rounded-[20px] lg:pb-6 lg:data-ending-style:-translate-y-1/2 lg:data-ending-style:opacity-0 lg:data-starting-style:-translate-y-1/2 lg:data-starting-style:opacity-0">
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  );
}
