import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { CapLunas } from "@/components/cap-lunas";
import { HalamanBuku } from "@/components/halaman-buku";
import { KepalaLayar } from "@/components/kepala-layar";
import { LembarSobekan } from "@/components/lembar-sobekan";
import { Logo } from "@/components/logo";
import { MenuBawah } from "@/components/menu-bawah";
import { MenuSamping } from "@/components/menu-samping";
import { NotaGantung, type DataNota } from "@/components/nota-gantung";
import { TautanTombol, Tombol } from "@/components/tombol";
import { Turus } from "@/components/turus";
import { Wajah } from "@/components/wajah";
import { formatRupiah, formatRupiahPendek, formatTanggal } from "@/lib/format";

import { ContohIsian, ContohProses, ContohTali } from "./contoh-interaktif";

export const metadata: Metadata = { title: "Contoh gaya, Juru Tagih" };

const NAMA_DEMO = ["Pak Joko", "Pak Budi", "Bu Sari", "Pak Dedi", "Bu Rina"];
const NAMA_LAIN = [
  "Mas Eko",
  "Pak Slamet",
  "Bu Wati",
  "Mbak Ayu",
  "Bang Ucok",
  "Lastri",
];

const NOTA: DataNota[] = [
  {
    id: "1",
    nama: "Pak Joko",
    sisa: 500_000,
    jumlahTelat: 5,
    warnaTurus: "merah",
  },
  { id: "2", nama: "Pak Dedi", sisa: 150_000, jumlahTelat: 0 },
  { id: "3", nama: "Pak Budi", sisa: 120_000, jumlahTelat: 3 },
  { id: "4", nama: "Pak Slamet", sisa: 90_000, jumlahTelat: 1 },
  { id: "5", nama: "Bu Wati", sisa: 72_000, jumlahTelat: 0 },
  {
    id: "6",
    nama: "Bu Siti Nurhaliza",
    sisa: 1_075_000,
    jumlahTelat: 7,
    warnaTurus: "merah",
  },
  { id: "7", nama: "Lastri", sisa: 5_000, jumlahTelat: 2 },
];

const SURAT =
  "Halo Pak Budi, terima kasih sudah mencicil. Sisa kasbon beras dan minyak tinggal Rp120.000. Kalau berkenan, bisa dibayar 2 kali Rp60.000, tanggal 2 dan 9 Januari ya, Pak.";

const RIWAYAT = [
  { nama: "Cicilan", tanggal: "2026-12-22", nominal: -30_000 },
  { nama: "Cicilan", tanggal: "2026-12-16", nominal: -50_000 },
  { nama: "Beras dan minyak", tanggal: "2026-11-28", nominal: 200_000 },
  { nama: "Pelunasan", tanggal: "2026-11-23", nominal: -140_000 },
  { nama: "Gas dan mi instan", tanggal: "2025-11-01", nominal: 140_000 },
];

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 px-4 text-lg font-semibold">{judul}</h2>
      {children}
    </section>
  );
}

function DaftarWajah({ nama }: { nama: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-4">
      {nama.map((n) => (
        <li key={n} className="flex w-[72px] flex-col items-center gap-1.5">
          <Wajah nama={n} ukuran={56} />
          <span className="text-center text-[13px]">{n}</span>
        </li>
      ))}
    </ul>
  );
}

