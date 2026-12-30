"use client";

import { skemaDetailTugasAgent, type DrafAksi } from "@juru-tagih/shared";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { KertasMemuat, KertasPesan } from "@/components/keadaan";
import { useDraf } from "@/components/penyedia-draf";
import { Tombol } from "@/components/tombol";
import {
  hentikanAliran,
  ingatTugas,
  lepasAliran,
  lupakanTugas,
  mulaiAliran,
  useAliran,
  useTugasTerakhir,
} from "@/lib/aliran-agent";
import { GalatApi, panggilApi, pesanGalat } from "@/lib/api";
import { formatJam } from "@/lib/format";
import type { InfoPerOrang } from "@/lib/izin";
import { kerjaDariDetail, type KerjaAgent } from "@/lib/kerja-agent";
import { useLaptop } from "@/lib/layar";

import { FormulirInstruksi } from "./formulir-instruksi";
import { HasilKerja } from "./hasil-kerja";
import { KertasKerja } from "./kertas-kerja";
import { KolomAgent } from "./kolom-agent";
import { PanelIzin } from "./panel-izin";
import { SuruhLagi } from "./suruh-lagi";

const JEDA_PERIKSA_MS = 3_000;
const BATAS_PERIKSA_MS = 90_000;

function alamatTugas(id: string) {
  return `/agent?${new URLSearchParams({ tugas: id })}`;
}

function jeda(ms: number, signal: AbortSignal) {
  return new Promise<void>((lanjut) => {
    const pewaktu = setTimeout(lanjut, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(pewaktu);
      lanjut();
    });
  });
}

/** Keadaan akhir tugasnya belum diketahui, berbeda dari agent yang gagal. */
type Kendala = { id: string; pesan: string };

/** Kerja agent, dan di laptop juga draf pertama yang menunggu izin. */
export function RuangAgent({ info }: { info: Promise<InfoPerOrang> }) {
  const laptop = useLaptop();
  // Keputusan di panel. Disimpan terpisah, karena kerjanya bisa masih mengalir.
  const [putusan, setPutusan] = useState<DrafAksi[]>([]);

  return (
    <KolomAgent
      panel={
        laptop && (
          <PanelIzin
            info={info}
            onDiputuskan={(draf) => setPutusan((lama) => [...lama, draf])}
          />
        )
      }
    >
      <RuangKerja putusan={putusan} />
    </KolomAgent>
  );
}

