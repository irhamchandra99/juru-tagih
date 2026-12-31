import { cn } from "@/lib/utils";

const UKURAN = {
  kecil: "-rotate-9 rounded-[9px] border-3 px-[9px] text-[21px] leading-[1.35]",
  besar:
    "-rotate-10 rounded-[12px] border-4 bg-kertas/85 px-3.5 py-px text-[30px] leading-[1.3]",
};

export function CapLunas({
  ukuran = "besar",
  menghentak = false,
  className,
}: {
  ukuran?: keyof typeof UKURAN;
  /** Hanya saat kasbonnya baru saja dilunasi. */
  menghentak?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block border-hijau font-bold tracking-[0.03em] text-hijau",
        UKURAN[ukuran],
        menghentak && "animate-hentak",
        className,
      )}
    >
      LUNAS
    </span>
  );
}
