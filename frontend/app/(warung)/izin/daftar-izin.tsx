"use client";

import type { DrafDenganInfo } from "@juru-tagih/shared";
import Link from "next/link";

import { GagalDraf } from "@/components/gagal-draf";
import { KertasMemuat, KertasPesan } from "@/components/keadaan";
import { useDraf } from "@/components/penyedia-draf";
import { TautanTombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import { alamatAgent } from "@/lib/alamat";
import { keteranganDraf, urutkanDraf } from "@/lib/draf";
import { formatRupiah } from "@/lib/format";
import { totalSisa } from "@/lib/izin";
import { cn } from "@/lib/utils";

/** Semua yang menunggu keputusan pemilik, level tertinggi di atas. */
export function DaftarIzin() {
  const { keadaan } = useDraf();
  const jumlah = keadaan.status === "berisi" ? keadaan.draf.length : 0;

  return (
    <>
      <h1 className="flex min-h-11 items-center px-4 text-[26px] leading-tight font-semibold tracking-[-0.03em] text-white">
        {jumlah > 0 ? `${jumlah} menunggu izinmu` : "Izin"}
      </h1>
      <div className="pt-5">
        {keadaan.status === "memuat" && <KertasMemuat baris={6} />}
        {keadaan.status === "gagal" && <GagalDraf pesan={keadaan.pesan} />}
        {keadaan.status === "berisi" &&
          (jumlah > 0 ? (
            <ul
              aria-label="Yang menunggu izin"
              className="mx-4 divide-y divide-garis rounded-[20px] bg-kertas px-2 py-1.5"
            >
              {urutkanDraf(keadaan.draf).map((d) => (
                <Baris key={d.id} draf={d} />
              ))}
            </ul>
          ) : (
            <KertasPesan judul="Tidak ada yang perlu diputuskan">
              <TautanTombol href={alamatAgent()}>Suruh agent nagih</TautanTombol>
            </KertasPesan>
          ))}
      </div>
    </>
  );
}

function Baris({ draf: d }: { draf: DrafDenganInfo }) {
  const [teks, warna] = keteranganDraf(d.jenis);
  const berisiko = d.jenis === "tindakan_berisiko";
  const sisa = berisiko ? totalSisa(d) : d.kasbon?.sisa;
  const tentang = berisiko
    ? `${d.kasbon_belum_lunas.length} kasbon belum lunas`
    : d.kasbon?.barang;

  return (
    <li>
      <Link
        href={`/izin/${d.id}`}
        className="flex min-h-[84px] items-center gap-3 rounded-[14px] px-2 py-2.5 hover:bg-biru-pucat"
      >
        <Wajah nama={d.nama_pelanggan} ukuran={46} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-base font-semibold">
              {d.nama_pelanggan}
            </span>
            {sisa !== undefined && (
              <span className="shrink-0 text-base font-semibold">
                {formatRupiah(sisa)}
              </span>
            )}
          </span>
          <span className={cn("block text-sm", warna)}>{teks}</span>
          {tentang && (
            <span className="block truncate text-sm text-tinta-redup">
              {tentang}
            </span>
          )}
        </span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0 text-tinta-redup"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </Link>
    </li>
  );
}
