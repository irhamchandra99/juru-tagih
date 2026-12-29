import {
  ambilRingkasanPelanggan,
  ambilRiwayatPelanggan,
} from "@juru-tagih/backend-data/queries/pelanggan";
import type { RiwayatPelanggan } from "@juru-tagih/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { KertasPesan } from "@/components/keadaan";
import { TautanTombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import {
  hitungTotalTelat,
  susunOrangUtang,
  susunUangMasuk,
} from "@/lib/beranda";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { wajibSesi } from "@/lib/sesi";
import { cn } from "@/lib/utils";

import { BukuUtang } from "./buku-utang";
import { KepalaBeranda } from "./kepala-beranda";

export const metadata: Metadata = { title: "Beranda - Juru Tagih" };

type Supabase = Awaited<ReturnType<typeof wajibSesi>>;

/** Pelanggan yang terhapus di tengah jalan dilewati. */
async function ambilSemuaRiwayat(supabase: Supabase, id: string[]) {
  const hasil = await Promise.all(
    id.map((satu) => ambilRiwayatPelanggan(supabase, satu)),
  );
  return hasil.filter((r) => r !== null);
}

export default async function Beranda() {
  const supabase = await wajibSesi();
  const pelanggan = await ambilRingkasanPelanggan(supabase);
  const utang = await ambilSemuaRiwayat(
    supabase,
    pelanggan.filter((p) => p.total_sisa > 0).map((p) => p.id),
  );

  const orang = susunOrangUtang(utang);
  const total = orang.reduce((jumlah, o) => jumlah + o.sisa, 0);
  const totalTelat = hitungTotalTelat(utang);

  return (
    <>
      <KepalaBeranda />
      <div className="mt-4 flex items-end justify-between gap-3 px-4 text-white">
        <div className="min-w-0">
          <p>Kasbon belum dibayar</p>
          <p
            className={cn(
              "leading-[1.12] font-bold tracking-[-0.04em]",
              // Mulai 100 juta, ukuran biasa menabrak tombol Catat.
              total >= 100_000_000
                ? "text-[clamp(24px,7.6vw,30px)]"
                : "text-[clamp(30px,10.2vw,40px)]",
            )}
          >
            {formatRupiah(total)}
          </p>
          <p className="mt-[3px]">
            {totalTelat > 0
              ? `${formatRupiah(totalTelat)} di antaranya telat`
              : "Tidak ada yang telat"}
          </p>
        </div>
        <Link
          href="/catat"
          className="flex size-[76px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-[22px] bg-kertas font-semibold text-tinta transition duration-120 active:scale-97"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          Catat
        </Link>
      </div>

      {orang.length > 0 ? (
        <>
          <div className="mt-3.5 flex h-11 items-center justify-between px-4 text-white">
            <h2 className="text-[17px] font-semibold">
              {orang.length} orang masih utang
            </h2>
            <Link
              href="/pelanggan"
              className="flex h-11 items-center font-medium underline focus-visible:outline-white"
            >
              Lihat semua
            </Link>
          </div>
          <BukuUtang orang={orang} />
        </>
      ) : (
        <div className="pt-8">
          {pelanggan.length === 0 ? (
            <KertasPesan judul="Belum ada kasbon">
              <TautanTombol href="/catat">Catat kasbon pertama</TautanTombol>
            </KertasPesan>
          ) : (
            <KertasPesan judul="Tidak ada yang masih utang">
              <TautanTombol href="/catat">Catat kasbon</TautanTombol>
            </KertasPesan>
          )}
        </div>
      )}

      {pelanggan.length > 0 && (
        <section aria-labelledby="judul-masuk" className="px-4 pt-[34px]">
          <Suspense
            fallback={
              <>
                <h2 id="judul-masuk" className="text-lg font-semibold">
                  Sudah masuk bulan ini
                </h2>
                <div role="status" className="mt-1">
                  <span className="sr-only">Memuat…</span>
                  <div className="h-16 border-b border-garis" />
                  <div className="h-16 border-b border-garis" />
                </div>
              </>
            }
          >
            <SudahMasuk
              supabase={supabase}
              utang={utang}
              idTanpaUtang={pelanggan
                .filter((p) => p.total_sisa === 0)
                .map((p) => p.id)}
            />
          </Suspense>
        </section>
      )}
    </>
  );
}

/**
 * Riwayat orang yang sudah lunas ikut dibaca. Tanpa itu, uang dari kasbon yang
 * baru dilunasi hilang dari jumlah bulan ini.
 */
async function SudahMasuk({
  supabase,
  utang,
  idTanpaUtang,
}: {
  supabase: Supabase;
  utang: RiwayatPelanggan[];
  idTanpaUtang: string[];
}) {
  const lunas = await ambilSemuaRiwayat(supabase, idTanpaUtang);
  const masuk = susunUangMasuk([...utang, ...lunas]);
  const jumlah = masuk.reduce((total, m) => total + m.nominal, 0);

  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="judul-masuk" className="text-lg font-semibold">
          Sudah masuk bulan ini
        </h2>
        {masuk.length > 0 && (
          <p className="text-sm whitespace-nowrap text-tinta-redup">
            {formatRupiah(jumlah)}
          </p>
        )}
      </div>
      {masuk.length > 0 && (
        <p className="text-sm text-tinta-redup">Pembayaran simulasi</p>
      )}
      {masuk.length === 0 ? (
        <p className="mt-2 text-tinta-redup">
          Belum ada pembayaran bulan ini.
        </p>
      ) : (
        <ul className="mt-1">
          {masuk.map((m) => (
            <li
              key={m.kunci}
              className="flex items-center gap-3 border-b border-garis py-2.5 last:border-b-0"
            >
              <Wajah nama={m.nama} ukuran={42} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-semibold">
                  {m.nama}
                </span>
                <span className="block text-sm text-tinta-redup">
                  {m.melunasi ? "Pelunasan" : "Cicilan"},{" "}
                  {formatTanggal(m.dibayarPada)}
                </span>
              </span>
              <span className="text-base font-semibold whitespace-nowrap text-hijau">
                +{formatRupiah(m.nominal)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
