"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Tombol } from "@/components/tombol";
import { lupakanTugas } from "@/lib/aliran-agent";
import { panggilApi, pesanGalat } from "@/lib/api";

export function TombolMasuk() {
  const router = useRouter();
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [berpindah, pindah] = useTransition();

  async function masuk() {
    setMengirim(true);
    setGalat(null);
    try {
      await panggilApi("/api/demo/masuk", { method: "POST" });
      // Halaman ini hanya tampil kalau belum masuk, jadi jejak sesi lama dibuang.
      lupakanTugas();
      pindah(() => router.replace("/beranda"));
    } catch (error) {
      setGalat(pesanGalat(error));
    } finally {
      setMengirim(false);
    }
  }

  return (
    <>
      {galat && (
        <p
          role="alert"
          className="mb-3 rounded-[12px] bg-kertas px-4 py-3 text-merah"
        >
          {galat}
        </p>
      )}
      <Tombol
        labelProses={(mengirim || berpindah) && "Membuka warung…"}
        onClick={masuk}
        className="w-full focus-visible:outline-white"
      >
        {galat ? "Coba lagi" : "Coba warung demo"}
      </Tombol>
    </>
  );
}
