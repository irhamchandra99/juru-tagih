"use client";

import { useState } from "react";

import { IsianGaris } from "@/components/isian-garis";
import type { DataNota } from "@/components/nota-gantung";
import { TaliNota } from "@/components/tali-nota";
import { Tombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";

export function ContohTali({ nota }: { nota: DataNota[] }) {
  const [terpilih, setTerpilih] = useState(nota[0]?.id);
  return (
    <TaliNota
      label="Contoh nota di tali"
      nota={nota}
      idTerpilih={terpilih}
      onPilih={setTerpilih}
    />
  );
}

export function ContohIsian() {
  const [nama, setNama] = useState("Bu Lastri");
  return (
    <>
      <div className="flex items-center gap-3.5">
        <Wajah nama={nama} ukuran={64} />
        <IsianGaris
          label="Namanya"
          ukuran="nama"
          placeholder="Tulis namanya"
          autoComplete="off"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          className="min-w-0 flex-1"
        />
      </div>
      <IsianGaris
        label="Nomor WA"
        inputMode="tel"
        defaultValue="0800-0000-0009"
        keterangan="Agent kirim pengingat ke nomor ini"
        className="mt-6"
      />
      <IsianGaris
        label="Berapa"
        ukuran="uang"
        inputMode="numeric"
        placeholder="Rp0"
        className="mt-6"
      />
      <IsianGaris
        label="Ambil apa"
        placeholder="Tulis barangnya"
        galat="Tulis barangnya dulu"
        className="mt-6"
      />
    </>
  );
}

export function ContohProses() {
  const [memproses, setMemproses] = useState(false);
  return (
    <Tombol
      labelProses={memproses && "Menyimpan…"}
      onClick={() => {
        setMemproses(true);
        setTimeout(() => setMemproses(false), 2000);
      }}
    >
      Coba simpan 2 detik
    </Tombol>
  );
}
