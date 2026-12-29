import { CapLunas } from "@/components/cap-lunas";
import { Turus, type WarnaTurus } from "@/components/turus";
import { Wajah } from "@/components/wajah";
import { formatRupiah, formatRupiahPendek } from "@/lib/format";
import { pisahSapaan } from "@/lib/nama";
import { cn } from "@/lib/utils";

/** Lebar kertas harus kelipatan 11, yaitu lebar satu gerigi. */
const UKURAN = {
  kecil: {
    lebar: 66,
    wajah: 48,
    turus: 15,
    cincin: "ring-3",
    kertas: "-mt-3.5 drop-shadow-[0_5px_8px_rgba(6,32,110,0.2)]",
    isi: "rounded-t-[4px] px-1 pt-[22px] pb-[5px]",
    nama: "text-[13px] font-medium text-tinta-redup",
    uang: "text-base leading-[1.1]",
  },
  besar: {
    lebar: 99,
    wajah: 62,
    turus: 22,
    cincin: "ring-4",
    kertas: "-mt-[25px] drop-shadow-[0_12px_18px_rgba(6,32,110,0.22)]",
    isi: "rounded-t-[6px] px-2 pt-[35px] pb-3",
    nama: "text-[15px] font-semibold",
    uang: "text-[23px] leading-[1.2] tracking-[-0.03em]",
  },
  utama: {
    lebar: 121,
    wajah: 78,
    turus: 22,
    cincin: "ring-4",
    kertas: "-mt-[33px] drop-shadow-[0_12px_18px_rgba(6,32,110,0.22)]",
    isi: "rounded-t-[6px] px-3 pt-[43px] pb-8",
    nama: "text-[17px] font-semibold",
    uang: "text-[28px] leading-[1.2] tracking-[-0.03em]",
  },
};

export type DataNota = {
  id: string;
  nama: string;
  sisa: number;
  jumlahTelat: number;
  warnaTurus?: WarnaTurus;
};

type PropsNota = Omit<DataNota, "id"> & {
  ukuran?: keyof typeof UKURAN;
  /** Satu baris di bawah nama. Tidak ditampilkan di ukuran kecil. */
  keterangan?: string;
  /** Nominal dicoret dan diberi cap LUNAS. */
  lunas?: boolean;
  /** Panjang kertas dalam px. Bawaannya dihitung dari sisa utang. */
  panjang?: number;
  terpilih?: boolean;
  /** Kalau diisi, nota menjadi tombol. */
  onPilih?: () => void;
  className?: string;
};

export function panjangNota(sisa: number) {
  return Math.min(230, Math.max(74, 74 + 0.27 * (sisa / 1000)));
}

function gerigi(lebar: number) {
  let d = "M0 0";
  for (let x = 0; x < lebar; x += 11) d += `L${x + 5.5} 8L${x + 11} 0`;
  return `${d}Z`;
}

/** Nota yang dijepit wajah. Makin besar utangnya, makin panjang kertasnya. */
export function NotaGantung({
  nama,
  sisa,
  jumlahTelat,
  warnaTurus = "amber",
  ukuran = "kecil",
  keterangan,
  lunas = false,
  panjang = panjangNota(sisa),
  terpilih = false,
  onPilih,
  className,
}: PropsNota) {
  const gaya = UKURAN[ukuran];
  const kecil = ukuran === "kecil";

  const isi = (
    <>
      <span
        className={cn(
          "relative z-10 mx-auto block rounded-full",
          gaya.cincin,
          terpilih ? "ring-kuning" : "ring-white",
        )}
        style={{ width: gaya.wajah }}
      >
        <Wajah nama={nama} ukuran={gaya.wajah} />
      </span>
      <span className={cn("block", gaya.kertas)}>
        {/* min-height, supaya utang sangat kecil tidak memotong turusnya */}
        <span
          className={cn(
            "flex flex-col items-center justify-between gap-1 bg-kertas text-center",
            gaya.isi,
          )}
          style={{ minHeight: panjang }}
        >
          <span className="block w-full">
            <span className={cn("block truncate", gaya.nama)}>
              {kecil ? pisahSapaan(nama).panggilan : nama}
            </span>
            {!kecil && keterangan && (
              <span
                className={cn(
                  "block truncate text-tinta-redup",
                  ukuran === "utama" ? "text-sm" : "text-xs",
                )}
              >
                {keterangan}
              </span>
            )}
          </span>
          <span className="flex flex-col items-center gap-[5px]">
            <span
              className={cn(
                "font-bold whitespace-nowrap",
                gaya.uang,
                lunas && "text-tinta-redup line-through",
              )}
            >
              {formatRupiahPendek(sisa)}
            </span>
            {lunas ? (
              <CapLunas ukuran="kecil" className={kecil ? "text-xs" : "mt-4"} />
            ) : (
              <Turus
                jumlah={jumlahTelat}
                ukuran={gaya.turus}
                warna={warnaTurus}
              />
            )}
          </span>
        </span>
        <svg
          width={gaya.lebar}
          height="8"
          viewBox={`0 0 ${gaya.lebar} 8`}
          aria-hidden="true"
          className="-mt-[0.5px] block fill-kertas"
        >
          <path d={gerigi(gaya.lebar)} />
        </svg>
      </span>
    </>
  );

  const kelas = cn("block shrink-0 text-tinta", className);
  if (!onPilih) {
    return (
      <div className={kelas} style={{ width: gaya.lebar }}>
        {isi}
      </div>
    );
  }

  const telat = jumlahTelat > 0 ? `, telat ${jumlahTelat} kali` : "";
  return (
    <button
      type="button"
      aria-pressed={terpilih}
      aria-label={`${nama}, ${lunas ? "lunas" : formatRupiah(sisa)}${telat}`}
      onClick={onPilih}
      className={cn(
        kelas,
        "cursor-pointer rounded-t-[24px] focus-visible:outline-white",
      )}
      style={{ width: gaya.lebar }}
    >
      {isi}
    </button>
  );
}

/** Tinggi tali di tengah nota ke-i. Lengkungannya sama dengan `.tali-nota`. */
function tinggiTali(i: number) {
  const jarak = (((38 + 76 * i) % 380) - 190) / 190;
  return 40 - 14 * jarak * jarak;
}

type PropsTali = {
  /** Keterangan untuk pembaca layar. */
  label: string;
  nota: DataNota[];
  idTerpilih?: string;
  onPilih?: (id: string) => void;
};

/** Deretan nota di tali. Bisa digeser ke samping kalau tidak muat. */
export function TaliNota({ label, nota, idTerpilih, onPilih }: PropsTali) {
  return (
    <div className="geser">
      <ul
        aria-label={label}
        className="tali-nota flex w-max min-w-full items-start gap-2.5 px-2.5 pb-5"
      >
        {nota.map(({ id, ...data }, i) => (
          <li key={id} style={{ marginTop: tinggiTali(i) - 24 }}>
            <NotaGantung
              {...data}
              terpilih={id === idTerpilih}
              onPilih={onPilih && (() => onPilih(id))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
