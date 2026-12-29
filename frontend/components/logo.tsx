import { cn } from "@/lib/utils";

const BENTUK =
  "M321 228H372V372.6L321 390.8ZM403 228H453V343.7L403 361.5ZM484 228H534V314.9L484 332.7ZM564 228H614V286.4L564 304.2ZM274 421L681 276V326L614 349.9V507H564V367.7L534 378.4V507H484V396.2L453 407.2V507H403V425L372 436.1V507H321V454.3L274 471Z";

/** Lebar dibagi tinggi lambang. */
const RASIO = 407 / 279;

/** Lima turus. Warnanya mengikuti warna teks. */
export function Lambang({
  tinggi,
  className,
}: {
  tinggi: number;
  className?: string;
}) {
  return (
    <svg
      width={Math.round(tinggi * RASIO)}
      height={tinggi}
      viewBox="274 228 407 279"
      fill="currentColor"
      aria-hidden="true"
      className={cn("block shrink-0", className)}
    >
      <path d={BENTUK} />
    </svg>
  );
}

/** Lambang dan tulisan. Warnanya mengikuti warna teks. */
export function Logo({
  ukuran = "besar",
  className,
}: {
  ukuran?: "besar" | "sedang";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-bold tracking-[-0.03em]",
        ukuran === "besar" ? "text-[23px]" : "text-[21px]",
        className,
      )}
    >
      <Lambang tinggi={ukuran === "besar" ? 28 : 26} />
      Juru Tagih
    </span>
  );
}
