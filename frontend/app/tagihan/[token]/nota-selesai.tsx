"use client";

import type { Tagihan } from "@juru-tagih/shared";
import { useEffect, useRef } from "react";

import { CapLunas } from "@/components/cap-lunas";
import { HalamanBuku } from "@/components/halaman-buku";
import { LembarSobekan } from "@/components/lembar-sobekan";
import { formatRupiah, formatTanggal } from "@/lib/format";

import { RincianNota } from "./rincian-nota";

/** Di atas kertas, karena latar birunya kurang kontras untuk teks kecil. */
function Simulasi() {
  return (
    <p className="mt-3 text-sm text-tinta-redup">
      Pembayaran di sini simulasi, tidak ada uang yang berpindah.
    </p>
  );
}

/** Kasbon yang sudah lunas, dengan cap di halaman bukunya. */
export function NotaLunas({
  tagihan: t,
  baruDibayar,
}: {
  tagihan: Tagihan;
  /** Baru saja dilunasi di sini, jadi hasilnya yang mendapat fokus. */
  baruDibayar: boolean;
}) {
  const judul = useRef<HTMLHeadingElement>(null);
  const terakhir = t.pembayaran.at(-1);

  useEffect(() => {
    if (baruDibayar) judul.current?.focus({ preventScroll: true });
  }, [baruDibayar]);

  return (
    <>
      <div className="px-6 pt-[22px] text-white">
        <h1
          ref={judul}
          tabIndex={-1}
          className="line-clamp-3 text-[34px] leading-[1.15] font-semibold tracking-[-0.03em] wrap-anywhere outline-none"
        >
          {t.nama_pelanggan} lunas
        </h1>
        <p className="mt-1.5 text-base">
          {baruDibayar && "Terima kasih. "}
          {formatRupiah(t.nominal)} lunas dalam {t.pembayaran.length} kali bayar
        </p>
      </div>
      <div className="mt-7 mr-[22px] ml-6">
        <HalamanBuku>
          <h2 className="text-xl leading-tight font-semibold wrap-anywhere">
            {t.nama_pelanggan}
          </h2>
          {terakhir && (
            <p className="text-sm text-tinta-redup">
              Lunas {formatTanggal(terakhir.dibayar_pada)}
            </p>
          )}
          <RincianNota tagihan={t} />
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-base font-semibold">Sisa</span>
            <CapLunas menghentak={baruDibayar} className="-my-2" />
            <span className="text-[32px] leading-tight font-bold tracking-[-0.03em]">
              {formatRupiah(t.sisa)}
            </span>
          </div>
          <Simulasi />
        </HalamanBuku>
      </div>
    </>
  );
}

/** Kasbon yang diikhlaskan warung. Sisanya tidak ditagih lagi. */
export function NotaIkhlas({ tagihan: t }: { tagihan: Tagihan }) {
  return (
    <div className="px-[22px] pt-5">
      <LembarSobekan>
        <p className="line-clamp-3 text-sm wrap-anywhere text-tinta-redup">
          Kasbon {t.nama_pelanggan}
        </p>
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">
          Sudah diikhlaskan
        </h1>
        <p className="mt-1.5 text-base">
          Sisa {formatRupiah(t.sisa)} tidak perlu dibayar lagi.
        </p>
        <RincianNota tagihan={t} />
        <Simulasi />
      </LembarSobekan>
    </div>
  );
}
