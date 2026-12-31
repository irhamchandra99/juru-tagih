"use client";

import {
  skemaInputKasbon,
  skemaInputPelanggan,
  type RingkasanPelanggan,
} from "@juru-tagih/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BilahBawah } from "@/components/bilah-bawah";
import { GambarRiwayat, type JenisGambar } from "@/components/gambar-riwayat";
import { HalamanBuku } from "@/components/halaman-buku";
import { IsianGaris } from "@/components/isian-garis";
import { BATAS_AWAL, IsianPelanggan } from "@/components/isian-pelanggan";
import { IsianRupiah } from "@/components/isian-rupiah";
import { TautanTombol, Tombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import { GalatApi, pesanGalat } from "@/lib/api";
import {
  ambilRincian,
  hitungJanji,
  kurangKasbon,
  kurangPelanggan,
  pesanIsian,
  simpanKasbon,
  simpanPelanggan,
  type PilihanJanji,
  type RincianPelanggan,
} from "@/lib/catat";
import { formatRupiah, tanggalHariIni } from "@/lib/format";
import { rapikanNama } from "@/lib/nama";
import { cn } from "@/lib/utils";

import { JanjiBayar } from "./janji-bayar";
import { PilihOrang } from "./pilih-orang";

const BARANG_CEPAT: { label: string; isi: string; gambar: JenisGambar }[] = [
  { label: "Telur", isi: "Telur 1 kg", gambar: "telur" },
  { label: "Beras", isi: "Beras 5 kg", gambar: "beras" },
  { label: "Gas", isi: "Gas 3 kg", gambar: "gas" },
];

type Props = {
  pelanggan: RingkasanPelanggan[];
  /** Pelanggan yang sudah terpilih dari alamat. */
  awal?: RingkasanPelanggan;
};

/** Setiap "Catat lagi" memulai formulir baru yang kosong. */
export function CatatKasbon({ pelanggan, awal }: Props) {
  const [urutan, setUrutan] = useState(0);
  return (
    <Formulir
      key={urutan}
      pelanggan={pelanggan}
      awal={urutan === 0 ? awal : undefined}
      onCatatLagi={() => setUrutan(urutan + 1)}
    />
  );
}

type HasilRincian =
  | { id: string; status: "berisi"; rincian: RincianPelanggan }
  | { id: string; status: "gagal"; pesan: string };

function Formulir({
  pelanggan: pelangganServer,
  awal,
  onCatatLagi,
}: Props & { onCatatLagi: () => void }) {
  const router = useRouter();

  // Pelanggan yang baru dibuat di sini, sampai daftar dari server memuatnya.
  const [dibuat, setDibuat] = useState<RingkasanPelanggan | null>(null);
  const pelanggan =
    dibuat && !pelangganServer.some((p) => p.id === dibuat.id)
      ? [...pelangganServer, dibuat]
      : pelangganServer;

  const [nama, setNama] = useState(awal?.nama ?? "");
  const [idDipilih, setIdDipilih] = useState(awal?.id ?? null);
  const [orangBaru, setOrangBaru] = useState(false);
  const [nomorWa, setNomorWa] = useState("");
  const [batasBaru, setBatasBaru] = useState<number | null>(BATAS_AWAL);

  const [barang, setBarang] = useState("");
  const [nominal, setNominal] = useState<number | null>(null);
  const [pilihanJanji, setPilihanJanji] = useState<PilihanJanji>("2-minggu");
  const [janji, setJanji] = useState(() =>
    hitungJanji("2-minggu", tanggalHariIni()),
  );

  const [hasil, setHasil] = useState<HasilRincian | null>(null);
  const [muat, setMuat] = useState(0);

  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [tersimpan, setTersimpan] = useState<{
    id: string;
    nama: string;
    total: number;
  } | null>(null);

  // Ref, karena dua ketukan cepat bisa datang sebelum tombolnya nonaktif.
  const sedang = useRef(false);
  // Percobaan yang putus tanpa jawaban jelas, jadi datanya mungkin sudah masuk.
  const pelangganRagu = useRef(false);
  const kasbonRagu = useRef<{ id: string; idLama: string[] } | null>(null);
  const isianBarang = useRef<HTMLInputElement>(null);
  const judulTercatat = useRef<HTMLParagraphElement>(null);

  const kunci = rapikanNama(nama);
  const persis = pelanggan.filter((p) => rapikanNama(p.nama) === kunci);
  const terpilih =
    pelanggan.find((p) => p.id === idDipilih) ??
    (persis.length === 1 ? persis[0] : undefined);
  const cocok = terpilih
    ? []
    : pelanggan.filter((p) => rapikanNama(p.nama).includes(kunci));
  // Nama yang mirip belum tentu orang yang sama, jadi pemilik yang memastikan.
  const adalahBaru =
    !terpilih && kunci !== "" && (cocok.length === 0 || orangBaru);

  const idTerpilih = terpilih?.id;
  useEffect(() => {
    if (!idTerpilih) return;
    const batal = new AbortController();
    ambilRincian(idTerpilih, batal.signal).then(
      (rincian) => {
        if (batal.signal.aborted) return;
        setHasil({ id: idTerpilih, status: "berisi", rincian });
      },
      (error) => {
        if (batal.signal.aborted) return;
        if (error instanceof GalatApi && error.kode === "belum_masuk") {
          router.replace("/");
          return;
        }
        setHasil({ id: idTerpilih, status: "gagal", pesan: pesanGalat(error) });
      },
    );
    return () => batal.abort();
  }, [idTerpilih, muat, router]);

  useEffect(() => {
    if (tersimpan) judulTercatat.current?.focus({ preventScroll: true });
  }, [tersimpan]);

  const hasilKini = hasil?.id === idTerpilih ? hasil : null;
  const rincian = hasilKini?.status === "berisi" ? hasilKini.rincian : null;
  const sisaUtang = terpilih ? (rincian?.sisa ?? terpilih.total_sisa) : 0;
  const batas = adalahBaru ? batasBaru : (rincian?.batas ?? null);
  const sisaBatas = batas === null ? null : batas - sisaUtang - (nominal ?? 0);
  const lewatBatas = sisaBatas !== null && sisaBatas < 0;
  const dihentikan = rincian?.status === "dihentikan";

  function cariKurang() {
    if (!kunci) return "Tulis namanya dulu";
    if (!terpilih && !adalahBaru) return "Pilih atau lengkapi namanya";
    if (adalahBaru) {
      const kurang = kurangPelanggan({ nama, nomorWa, batas: batasBaru });
      if (kurang) return kurang;
    }
    if (dihentikan) return "Kasbon baru sedang distop";
    const kurang = kurangKasbon({
      barang,
      nominal,
      janji,
      hariIni: tanggalHariIni(),
    });
    if (kurang) return kurang;
    if (terpilih && !hasilKini) return "Memeriksa batas…";
    if (lewatBatas) return `Lewat batas ${formatRupiah(-sisaBatas)}`;
    return null;
  }
  const kurang = cariKurang();

  function ubahNama(isi: string) {
    setNama(isi);
    setIdDipilih(null);
    setOrangBaru(false);
    setGalat(null);
  }

  function pilihOrang(orang: RingkasanPelanggan) {
    setNama(orang.nama);
    setIdDipilih(orang.id);
    setGalat(null);
    // Tombol yang ditekan hilang, jadi fokusnya pindah ke isian berikutnya.
    isianBarang.current?.focus();
  }

  function muatRincian() {
    setHasil(null);
    setMuat((n) => n + 1);
  }

  async function simpan() {
    if (sedang.current || kurang || nominal === null) return;
    sedang.current = true;
    setMengirim(true);
    setGalat(null);

    let orang = terpilih;
    let idLama = rincian?.idKasbon;
    try {
      if (!orang) {
        orang = await simpanPelanggan(
          { nama, nomorWa, batas: batasBaru },
          pelangganRagu.current ? pelanggan : undefined,
        );
        pelangganRagu.current = false;
        idLama = [];
        // Mulai sini orangnya sudah ada. Mencoba lagi hanya mengirim kasbonnya.
        setDibuat(orang);
        setIdDipilih(orang.id);
      }

      const ragu =
        kasbonRagu.current?.id === orang.id ? kasbonRagu.current : null;
      if (ragu) idLama = ragu.idLama;
      await simpanKasbon(
        { pelanggan_id: orang.id, barang, nominal, janji_bayar: janji },
        ragu?.idLama,
      );

      const { id } = orang;
      const total = await ambilRincian(id).then(
        (r) => r.sisa,
        // Kasbonnya sudah tersimpan, jadi totalnya dihitung dari yang diketahui.
        () => sisaUtang + nominal,
      );
      setTersimpan({ id, nama: orang.nama, total });
      router.refresh();
    } catch (error) {
      sedang.current = false;
      const kode = error instanceof GalatApi ? error.kode : null;
      if (kode === "belum_masuk") {
        router.replace("/");
        return;
      }

      const pesan = pesanGalat(error);
      if (!orang) {
        if (kode === "gagal_server") pelangganRagu.current = true;
        setGalat(pesan);
        return;
      }

      if (kode === "gagal_server" && idLama) {
        kasbonRagu.current = { id: orang.id, idLama };
      }
      if (kode === "tidak_ditemukan") {
        // Terhapus di tempat lain, misalnya setelah reset data demo.
        setDibuat(null);
        setIdDipilih(null);
        router.refresh();
      } else {
        // Batas atau statusnya bisa saja baru berubah.
        muatRincian();
      }
      setGalat(
        terpilih || kode === "tidak_ditemukan"
          ? pesan
          : `Halaman ${orang.nama} sudah dibuat, tapi kasbonnya belum tercatat. ${pesan}`,
      );
    } finally {
      setMengirim(false);
    }
  }

  const { shape } = skemaInputKasbon;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void simpan();
      }}
    >
      <div className="mt-5 mr-[22px] ml-6">
        <HalamanBuku className="p-0 perspective-[1500px]">
          {tersimpan && (
            <div className="absolute inset-0 flex flex-col items-center justify-center py-5 pr-5 pl-9 text-center">
              <span className="flex size-16 items-center justify-center rounded-full bg-hijau-pucat text-hijau">
                <svg
                  width="30"
                  height="30"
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
              <p
                ref={judulTercatat}
                tabIndex={-1}
                className="mt-4 text-2xl leading-tight font-semibold tracking-[-0.02em] wrap-anywhere outline-none"
              >
                Tercatat di halaman
                <br />
                {tersimpan.nama}
              </p>
              <p className="mt-2 text-base text-tinta-redup">
                Kasbonnya sekarang {formatRupiah(tersimpan.total)}
              </p>
            </div>
          )}

          {/* Lembar depan. Setelah tersimpan, lembar ini membalik dari sisi ring. */}
          <div
            inert={tersimpan !== null}
            className={cn(
              "relative min-h-[540px] origin-left rounded-[6px_20px_20px_6px] bg-kertas pt-[18px] pr-5 pb-[18px] pl-9 backface-hidden",
              tersimpan &&
                "invisible transform-[rotateY(-100deg)] [transition:transform_600ms_cubic-bezier(.5,0,.3,1),visibility_0s_linear_600ms]",
            )}
          >
            <IsianGaris
              label="Siapa yang ngutang"
              ukuran="nama"
              autoComplete="off"
              placeholder="Tulis namanya"
              awal={
                (terpilih || adalahBaru) && <Wajah nama={nama} ukuran={42} />
              }
              value={nama}
              onChange={(e) => ubahNama(e.target.value)}
              galat={
                adalahBaru
                  ? pesanIsian(skemaInputPelanggan.shape.nama, nama)
                  : undefined
              }
              keterangan={
                terpilih && `Kasbon sekarang ${formatRupiah(sisaUtang)}`
              }
            />
            {dihentikan && (
              <p className="mt-2 w-fit rounded-full bg-amber-pucat px-3 py-1 text-sm font-semibold text-amber">
                Kasbon baru distop
              </p>
            )}

            {cocok.length > 0 && !orangBaru && (
              <>
                {/* Hasil pencarian baru dimulai lagi dari tampilan pertama. */}
                <PilihOrang key={kunci} orang={cocok} onPilih={pilihOrang} />
                {kunci && persis.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setOrangBaru(true)}
                    className="min-h-11 max-w-full cursor-pointer truncate transition duration-120 active:scale-97 text-left font-semibold text-biru"
                  >
                    “{nama.trim()}” orang baru
                  </button>
                )}
              </>
            )}

            {adalahBaru && (
              <IsianPelanggan
                nomorWa={nomorWa}
                onNomorWa={setNomorWa}
                batas={batasBaru}
                onBatas={setBatasBaru}
                className="mt-4"
              />
            )}

            <IsianGaris
              ref={isianBarang}
              label="Ambil apa"
              autoComplete="off"
              placeholder="Tulis barangnya"
              value={barang}
              onChange={(e) => setBarang(e.target.value)}
              galat={
                barang.trim() ? pesanIsian(shape.barang, barang) : undefined
              }
              className="mt-6"
            />
            <div className="mt-2.5 flex gap-1.5">
              {BARANG_CEPAT.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setBarang(b.isi)}
                  className="flex h-12 min-w-0 cursor-pointer items-center gap-[7px] rounded-[15px] bg-biru-pucat pr-2.5 pl-1 text-sm font-medium transition duration-120 active:scale-97 max-[379px]:gap-1 max-[379px]:pr-1.5"
                >
                  <GambarRiwayat jenis={b.gambar} />
                  {b.label}
                </button>
              ))}
            </div>

            <IsianRupiah
              label="Berapa"
              ukuran="uang"
              nilai={nominal}
              onUbah={setNominal}
              // Mulai 10 juta, ukuran biasa lebih lebar dari kertasnya.
              kelasIsian={
                nominal !== null && nominal >= 10_000_000
                  ? "text-[clamp(24px,7.4vw,29px)]"
                  : undefined
              }
              galat={nominal ? pesanIsian(shape.nominal, nominal) : undefined}
              className="mt-6"
            />

            <div className="mt-2">
              <JanjiBayar
                pilihan={pilihanJanji}
                janji={janji}
                hariIni={tanggalHariIni()}
                onUbah={(pilihan, tanggal) => {
                  setPilihanJanji(pilihan);
                  setJanji(tanggal);
                }}
              />
              {(terpilih || adalahBaru) && (
                <div className="flex min-h-[34px] items-center justify-between gap-2">
                  <span className="text-tinta-redup">
                    {lewatBatas ? "Lewat batas" : "Sisa batas"}
                  </span>
                  {hasilKini?.status === "gagal" ? (
                    <button
                      type="button"
                      onClick={muatRincian}
                      className="-my-[5px] -mr-2 min-h-11 cursor-pointer rounded-[10px] px-2 transition duration-120 active:scale-97 font-semibold text-biru"
                    >
                      Gagal dimuat, coba lagi
                    </button>
                  ) : (
                    <span
                      className={cn("font-semibold", lewatBatas && "text-merah")}
                    >
                      {sisaBatas !== null
                        ? formatRupiah(Math.abs(sisaBatas))
                        : adalahBaru
                          ? "Belum diisi"
                          : "Memeriksa…"}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </HalamanBuku>
      </div>

      {galat && <div className="h-24 lg:hidden" />}
      <BilahBawah>
        {galat && (
          <p
            role="alert"
            className="mb-3 rounded-[12px] bg-merah-pucat px-4 py-3 wrap-anywhere text-merah"
          >
            {galat}
          </p>
        )}
        {tersimpan ? (
          <div className="flex gap-2">
            <TautanTombol
              href={`/pelanggan/${tersimpan.id}`}
              ragam="putih"
              className="min-w-0 flex-1 shrink"
            >
              Lihat halaman
            </TautanTombol>
            <Tombol onClick={onCatatLagi} className="min-w-0 flex-1 shrink">
              Catat lagi
            </Tombol>
          </div>
        ) : (
          <Tombol
            type="submit"
            disabled={kurang !== null}
            labelProses={mengirim && "Menyimpan…"}
            className="w-full"
          >
            {kurang ?? (galat ? "Coba lagi" : "Simpan ke buku")}
          </Tombol>
        )}
      </BilahBawah>
    </form>
  );
}
