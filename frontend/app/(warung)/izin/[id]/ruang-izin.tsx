"use client";

import type { InputKeputusanDraf } from "@juru-tagih/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { GagalDraf } from "@/components/gagal-draf";
import { KertasMemuat, KertasPesan } from "@/components/keadaan";
import { KepalaLayar } from "@/components/kepala-layar";
import { useDraf } from "@/components/penyedia-draf";
import { TautanTombol } from "@/components/tombol";
import { GalatApi, pesanGalat } from "@/lib/api";
import { putuskanDraf, urutkanDraf } from "@/lib/draf";
import type { InfoPerOrang, Putusan } from "@/lib/izin";

import { HasilPutusan } from "./hasil-putusan";
import { PilihanTindakan } from "./pilihan-tindakan";
import { SuratDraf } from "./surat-draf";

/** Keadaan di server sudah berubah, jadi daftarnya perlu diambil ulang. */
const KODE_BASI = new Set([
  "draf_ditolak",
  "draf_sudah_dikirim",
  "draf_tanpa_kasbon",
  "kasbon_selesai",
  "tidak_ditemukan",
]);

/** Yang diterima surat dan pilihan tindakan dari halaman ini. */
export type PropsKeputusan = {
  /** Keputusan yang sedang dikirim. */
  mengirim: InputKeputusanDraf["keputusan"] | null;
  galat: string | null;
  onHapusGalat: () => void;
  onPutuskan: (input: InputKeputusanDraf) => Promise<void>;
};

type Props = { id: string; info: Promise<InfoPerOrang> };

export function RuangIzin({ id, info }: Props) {
  const router = useRouter();
  const { keadaan, muatUlang } = useDraf();
  const [putusan, setPutusan] = useState<Putusan | null>(null);
  const [mengirim, setMengirim] = useState<PropsKeputusan["mengirim"]>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [diperiksa, setDiperiksa] = useState(false);
  // Ref, karena dua ketukan cepat bisa datang sebelum tombolnya nonaktif.
  const sedang = useRef(false);

  const antrean = keadaan.status === "berisi" ? urutkanDraf(keadaan.draf) : [];
  const urutan = antrean.findIndex((d) => d.id === id);
  const draf = antrean[urutan];

  // Draf yang baru dibuat agent bisa belum ada di daftar yang sudah dimuat.
  const perluPeriksa =
    keadaan.status === "berisi" && !draf && !putusan && !galat && !diperiksa;
  useEffect(() => {
    if (!perluPeriksa) return;
    void muatUlang().then(() => setDiperiksa(true));
  }, [perluPeriksa, muatUlang]);

  async function putuskan(input: InputKeputusanDraf) {
    if (sedang.current || !draf) return;
    sedang.current = true;
    setMengirim(input.keputusan);
    setGalat(null);
    try {
      const hasil = await putuskanDraf(draf.id, input);
      setPutusan({
        draf,
        hasil,
        batasBaru: input.batas_baru,
        kasbonId: input.kasbon_id,
      });
      window.scrollTo({ top: 0 });
      void muatUlang();
      router.refresh();
    } catch (error) {
      const kode = error instanceof GalatApi ? error.kode : null;
      if (kode === "belum_masuk") {
        router.replace("/");
        return;
      }
      setGalat(pesanGalat(error));
      if (kode && KODE_BASI.has(kode)) {
        await muatUlang();
        router.refresh();
      }
      sedang.current = false;
    } finally {
      setMengirim(null);
    }
  }

  if (putusan) {
    return (
      <HasilPutusan
        putusan={putusan}
        berikutnya={antrean.find((d) => d.id !== id)}
      />
    );
  }

  if (!draf) {
    return (
      <>
        <KepalaLayar judul="Izin" kembali="/izin" />
        <div className="pt-5">
          {keadaan.status === "gagal" ? (
            <GagalDraf pesan={keadaan.pesan} />
          ) : keadaan.status === "memuat" || perluPeriksa ? (
            <KertasMemuat baris={8} />
          ) : (
            <KertasPesan
              gagal={galat !== null}
              judul="Tidak menunggu izin lagi"
              isi={
                galat ??
                "Mungkin sudah kamu putuskan, atau data demo baru saja direset."
              }
            >
              <TautanTombol href="/izin">Lihat yang menunggu</TautanTombol>
            </KertasPesan>
          )}
        </div>
      </>
    );
  }

  const berisiko = draf.jenis === "tindakan_berisiko";
  const Isi = berisiko ? PilihanTindakan : SuratDraf;
  return (
    <>
      <KepalaLayar
        judul={berisiko ? "Mau diapakan?" : "Kirim surat ini?"}
        kembali="/izin"
      >
        {antrean.length > 1 && `${urutan + 1} dari ${antrean.length}`}
      </KepalaLayar>
      <Isi
        draf={draf}
        info={info}
        mengirim={mengirim}
        galat={galat}
        onHapusGalat={() => setGalat(null)}
        onPutuskan={putuskan}
      />
    </>
  );
}
