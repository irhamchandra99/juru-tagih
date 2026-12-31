"use client";

import { skemaInputAgent } from "@juru-tagih/shared";
import Link from "next/link";
import { useId, useState } from "react";

import { HalamanBuku } from "@/components/halaman-buku";
import { Tombol } from "@/components/tombol";
import { pesanIsian } from "@/lib/catat";

const SARAN = "Tagih semua kasbon yang telat";

/** Halaman awal. Agent baru berjalan setelah tombolnya ditekan. */
export function FormulirInstruksi({
  awal,
  sibuk,
  onJalankan,
}: {
  awal: string;
  /** Agent dari tab ini masih bekerja, jadi yang baru harus menunggu. */
  sibuk: boolean;
  onJalankan: (instruksi: string) => void;
}) {
  const [instruksi, setInstruksi] = useState(awal);
  const id = useId();
  const kosong = !instruksi.trim();
  const galat = kosong
    ? undefined
    : pesanIsian(skemaInputAgent.shape.instruksi, instruksi);

  return (
    <>
      <h1 className="px-4 lg:flex lg:min-h-11 lg:items-center text-[29px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance text-white">
        Mau suruh agent apa?
      </h1>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!sibuk && !kosong && !galat) onJalankan(instruksi.trim());
        }}
        className="mt-5 mr-[22px] ml-6"
      >
        <HalamanBuku>
          <label htmlFor={id} className="block text-sm text-tinta-redup">
            Instruksi untuk agent
          </label>
          <textarea
            id={id}
            rows={3}
            placeholder="Tulis maumu"
            value={instruksi}
            onChange={(e) => setInstruksi(e.target.value)}
            aria-invalid={galat ? true : undefined}
            aria-describedby={galat ? `${id}-galat` : undefined}
            className="mt-1.5 block field-sizing-content max-h-60 min-h-[84px] w-full resize-none rounded-none border-0 border-b-2 border-garis-isian bg-transparent p-0 pb-2 text-lg leading-[1.4] font-medium outline-none placeholder:text-tinta-redup focus-visible:border-biru aria-invalid:border-merah"
          />
          {galat && (
            <p id={`${id}-galat`} className="mt-1.5 text-sm text-merah">
              {galat}
            </p>
          )}
          <button
            type="button"
            onClick={() => setInstruksi(SARAN)}
            className="mt-2.5 min-h-11 cursor-pointer rounded-[15px] bg-biru-pucat px-3.5 py-2 text-left font-medium transition duration-120 active:scale-97"
          >
            {SARAN}
          </button>
          <p className="mt-4 text-sm text-tinta-redup">
            Yang baru sekali telat langsung diingatkan (simulasi) pada jam
            08.00–20.00. Yang lain menunggu izinmu dulu.
          </p>
          {sibuk && (
            <p className="mt-4 text-sm">
              Agent masih mengerjakan instruksi sebelumnya.{" "}
              <Link
                href="/agent"
                className="-my-3 inline-block py-3 font-semibold text-biru underline underline-offset-2"
              >
                Lihat kerjanya
              </Link>
            </p>
          )}
          <Tombol
            type="submit"
            disabled={sibuk || kosong || galat !== undefined}
            className="mt-4 w-full"
          >
            {sibuk
              ? "Tunggu agent selesai"
              : kosong
                ? "Tulis instruksinya dulu"
                : galat
                  ? "Periksa instruksinya"
                  : "Suruh agent"}
          </Tombol>
        </HalamanBuku>
      </form>
    </>
  );
}
