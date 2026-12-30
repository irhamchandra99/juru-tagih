import type { KasbonPelanggan, PesanTerkirim } from "@juru-tagih/shared";

import { GambarRiwayat, gambarBarang } from "@/components/gambar-riwayat";
import { GambarWarung } from "@/components/gambar-warung";
import { TautanTombol } from "@/components/tombol";
import { alamatAgent, alamatNota } from "@/lib/alamat";
import { formatJam, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  orang: { id: string; nama: string };
  /** Pesan milik orang ini, terbaru di atas. */
  pesan: PesanTerkirim[];
  kasbon: KasbonPelanggan[];
};

/** Layar obrolan di HP pelanggan. */
export function LayarHp({ orang, pesan, kasbon }: Props) {
  return (
    <section
      aria-label={`Pesan untuk ${orang.nama}`}
      className="mx-4 mt-4 flex min-h-[420px] flex-col overflow-hidden rounded-[26px] bg-layar-hp"
    >
      <div className="flex items-center gap-2.5 bg-kertas px-4 py-2.5">
        <GambarWarung ukuran={38} className="bg-layar-hp" />
        <div>
          <p className="text-base leading-tight font-semibold">Warung kamu</p>
          <p className="text-[13px] text-tinta-redup">Pesan simulasi</p>
        </div>
      </div>

      {pesan.length > 0 ? (
        <ul className="flex flex-col gap-5 px-3 pt-3.5 pb-5">
          {pesan.map((p) => (
            <li key={p.id} className="flex flex-col items-start gap-2">
              <div className="max-w-[292px] rounded-[18px_18px_18px_5px] bg-kertas px-3.5 pt-[11px] pb-2">
                <p className="wrap-anywhere whitespace-pre-wrap">{p.isi}</p>
                <p className="mt-0.5 text-right text-xs text-tinta-redup">
                  {formatJam(p.dikirim_pada)}
                </p>
              </div>
              {p.link_tagihan && (
                <KartuNota
                  alamat={alamatNota(p.link_tagihan, orang.id)}
                  kasbon={kasbon.find(
                    (k) => p.link_tagihan === `/tagihan/${k.token_tagihan}`,
                  )}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
          <p className="text-base wrap-anywhere">
            Belum ada pesan untuk {orang.nama}.
          </p>
          <TautanTombol href={alamatAgent()} ukuran="sedang">
            Suruh agent nagih
          </TautanTombol>
        </div>
      )}
    </section>
  );
}

function KartuNota({
  alamat,
  kasbon: k,
}: {
  alamat: string;
  kasbon?: KasbonPelanggan;
}) {
  return (
    <div className="w-[262px] max-w-full">
      <div aria-hidden="true" className="tepi-sobekan" />
      <div className="rounded-b-[14px] bg-kertas px-3.5 pt-1 pb-3.5">
        {k && (
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm text-tinta-redup">{k.barang}</p>
              {k.status === "belum_lunas" ? (
                <>
                  <p
                    className={cn(
                      "leading-tight font-bold tracking-[-0.03em]",
                      // Mulai 100 juta, ukuran biasa menabrak gambarnya.
                      k.sisa >= 100_000_000 ? "text-lg" : "text-2xl",
                    )}
                  >
                    {formatRupiah(k.sisa)}
                  </p>
                  {/* Isi pesan memakai angka saat dikirim, jadi bisa berbeda. */}
                  <p className="text-[13px] text-tinta-redup">Sisa sekarang</p>
                </>
              ) : (
                <p className="text-xl leading-tight font-semibold">
                  {k.status === "lunas" ? (
                    <span className="text-hijau">Sudah lunas</span>
                  ) : (
                    "Diikhlaskan"
                  )}
                </p>
              )}
            </div>
            <GambarRiwayat jenis={gambarBarang(k.barang)} ukuran={46} />
          </div>
        )}
        <TautanTombol href={alamat} ukuran="sedang" className="w-full">
          Lihat nota
        </TautanTombol>
      </div>
    </div>
  );
}
