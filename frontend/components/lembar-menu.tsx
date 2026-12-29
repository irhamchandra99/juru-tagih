"use client";

import { Dialog } from "@base-ui/react/dialog";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type ReactElement } from "react";

import { useDraf } from "@/components/penyedia-draf";
import { Tombol } from "@/components/tombol";
import { GalatApi, panggilApi, pesanGalat } from "@/lib/api";

type Tahap = "menu" | "konfirmasi";

type Props = {
  /** Tombol pembuka. */
  pembuka: ReactElement;
  /** Di laptop tombolnya sudah bernama Reset data demo, jadi langsung bertanya. */
  awal?: Tahap;
};

/** Lembar dari bawah layar, berisi Reset data demo dengan konfirmasi. */
export function LembarMenu({ pembuka, awal = "menu" }: Props) {
  const router = useRouter();
  const lokasi = usePathname();
  const { muatUlang } = useDraf();
  const [terbuka, setTerbuka] = useState(false);
  const [tahap, setTahap] = useState<Tahap>(awal);
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [menyegarkan, segarkan] = useTransition();
  const memproses = mengirim || menyegarkan;

  function ubahTerbuka(buka: boolean) {
    if (memproses) return;
    if (buka) {
      setTahap(awal);
      setGalat(null);
    }
    setTerbuka(buka);
  }

  async function reset() {
    setMengirim(true);
    setGalat(null);
    try {
      await panggilApi("/api/demo/reset", { method: "POST" });
      void muatUlang();
      // Lembar baru tertutup setelah data barunya siap. Semua id lama sudah
      // tidak berlaku, jadi halaman lain kembali ke Beranda.
      segarkan(() => {
        if (lokasi !== "/beranda") router.replace("/beranda");
        router.refresh();
        setTerbuka(false);
      });
    } catch (error) {
      if (error instanceof GalatApi && error.kode === "belum_masuk") {
        router.replace("/");
        return;
      }
      setGalat(pesanGalat(error));
    } finally {
      setMengirim(false);
    }
  }

  return (
    <Dialog.Root open={terbuka} onOpenChange={ubahTerbuka}>
      <Dialog.Trigger render={pembuka} />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-tinta/45 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90svh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] bg-kertas px-6 pt-6 pb-(--jarak-menu) text-tinta outline-none transition duration-200 data-ending-style:translate-y-full data-starting-style:translate-y-full lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:rounded-[20px] lg:pb-6 lg:data-ending-style:-translate-y-1/2 lg:data-ending-style:opacity-0 lg:data-starting-style:-translate-y-1/2 lg:data-starting-style:opacity-0">
          {tahap === "menu" ? (
            <>
              <Dialog.Title className="text-lg font-semibold">
                Menu
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setTahap("konfirmasi")}
                className="mt-3 block w-full cursor-pointer border-y border-garis py-3.5 text-left"
              >
                <span className="block text-base font-semibold">
                  Reset data demo
                </span>
                <span className="block text-sm text-tinta-redup">
                  Kembalikan warung ke isi awal
                </span>
              </button>
              <Tombol
                ragam="putih"
                onClick={() => ubahTerbuka(false)}
                className="mt-3 w-full"
              >
                Tutup
              </Tombol>
            </>
          ) : (
            <>
              <Dialog.Title className="text-lg font-semibold">
                Reset data demo?
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-base">
                Semua pelanggan, kasbon, pembayaran, surat, dan pesan diganti
                dengan contoh awal. Yang sudah kamu ubah akan hilang.
              </Dialog.Description>
              {galat && (
                <p
                  role="alert"
                  className="mt-4 rounded-[12px] bg-merah-pucat px-4 py-3 text-merah"
                >
                  {galat}
                </p>
              )}
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {/* Fokus pindah ke pilihan yang aman saat tahapnya berganti. */}
                <Tombol
                  autoFocus
                  ragam="putih"
                  disabled={memproses}
                  onClick={() => ubahTerbuka(false)}
                  className="border-[1.5px] border-garis"
                >
                  Batal
                </Tombol>
                <Tombol
                  ragam="bahaya"
                  labelProses={memproses && "Mereset…"}
                  onClick={reset}
                  className="bg-merah-pucat"
                >
                  {galat ? "Coba lagi" : "Ya, reset"}
                </Tombol>
              </div>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
