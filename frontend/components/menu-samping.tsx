"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Lambang, Logo } from "@/components/logo";
import { menuAktif, type AlamatMenu, type PropsMenu } from "@/components/menu";
import { cn } from "@/lib/utils";

/** Tanpa `ikon` berarti memakai lambang. */
const MENU: { alamat: AlamatMenu; label: string; ikon?: string }[] = [
  {
    alamat: "/beranda",
    label: "Beranda",
    ikon: "M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z",
  },
  { alamat: "/agent", label: "Agent" },
  {
    alamat: "/pelanggan",
    label: "Pelanggan",
    ikon: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7",
  },
  {
    alamat: "/izin",
    label: "Izin",
    ikon: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M8 12l3 3 5-6",
  },
  {
    alamat: "/pembeli",
    label: "Pembeli",
    ikon: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M11 18h2",
  },
];

/** Menu untuk laptop, mulai 1024px. `children` tampil di bawah menunya. */
export function MenuSamping({
  jumlahDraf = 0,
  lokasi,
  children,
}: PropsMenu & { children?: ReactNode }) {
  const lokasiAsli = usePathname();

  return (
    <aside className="hidden w-[200px] shrink-0 text-white lg:block xl:w-[220px]">
      <Logo ukuran="sedang" className="h-11 pl-3.5" />
      <nav aria-label="Menu utama" className="mt-6 flex flex-col gap-1">
        {MENU.map(({ alamat, label, ikon }) => {
          const aktif = menuAktif(lokasi ?? lokasiAsli, alamat);
          return (
            <Link
              key={alamat}
              href={alamat}
              aria-current={aktif ? "page" : undefined}
              className={cn(
                "flex h-12 items-center gap-3 rounded-full px-4 font-semibold transition duration-120 active:scale-97 focus-visible:outline-white",
                aktif ? "bg-kertas text-tinta" : "hover:bg-white/12",
              )}
            >
              {ikon ? (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <path d={ikon} />
                </svg>
              ) : (
                <Lambang tinggi={15} className={cn(aktif && "text-biru")} />
              )}
              <span className="flex-1">{label}</span>
              {alamat === "/izin" && jumlahDraf > 0 && (
                <span className="h-[22px] min-w-[22px] rounded-full bg-kuning px-1.5 text-center text-[13px] leading-[22px] text-tinta">
                  {jumlahDraf}
                  <span className="sr-only"> menunggu</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      {children}
    </aside>
  );
}
