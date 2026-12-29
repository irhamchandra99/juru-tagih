import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

const UKURAN = {
  biasa: "h-[46px] text-lg font-medium",
  nama: "h-11 text-[21px] font-semibold",
  uang: "h-14 text-[38px] font-bold tracking-[-0.04em]",
};

type Props = Omit<ComponentProps<"input">, "size"> & {
  label: string;
  ukuran?: keyof typeof UKURAN;
  /** Penjelasan di bawah garis. Diganti `galat` kalau ada. */
  keterangan?: string;
  galat?: string;
};

/** Isian dengan garis bawah seperti buku. `className` untuk pembungkusnya. */
export function IsianGaris({
  label,
  ukuran = "biasa",
  keterangan,
  galat,
  id,
  className,
  ...props
}: Props) {
  const idOtomatis = useId();
  const idIsian = id ?? idOtomatis;
  const idCatatan = `${idIsian}-catatan`;
  const catatan = galat ?? keterangan;

  return (
    <div className={className}>
      <label htmlFor={idIsian} className="block text-sm text-tinta-redup">
        {label}
      </label>
      <input
        id={idIsian}
        aria-invalid={galat ? true : undefined}
        aria-describedby={catatan ? idCatatan : undefined}
        className={cn(
          "block w-full rounded-none border-0 border-b-2 border-garis-isian bg-transparent p-0 text-tinta outline-none placeholder:text-tinta-redup focus-visible:border-biru aria-invalid:border-merah",
          UKURAN[ukuran],
        )}
        {...props}
      />
      {catatan && (
        <p
          id={idCatatan}
          className={cn(
            "mt-1.5 text-sm",
            galat ? "text-merah" : "text-tinta-redup",
          )}
        >
          {catatan}
        </p>
      )}
    </div>
  );
}
