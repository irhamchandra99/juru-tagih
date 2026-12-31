"use client";

import { skemaInputPelanggan } from "@juru-tagih/shared";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { BilahBawah } from "@/components/bilah-bawah";
import { HalamanBuku } from "@/components/halaman-buku";
import { IsianGaris } from "@/components/isian-garis";
import { BATAS_AWAL, IsianPelanggan } from "@/components/isian-pelanggan";
import { Tombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import { GalatApi, pesanGalat } from "@/lib/api";
import { kurangPelanggan, pesanIsian, simpanPelanggan } from "@/lib/catat";
import { rapikanNama } from "@/lib/nama";

export function FormulirPelanggan({
  pelanggan,
}: {
  pelanggan: { id: string; nama: string }[];
}) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [nomorWa, setNomorWa] = useState("");
  const [batas, setBatas] = useState<number | null>(BATAS_AWAL);
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [berpindah, pindah] = useTransition();
  // Ref, karena dua ketukan cepat bisa datang sebelum tombolnya nonaktif.
  const sedang = useRef(false);
  const tanpaJawaban = useRef(false);

  const kurang = kurangPelanggan({ nama, nomorWa, batas });
  const kembar = pelanggan.find(
    (p) => rapikanNama(p.nama) === rapikanNama(nama),
  );

  async function simpan() {
    if (sedang.current || kurang) return;
    sedang.current = true;
    setMengirim(true);
    setGalat(null);
    try {
      const baru = await simpanPelanggan(
        { nama, nomorWa, batas },
        tanpaJawaban.current ? pelanggan : undefined,
      );
      // Tetap terkunci, karena halamannya akan berganti.
      pindah(() => router.replace(`/pelanggan/${baru.id}`));
    } catch (error) {
      sedang.current = false;
      if (error instanceof GalatApi) {
        if (error.kode === "belum_masuk") {
          router.replace("/");
          return;
        }
        if (error.kode === "gagal_server") tanpaJawaban.current = true;
      }
      setGalat(pesanGalat(error));
    } finally {
      setMengirim(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void simpan();
      }}
    >
      <div className="mt-5 mr-[22px] ml-6">
        <HalamanBuku className="min-h-[440px] pt-[22px] pr-[22px] pl-[38px]">
          <div className="flex items-start gap-3.5">
            {nama.trim() ? (
              <Wajah nama={nama} ukuran={64} />
            ) : (
              <span
                aria-hidden="true"
                className="size-16 shrink-0 rounded-full border-2 border-dashed border-garis-isian"
              />
            )}
            <IsianGaris
              label="Namanya"
              ukuran="nama"
              autoComplete="off"
              placeholder="Tulis namanya"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              galat={
                nama.trim()
                  ? pesanIsian(skemaInputPelanggan.shape.nama, nama)
                  : undefined
              }
              keterangan={
                kembar && "Nama ini sudah ada. Tambahkan pembeda kalau orangnya lain."
              }
              className="min-w-0 flex-1"
            />
          </div>
          <IsianPelanggan
            nomorWa={nomorWa}
            onNomorWa={setNomorWa}
            batas={batas}
            onBatas={setBatas}
            className="mt-6"
          />
        </HalamanBuku>
      </div>

      {galat && <div className="h-20 lg:hidden" />}
      <BilahBawah>
        {galat && (
          <p
            role="alert"
            className="mb-3 rounded-[12px] bg-merah-pucat px-4 py-3 text-merah"
          >
            {galat}
          </p>
        )}
        <Tombol
          type="submit"
          disabled={kurang !== null}
          labelProses={(mengirim || berpindah) && "Menyimpan…"}
          className="w-full"
        >
          {kurang ?? (galat ? "Coba lagi" : "Simpan halaman")}
        </Tombol>
      </BilahBawah>
    </form>
  );
}
