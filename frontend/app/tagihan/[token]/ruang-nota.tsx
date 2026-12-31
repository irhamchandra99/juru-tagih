"use client";

import {
  skemaHasilBayar,
  skemaTagihan,
  type Tagihan,
} from "@juru-tagih/shared";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { GalatApi, panggilApi, pesanGalat } from "@/lib/api";

import { BayarNota } from "./bayar-nota";
import { KepalaNota } from "./kepala-nota";
import { NotaIkhlas, NotaLunas } from "./nota-selesai";

/** Penolakan yang pasti: pembayarannya tidak masuk. */
const KODE_DITOLAK = new Set([
  "input_tidak_valid",
  "kasbon_selesai",
  "tidak_ditemukan",
  "layanan_belum_siap",
]);

const BELUM_PASTI =
  "Belum tahu pembayaranmu sudah masuk atau belum. Periksa dulu, supaya tidak terbayar dua kali.";

type Props = {
  tagihan: Tagihan;
  /** Alamat tombol tutup. */
  tutup?: string;
};

export function RuangNota({ tagihan, tutup }: Props) {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  // Isi terbaru, dipakai sampai server mengirim `tagihan` yang baru.
  const [terbaru, setTerbaru] = useState<{ dari: Tagihan; isi: Tagihan }>();
  const [dibayar, setDibayar] = useState<number | null>(null);
  const [proses, setProses] = useState<"membayar" | "memeriksa" | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  // Nominal yang jawabannya hilang. Selama ada, belum boleh membayar lagi.
  const [belumPasti, setBelumPasti] = useState<number | null>(null);
  // Ref, karena dua ketukan cepat bisa datang sebelum tombolnya nonaktif.
  const sedang = useRef(false);

  const nota = terbaru?.dari === tagihan ? terbaru.isi : tagihan;
  const alamat = `/api/tagihan/${token}`;

  function pakai(isi: Tagihan) {
    setTerbaru({ dari: tagihan, isi });
    // Juga membuang isi Beranda dan Pelanggan yang tersimpan di browser.
    router.refresh();
  }

  function berhasil(nominal: number, isi: Tagihan) {
    setDibayar(nominal);
    setBelumPasti(null);
    setGalat(null);
    pakai(isi);
    window.scrollTo({ top: 0 });
  }

  /** Jawaban server hilang, jadi dilihat dari notanya apakah sudah masuk. */
  async function periksa(nominal: number, pesan: string) {
    setProses("memeriksa");
    try {
      const isi = await panggilApi(alamat, { skema: skemaTagihan });
      const baru = isi.pembayaran.slice(nota.pembayaran.length);
      if (baru.some((p) => p.nominal === nominal)) {
        berhasil(nominal, isi);
        return;
      }
      setBelumPasti(null);
      setGalat(pesan);
      pakai(isi);
    } catch {
      setBelumPasti(nominal);
      setGalat(BELUM_PASTI);
    }
  }

  async function bayar(nominal: number) {
    setProses("membayar");
    setGalat(null);
    try {
      const hasil = await panggilApi(`${alamat}/bayar`, {
        method: "POST",
        body: { nominal },
        skema: skemaHasilBayar,
      });
      berhasil(hasil.dibayar, {
        ...nota,
        sisa: hasil.sisa,
        status: hasil.status,
        pembayaran: [
          ...nota.pembayaran,
          { nominal: hasil.dibayar, dibayar_pada: new Date().toISOString() },
        ],
      });
    } catch (error) {
      if (error instanceof GalatApi && KODE_DITOLAK.has(error.kode)) {
        setGalat(error.pesan);
        // Sisa atau statusnya mungkin sudah berubah di tempat lain.
        router.refresh();
      } else {
        await periksa(nominal, pesanGalat(error));
      }
    }
  }

  async function jalankan(kerja: () => Promise<void>) {
    if (sedang.current) return;
    sedang.current = true;
    try {
      await kerja();
    } finally {
      sedang.current = false;
      setProses(null);
    }
  }

  return (
    <>
      <KepalaNota namaWarung={nota.nama_warung} tutup={tutup} />
      {nota.status === "lunas" ? (
        <NotaLunas tagihan={nota} baruDibayar={dibayar !== null} />
      ) : nota.status === "diikhlaskan" ? (
        <NotaIkhlas tagihan={nota} />
      ) : (
        <BayarNota
          tagihan={nota}
          dibayar={dibayar}
          proses={proses}
          galat={galat}
          belumPasti={belumPasti !== null}
          onHapusGalat={() => setGalat(null)}
          onBayar={(nominal) => void jalankan(() => bayar(nominal))}
          onPeriksa={() =>
            void jalankan(async () => {
              if (belumPasti === null) return;
              await periksa(
                belumPasti,
                "Pembayaran tadi tidak masuk. Kamu bisa mencoba lagi.",
              );
            })
          }
          onBayarLagi={() => setDibayar(null)}
        />
      )}
    </>
  );
}
