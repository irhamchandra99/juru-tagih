"use client";

import { Dialog } from "@base-ui/react/dialog";
import {
  skemaInputKeputusanDraf,
  type DrafDenganInfo,
  type KasbonRingkasDraf,
  type TindakanBerisiko,
} from "@juru-tagih/shared";
import { Suspense, use, useState, type ReactNode } from "react";

import { BilahBawah } from "@/components/bilah-bawah";
import { HalamanBuku } from "@/components/halaman-buku";
import { IsiLembar } from "@/components/isi-lembar";
import { IsianRupiah } from "@/components/isian-rupiah";
import { TautanTombol, Tombol } from "@/components/tombol";
import { Turus } from "@/components/turus";
import { Wajah } from "@/components/wajah";
import { pesanIsian } from "@/lib/catat";
import { formatRupiah } from "@/lib/format";
import { susunPilihan, totalSisa, type InfoPerOrang } from "@/lib/izin";
import { cn } from "@/lib/utils";

import type { PropsKeputusan } from "./ruang-izin";

type Props = PropsKeputusan & {
  draf: DrafDenganInfo;
  info: Promise<InfoPerOrang>;
};

/** Lima tindakan untuk pelanggan level 3. Tidak ada yang terpilih di awal. */
export function PilihanTindakan({
  draf,
  info,
  mengirim,
  galat,
  onHapusGalat,
  onPutuskan,
  diPanel,
}: Props) {
  const [tindakan, setTindakan] = useState<TindakanBerisiko | null>(null);
  const [batasBaru, setBatasBaru] = useState<number | null>(null);
  const [kasbonId, setKasbonId] = useState<string | null>(null);
  const [bertanya, setBertanya] = useState(false);

  const nama = draf.nama_pelanggan;
  const kasbon = draf.kasbon_belum_lunas;
  const hariTelat = Math.max(0, ...kasbon.map((k) => k.hari_telat));
  const sisa = totalSisa(draf);
  const memproses = mengirim !== null;

  const daftar = susunPilihan(draf);
  // Daftarnya bisa berubah setelah server menolak, jadi pilihan lama diperiksa.
  const terpilih = daftar.find((p) => p.nilai === tindakan && !p.mati);
  const butuhKasbon =
    terpilih?.nilai === "minta_bayar_sebagian" ||
    terpilih?.nilai === "ikhlaskan";
  const kasbonTerpilih =
    kasbon.length === 1 ? kasbon[0] : kasbon.find((k) => k.id === kasbonId);

  const galatBatas =
    batasBaru === null
      ? undefined
      : (pesanIsian(skemaInputKeputusanDraf.shape.batas_baru, batasBaru) ??
        (batasBaru >= draf.batas_kasbon
          ? `Harus di bawah ${formatRupiah(draf.batas_kasbon)}.`
          : undefined));

  function cariKurang() {
    if (!terpilih) return "Pilih salah satu dulu";
    if (terpilih.nilai === "turunkan_batas") {
      if (batasBaru === null) return "Isi batas barunya";
      if (galatBatas) return "Periksa batas barunya";
    }
    if (butuhKasbon && !kasbonTerpilih) return "Pilih kasbonnya";
    return null;
  }
  const kurang = cariKurang();

  async function kirim() {
    if (!terpilih || kurang) return;
    await onPutuskan({
      keputusan: "setujui",
      tindakan: terpilih.nilai,
      ...(terpilih.nilai === "turunkan_batas" &&
        batasBaru !== null && { batas_baru: batasBaru }),
      ...(butuhKasbon && kasbonTerpilih && { kasbon_id: kasbonTerpilih.id }),
    });
    setBertanya(false);
  }

  return (
    <>
      <div className="mt-5 mr-[22px] ml-6">
        <HalamanBuku>
          <div className="flex items-center gap-3">
            <Wajah nama={nama} ukuran={54} />
            <div className="min-w-0 flex-1">
              <h2 className="line-clamp-3 text-[17px] leading-[1.3] font-semibold wrap-anywhere">
                {nama}
              </h2>
              {hariTelat > 0 && (
                <p className="text-sm text-merah">Telat {hariTelat} hari</p>
              )}
            </div>
            <Suspense>
              <TurusBesar info={info} id={draf.pelanggan_id} />
            </Suspense>
          </div>
          <p
            className={cn(
              "mt-2.5 leading-[1.15] font-bold tracking-[-0.04em]",
              // Mulai 100 juta, ukuran biasa lebih lebar dari kertasnya.
              sisa >= 100_000_000
                ? "text-[clamp(26px,8cqi,32px)]"
                : "text-[clamp(26px,9.7cqi,38px)]",
            )}
          >
            {formatRupiah(sisa)}
          </p>
          <p className="mt-0.5 text-sm text-tinta-redup">
            {kasbon.length} kasbon
            <Suspense>
              <KaliLewat info={info} id={draf.pelanggan_id} />
            </Suspense>
          </p>

          <fieldset
            disabled={memproses}
            className="mt-3.5 min-w-0 border-t-[1.5px] border-garis"
          >
            <legend className="sr-only">Mau diapakan kasbon {nama}?</legend>
            {daftar.map((p) => (
              <div key={p.nilai} className="border-b-[1.5px] border-garis">
                <BarisRadio
                  grup="tindakan"
                  nilai={p.nilai}
                  terpilih={p === terpilih}
                  mati={p.mati}
                  onPilih={() => {
                    setTindakan(p.nilai);
                    // Kasbon untuk ditagih jangan terbawa ke Ikhlaskan.
                    setKasbonId(null);
                    onHapusGalat();
                  }}
                  judul={p.label}
                  keterangan={p.keterangan}
                />
                {p === terpilih && p.nilai === "turunkan_batas" && (
                  <IsianRupiah
                    label="Batas barunya"
                    nilai={batasBaru}
                    onUbah={(nilai) => {
                      setBatasBaru(nilai);
                      onHapusGalat();
                    }}
                    galat={galatBatas}
                    className="pb-4 pl-[41px]"
                  />
                )}
                {p === terpilih && butuhKasbon && (
                  <PilihKasbon
                    kasbon={kasbon}
                    terpilih={kasbonTerpilih}
                    onPilih={(id) => {
                      setKasbonId(id);
                      onHapusGalat();
                    }}
                  />
                )}
              </div>
            ))}
          </fieldset>
        </HalamanBuku>
      </div>

      <div className="mt-6 px-4 text-center">
        <Tombol
          ragam="bahaya"
          ukuran="sedang"
          disabled={memproses}
          labelProses={mengirim === "tolak" && "Menolak…"}
          onClick={() => void onPutuskan({ keputusan: "tolak" })}
        >
          Tolak semua pilihan
        </Tombol>
      </div>

      {/* Pengganti tinggi pesan galat, supaya isi terbawah tidak tertutup. */}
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
        <div className="flex gap-2 lg:mt-5">
          {!diPanel && (
            <TautanTombol href="/izin" ragam="putih" className="w-[104px] px-3">
              Nanti
            </TautanTombol>
          )}
          <Tombol
            disabled={kurang !== null || memproses}
            labelProses={mengirim === "setujui" && "Menjalankan…"}
            onClick={() => {
              if (terpilih?.nilai === "ikhlaskan") setBertanya(true);
              else void kirim();
            }}
            className="min-w-0 flex-1 px-3"
          >
            {kurang ?? terpilih?.label}
          </Tombol>
        </div>
      </BilahBawah>

      <Dialog.Root
        open={bertanya}
        onOpenChange={(buka) => {
          if (!memproses) setBertanya(buka);
        }}
      >
        <IsiLembar>
          <Dialog.Title className="text-lg font-semibold wrap-anywhere">
            Ikhlaskan utang {nama}?
          </Dialog.Title>
          {kasbonTerpilih && (
            <Dialog.Description className="mt-1 text-base wrap-anywhere">
              {kasbonTerpilih.barang}, sisa{" "}
              <strong className="font-semibold">
                {formatRupiah(kasbonTerpilih.sisa)}
              </strong>
              , tidak akan ditagih lagi. Ini tidak bisa dibatalkan.
            </Dialog.Description>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Tombol
              ragam="putih"
              disabled={memproses}
              onClick={() => setBertanya(false)}
              className="border-[1.5px] border-garis px-3"
            >
              Batal
            </Tombol>
            <Tombol
              ragam="bahaya"
              labelProses={memproses && "Menyimpan…"}
              onClick={() => void kirim()}
              className="bg-merah-pucat px-3"
            >
              Ya, ikhlaskan
            </Tombol>
          </div>
        </IsiLembar>
      </Dialog.Root>
    </>
  );
}

function BarisRadio({
  grup,
  nilai,
  terpilih,
  mati = false,
  onPilih,
  judul,
  keterangan,
  kecil = false,
}: {
  grup: string;
  nilai: string;
  terpilih: boolean;
  mati?: boolean;
  onPilih: () => void;
  judul: string;
  keterangan: ReactNode;
  kecil?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex items-center gap-[13px] py-2",
        kecil ? "min-h-[52px]" : "min-h-[64px]",
        mati ? "cursor-not-allowed text-tinta-redup" : "cursor-pointer",
      )}
    >
      <input
        type="radio"
        name={grup}
        value={nilai}
        checked={terpilih}
        disabled={mati}
        onChange={onPilih}
        className={cn(
          "shrink-0 cursor-[inherit] appearance-none rounded-full border-2 border-garis-isian bg-kertas checked:border-biru disabled:bg-garis",
          kecil ? "size-[22px] checked:border-[7px]" : "size-7 checked:border-[9px]",
        )}
      />
      <span className="min-w-0">
        <span
          className={cn(
            "block font-semibold wrap-anywhere",
            kecil ? "line-clamp-2 text-[15px]" : "text-base",
          )}
        >
          {judul}
        </span>
        <span className="block text-sm text-tinta-redup">{keterangan}</span>
      </span>
    </label>
  );
}

