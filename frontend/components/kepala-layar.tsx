import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  judul: string;
  /** `h2` untuk panel di samping isi utama. */
  tingkat?: "h1" | "h2";
  /** Alamat tombol kembali. Tanpa ini tombolnya tidak ada. */
  kembali?: string;
  /** Isi di kanan, misalnya "1 dari 2" atau tombol. */
  children?: ReactNode;
};

/** Kepala layar di atas gradasi biru. Ruang aman atas diatur layout-nya. */
export function KepalaLayar({
  judul,
  tingkat: Judul = "h1",
  kembali,
  children,
}: Props) {
  return (
    <header className="flex items-center gap-3 px-4 text-white">
      {kembali && (
        <Link
          href={kembali}
          aria-label="Kembali"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/18 transition duration-120 active:scale-97 hover:bg-white/25 focus-visible:outline-white"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </Link>
      )}
      <Judul className="flex min-h-11 min-w-0 flex-1 items-center text-lg leading-tight font-semibold">
        <span className="truncate">{judul}</span>
      </Judul>
      {children && <div className="shrink-0 text-sm">{children}</div>}
    </header>
  );
}
