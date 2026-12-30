"use client";

import { skemaDetailTugasAgent, type DrafAksi } from "@juru-tagih/shared";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { KertasMemuat, KertasPesan } from "@/components/keadaan";
import { useDraf } from "@/components/penyedia-draf";
import { Tombol } from "@/components/tombol";
import { jalankanAgent } from "@/lib/agent";
import { GalatApi, panggilApi, pesanGalat } from "@/lib/api";
import { formatJam } from "@/lib/format";
import type { InfoPerOrang } from "@/lib/izin";
import {
  kerjaBaru,
  kerjaDariDetail,
  terapkanEvent,
  type KerjaAgent,
} from "@/lib/kerja-agent";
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

type Kendala = {
  pesan: string;
  /** `hilang`: tugasnya tidak ada, misalnya setelah reset data demo. */
  jenis: "periksa" | "hilang";
};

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
  const idAlamat = alamat.get("tugas");
  const { muatUlang: muatUlangDraf } = useDraf();

  const [kerja, setKerja] = useState<KerjaAgent | null>(null);
  // Keadaan akhir tugasnya belum diketahui, berbeda dari agent yang gagal.
  const [kendala, setKendala] = useState<Kendala | null>(null);
  // Setelah dimuat ulang, kerja yang masih berjalan tidak bisa dihentikan dari sini.
  const [mengalir, setMengalir] = useState(false);

  // Tugas yang sedang ditampilkan, supaya alamat yang ditulis sendiri tidak
  // memicu pemuatan ulang.
  const idTampil = useRef<string | null>(null);
  const aliran = useRef<AbortController | null>(null);
  const pemeriksaan = useRef<AbortController | null>(null);
  const terpasang = useRef(false);

  /** Mengambil tugas dari server, lalu memeriksanya ulang selama masih berjalan. */
  const periksa = useCallback(
    async (id: string) => {
      pemeriksaan.current?.abort();
      const kendali = new AbortController();
      const { signal } = kendali;
      pemeriksaan.current = kendali;
      setKendala(null);

      const batas = Date.now() + BATAS_PERIKSA_MS;
      let pernahDapat = false;
      while (!signal.aborted) {
        let pesan = "Agent belum memberi kabar.";
        try {
          const tugas = await panggilApi(`/api/agent/${id}`, {
            skema: skemaDetailTugasAgent,
            signal,
          });
          if (signal.aborted) return;
          setKerja(kerjaDariDetail(tugas));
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
            router.replace("/");
            return;
          }
          pesan = pesanGalat(error);
          if (kode === "tidak_ditemukan" || !pernahDapat) {
            setKendala({
              pesan,
              jenis: kode === "tidak_ditemukan" ? "hilang" : "periksa",
            });
            return;
          }
        }
        if (Date.now() + JEDA_PERIKSA_MS > batas) {
          setKendala({ pesan, jenis: "periksa" });
          return;
        }
        await jeda(JEDA_PERIKSA_MS, signal);
      }
    },
    [muatUlangDraf, router],
  );

  useEffect(() => {
    terpasang.current = true;
    return () => {
      terpasang.current = false;
      // Agent sengaja tidak dihentikan saat pindah halaman. Memutus alirannya
      // membuat server membatalkan kerjanya.
      pemeriksaan.current?.abort();
      idTampil.current = null;
    };
  }, []);

  useEffect(() => {
    if (idAlamat === idTampil.current) return;
    if (idAlamat) {
      idTampil.current = idAlamat;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat tugas dari alamat, sumbernya di luar React
      setKerja(null);
      void periksa(idAlamat);
    } else if (aliran.current && idTampil.current) {
      // Menu Agent ditekan selagi agent bekerja. Kerjanya tetap ditampilkan.
      window.history.replaceState(null, "", alamatTugas(idTampil.current));
    } else {
      pemeriksaan.current?.abort();
      idTampil.current = null;
      setKerja(null);
      setKendala(null);
    }
  }, [idAlamat, periksa]);

  async function jalankan(instruksi: string) {
    if (aliran.current) return;
    const kendali = new AbortController();
    aliran.current = kendali;
    setMengalir(true);
    pemeriksaan.current?.abort();
    setKendala(null);

    let kini = kerjaBaru(instruksi);
    setKerja(kini);
    window.scrollTo({ top: 0 });

    let tuntas = true;
    try {
      tuntas = await jalankanAgent(
        instruksi,
        (event) => {
          kini = terapkanEvent(kini, event);
          setKerja(kini);
          if (event.event === "tugas_dibuat" && terpasang.current) {
            idTampil.current = event.data.tugas_id;
            window.history.replaceState(
              null,
              "",
              alamatTugas(event.data.tugas_id),
            );
          }
        },
        kendali.signal,
      );
    } catch (error) {
      const galat =
        error instanceof GalatApi
          ? { kode: error.kode, pesan: error.pesan }
          : { kode: "gagal_server" as const, pesan: pesanGalat(error) };
      if (galat.kode === "belum_masuk") {
        if (terpasang.current) router.replace("/");
        return;
      }
      setKerja({ ...kini, status: "gagal", galat });
    } finally {
      aliran.current = null;
      setMengalir(false);
    }

    void muatUlangDraf();
    if (tuntas || !terpasang.current) return;
    if (kini.tugasId) {
      await periksa(kini.tugasId);
    } else {
      setKerja({
        ...kini,
        status: "gagal",
        galat: {
          kode: "ai_gagal",
          pesan: "Sambungan terputus sebelum agent mulai bekerja.",
        },
      });
    }
  }

  function mulaiBaru() {
    // Tugas yang gagal sebelum dibuat tidak punya alamat sendiri.
    setKerja(null);
    setKendala(null);
    idTampil.current = null;
    window.history.replaceState(null, "", "/agent");
  }

  if (!kerja) {
    if (kendala) {
      return (
        <div className="pt-20">
          <KertasPesan gagal judul="Kerja agent tidak bisa dibuka" isi={kendala.pesan}>
            {kendala.jenis === "periksa" && idAlamat ? (
              <Tombol onClick={() => void periksa(idAlamat)}>Coba lagi</Tombol>
            ) : (
              <Tombol onClick={mulaiBaru}>Suruh agent lagi</Tombol>
            )}
          </KertasPesan>
        </div>
      );
    }
    if (idAlamat) {
      return (
        <div className="pt-28">
          <KertasMemuat baris={8} />
        </div>
      );
    }
    return (
      <FormulirInstruksi
        awal={alamat.get("instruksi") ?? ""}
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
          <button
            type="button"
            onClick={() => aliran.current?.abort()}
            className="h-11 shrink-0 cursor-pointer rounded-full bg-white/18 px-4 font-semibold transition duration-120 active:scale-97 hover:bg-white/25 focus-visible:outline-white"
          >
            Hentikan
          </button>
        )}
      </div>
      <h1 className="mt-0.5 line-clamp-4 px-4 text-[29px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance wrap-anywhere text-white">
        {kerja.instruksi}
      </h1>

      <KertasKerja kerja={kerja} tanpaKabar={kendala !== null} />

      {kendala ? (
        <KartuGagal
          judul="Belum tahu hasilnya"
          pesan={`${kendala.pesan} Kerjanya mungkin sudah selesai, jadi periksa dulu sebelum menyuruh lagi.`}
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
