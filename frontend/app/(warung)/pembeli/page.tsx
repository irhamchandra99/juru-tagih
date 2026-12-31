import {
  ambilRingkasanPelanggan,
  ambilRiwayatPelanggan,
} from "@juru-tagih/backend-data/queries/pelanggan";
import { ambilPesan } from "@juru-tagih/backend-data/queries/pesan";
import type { Metadata } from "next";

import { KertasPesan } from "@/components/keadaan";
import { TautanTombol } from "@/components/tombol";
import { Wajah } from "@/components/wajah";
import { wajibSesi } from "@/lib/sesi";

import { LayarHp } from "./layar-hp";
import { PilihPembeli } from "./pilih-pembeli";

export const metadata: Metadata = { title: "HP pembeli - Juru Tagih" };

export default async function Pembeli({
  searchParams,
}: PageProps<"/pembeli">) {
  const { pelanggan_id: diminta } = await searchParams;
  const supabase = await wajibSesi();
  const [pesan, pelanggan] = await Promise.all([
    ambilPesan(supabase),
    ambilRingkasanPelanggan(supabase),
  ]);

  if (pelanggan.length === 0) {
    return (
      <>
        <Kepala judul="HP pembeli" />
        <div className="pt-5">
          <KertasPesan judul="Belum ada pelanggan">
            <TautanTombol href="/pelanggan/baru">Tambah pelanggan</TautanTombol>
          </KertasPesan>
        </div>
      </>
    );
  }

  // Yang pesannya paling baru di depan, lalu yang belum pernah dikirimi.
  const urutan = new Set(pesan.map((p) => p.pelanggan_id));
  for (const p of pelanggan) urutan.add(p.id);
  const orang = [...urutan].flatMap((id) => {
    const p = pelanggan.find((satu) => satu.id === id);
    return p ? [{ id, nama: p.nama }] : [];
  });
  // Setelah reset demo, id di alamat bisa sudah tidak ada.
  const kini = orang.find((o) => o.id === diminta) ?? orang[0];
  const riwayat = await ambilRiwayatPelanggan(supabase, kini.id);

  return (
    <>
      <Kepala judul={`HP ${kini.nama}`} nama={kini.nama} />
      <PilihPembeli orang={orang} idTerpilih={kini.id}>
        <LayarHp
          orang={kini}
          pesan={pesan.filter((p) => p.pelanggan_id === kini.id)}
          kasbon={riwayat?.kasbon ?? []}
        />
      </PilihPembeli>
    </>
  );
}

function Kepala({ judul, nama }: { judul: string; nama?: string }) {
  return (
    <header className="flex items-center gap-3 px-4 text-white">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl leading-tight font-semibold">
          {judul}
        </h1>
        <p className="text-sm">Simulasi, tidak ada pesan sungguhan</p>
      </div>
      {nama && <Wajah nama={nama} ukuran={46} />}
    </header>
  );
}
