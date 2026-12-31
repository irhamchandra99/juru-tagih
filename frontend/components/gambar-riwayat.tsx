import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Potongan SVG dari docs/desain/halaman-pelanggan.html dan catat.html. */
const GAMBAR = {
  uang: {
    latar: "bg-hijau-pucat",
    isi: (
      <>
        <rect x="11" y="16" width="26" height="17" rx="3" fill="#0B7A3B" />
        <circle cx="24" cy="24.5" r="4.5" fill="#E2F8E9" />
      </>
    ),
  },
  beras: {
    latar: "bg-amber-pucat",
    isi: (
      <>
        <path
          d="M15 14h18l3 22a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z"
          fill="#FFFFFF"
          stroke="#D9861F"
          strokeWidth="1.5"
        />
        <path d="M16 10h16l1 5H15z" fill="#D9861F" />
        <circle cx="24" cy="27" r="6" fill="#FFC83D" />
      </>
    ),
  },
  gas: {
    latar: "bg-hijau-pucat",
    isi: (
      <>
        <path d="M19 9h10v6H19z" fill="none" stroke="#1C7F4C" strokeWidth="2.5" />
        <rect x="12" y="15" width="24" height="22" rx="10" fill="#35B06C" />
        <path d="M15 36h18v4H15z" fill="#1C7F4C" />
        <path d="M12 25h24v4H12z" fill="#FFFFFF" fillOpacity=".55" />
      </>
    ),
  },
  telur: {
    latar: "bg-amber-pucat",
    isi: (
      <>
        <ellipse cx="19" cy="27" rx="7.5" ry="10" fill="#E3A15F" />
        <ellipse cx="30" cy="29" rx="7" ry="9" fill="#F2BD84" />
      </>
    ),
  },
  // Tidak ada di gambar. Kantong belanja untuk barang selain tiga di atas.
  belanja: {
    latar: "bg-biru-pucat",
    isi: (
      <>
        <path
          d="M18 19v-3a6 6 0 0 1 12 0v3"
          fill="none"
          stroke="#0A3BB8"
          strokeWidth="2.5"
        />
        <path d="M13 18h22l2 18a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#2B7DEB" />
      </>
    ),
  },
} satisfies Record<string, { latar: string; isi: ReactNode }>;

export type JenisGambar = keyof typeof GAMBAR;

/** Barang yang disebut paling awal menentukan gambarnya. */
export function gambarBarang(barang: string): JenisGambar {
  const cocok = /\b(beras|gas|telur)\b/i.exec(barang);
  return cocok ? (cocok[1].toLowerCase() as JenisGambar) : "belanja";
}

export function GambarRiwayat({
  jenis,
  ukuran = 38,
}: {
  jenis: JenisGambar;
  ukuran?: number;
}) {
  const { latar, isi } = GAMBAR[jenis];
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("shrink-0 rounded-[12px]", latar)}
    >
      {isi}
    </svg>
  );
}
