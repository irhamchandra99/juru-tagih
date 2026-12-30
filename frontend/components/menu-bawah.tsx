"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Lambang } from "@/components/logo";
import { menuAktif, type AlamatMenu, type PropsMenu } from "@/components/menu";
import { cn } from "@/lib/utils";

const IKON: Record<Exclude<AlamatMenu, "/agent">, string> = {
  "/beranda":
    "M3 11.5L12 3.5l9 8V20a1.5 1.5 0 0 1-1.5 1.5H15v-6.5H9v6.5H4.5A1.5 1.5 0 0 1 3 20z",
  "/pelanggan":
    "M12 11.5a4.3 4.3 0 1 0 0-8.6 4.3 4.3 0 0 0 0 8.6M3.8 21c0-4.3 3.7-7 8.2-7s8.2 2.7 8.2 7z",
  "/izin":
    "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3M10.7 16.3l6.3-6.4-1.5-1.5-4.8 4.9-2.3-2.3L6.9 12.5z",
  "/pembeli":
    "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2",
};

function Butir({
  alamat,
  label,
  aktif,
  jumlah = 0,
}: {
  alamat: keyof typeof IKON;
  label: string;
  aktif: boolean;
  jumlah?: number;
}) {
  return (
    <Link
      href={alamat}
      aria-current={aktif ? "page" : undefined}
      className={cn(
        "relative flex flex-col items-center justify-center gap-1 rounded-full text-xs font-medium",
        aktif ? "text-tinta" : "text-tinta-redup",
      )}
    >
      <svg
        width="23"
        height="23"
        viewBox="0 0 24 24"
        fill="currentColor"
        fillRule="evenodd"
        aria-hidden="true"
        className={cn("shrink-0", !aktif && "text-ikon-redup")}
      >
        <path d={IKON[alamat]} />
      </svg>
      {label}
      {jumlah > 0 && (
        <span className="absolute top-2 left-[calc(50%+6px)] h-[17px] min-w-[17px] rounded-full bg-merah px-1 text-center leading-[17px] text-white">
          {jumlah}
          <span className="sr-only"> menunggu</span>
        </span>
      )}
    </Link>
  );
}

/**
 * Menu melayang untuk HP dan tablet. Mulai 1024px diganti menu samping.
 * Mengalah pada BilahBawah kalau halamannya memakainya.
 */
export function MenuBawah({ jumlahDraf = 0, lokasi }: PropsMenu) {
  const lokasiAsli = usePathname();
  const aktif = (alamat: AlamatMenu) => menuAktif(lokasi ?? lokasiAsli, alamat);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-linear-to-b from-latar/0 to-latar to-52% pt-[34px] pb-(--jarak-menu) lg:hidden [body:has([data-bilah])_&]:hidden">
      <nav
        aria-label="Menu utama"
        className="pointer-events-auto mx-auto grid h-[68px] w-[calc(100%-28px)] max-w-[452px] grid-cols-5 rounded-full bg-kertas px-1.5 shadow-menu"
      >
        <Butir alamat="/beranda" label="Beranda" aktif={aktif("/beranda")} />
        <Butir
          alamat="/pelanggan"
          label="Pelanggan"
          aktif={aktif("/pelanggan")}
        />
        <Link
          href="/agent"
          aria-label="Agent"
          aria-current={aktif("/agent") ? "page" : undefined}
          className="-mt-[18px] flex size-16 items-center justify-center justify-self-center rounded-full bg-biru-pusat text-white transition duration-120 active:scale-97 shadow-[0_0_0_6px_rgba(43,125,235,0.14),0_6px_16px_rgba(17,85,217,0.28)]"
        >
          <Lambang tinggi={25} />
        </Link>
        <Butir
          alamat="/izin"
          label="Izin"
          aktif={aktif("/izin")}
          jumlah={jumlahDraf}
        />
        <Butir alamat="/pembeli" label="Pembeli" aktif={aktif("/pembeli")} />
      </nav>
    </div>
  );
}
