import type { Tagihan } from "@juru-tagih/shared";

import { formatRupiah, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Barang, janji bayar, dan setiap pembayaran yang sudah masuk. */
export function RincianNota({ tagihan: t }: { tagihan: Tagihan }) {
  return (
    <dl className="mt-2.5 border-t-[1.5px] border-garis">
      <Baris label={t.barang} isi={formatRupiah(t.nominal)} />
      {t.status === "belum_lunas" && (
        <Baris label="Janji bayar" isi={formatTanggal(t.janji_bayar)} />
      )}
      {t.pembayaran.map((p, i) => (
        <Baris
          key={i}
          label={`Dibayar ${formatTanggal(p.dibayar_pada)}`}
          isi={formatRupiah(-p.nominal)}
          uangMasuk
        />
      ))}
    </dl>
  );
}

function Baris({
  label,
  isi,
  uangMasuk = false,
}: {
  label: string;
  isi: string;
  uangMasuk?: boolean;
}) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 border-b-[1.5px] border-garis py-2">
      <dt className="min-w-0 leading-[1.3] wrap-anywhere text-tinta-redup">
        {label}
      </dt>
      <dd
        className={cn(
          "font-semibold whitespace-nowrap",
          uangMasuk && "text-hijau",
        )}
      >
        {isi}
      </dd>
    </div>
  );
}
