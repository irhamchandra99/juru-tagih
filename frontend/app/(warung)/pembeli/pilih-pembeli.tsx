"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode } from "react";

import { BarisWajah } from "@/components/baris-wajah";
import { alamatPembeli } from "@/lib/alamat";
import { cn } from "@/lib/utils";

/**
 * Pilihannya disimpan di alamat. Dengan begitu, browser hanya menerima link
 * nota milik orang yang sedang dilihat.
 */
export function PilihPembeli({
  orang,
  idTerpilih,
  children,
}: {
  orang: { id: string; nama: string }[];
  idTerpilih: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  const [terpilih, setTerpilih] = useOptimistic(idTerpilih);

  return (
    <>
      <div className="mt-4">
        <BarisWajah
          orang={orang}
          label="Pilih pelanggan"
          idTerpilih={terpilih}
          onPilih={(id) =>
            mulai(() => {
              setTerpilih(id);
              router.replace(alamatPembeli(id), { scroll: false });
            })
          }
        />
      </div>
      <div
        aria-busy={memuat}
        className={cn("transition-opacity", memuat && "opacity-60")}
      >
        {children}
      </div>
    </>
  );
}
