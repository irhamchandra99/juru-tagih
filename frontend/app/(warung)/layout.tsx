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
          className="absolute inset-x-0 top-0 h-[690px] bg-(image:--gradasi)"
        />
        <div className="relative mx-auto flex max-w-[1100px] gap-7 pt-(--jarak-atas) lg:px-8 lg:pt-7">
          <MenuSampingWarung />
          <main className="mx-auto w-full max-w-[480px] min-w-0 pb-[calc(var(--jarak-menu)+110px)] lg:max-w-[560px] lg:pb-12">
            {children}
          </main>
        </div>
        <MenuBawahWarung />
      </div>
    </PenyediaDraf>
  );
}
