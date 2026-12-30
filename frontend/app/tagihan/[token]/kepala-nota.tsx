import Link from "next/link";

import { GambarWarung } from "@/components/gambar-warung";

/** Nama warung, dan tombol tutup kalau notanya dibuka dari layar HP pembeli. */
export function KepalaNota({
  namaWarung,
  tutup,
}: {
  namaWarung: string;
  tutup?: string;
}) {
  return (
    <header className="flex min-h-11 items-center gap-2.5 px-4 text-white">
      <GambarWarung ukuran={44} className="bg-kertas" />
      <p className="line-clamp-2 min-w-0 flex-1 text-base leading-tight font-semibold wrap-anywhere">
        {namaWarung}
      </p>
      {tutup && (
        <Link
          href={tutup}
          aria-label="Tutup nota"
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
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      )}
    </header>
  );
}
