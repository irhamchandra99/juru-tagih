"use client";

import { useState } from "react";

import { BilahBawah } from "@/components/bilah-bawah";
import { useDraf } from "@/components/penyedia-draf";
import { TautanTombol, Tombol } from "@/components/tombol";
import { alamatAgent, alamatCatat } from "@/lib/alamat";
import { drafMilik } from "@/lib/draf";

type Props = {
  id: string;
  nama: string;
  /** Punya kasbon belum lunas yang sudah lewat janji. */
  adaTelat: boolean;
  dihentikan: boolean;
};

/** Tombol Catat dan Tagih. Di HP menempel di bawah layar, menggantikan menu. */
export function TindakanPelanggan({ id, nama, adaTelat, dihentikan }: Props) {
  const { keadaan } = useDraf();
  const draf =
    keadaan.status === "berisi" ? drafMilik(keadaan.draf, id) : undefined;
  const adaTagih = adaTelat || draf !== undefined;
  const gagal = adaTagih && keadaan.status === "gagal";

  return (
    <>
      {/* Pengganti tinggi keterangan, supaya riwayat terbawah tidak tertutup. */}
      {(dihentikan || gagal) && <div className="h-14 lg:hidden" />}
      <BilahBawah>
        {dihentikan && (
          <p id="alasan-catat" className="mb-2.5 text-sm">
            Kasbon baru orang ini sedang distop, jadi belum bisa mencatat.
          </p>
        )}
        {gagal && (
          <p role="alert" className="mb-2.5 text-sm text-merah">
            {keadaan.pesan}
          </p>
        )}
        <div className="flex gap-2">
          {dihentikan ? (
            <Tombol
              disabled
              aria-describedby="alasan-catat"
              className="min-w-0 flex-1"
            >
              Catat
            </Tombol>
          ) : (
            <TautanTombol
              href={alamatCatat(id)}
              ragam={adaTagih ? "putih" : "utama"}
              className="min-w-0 flex-1"
            >
              Catat
            </TautanTombol>
          )}
          {adaTagih && (
            <TombolTagih
              nama={nama}
              alamat={
                draf ? `/izin/${draf.id}` : alamatAgent(`Tagih kasbon ${nama}`)
              }
            />
          )}
        </div>
      </BilahBawah>
    </>
  );
}

/** Tujuannya baru pasti setelah daftar draf terbaca. */
function TombolTagih({ nama, alamat }: { nama: string; alamat: string }) {
  const { keadaan, muatUlang } = useDraf();
  const [mencoba, setMencoba] = useState(false);
  const kelas = "min-w-0 flex-[1.6] shrink";

  if (keadaan.status === "memuat") {
    return (
      <Tombol disabled className={kelas}>
        Memeriksa surat…
      </Tombol>
    );
  }
  if (keadaan.status === "gagal") {
    return (
      <Tombol
        labelProses={mencoba && "Mencoba lagi…"}
        onClick={async () => {
          setMencoba(true);
          await muatUlang();
          setMencoba(false);
        }}
        className={kelas}
      >
        Coba lagi
      </Tombol>
    );
  }
  return (
    <TautanTombol href={alamat} className={kelas}>
      <span className="truncate">Tagih {nama}</span>
    </TautanTombol>
  );
}
