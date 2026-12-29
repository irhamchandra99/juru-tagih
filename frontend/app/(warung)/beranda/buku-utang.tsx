"use client";

import type { DrafDenganInfo } from "@juru-tagih/shared";
import { useState } from "react";

import { HalamanBuku } from "@/components/halaman-buku";
import { useDraf } from "@/components/penyedia-draf";
import { TautanTombol, Tombol } from "@/components/tombol";
import { Turus } from "@/components/turus";
import type { OrangUtang } from "@/lib/beranda";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";

import { BarisWajah } from "./baris-wajah";

const KELAS_TOMBOL = "h-12 w-full text-base";

/** Baris wajah dan halaman buku milik orang yang dipilih. */
export function BukuUtang({ orang }: { orang: OrangUtang[] }) {
  const [dipilih, setDipilih] = useState<string | null>(null);
  // Setelah reset semua id berganti, jadi pilihan lama kembali ke orang pertama.
  const kini = orang.find((o) => o.id === dipilih) ?? orang[0];

  return (
    <>
      <BarisWajah orang={orang} idTerpilih={kini.id} onPilih={setDipilih} />
      <div className="mt-4 mr-[22px] ml-6">
        <HalamanBuku>
          <div key={kini.id} className={cn(dipilih && "animate-balik")}>
            <IsiHalaman orang={kini} />
          </div>
        </HalamanBuku>
      </div>
    </>
  );
}

function IsiHalaman({ orang }: { orang: OrangUtang }) {
  const telat = orang.hariTelat > 0;
  const warna = orang.level === 3 ? "merah" : "amber";

  return (
    <>
      <div className="flex min-h-[66px] items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap gap-x-2 font-semibold">
            <span>{orang.nama}</span>
            <span
              className={cn(
                "whitespace-nowrap",
                !telat && "text-hijau",
                telat && (warna === "merah" ? "text-merah" : "text-amber"),
              )}
            >
              {telat ? `Telat ${orang.hariTelat} hari` : "Belum telat"}
            </span>
          </p>
          <p
            className={cn(
              "leading-[1.2] font-bold tracking-[-0.04em]",
              // Mulai satu juta, ukuran biasa menabrak turus.
              orang.sisa >= 1_000_000
                ? "text-[clamp(20px,6.2vw,24px)]"
                : "text-[clamp(30px,9.2vw,36px)]",
            )}
          >
            {formatRupiah(orang.sisa)}
          </p>
        </div>
        <div className="pt-1.5">
          {orang.jumlahTelat > 0 ? (
            <Turus
              jumlah={orang.jumlahTelat}
              ukuran={orang.jumlahTelat > 5 ? 24 : 46}
              warna={warna}
            />
          ) : (
            <span className="flex size-[46px] items-center justify-center rounded-full bg-hijau-pucat text-hijau">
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
          )}
        </div>
      </div>
      <div className="my-3 border-t-[1.5px] border-garis" />
      <Tindakan orang={orang} telat={telat} />
    </>
  );
}

/** Kalimat dan satu tombol, mengikuti draf yang ada dan keadaan orangnya. */
function Tindakan({ orang, telat }: { orang: OrangUtang; telat: boolean }) {
  const { keadaan, muatUlang } = useDraf();
  const [mencoba, setMencoba] = useState(false);

  const milikOrang =
    keadaan.status === "berisi"
      ? keadaan.draf.filter((d) => d.pelanggan_id === orang.id)
      : [];
  // Keputusan berisiko didahulukan. Selebihnya draf terbaru.
  const draf =
    milikOrang.find((d) => d.jenis === "tindakan_berisiko") ?? milikOrang[0];

  if (draf) {
    return (
      <>
        <Kalimat>{kalimatDraf(draf, orang)}</Kalimat>
        <TautanTombol href={`/izin/${draf.id}`} className={KELAS_TOMBOL}>
          {draf.jenis === "tindakan_berisiko"
            ? "Pilih tindakan"
            : "Baca suratnya"}
        </TautanTombol>
      </>
    );
  }

  if (!telat) {
    return (
      <>
        <Kalimat>
          Janji bayar {formatTanggal(orang.janjiTerdekat)}. Belum perlu
          diapa-apakan.
        </Kalimat>
        <TautanTombol href={`/pelanggan/${orang.id}`} className={KELAS_TOMBOL}>
          Lihat pelanggan
        </TautanTombol>
      </>
    );
  }

  if (keadaan.status === "gagal") {
    return (
      <>
        <Kalimat>
          <span role="alert">{keadaan.pesan}</span>
        </Kalimat>
        <Tombol
          labelProses={mencoba && "Mencoba lagi…"}
          onClick={async () => {
            setMencoba(true);
            await muatUlang();
            setMencoba(false);
          }}
          className={KELAS_TOMBOL}
        >
          Coba lagi
        </Tombol>
      </>
    );
  }

  return (
    <>
      <Kalimat>
        {orang.jumlahTelat === 1
          ? "Baru sekali lewat janji. Agent bisa siapkan pengingatnya."
          : `Sudah ${orang.jumlahTelat} kali lewat janji. Agent bisa siapkan ${
              orang.level === 3 ? "pilihan tindakannya" : "suratnya"
            }.`}
      </Kalimat>
      {keadaan.status === "memuat" ? (
        <Tombol disabled className={KELAS_TOMBOL}>
          Memeriksa surat…
        </Tombol>
      ) : (
        <TautanTombol href="/agent" className={KELAS_TOMBOL}>
          Suruh agent nagih
        </TautanTombol>
      )}
    </>
  );
}

function Kalimat({ children }: { children: React.ReactNode }) {
  return <p className="mb-3.5 min-h-[46px] text-base">{children}</p>;
}

function kalimatDraf(draf: DrafDenganInfo, orang: OrangUtang) {
  if (draf.jenis === "tindakan_berisiko") {
    return `Sudah ${orang.jumlahTelat} kali lewat janji. Mau diapakan, kamu yang tentukan.`;
  }
  if (draf.jenis === "pengingat_jam_tutup") {
    return "Agent sudah tulis pengingatnya, tapi di luar jam kirim. Kamu yang tentukan.";
  }
  return "Agent sudah tulis suratnya. Baca dulu sebelum dikirim.";
}
