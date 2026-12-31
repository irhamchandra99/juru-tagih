import type { ReactNode } from "react";

import { pisahSapaan } from "@/lib/nama";
import { cn } from "@/lib/utils";

/** Sembilan ilustrasi dari docs/desain/tambah-pelanggan.html. */
const GAMBAR = {
  kakek: {
    latar: "#C9DCFB",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#2E9E6B" />
        <path d="M20.5 30h7v7h-7z" fill="#C98A5B" />
        <path d="M14 24c-1-9 4-13 10-13s11 4 10 13z" fill="#A9AFBA" />
        <ellipse cx="24" cy="24" rx="8.8" ry="9.2" fill="#C98A5B" />
        <path d="M15.3 21c2-5 6-6 9-5.5s6 1.5 8.2 5.5c1-6-2.5-9.5-8.5-9.5s-10 3.5-8.7 9.5z" fill="#A9AFBA" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M21 28.5c1.8 1.6 4.2 1.6 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  peci: {
    latar: "#BFE3D0",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#F4F6FA" />
        <path d="M20.5 30h7v7h-7z" fill="#D79A6C" />
        <ellipse cx="24" cy="23" rx="9" ry="10" fill="#D79A6C" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M14.8 18.5l1-8.2c5-1.8 11.4-1.8 16.4 0l1 8.2c-5.5-1.6-12.9-1.6-18.4 0z" fill="#1E1E26" />
        <g fill="none" stroke="#1E1E26" strokeWidth="1.3">
        <circle cx="20" cy="23.5" r="3" />
        <circle cx="28" cy="23.5" r="3" />
        <path d="M23 23.5h2" />
        </g>
        <path d="M21 29.5c1.8 1.5 4.2 1.5 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  topiBiru: {
    latar: "#FFD9A8",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#E2553D" />
        <path d="M20.5 30h7v7h-7z" fill="#C98A5B" />
        <ellipse cx="24" cy="23" rx="9" ry="10" fill="#C98A5B" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M15 19c0-7 4-11 9-11s9 4 9 11z" fill="#1155D9" />
        <path d="M31 17h7a1.5 1.5 0 0 1 0 3H15v-3z" fill="#0A3BA6" />
        <path d="M19.5 28.5c1.5-1.6 3.5-1.6 4.5-.4 1-1.2 3-1.2 4.5.4-1.5 1.2-3.5 1.3-4.5.5-1 .8-3 .7-4.5-.5z" fill="#2B2B33" />
      </>
    ),
  },
  topiHijau: {
    latar: "#D5E6C9",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#FFC83D" />
        <path d="M20.5 30h7v7h-7z" fill="#C98A5B" />
        <ellipse cx="24" cy="23" rx="9" ry="10" fill="#C98A5B" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M15 19c0-7 4-11 9-11s9 4 9 11z" fill="#1C8C6E" />
        <path d="M31 17h7a1.5 1.5 0 0 1 0 3H15v-3z" fill="#126650" />
        <path d="M19.5 28.5c1.5-1.6 3.5-1.6 4.5-.4 1-1.2 3-1.2 4.5.4-1.5 1.2-3.5 1.3-4.5.5-1 .8-3 .7-4.5-.5z" fill="#2B2B33" />
      </>
    ),
  },
  rambutHitam: {
    latar: "#F3D3C4",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#A8472F" />
        <path d="M20.5 30h7v7h-7z" fill="#C98A5B" />
        <path d="M14 24c-1-9 4-13 10-13s11 4 10 13z" fill="#33343D" />
        <ellipse cx="24" cy="24" rx="8.8" ry="9.2" fill="#C98A5B" />
        <path d="M15.3 21c2-5 6-6 9-5.5s6 1.5 8.2 5.5c1-6-2.5-9.5-8.5-9.5s-10 3.5-8.7 9.5z" fill="#33343D" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M21 28.5c1.8 1.6 4.2 1.6 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  kerudungUngu: {
    latar: "#F9C9D4",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#7B3FA0" />
        <path d="M12 27c0-11 4.5-18 12-18s12 7 12 18c0 6-1 10-3 13H15c-2-3-3-7-3-13z" fill="#7B3FA0" />
        <ellipse cx="24" cy="24" rx="7.6" ry="8.6" fill="#E0A67C" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M21 28.5c1.8 1.6 4.2 1.6 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  kerudungToska: {
    latar: "#CFE0FB",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#0F8A86" />
        <path d="M12 27c0-11 4.5-18 12-18s12 7 12 18c0 6-1 10-3 13H15c-2-3-3-7-3-13z" fill="#0F8A86" />
        <ellipse cx="24" cy="24" rx="7.6" ry="8.6" fill="#E0A67C" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M21 28.5c1.8 1.6 4.2 1.6 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  kerudungOranye: {
    latar: "#CDEDE6",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#D9861F" />
        <path d="M12 27c0-11 4.5-18 12-18s12 7 12 18c0 6-1 10-3 13H15c-2-3-3-7-3-13z" fill="#D9861F" />
        <ellipse cx="24" cy="24" rx="7.6" ry="8.6" fill="#EBB78D" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M21 28.5c1.8 1.6 4.2 1.6 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  peciBiru: {
    latar: "#FFE0B0",
    gambar: (
      <>
        <path d="M7 48c0-9 7-13 17-13s17 4 17 13z" fill="#2B7DEB" />
        <path d="M20.5 30h7v7h-7z" fill="#D79A6C" />
        <ellipse cx="24" cy="23" rx="9" ry="10" fill="#D79A6C" />
        <circle cx="20.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <circle cx="27.5" cy="23.5" r="1.2" fill="#1E1E26" />
        <path d="M14.8 18.5l1-8.2c5-1.8 11.4-1.8 16.4 0l1 8.2c-5.5-1.6-12.9-1.6-18.4 0z" fill="#1E1E26" />
        <g fill="none" stroke="#1E1E26" strokeWidth="1.3">
        <circle cx="20" cy="23.5" r="3" />
        <circle cx="28" cy="23.5" r="3" />
        <path d="M23 23.5h2" />
        </g>
        <path d="M21 29.5c1.8 1.5 4.2 1.5 6 0" fill="none" stroke="#7A4526" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
} satisfies Record<string, { latar: string; gambar: ReactNode }>;

type NamaGambar = keyof typeof GAMBAR;

const WAJAH_DEMO = new Map<string, NamaGambar>([
  ["pak joko", "topiBiru"],
  ["pak budi", "peci"],
  ["bu sari", "kerudungUngu"],
  ["pak dedi", "kakek"],
  ["bu rina", "kerudungOranye"],
]);

/** Untuk nama lain. Tidak memuat wajah milik lima nama demo. */
const KELOMPOK: Record<"perempuan" | "laki-laki", NamaGambar[]> = {
  perempuan: ["kerudungToska"],
  "laki-laki": ["topiHijau", "rambutHitam", "peciBiru"],
};

/** FNV-1a. Nama yang sama selalu menghasilkan angka yang sama. */
function hash(teks: string) {
  let nilai = 0x811c9dc5;
  for (const huruf of teks) {
    nilai = Math.imul(nilai ^ huruf.codePointAt(0)!, 0x01000193);
  }
  return nilai >>> 0;
}

function pilihGambar(nama: string): NamaGambar | null {
  const kunci = nama.trim().replace(/\s+/g, " ").toLowerCase();
  const demo = WAJAH_DEMO.get(kunci);
  if (demo) return demo;

  const { kelompok } = pisahSapaan(nama);
  if (!kelompok) return null;
  const pilihan = KELOMPOK[kelompok];
  return pilihan[hash(kunci) % pilihan.length];
}

type Props = {
  nama: string;
  /** Lebar dan tinggi dalam px. */
  ukuran?: number;
  className?: string;
};

/**
 * Wajah pelanggan, ditentukan dari namanya.
 * Hanya hiasan, jadi namanya harus tetap tertulis di dekatnya.
 */
export function Wajah({ nama, ukuran = 48, className }: Props) {
  const pilihan = pilihGambar(nama);

  if (!pilihan) {
    const inisial = Array.from(nama.trim())[0]?.toUpperCase() ?? "?";
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full bg-kuning leading-none font-semibold text-tinta",
          className,
        )}
        style={{ width: ukuran, height: ukuran, fontSize: ukuran * 0.42 }}
      >
        {inisial}
      </span>
    );
  }

  const { latar, gambar } = GAMBAR[pilihan];
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("block shrink-0 rounded-full", className)}
      style={{ background: latar }}
    >
      {gambar}
    </svg>
  );
}
