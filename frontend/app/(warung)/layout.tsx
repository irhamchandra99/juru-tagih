import type { ReactNode } from "react";

import { PenyediaDraf } from "@/components/penyedia-draf";
import { wajibSesi } from "@/lib/sesi";

import { MenuBawahWarung, MenuSampingWarung } from "./menu-warung";

export default async function LayoutWarung({
  children,
}: {
  children: ReactNode;
}) {
  await wajibSesi();

  return (
    <PenyediaDraf>
      <div className="relative min-h-svh">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[690px] bg-(image:--gradasi) lg:bg-(image:--gradasi-laptop)"
        />
        <div className="relative mx-auto flex max-w-[1280px] pt-(--jarak-atas) lg:gap-3 lg:pt-7 lg:pr-2 lg:pl-6 xl:pr-4 xl:pl-8">
          <MenuSampingWarung />
          <main className="mx-auto w-full max-w-[480px] min-w-0 pb-[calc(var(--jarak-menu)+110px)] lg:max-w-[560px] lg:pb-12 lg:has-[[data-lebar]]:max-w-none">
            {children}
          </main>
        </div>
        <MenuBawahWarung />
      </div>
    </PenyediaDraf>
  );
}