function PilihKasbon({
  kasbon,
  terpilih,
  onPilih,
}: {
  kasbon: KasbonRingkasDraf[];
  terpilih?: KasbonRingkasDraf;
  onPilih: (id: string) => void;
}) {
  return (
    <fieldset className="min-w-0 pb-3 pl-[41px]">
      <legend className="text-sm text-tinta-redup">Kasbon yang mana?</legend>
      {kasbon.map((k) => (
        <BarisRadio
          key={k.id}
          kecil
          grup="kasbon"
          nilai={k.id}
          terpilih={k.id === terpilih?.id}
          onPilih={() => onPilih(k.id)}
          judul={k.barang}
          keterangan={
            <>
              Sisa {formatRupiah(k.sisa)}
              {k.hari_telat > 0 && `, telat ${k.hari_telat} hari`}
            </>
          }
        />
      ))}
    </fieldset>
  );
}

type PropsInfo = { info: Promise<InfoPerOrang>; id: string };

function TurusBesar({ info, id }: PropsInfo) {
  const jumlah = use(info)?.[id]?.jumlahTelat ?? 0;
  // Di atas lima, ukuran biasa menghimpit namanya.
  return <Turus jumlah={jumlah} ukuran={jumlah > 5 ? 24 : 40} warna="merah" />;
}

function KaliLewat({ info, id }: PropsInfo) {
  const jumlah = use(info)?.[id]?.jumlahTelat ?? 0;
  return jumlah > 0 && `, sudah ${jumlah} kali lewat janji`;
}
