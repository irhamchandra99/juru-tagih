import { ambilRiwayatPelanggan } from "@juru-tagih/backend-data/queries/pelanggan";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GambarRiwayat, gambarBarang } from "@/components/gambar-riwayat";
import { HalamanBuku } from "@/components/halaman-buku";
import { KepalaLayar } from "@/components/kepala-layar";
import { Turus } from "@/components/turus";
import { Wajah } from "@/components/wajah";
import { alamatPembeli } from "@/lib/alamat";
import { susunOrangUtang } from "@/lib/beranda";
import { formatNomorWa, formatRupiah, formatTanggal } from "@/lib/format";
import {
  hitungKemajuan,
  jelaskanLevel,
  susunRiwayat,
  type BarisRiwayat,
} from "@/lib/pelanggan";
import { wajibSesi } from "@/lib/sesi";
import { cn } from "@/lib/utils";

import { TindakanPelanggan } from "./tindakan-pelanggan";

export const metadata: Metadata = { title: "Halaman pelanggan - Juru Tagih" };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function HalamanPelanggan({
  params,
}: PageProps<"/pelanggan/[id]">) {
  const { id } = await params;
  const supabase = await wajibSesi();
  // Database melempar error untuk id yang bukan UUID.
  const pelanggan = UUID.test(id)
    ? await ambilRiwayatPelanggan(supabase, id)
    : null;
  if (!pelanggan) notFound();

  const { nama, total_sisa: sisa, jumlah_telat: jumlahTelat } = pelanggan;
  const [utang] = susunOrangUtang([pelanggan]);
  const kemajuan = hitungKemajuan(pelanggan);
  const riwayat = susunRiwayat(pelanggan);
  const dihentikan = pelanggan.status === "dihentikan";
  // Di atas lima, turus di samping nama menghimpit namanya.
  const turusLebar = jumlahTelat > 5;
  const berat = pelanggan.level === 3 ? "merah" : "amber";

  const [keterangan, warna] = !utang
    ? ["Tidak ada utang", "text-hijau"]
    : utang.hariTelat > 0
      ? [
          `Telat ${utang.hariTelat} hari`,
          berat === "merah" ? "text-merah" : "text-amber",
        ]
      : [`Janji bayar ${formatTanggal(utang.janjiTerdekat)}`, "text-hijau"];

  return (
    <>
      <KepalaLayar judul={`Halaman ${nama}`} kembali="/pelanggan">
        <Link
          href={alamatPembeli(id)}
          aria-label={`Lihat pesan untuk ${nama}`}
          className="flex size-11 items-center justify-center rounded-full bg-white/18 transition duration-120 active:scale-97 hover:bg-white/25 focus-visible:outline-white"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5" />
          </svg>
        </Link>
      </KepalaLayar>

      <div className="mt-5 mr-[22px] ml-6">
        <HalamanBuku>
          <div className="flex items-center gap-2 min-[380px]:gap-3">
            <Wajah nama={nama} ukuran={54} />
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] leading-[1.3] font-semibold wrap-anywhere">
                {nama}
              </h2>
              <p className="text-[13px] text-tinta-redup min-[380px]:text-sm">
                WA {formatNomorWa(pelanggan.nomor_wa)}
              </p>
            </div>
            {!turusLebar && (
              <Turus jumlah={jumlahTelat} ukuran={40} warna={berat} />
            )}
          </div>
          {(turusLebar || dihentikan) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              {turusLebar && (
                <Turus jumlah={jumlahTelat} ukuran={24} warna={berat} />
              )}
              {dihentikan && (
                <p className="rounded-full bg-amber-pucat px-3 py-1 text-sm font-semibold text-amber">
                  Kasbon baru distop
                </p>
              )}
            </div>
          )}

          <p className="mt-3 text-sm">
            <span
              className={cn(
                "font-semibold",
                pelanggan.level === 0 && "text-hijau",
                (pelanggan.level === 1 || pelanggan.level === 2) &&
                  "text-amber",
                pelanggan.level === 3 && "text-merah",
              )}
            >
              Level {pelanggan.level}.
            </span>{" "}
            {jelaskanLevel(pelanggan.level, jumlahTelat)}
          </p>

          <div className="mt-3.5 flex flex-wrap items-end justify-between gap-x-1">
            <div>
              <p className="text-sm text-tinta-redup">Sisa utang</p>
              <p
                className={cn(
                  "leading-[1.15] font-bold tracking-[-0.04em]",
                  // Mulai 100 juta, ukuran biasa lebih lebar dari kertasnya.
                  sisa >= 100_000_000
                    ? "text-[clamp(26px,8vw,32px)]"
                    : "text-[clamp(32px,9.7vw,38px)]",
                )}
              >
                {formatRupiah(sisa)}
              </p>
            </div>
            <p className={cn("pb-[7px] text-sm font-semibold", warna)}>
              {keterangan}
            </p>
          </div>

          {kemajuan && (
            <>
              <div
                aria-hidden="true"
                className="mt-3 h-2 overflow-hidden rounded-full bg-garis"
              >
                <div
                  className="h-full rounded-full bg-hijau"
                  style={{
                    width: `${(kemajuan.dibayar / kemajuan.total) * 100}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-sm text-tinta-redup">
                {formatRupiah(kemajuan.dibayar)} dari{" "}
                {formatRupiah(kemajuan.total)} sudah dibayar
              </p>
            </>
          )}

          <h3 className="sr-only">Riwayat</h3>
          {riwayat.length > 0 ? (
            <>
              <ul className="mt-3.5 border-t-[1.5px] border-garis">
                {riwayat.map((r) => (
                  <Baris key={r.kunci} riwayat={r} />
                ))}
              </ul>
              {riwayat.some((r) => r.jenis === "pembayaran") && (
                <p className="mt-2.5 text-sm text-tinta-redup">
                  Semua pembayaran di sini simulasi.
                </p>
              )}
            </>
          ) : (
            <p className="mt-3.5 border-t-[1.5px] border-garis pt-3.5 text-base">
              Belum ada kasbon.
            </p>
          )}
        </HalamanBuku>
      </div>

      <TindakanPelanggan
        id={id}
        nama={nama}
        adaTelat={utang !== undefined && utang.hariTelat > 0}
        dihentikan={dihentikan}
      />
    </>
  );
}

function Baris({ riwayat: r }: { riwayat: BarisRiwayat }) {
  const bayar = r.jenis === "pembayaran";
  return (
    <li className="flex min-h-14 items-center gap-[11px] border-b-[1.5px] border-garis py-2">
      <GambarRiwayat jenis={bayar ? "uang" : gambarBarang(r.barang)} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 leading-[1.3] font-semibold wrap-anywhere">
          {bayar ? (r.melunasi ? "Pelunasan" : "Cicilan") : r.barang}
        </p>
        <p className="text-sm text-tinta-redup">
          {formatTanggal(r.waktu)}
        </p>
      </div>
      <div className="text-right whitespace-nowrap">
        <p className={cn("font-semibold", bayar && "text-hijau")}>
          {formatRupiah(bayar ? -r.nominal : r.nominal)}
        </p>
        {!bayar && r.status !== "belum_lunas" && (
          <p
            className={cn(
              "text-sm",
              r.status === "lunas" ? "text-hijau" : "text-tinta-redup",
            )}
          >
            {r.status === "lunas" ? "Lunas" : "Diikhlaskan"}
          </p>
        )}
      </div>
    </li>
  );
}
