import { redirect } from "next/navigation";

import { Logo } from "@/components/logo";
import { NotaGantung } from "@/components/nota-gantung";
import { ambilSesi } from "@/lib/sesi";

import { TombolMasuk } from "./tombol-masuk";

/** Lengkungan 390px dari gambar, diulang supaya tali sampai ke tepi laptop. */
const TALI = Array.from({ length: 13 }, (_, i) => {
  const x = (i - 6) * 390;
  return `M${x} 13Q${x + 195} 73 ${x + 390} 13`;
}).join("");

export default async function Masuk() {
  if (await ambilSesi()) redirect("/beranda");

  return (
    <main className="flex min-h-svh flex-col overflow-x-clip bg-(image:--gradasi-masuk) pt-[calc(var(--jarak-atas)+12px)] pb-[max(24px,calc(env(safe-area-inset-bottom)+12px))]">
      <div className="mx-auto w-full max-w-[480px] px-6 text-white">
        <Logo />
      </div>

      {/* Hiasan pembuka. Orang dan angkanya contoh, bukan data warung. */}
      <div
        role="img"
        aria-label="Tiga nota kasbon di tali, nota Pak Budi sudah lunas"
        className="relative left-1/2 mt-20 h-[345px] w-[390px] shrink-0 -translate-x-1/2"
      >
        <svg
          width="390"
          height="60"
          viewBox="0 0 390 60"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          className="absolute top-0 left-0 overflow-visible"
        >
          <path d={TALI} />
        </svg>
        <NotaGantung
          nama="Pak Joko"
          keterangan="Telat 61 hari"
          sisa={500_000}
          jumlahTelat={5}
          warnaTurus="merah"
          ukuran="besar"
          panjang={196}
          className="absolute top-0 left-[24.5px]"
        />
        <NotaGantung
          nama="Bu Sari"
          keterangan="Telat 3 hari"
          sisa={48_000}
          jumlahTelat={1}
          ukuran="besar"
          panjang={164}
          className="absolute top-0 left-[266.5px]"
        />
        <NotaGantung
          nama="Pak Budi"
          keterangan="Beras, minyak"
          sisa={120_000}
          jumlahTelat={3}
          lunas
          ukuran="utama"
          panjang={250}
          className="absolute top-1 left-[134.5px]"
        />
      </div>

      <div className="mx-auto mt-auto w-full max-w-[480px] pt-8">
        <h1 className="px-6 text-[42px] leading-[1.05] font-semibold tracking-[-0.045em] text-white">
          Nagih kasbon
          <br />
          tanpa sungkan
        </h1>
        <p className="mt-3 px-6 text-[17px] leading-[1.4] text-white">
          Agent yang ingatkan, kamu yang putuskan.
        </p>
        <div className="mt-9 px-4 text-center">
          <TombolMasuk />
          <p className="mt-3 text-sm">5 pelanggan contoh, semuanya fiktif</p>
        </div>
      </div>
    </main>
  );
}
