"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { TaliNota } from "@/components/tali-nota";
import { Tombol } from "@/components/tombol";
import { Turus } from "@/components/turus";
import { Wajah } from "@/components/wajah";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { rapikanNama } from "@/lib/nama";
import type { BarisPelanggan } from "@/lib/pelanggan";
import { cn } from "@/lib/utils";

const KELAS_BULAT =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/18 transition duration-120 active:scale-97 hover:bg-white/25 focus-visible:outline-white";

function Ikon({ d }: { d: string }) {
  return (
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
      <path d={d} />
    </svg>
  );
}

/** Nota di tali dan daftar semua pelanggan. Selama mencari, talinya disembunyikan. */
export function DaftarPelanggan({
  pelanggan,
}: {
  pelanggan: BarisPelanggan[];
}) {
  const [dipilih, setDipilih] = useState<string | null>(null);
  const [mencari, setMencari] = useState(false);
  const [kata, setKata] = useState("");
  const daftar = useRef<HTMLUListElement>(null);
  const isian = useRef<HTMLInputElement>(null);

  const utang = pelanggan
    .filter((p) => p.sisa > 0)
    .sort((a, b) => b.sisa - a.sisa || a.nama.localeCompare(b.nama, "id"));
  const total = utang.reduce((jumlah, p) => jumlah + p.sisa, 0);
  // Setelah reset semua id berganti, jadi sorotan kembali ke utang terbesar.
  const sorotan = utang.find((p) => p.id === dipilih) ?? utang[0];

  const dicari = mencari ? rapikanNama(kata) : "";
  const tampil = pelanggan.filter((p) => rapikanNama(p.nama).includes(dicari));

  function sorot(id: string) {
    setDipilih(id);
    // Gulir dari JavaScript tidak ikut mati oleh aturan CSS.
    const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
    daftar.current
      ?.querySelector(`[data-id="${id}"]`)
      ?.scrollIntoView({
        block: "nearest",
        behavior: tenang ? "auto" : "smooth",
      });
  }

  function ubahMencari(buka: boolean) {
    setMencari(buka);
    setKata("");
  }

  return (
    <>
      <div className="flex items-center gap-2 px-4 text-white">
        <div className="min-w-0 flex-1">
          <h1 className="text-[clamp(22px,6.6vw,26px)] leading-[1.2] font-semibold tracking-[-0.03em]">
            {utang.length > 0
              ? `${utang.length} orang masih utang`
              : "Tidak ada yang masih utang"}
          </h1>
          {utang.length > 0 && <p>Semuanya {formatRupiah(total)}</p>}
        </div>
        <button
          type="button"
          aria-label={mencari ? "Tutup pencarian" : "Cari pelanggan"}
          aria-expanded={mencari}
          onClick={() => ubahMencari(!mencari)}
          className={KELAS_BULAT}
        >
          <Ikon
            d={
              mencari
                ? "M6 6l12 12M18 6L6 18"
                : "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4"
            }
          />
        </button>
        <Link
          href="/pelanggan/baru"
          aria-label="Tambah pelanggan"
          className={KELAS_BULAT}
        >
          <Ikon d="M12 5v14M5 12h14" />
        </Link>
      </div>

      {mencari ? (
        <div className="px-4 pt-5 pb-4">
          <label htmlFor="cari-nama" className="sr-only">
            Cari nama pelanggan
          </label>
          <input
            ref={isian}
            id="cari-nama"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoFocus
            placeholder="Tulis namanya"
            value={kata}
            onChange={(e) => setKata(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") ubahMencari(false);
            }}
            className="h-14 w-full rounded-full bg-kertas px-6 text-[17px] text-tinta placeholder:text-tinta-redup focus-visible:outline-white"
          />
        </div>
      ) : utang.length > 0 ? (
        <div className="pt-4 pb-3">
          <TaliNota
            label="Nota dari utang terbesar"
            nota={utang.map((p) => ({
              id: p.id,
              nama: p.nama,
              sisa: p.sisa,
              jumlahTelat: p.jumlahTelat,
              warnaTurus: p.level === 3 ? "merah" : "amber",
            }))}
            idTerpilih={sorotan?.id}
            onPilih={sorot}
          />
        </div>
      ) : (
        <div className="h-6" />
      )}

      <p role="status" className="sr-only">
        {dicari && `${tampil.length} pelanggan ditemukan`}
      </p>
      <div className="mx-4 rounded-[20px] bg-kertas p-2">
        {tampil.length > 0 ? (
          <ul ref={daftar} aria-label="Semua pelanggan">
            {tampil.map((p) => (
              <Baris
                key={p.id}
                pelanggan={p}
                disorot={!mencari && p.id === sorotan?.id}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-4 px-2.5 py-4">
            <p className="text-base wrap-anywhere">
              Tidak ada pelanggan bernama “{kata.trim()}”.
            </p>
            <Tombol
              onClick={() => {
                setKata("");
                isian.current?.focus();
              }}
            >
              Hapus pencarian
            </Tombol>
          </div>
        )}
      </div>
    </>
  );
}

function Baris({
  pelanggan: p,
  disorot,
}: {
  pelanggan: BarisPelanggan;
  disorot: boolean;
}) {
  const berat = p.level === 3 ? "merah" : "amber";
  const turus = <Turus jumlah={p.jumlahTelat} ukuran={14} warna={berat} />;
  // Di atas lima, turus di samping nama menghimpit namanya.
  const turusLebar = p.jumlahTelat > 5;
  const [keterangan, warna] =
    p.janjiTerdekat === null
      ? ["Tidak ada utang", "text-hijau"]
      : p.hariTelat > 0
        ? [
            `Telat ${p.hariTelat} hari`,
            berat === "merah" ? "text-merah" : "text-amber",
          ]
        : [`Janji bayar ${formatTanggal(p.janjiTerdekat)}`, "text-tinta-redup"];

  return (
    <li
      data-id={p.id}
      className="scroll-mt-4 scroll-mb-[calc(var(--jarak-menu)+110px)] lg:scroll-mb-4"
    >
      <Link
        href={`/pelanggan/${p.id}`}
        className={cn(
          "flex min-h-16 items-center gap-3 rounded-[14px] px-2.5 py-2 transition-colors duration-200",
          disorot ? "bg-biru-pucat" : "hover:bg-latar",
        )}
      >
        <Wajah nama={p.nama} ukuran={44} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-[9px]">
            <span className="truncate text-base font-semibold">{p.nama}</span>
            {!turusLebar && turus}
          </span>
          <span
            className={cn("flex flex-wrap items-center gap-x-2 text-sm", warna)}
          >
            {keterangan}
            {turusLebar && turus}
          </span>
        </span>
        <span className="text-base font-semibold whitespace-nowrap">
          {formatRupiah(p.sisa)}
        </span>
      </Link>
    </li>
  );
}
