"use client";

import { skemaInputBayar, type Tagihan } from "@juru-tagih/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { BilahBawah } from "@/components/bilah-bawah";
import { IsianRupiah } from "@/components/isian-rupiah";
import { LembarSobekan } from "@/components/lembar-sobekan";
import { Tombol } from "@/components/tombol";
import { pesanIsian } from "@/lib/catat";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

import { RincianNota } from "./rincian-nota";

type Pilihan = "separuh" | "lunas" | "lain";

type Props = {
  tagihan: Tagihan;
  /** Nominal yang baru saja masuk, atau null kalau sedang memilih. */
  dibayar: number | null;
  proses: "membayar" | "memeriksa" | null;
  galat: string | null;
  /** Jawaban pembayaran terakhir hilang, jadi harus diperiksa dulu. */
  belumPasti: boolean;
  onHapusGalat: () => void;
  onBayar: (nominal: number) => void;
  onPeriksa: () => void;
  onBayarLagi: () => void;
};

/** Nota yang masih punya sisa, dengan pilihan bayarnya. */
export function BayarNota({
  tagihan: t,
  dibayar,
  proses,
  galat,
  belumPasti,
  onHapusGalat,
  onBayar,
  onPeriksa,
  onBayarLagi,
}: Props) {
  const [dipilih, setDipilih] = useState<Pilihan>("separuh");
  const [lain, setLain] = useState<number | null>(null);

  const separuh = Math.ceil(t.sisa / 2);
  // Sisa Rp1 tidak bisa dibagi dua.
  const pilihan = dipilih === "separuh" && t.sisa < 2 ? "lunas" : dipilih;
  const nominal = { separuh, lunas: t.sisa, lain }[pilihan];
  const galatLain =
    lain === null
      ? undefined
      : lain > t.sisa
        ? `Paling banyak ${formatRupiah(t.sisa)}.`
        : pesanIsian(skemaInputBayar.shape.nominal, lain);
  const kurang =
    nominal === null
      ? "Isi nominalnya"
      : pilihan === "lain" && galatLain
        ? "Periksa nominalnya"
        : null;
  const terkunci = proses !== null || belumPasti;

  function pilih(nilai: Pilihan) {
    setDipilih(nilai);
    onHapusGalat();
  }

  const pesan = galat && (
    <p
      role="alert"
      className="mb-3 rounded-[12px] bg-merah-pucat px-4 py-3 wrap-anywhere text-merah"
    >
      {galat}
    </p>
  );

  return (
    <>
      <div className="px-[22px] pt-5">
        <LembarSobekan>
          <h1 className="line-clamp-3 text-sm wrap-anywhere text-tinta-redup">
            Sisa kasbon {t.nama_pelanggan}
          </h1>
          <p
            className={cn(
              "leading-[1.15] font-bold tracking-[-0.04em]",
              // Mulai 100 juta, ukuran biasa lebih lebar dari kertasnya.
              t.sisa >= 100_000_000
                ? "text-[clamp(28px,8.6vw,34px)]"
                : "text-[clamp(36px,10.7vw,42px)]",
            )}
          >
            {formatRupiah(t.sisa)}
          </p>
          <RincianNota tagihan={t} />
        </LembarSobekan>
      </div>

      {dibayar !== null ? (
        <TerimaKasih nama={t.nama_pelanggan} dibayar={dibayar} sisa={t.sisa} />
      ) : (
        <fieldset disabled={terkunci} className="mt-8 min-w-0 px-4">
          <legend className="mb-2.5 text-lg font-semibold">
            Mau bayar berapa?
          </legend>
          <div className="flex flex-col gap-2">
            {t.sisa > 1 && (
              <BarisBayar
                nilai="separuh"
                terpilih={pilihan}
                onPilih={pilih}
                judul="Cicil separuh"
                nominal={separuh}
              />
            )}
            <BarisBayar
              nilai="lunas"
              terpilih={pilihan}
              onPilih={pilih}
              judul="Langsung lunas"
              nominal={t.sisa}
            />
            <BarisBayar
              nilai="lain"
              terpilih={pilihan}
              onPilih={pilih}
              judul="Nominal lain"
            >
              {pilihan === "lain" && (
                <IsianRupiah
                  autoFocus
                  label="Mau bayar"
                  nilai={lain}
                  onUbah={(nilai) => {
                    setLain(nilai);
                    onHapusGalat();
                  }}
                  galat={galatLain}
                  keterangan={`Paling banyak ${formatRupiah(t.sisa)}`}
                  className="pr-4 pb-4 pl-[52px]"
                />
              )}
            </BarisBayar>
          </div>
        </fieldset>
      )}

      {/* Salinan tak terlihat setinggi pesannya, supaya isi terbawah tidak tertutup. */}
      {pesan && (
        <div inert className="invisible px-4 lg:hidden">
          {pesan}
        </div>
      )}
      <BilahBawah>
        {pesan}
        {dibayar !== null ? (
          <Tombol onClick={onBayarLagi} className="w-full">
            Bayar lagi
          </Tombol>
        ) : belumPasti ? (
          <Tombol
            labelProses={proses !== null && "Memeriksa…"}
            onClick={onPeriksa}
            className="w-full"
          >
            Periksa pembayaran
          </Tombol>
        ) : (
          <Tombol
            disabled={kurang !== null}
            labelProses={
              proses !== null &&
              (proses === "membayar" ? "Membayar…" : "Memeriksa…")
            }
            onClick={() => nominal !== null && onBayar(nominal)}
            className="w-full px-3"
          >
            {kurang ?? `Bayar ${formatRupiah(nominal ?? 0)}`}
          </Tombol>
        )}
        <p className="mt-2.5 text-center text-sm text-tinta-redup">
          Simulasi, tidak ada uang yang berpindah
        </p>
      </BilahBawah>
    </>
  );
}

