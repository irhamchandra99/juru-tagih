"use client";

import { skemaDrafDenganInfo, type DrafDenganInfo } from "@juru-tagih/shared";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { GalatApi, panggilApi, pesanGalat } from "@/lib/api";

type KeadaanDraf =
  | { status: "memuat" }
  | { status: "gagal"; pesan: string }
  | { status: "berisi"; draf: DrafDenganInfo[] };

type IsiKonteks = {
  keadaan: KeadaanDraf;
  /** Panggil setelah draf berubah: agent selesai, keputusan, atau reset. */
  muatUlang: () => Promise<void>;
};

const Konteks = createContext<IsiKonteks | null>(null);
const skemaDaftarDraf = skemaDrafDenganInfo.array();

/** Draf yang menunggu izin, dipakai bersama oleh menu dan halaman. */
export function PenyediaDraf({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [keadaan, setKeadaan] = useState<KeadaanDraf>({ status: "memuat" });
  const urutan = useRef(0);

  const muatUlang = useCallback(async () => {
    // Hanya jawaban dari permintaan terakhir yang dipakai.
    const nomor = ++urutan.current;
    try {
      const draf = await panggilApi("/api/draf", { skema: skemaDaftarDraf });
      if (nomor === urutan.current) setKeadaan({ status: "berisi", draf });
    } catch (error) {
      if (nomor !== urutan.current) return;
      if (error instanceof GalatApi && error.kode === "belum_masuk") {
        router.replace("/");
        return;
      }
      setKeadaan({ status: "gagal", pesan: pesanGalat(error) });
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state baru diisi setelah server menjawab
    void muatUlang();
  }, [muatUlang]);

  const isi = useMemo(() => ({ keadaan, muatUlang }), [keadaan, muatUlang]);
  return <Konteks value={isi}>{children}</Konteks>;
}

export function useDraf() {
  const isi = useContext(Konteks);
  if (!isi) throw new Error("useDraf harus dipakai di dalam PenyediaDraf.");
  return isi;
}
