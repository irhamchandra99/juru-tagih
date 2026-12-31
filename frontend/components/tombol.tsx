import Link from "next/link";
import type { ComponentProps } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DASAR =
  "cursor-pointer rounded-full border-0 font-semibold tracking-[-0.01em] transition duration-120 active:scale-97 active:not-aria-[haspopup]:translate-y-0 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-biru disabled:opacity-100";

const RAGAM = {
  utama: "bg-biru text-white hover:bg-biru-tua",
  putih: "bg-kertas text-tinta hover:bg-biru-pucat",
  bahaya: "bg-kertas text-merah hover:bg-merah-pucat",
};

const UKURAN = {
  besar: "h-14 px-6 text-[17px]",
  sedang: "h-11 px-[18px] text-[15px]",
};

type Gaya = {
  ragam?: keyof typeof RAGAM;
  ukuran?: keyof typeof UKURAN;
};

type PropsTombol = Omit<ComponentProps<"button">, "ref"> &
  Gaya & {
    /** Label selama mengirim, misalnya "Menyimpan…". Kalau diisi, tombol nonaktif. */
    labelProses?: string | false;
  };

export function Tombol({
  ragam = "utama",
  ukuran = "besar",
  type = "button",
  labelProses,
  disabled,
  className,
  children,
  ...props
}: PropsTombol) {
  const memproses = Boolean(labelProses);
  return (
    <Button
      type={type}
      disabled={disabled || memproses}
      aria-busy={memproses || undefined}
      className={cn(
        DASAR,
        RAGAM[ragam],
        UKURAN[ukuran],
        // Yang sedang memproses tetap berwarna, supaya beda dari yang belum bisa ditekan.
        !memproses && "disabled:bg-garis disabled:text-tinta-mati",
        className,
      )}
      {...props}
    >
      {labelProses || children}
    </Button>
  );
}

/** Tautan yang tampil seperti tombol, untuk berpindah halaman. */
export function TautanTombol({
  ragam = "utama",
  ukuran = "besar",
  className,
  ...props
}: ComponentProps<typeof Link> & Gaya) {
  return (
    <Link
      className={cn(
        buttonVariants(),
        DASAR,
        RAGAM[ragam],
        UKURAN[ukuran],
        className,
      )}
      {...props}
    />
  );
}
