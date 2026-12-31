"use client";

import type { DrafDenganInfo } from "@juru-tagih/shared";
import { useEffect, useRef, useState } from "react";

import { HalamanBuku } from "@/components/halaman-buku";
import { KepalaLayar } from "@/components/kepala-layar";
import { TautanTombol, Tombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import { jelaskanPutusan, type Putusan } from "@/lib/izin";
import { cn } from "@/lib/utils";

import { KertasSurat } from "./kertas-surat";
import type { PanelIzin } from "./ruang-izin";

type Props = {
  putusan: Putusan;
  /** Draf lain yang masih menunggu. */
  berikutnya?: DrafDenganInfo;
  panel?: PanelIzin;
};

/** Tampil hanya setelah server menjawab berhasil. */
export function HasilPutusan({ putusan, berikutnya, panel }: Props) {
  const { draf, hasil } = putusan;
  const { judul, isi } = jelaskanPutusan(putusan);
  const suratTerkirim =
    hasil.pesan !== null && draf.jenis !== "tindakan_berisiko";
  // Setelah surat terbang, tombolnya ada di bagian biru pekat.
  const ragam = suratTerkirim ? "putih" : "utama";
  const [terbang, setTerbang] = useState(suratTerkirim);
  const judulHasil = useRef<HTMLHeadingElement>(null);

  // Tombol yang ditekan sudah hilang, jadi hasilnya yang mendapat fokus.
  useEffect(() => {
    judulHasil.current?.focus({ preventScroll: true });
  }, []);

  const kepala = (
    <h2
      ref={judulHasil}
      tabIndex={-1}
      className="mt-3.5 text-2xl leading-tight font-semibold tracking-[-0.02em] wrap-anywhere outline-none"
    >
      {judul}
    </h2>
  );

  return (
    <>
      {panel ? (
        <KepalaLayar judul="Izin" tingkat="h2" />
      ) : (
        <KepalaLayar judul="Izin" kembali="/izin" />
      )}
      {suratTerkirim ? (
        // Suratnya menutupi hasil, lalu terbang. Miringnya tidak boleh melebarkan layar.
        <div className="grid overflow-x-clip px-[22px] pt-5 *:[grid-area:1/1]">
          <div className="self-start pt-4 text-center text-white">
            <Wajah
              nama={draf.nama_pelanggan}
              ukuran={84}
              className="mx-auto"
            />
            {kepala}
            <p className="mt-1 text-base">{isi}</p>
          </div>
          {terbang && (
            <div
              inert
              className="z-10 animate-terbang"
              onAnimationEnd={() => setTerbang(false)}
            >
              <KertasSurat draf={draf}>
                <p className="garis-surat min-h-[210px] wrap-anywhere whitespace-pre-wrap">
                  {hasil.draf.isi}
                </p>
              </KertasSurat>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 mr-[22px] ml-6">
          <HalamanBuku className="flex min-h-[260px] flex-col items-center justify-center text-center">
            <Wajah nama={draf.nama_pelanggan} ukuran={84} />
            {kepala}
            <p className="mt-1 text-base wrap-anywhere text-tinta-redup">
              {isi}
            </p>
            {hasil.pesan && (
              <p className="mt-4 w-full border-t-[1.5px] border-garis pt-4 text-left text-base wrap-anywhere whitespace-pre-wrap">
                {hasil.pesan.isi}
              </p>
            )}
          </HalamanBuku>
        </div>
      )}

      {!terbang && (
        <div className="mt-7 flex flex-col gap-2 px-4">
          {berikutnya && panel ? (
            <Tombol
              ragam={ragam}
              onClick={() => panel.onLanjut(berikutnya.id)}
              className="w-full gap-2.5"
            >
              <IsiLanjut nama={berikutnya.nama_pelanggan} />
            </Tombol>
          ) : berikutnya ? (
            <TautanTombol
              href={`/izin/${berikutnya.id}`}
              ragam={ragam}
              className="w-full gap-2.5"
            >
              <IsiLanjut nama={berikutnya.nama_pelanggan} />
            </TautanTombol>
          ) : (
            <>
              <p className={cn("mb-1 text-center text-base", suratTerkirim && "text-white")}>
                Tidak ada lagi yang perlu diputuskan.
              </p>
              {!panel && (
                <TautanTombol href="/beranda" ragam={ragam} className="w-full">
                  Kembali ke Beranda
                </TautanTombol>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}

function IsiLanjut({ nama }: { nama: string }) {
  return (
    <>
      <Wajah nama={nama} ukuran={34} className="size-[34px]" />
      <span className="truncate">Lanjut ke {nama}</span>
    </>
  );
}
