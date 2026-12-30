"use client";

import { skemaInputKeputusanDraf, type DrafDenganInfo } from "@juru-tagih/shared";
import { Suspense, use, useRef, useState } from "react";

import { BilahBawah } from "@/components/bilah-bawah";
import { Tombol } from "@/components/tombol";
import { Turus } from "@/components/turus";
import { pesanIsian } from "@/lib/catat";
import { formatNomorWa } from "@/lib/format";
import {
  dalamJamKirim,
  faktaSurat,
  halanganSurat,
  type InfoPerOrang,
} from "@/lib/izin";

import { KertasSurat } from "./kertas-surat";
import type { PropsKeputusan } from "./ruang-izin";

type Props = PropsKeputusan & {
  draf: DrafDenganInfo;
  info: Promise<InfoPerOrang>;
};

/** Surat yang bisa dibaca, diubah, ditolak, atau disetujui. */
export function SuratDraf({
  draf,
  info,
  mengirim,
  galat,
  onHapusGalat,
  onPutuskan,
}: Props) {
  const [isi, setIsi] = useState(draf.isi);
  // Isi sebelum mulai diubah, untuk "Batal". Null berarti tidak sedang diubah.
  const [isiLama, setIsiLama] = useState<string | null>(null);
  const tombolSurat = useRef<HTMLDivElement>(null);

  const mengubah = isiLama !== null;
  const memproses = mengirim !== null;
  const berubah = isi.trim() !== draf.isi.trim();
  const galatIsi = berubah
    ? pesanIsian(skemaInputKeputusanDraf.shape.isi, isi)
    : undefined;
  const halangan = halanganSurat(draf);
  const pesan = (galat || halangan) && (
    <p
      role="alert"
      className="mb-3 rounded-[12px] bg-merah-pucat px-4 py-3 wrap-anywhere text-merah"
    >
      {galat ?? halangan}
      {halangan && " Suratnya tidak bisa dikirim, jadi tolak saja."}
    </p>
  );

  function selesaiUbah(isiAkhir: string) {
    setIsi(isiAkhir);
    setIsiLama(null);
    onHapusGalat();
    // Isiannya hilang, jadi fokusnya kembali ke tombol yang membukanya.
    requestAnimationFrame(() =>
      tombolSurat.current?.querySelector("button")?.focus(),
    );
  }

  return (
    <>
      <div className="px-[22px] pt-5">
        <KertasSurat
          draf={draf}
          nomor={
            <Suspense>
              <NomorWa info={info} id={draf.pelanggan_id} />
            </Suspense>
          }
          turus={
            <Suspense>
              <TurusTelat info={info} id={draf.pelanggan_id} />
            </Suspense>
          }
        >
          {mengubah ? (
            <>
              <label htmlFor="isi-surat" className="sr-only">
                Isi surat
              </label>
              <textarea
                id="isi-surat"
                autoFocus
                value={isi}
                readOnly={memproses}
                onChange={(e) => {
                  setIsi(e.target.value);
                  onHapusGalat();
                }}
                aria-invalid={galatIsi ? true : undefined}
                aria-describedby={galatIsi ? "galat-surat" : undefined}
                className="garis-surat block field-sizing-content min-h-[210px] w-full resize-none rounded-none border-0 p-0"
              />
            </>
          ) : (
            <p className="garis-surat min-h-[210px] wrap-anywhere whitespace-pre-wrap">
              {isi}
            </p>
          )}
          {galatIsi && (
            <p id="galat-surat" className="mt-2 text-sm text-merah">
              {galatIsi}
            </p>
          )}
        </KertasSurat>

        <div ref={tombolSurat} className="-mx-1.5 mt-5">
          {mengubah ? (
            <div className="flex gap-2">
              <Tombol
                ragam="putih"
                ukuran="sedang"
                disabled={memproses}
                onClick={() => selesaiUbah(isiLama)}
                className="flex-1"
              >
                Batal ubah
              </Tombol>
              <Tombol
                ragam="putih"
                ukuran="sedang"
                disabled={memproses || galatIsi !== undefined}
                onClick={() => selesaiUbah(isi)}
                className="flex-1 text-biru"
              >
                Selesai
              </Tombol>
            </div>
          ) : (
            <Tombol
              ragam="putih"
              ukuran="sedang"
              disabled={memproses}
              onClick={() => setIsiLama(isi)}
              className="w-full"
            >
              Ubah isi surat
            </Tombol>
          )}

          <div className="mt-3 flex flex-col gap-2 px-1 text-base wrap-anywhere">
            {draf.peringatan_jam && (
              <p className="rounded-[12px] bg-amber-pucat px-4 py-3 text-amber">
                {dalamJamKirim()
                  ? "Tadi ditahan karena di luar jam kirim 08.00–20.00. Sekarang sudah masuk jam kirim."
                  : "Sekarang di luar jam kirim 08.00–20.00. Kalau kamu setujui, suratnya tetap langsung dikirim."}
              </p>
            )}
            <Suspense fallback={<p>{faktaSurat(draf)}</p>}>
              <Fakta draf={draf} info={info} />
            </Suspense>
          </div>

          <p className="mt-5 text-center text-sm text-tinta-redup">
            Pengiriman ini simulasi.
          </p>
        </div>
      </div>

      {/* Salinan tak terlihat setinggi pesannya, supaya isi terbawah tidak tertutup. */}
      {pesan && (
        <div inert className="invisible px-4 lg:hidden">
          {pesan}
        </div>
      )}
      <BilahBawah>
        {pesan}
        <div className="flex gap-2">
          <Tombol
            ragam="bahaya"
            disabled={memproses}
            labelProses={mengirim === "tolak" && "Menolak…"}
            onClick={() => void onPutuskan({ keputusan: "tolak" })}
            className="min-w-[110px]"
          >
            Tolak
          </Tombol>
          <Tombol
            disabled={memproses || halangan !== null || galatIsi !== undefined}
            labelProses={mengirim === "setujui" && "Mengirim…"}
            onClick={() =>
              void onPutuskan({
                keputusan: "setujui",
                ...(berubah && { isi: isi.trim() }),
              })
            }
            className="min-w-0 flex-1 px-3"
          >
            Setujui dan kirim
          </Tombol>
        </div>
      </BilahBawah>
    </>
  );
}

type PropsInfo = { info: Promise<InfoPerOrang>; id: string };

function NomorWa({ info, id }: PropsInfo) {
  const orang = use(info)?.[id];
  return (
    orang && (
      <p className="text-tinta-redup">WA {formatNomorWa(orang.nomorWa)}</p>
    )
  );
}

function TurusTelat({ info, id }: PropsInfo) {
  const orang = use(info)?.[id];
  return orang && <Turus jumlah={orang.jumlahTelat} />;
}

function Fakta({
  draf,
  info,
}: {
  draf: DrafDenganInfo;
  info: Promise<InfoPerOrang>;
}) {
  return <p>{faktaSurat(draf, use(info)?.[draf.pelanggan_id])}</p>;
}
