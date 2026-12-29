"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { LembarSobekan } from "@/components/lembar-sobekan";
import { Tombol } from "@/components/tombol";

/** Nota gagal dibaca di server. */
export function NotaGagal() {
  const router = useRouter();
  const [mencoba, mulai] = useTransition();
  return (
    <div role="alert" className="px-[22px] pt-16">
      <LembarSobekan>
        <h1 className="pt-2 text-lg font-semibold text-merah">
          Nota gagal dimuat
        </h1>
        <p className="mt-1 mb-4 text-base">Coba lagi sebentar lagi.</p>
        <Tombol
          labelProses={mencoba && "Mencoba lagi…"}
          onClick={() => mulai(() => router.refresh())}
          className="w-full"
        >
          Coba lagi
        </Tombol>
      </LembarSobekan>
    </div>
  );
}
