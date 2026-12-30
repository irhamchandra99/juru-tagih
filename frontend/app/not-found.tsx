import type { Metadata } from "next";

import { HalamanBuku } from "@/components/halaman-buku";
import { Logo } from "@/components/logo";
import { TautanTombol } from "@/components/tombol";

export const metadata: Metadata = { title: "Halaman tidak ada - Juru Tagih" };

/** Untuk alamat yang tidak dikenal. Bisa dibuka tanpa login. */
export default function HalamanTidakAda() {
  return (
    <div className="relative min-h-svh">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[500px] bg-(image:--gradasi)"
      />
      <main className="relative mx-auto w-full max-w-[480px] pt-[calc(var(--jarak-atas)+12px)] pb-(--jarak-menu)">
        <div className="px-6 text-white">
          <Logo />
        </div>
        <div className="mt-10 mr-[22px] ml-6">
          <HalamanBuku className="flex flex-col gap-4 py-6">
            <div>
              <h1 className="text-lg font-semibold">Halaman ini tidak ada</h1>
              <p className="mt-1 text-base">
                Mungkin alamatnya salah ketik atau sudah tidak dipakai.
              </p>
            </div>
            <TautanTombol href="/">Ke halaman awal</TautanTombol>
          </HalamanBuku>
        </div>
      </main>
    </div>
  );
}
