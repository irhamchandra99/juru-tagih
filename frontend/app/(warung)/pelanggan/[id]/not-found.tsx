import { KertasPesan } from "@/components/keadaan";
import { KepalaLayar } from "@/components/kepala-layar";
import { TautanTombol } from "@/components/tombol";

export default function PelangganTidakAda() {
  return (
    <>
      <KepalaLayar judul="Halaman pelanggan" kembali="/pelanggan" />
      <div className="pt-5">
        <KertasPesan
          judul="Pelanggan ini tidak ada"
          isi="Mungkin data demo baru saja direset, jadi alamatnya berganti."
        >
          <TautanTombol href="/pelanggan">Lihat semua pelanggan</TautanTombol>
        </KertasPesan>
      </div>
    </>
  );
}