function BarisBayar({
  nilai,
  terpilih,
  onPilih,
  judul,
  nominal,
  children,
}: {
  nilai: Pilihan;
  terpilih: Pilihan;
  onPilih: (nilai: Pilihan) => void;
  judul: string;
  nominal?: number;
  /** Isian tambahan di bawah pilihannya. */
  children?: ReactNode;
}) {
  const aktif = nilai === terpilih;
  return (
    <div
      className={cn(
        "rounded-[18px] bg-kertas",
        aktif && "ring-2 ring-biru ring-inset",
      )}
    >
      <label className="flex min-h-[60px] cursor-pointer items-center gap-3 px-4 py-2 text-base font-semibold">
        <input
          type="radio"
          name="jumlah-bayar"
          value={nilai}
          checked={aktif}
          onChange={() => onPilih(nilai)}
          className="size-6 shrink-0 cursor-[inherit] appearance-none rounded-full border-2 border-garis-isian bg-kertas checked:border-8 checked:border-biru"
        />
        <span className="min-w-0 flex-1">{judul}</span>
        {nominal !== undefined && (
          <span className="whitespace-nowrap">{formatRupiah(nominal)}</span>
        )}
      </label>
      {children}
    </div>
  );
}

function TerimaKasih({
  nama,
  dibayar,
  sisa,
}: {
  nama: string;
  dibayar: number;
  sisa: number;
}) {
  const judul = useRef<HTMLHeadingElement>(null);

  // Tombol bayarnya sudah berganti, jadi hasilnya yang mendapat fokus.
  useEffect(() => {
    judul.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="mt-9 px-6 text-center">
      <span className="inline-flex size-[60px] items-center justify-center rounded-full bg-hijau text-white">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2
        ref={judul}
        tabIndex={-1}
        className="mt-3 text-2xl leading-tight font-semibold tracking-[-0.02em] wrap-anywhere outline-none"
      >
        Terima kasih, {nama}
      </h2>
      <p className="mt-1 text-base">
        {formatRupiah(dibayar)} sudah masuk. Sisanya tinggal{" "}
        {formatRupiah(sisa)}.
      </p>
    </div>
  );
}
