import { Lambang } from "@/components/logo";
import { cn } from "@/lib/utils";

const WARNA = {
  merah: "text-merah",
  amber: "text-amber",
  biru: "text-biru",
  putih: "text-white",
};

export type WarnaTurus = keyof typeof WARNA;

type Props = {
  jumlah: number;
  /** Tinggi dalam px. */
  ukuran?: number;
  /** Tanpa warna, mengikuti warna teks. */
  warna?: WarnaTurus;
  className?: string;
};

/** Jumlah telat. Tiap lima digambar sebagai lambang, sisanya batang tegak. */
export function Turus({ jumlah, ukuran = 15, warna, className }: Props) {
  if (jumlah < 1) return null;

  const besar = ukuran >= 30;
  const batang = besar
    ? { awal: 3, langkah: 14, lebar: 8 }
    : { awal: 1, langkah: 5, lebar: 2.8 };
  const kelompok = Math.floor(jumlah / 5);
  const sisa = jumlah % 5;
  const lebarSisa = sisa * batang.langkah;

  return (
    <span
      role="img"
      aria-label={`Telat ${jumlah} kali`}
      className={cn(
        "inline-flex shrink-0 items-center",
        besar ? "gap-1.5" : "gap-0.5",
        warna && WARNA[warna],
        className,
      )}
    >
      {Array.from({ length: kelompok }, (_, i) => (
        <Lambang key={i} tinggi={ukuran} />
      ))}
      {sisa > 0 && (
        <svg
          width={lebarSisa}
          height={ukuran}
          viewBox={`0 0 ${lebarSisa} ${ukuran}`}
          fill="currentColor"
          aria-hidden="true"
          className="block shrink-0"
        >
          {Array.from({ length: sisa }, (_, i) => (
            <rect
              key={i}
              x={batang.awal + i * batang.langkah}
              width={batang.lebar}
              height={ukuran}
            />
          ))}
        </svg>
      )}
    </span>
  );
}