function RuangKerja({ putusan }: { putusan: DrafAksi[] }) {
  const router = useRouter();
  const alamat = useSearchParams();
  const { muatUlang: muatUlangDraf } = useDraf();
  const aliran = useAliran();
  const tugasTerakhir = useTugasTerakhir();

  const [termuat, setTermuat] = useState<KerjaAgent | null>(null);
  const [kendala, setKendala] = useState<Kendala | null>(null);
  // Alamat yang sudah ditinggalkan. Next memperbaruinya sedikit terlambat.
  const [ditinggalkan, setDitinggalkan] = useState<string | null>(null);

  const teksAlamat = alamat.toString();
  const berlaku = teksAlamat !== ditinggalkan;
  const idAlamat = berlaku ? alamat.get("tugas") : null;
  const instruksiAwal = berlaku ? alamat.get("instruksi") : null;

  // Alamat dengan instruksi selalu membuka formulir. Selain itu, tanpa id di
  // alamat berarti kembali ke kerja terakhir di tab ini.
  const mintaFormulir = !idAlamat && instruksiAwal !== null;
  const idAliran = aliran?.kerja.tugasId ?? null;
  const tampilAliran =
    aliran !== null && !mintaFormulir && (!idAlamat || idAlamat === idAliran);
  const idTugas = mintaFormulir
    ? null
    : tampilAliran
      ? idAliran
      : (idAlamat ?? tugasTerakhir);
  const kerja = tampilAliran
    ? aliran.kerja
    : idTugas !== null && termuat?.tugasId === idTugas
      ? termuat
      : null;
  const mengalir = tampilAliran && aliran.mengalir;
  const pesanKendala =
    kendala !== null && kendala.id === idTugas ? kendala.pesan : null;
  // Stream yang tuntas sudah membawa hasilnya, jadi tidak perlu ditanyakan.
  const idDiperiksa =
    tampilAliran && (aliran.mengalir || aliran.kerja.status !== "berjalan")
      ? null
      : idTugas;

  const pemeriksaan = useRef<AbortController | null>(null);

  const keFormulir = useCallback(() => {
    lupakanTugas();
    setKendala(null);
    setDitinggalkan(window.location.search.slice(1));
    window.history.replaceState(null, "", "/agent");
  }, []);

  /** Mengambil tugas dari server, lalu memeriksanya ulang selama masih berjalan. */
  const periksa = useCallback(
    async (id: string) => {
      pemeriksaan.current?.abort();
      const kendali = new AbortController();
      const { signal } = kendali;
      pemeriksaan.current = kendali;

      const batas = Date.now() + BATAS_PERIKSA_MS;
      let pernahDapat = false;
      while (!signal.aborted) {
        let pesan = "Agent belum memberi kabar.";
        try {
          const tugas = await panggilApi(`/api/agent/${encodeURIComponent(id)}`, {
            skema: skemaDetailTugasAgent,
            signal,
          });
          if (signal.aborted) return;
          setKendala(null);
          setTermuat(kerjaDariDetail(tugas));
          ingatTugas(tugas.id);
          lepasAliran();
          if (tugas.status !== "berjalan") {
            // Draf bisa bertambah selama halaman ini tidak mendengarkan.
            if (pernahDapat) void muatUlangDraf();
            return;
          }
          pernahDapat = true;
        } catch (error) {
          if (signal.aborted) return;
          const kode = error instanceof GalatApi ? error.kode : null;
          if (kode === "belum_masuk") {
            lupakanTugas();
            router.replace("/");
            return;
          }
          // Misalnya data demonya direset dari tab lain.
          if (kode === "tidak_ditemukan") {
            keFormulir();
            return;
          }
          pesan = pesanGalat(error);
          if (!pernahDapat) {
            setKendala({ id, pesan });
            return;
          }
        }
        if (Date.now() + JEDA_PERIKSA_MS > batas) {
          setKendala({ id, pesan });
          return;
        }
        await jeda(JEDA_PERIKSA_MS, signal);
      }
    },
    [keFormulir, muatUlangDraf, router],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state baru diisi setelah server menjawab
    if (idDiperiksa) void periksa(idDiperiksa);
    // Yang berhenti hanya pemeriksaannya. Agent tetap bekerja di server.
    return () => pemeriksaan.current?.abort();
  }, [idDiperiksa, periksa]);

  // Hasil stream yang sudah berakhir bisa basi begitu layarnya ditinggalkan.
  useEffect(() => lepasAliran, []);

  // Alamatnya memuat id, supaya kerja yang sama tampil setelah dimuat ulang.
  useEffect(() => {
    if (idTugas && idTugas !== idAlamat) {
      window.history.replaceState(null, "", alamatTugas(idTugas));
    }
  }, [idTugas, idAlamat]);

  async function jalankan(instruksi: string) {
    setDitinggalkan(teksAlamat);
    setKendala(null);
    window.history.replaceState(null, "", "/agent");
    window.scrollTo({ top: 0 });

    const hasil = await mulaiAliran(instruksi);
    if (hasil === "ditolak") return;
    if (hasil === "belum_masuk") {
      if (window.location.pathname === "/agent") router.replace("/");
      return;
    }
    void muatUlangDraf();
  }

  if (!kerja) {
    if (idTugas) {
      return pesanKendala ? (
        <div className="pt-20">
          <KertasPesan gagal judul="Kerja agent tidak bisa dibuka" isi={pesanKendala}>
            <Tombol onClick={() => void periksa(idTugas)}>Coba lagi</Tombol>
            <Tombol ragam="putih" onClick={keFormulir}>
              Instruksi baru
            </Tombol>
          </KertasPesan>
        </div>
      ) : (
        <div className="pt-28">
          <KertasMemuat baris={8} />
        </div>
      );
    }
    return (
      <FormulirInstruksi
        awal={instruksiAwal ?? ""}
        sibuk={aliran?.mengalir ?? false}
        onJalankan={(instruksi) => void jalankan(instruksi)}
      />
    );
  }

  const berjalan = kerja.status === "berjalan";
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3 px-4 text-white">
        <p>
          Kamu minta
          {kerja.dibuatPada && `, ${formatJam(kerja.dibuatPada)}`}
        </p>
        {mengalir && (
          <Tombol
            ragam="putih"
            ukuran="sedang"
            onClick={hentikanAliran}
            className="shrink-0 focus-visible:outline-white"
          >
            Hentikan
          </Tombol>
        )}
        {(!berjalan || pesanKendala) && (
          <Tombol
            ragam="putih"
            ukuran="sedang"
            onClick={keFormulir}
            className="shrink-0 focus-visible:outline-white"
          >
            Instruksi baru
          </Tombol>
        )}
      </div>
      <h1 className="mt-0.5 line-clamp-4 px-4 text-[29px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance wrap-anywhere text-white">
        {kerja.instruksi}
      </h1>

      <KertasKerja kerja={kerja} tanpaKabar={pesanKendala !== null} />

      {pesanKendala ? (
        <KartuGagal
          judul="Belum tahu hasilnya"
          pesan={`${pesanKendala} Kerjanya mungkin sudah selesai, jadi periksa dulu sebelum menyuruh lagi.`}
          tombol="Periksa lagi"
          onTekan={() => {
            if (kerja.tugasId) void periksa(kerja.tugasId);
          }}
        />
      ) : (
        kerja.galat && (
          <KartuGagal
            judul={
              kerja.galat.kode === "kuota_ai_habis"
                ? "Kuota AI sedang habis"
                : kerja.langkah.length > 0
                  ? "Agent berhenti di tengah"
                  : "Agent belum bisa bekerja"
            }
            pesan={kerja.galat.pesan}
            tombol="Coba lagi"
            onTekan={() => void jalankan(kerja.instruksi)}
          />
        )
      )}

      {!berjalan && (
        <>
          <HasilKerja kerja={kerja} putusan={putusan} />
          <SuruhLagi onJalankan={(instruksi) => void jalankan(instruksi)} />
        </>
      )}
    </>
  );
}

function KartuGagal({
  judul,
  pesan,
  tombol,
  onTekan,
}: {
  judul: string;
  pesan: string;
  tombol: string;
  onTekan: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-4 mt-6 rounded-[20px] bg-kertas px-4 pt-4 pb-4"
    >
      <h2 className="text-lg font-semibold text-merah">{judul}</h2>
      <p className="mt-1 text-base wrap-anywhere">{pesan}</p>
      <Tombol onClick={onTekan} className="mt-4 w-full">
        {tombol}
      </Tombol>
    </div>
  );
}