/** Halaman sementara untuk memeriksa komponen. Tidak ada di production. */
export default function Gaya() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[690px] bg-(image:--gradasi)"
      />
      <div className="relative mx-auto flex max-w-[1100px] gap-7 pt-(--jarak-atas) lg:px-8 lg:pt-7">
        <MenuSamping jumlahDraf={2} lokasi="/agent" />
        <main className="mx-auto w-full max-w-[480px] min-w-0 pb-40">
          <KepalaLayar judul="Contoh gaya" kembali="/">
            1 dari 2
          </KepalaLayar>
          <div className="mt-6 px-6 text-white">
            <Logo />
          </div>

          <div className="mt-6">
            <ContohTali nota={NOTA} />
          </div>

          <Bagian judul="Halaman buku pendek">
            <div className="mr-[22px] ml-6">
              <HalamanBuku className="pr-[18px] pl-[34px]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      Pak Joko{" "}
                      <span className="ml-1 text-merah">Telat 61 hari</span>
                    </p>
                    <p className="text-4xl leading-[1.2] font-bold tracking-[-0.04em]">
                      {formatRupiah(500_000)}
                    </p>
                  </div>
                  <Turus
                    jumlah={5}
                    ukuran={40}
                    warna="merah"
                    className="mt-1.5"
                  />
                </div>
                <p className="mt-3 border-t-[1.5px] pt-3 text-base">
                  Sudah 5 kali lewat janji. Mau diapakan, kamu yang tentukan.
                </p>
              </HalamanBuku>
            </div>
          </Bagian>

          <Bagian judul="Halaman buku panjang">
            <div className="mr-[22px] ml-6">
              <HalamanBuku>
                <div className="flex items-center gap-3">
                  <Wajah nama="Pak Budi" ukuran={54} />
                  <div className="flex-1">
                    <p className="text-[17px] leading-[1.3] font-semibold">
                      Pak Budi
                    </p>
                    <p className="text-sm text-tinta-redup">
                      WA 0800-0000-0002
                    </p>
                  </div>
                  <Turus jumlah={3} ukuran={40} warna="amber" />
                </div>
                <ul className="mt-3.5 border-t-[1.5px]">
                  {[...RIWAYAT, ...RIWAYAT].map((r, i) => (
                    <li
                      key={i}
                      className="flex h-14 items-center justify-between gap-3 border-b-[1.5px]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">
                          {r.nama}
                        </span>
                        <span className="block text-[13px] text-tinta-redup">
                          {formatTanggal(r.tanggal)}
                        </span>
                      </span>
                      <span
                        className={
                          r.nominal < 0
                            ? "font-semibold text-hijau"
                            : "font-semibold"
                        }
                      >
                        {formatRupiah(r.nominal)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex items-center justify-between">
                  <span className="text-base font-semibold">Sisa</span>
                  <CapLunas />
                  <span className="text-[32px] font-bold tracking-[-0.03em]">
                    {formatRupiah(0)}
                  </span>
                </div>
              </HalamanBuku>
            </div>
          </Bagian>

          <Bagian judul="Turus 1 sampai 7">
            <ul className="mx-4 grid grid-cols-2 gap-x-6 gap-y-5 rounded-[20px] bg-kertas p-5">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <li key={n} className="flex items-center gap-3">
                  <span className="w-3 text-sm text-tinta-redup">{n}</span>
                  <Turus jumlah={n} warna={n < 4 ? "amber" : "merah"} />
                  <Turus
                    jumlah={n}
                    ukuran={40}
                    warna={n < 4 ? "amber" : "merah"}
                  />
                </li>
              ))}
            </ul>
          </Bagian>

          <Bagian judul="Wajah">
            <div className="mx-4 rounded-[20px] bg-kertas p-4">
              <h3 className="mb-3 text-sm text-tinta-redup">Lima nama demo</h3>
              <DaftarWajah nama={NAMA_DEMO} />
              <h3 className="mt-6 mb-3 text-sm text-tinta-redup">
                Enam nama lain
              </h3>
              <DaftarWajah nama={NAMA_LAIN} />
            </div>
          </Bagian>

          <Bagian judul="Lembar sobekan">
            <div className="mx-[22px]">
              <LembarSobekan>
                <p className="text-sm text-tinta-redup">Untuk</p>
                <p className="text-[22px] leading-tight font-semibold">
                  Pak Budi
                </p>
                <p className="garis-surat mt-3.5 min-h-[210px]">{SURAT}</p>
                <div className="mt-3.5 flex items-center justify-between">
                  <span className="font-semibold">Warung Demo</span>
                  <span className="flex items-center gap-2 text-amber">
                    <Turus jumlah={3} />
                    {formatRupiah(120_000)}
                  </span>
                </div>
              </LembarSobekan>
            </div>
          </Bagian>

          <Bagian judul="Nota gantung untuk layar Masuk">
            <div className="flex items-start justify-center gap-2.5 bg-biru px-2 py-6">
              <NotaGantung
                nama="Pak Joko"
                sisa={500_000}
                jumlahTelat={5}
                warnaTurus="merah"
                ukuran="besar"
                keterangan="Telat 61 hari"
                panjang={196}
              />
              <NotaGantung
                nama="Pak Budi"
                sisa={120_000}
                jumlahTelat={3}
                ukuran="utama"
                keterangan="Beras, minyak"
                panjang={250}
                lunas
              />
              <NotaGantung
                nama="Bu Sari"
                sisa={48_000}
                jumlahTelat={1}
                ukuran="besar"
                keterangan="Telat 3 hari"
                panjang={164}
              />
            </div>
          </Bagian>

          <Bagian judul="Isian">
            <div className="mr-[22px] ml-6">
              <HalamanBuku className="pt-[22px] pr-[22px] pl-[38px]">
                <ContohIsian />
              </HalamanBuku>
            </div>
          </Bagian>

          <Bagian judul="Tombol">
            <div className="flex flex-col gap-3 px-4">
              <ContohProses />
              <Tombol disabled>Tulis namanya dulu</Tombol>
              <div className="flex gap-2">
                <Tombol ragam="bahaya">Tolak</Tombol>
                <TautanTombol href="/" className="flex-1">
                  Tautan ke Masuk
                </TautanTombol>
              </div>
              <div className="flex gap-2">
                <Tombol ragam="putih" className="flex-1">
                  Nanti
                </Tombol>
                <Tombol ukuran="sedang" className="self-center">
                  Pilih
                </Tombol>
              </div>
            </div>
          </Bagian>

          <Bagian judul="Format">
            <ul className="mx-4 rounded-[20px] bg-kertas p-4">
              <li>{formatRupiah(1_075_000)}</li>
              <li>
                {[500, 72_500, 120_000, 999_999, 1_075_000]
                  .map(formatRupiahPendek)
                  .join(", ")}
              </li>
              <li>
                {formatTanggal("2026-12-22")}, {formatTanggal("2025-12-22")}
              </li>
            </ul>
          </Bagian>
        </main>
      </div>
      <MenuBawah jumlahDraf={2} lokasi="/pelanggan" />
    </div>
  );
}
