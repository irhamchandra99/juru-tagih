import { KertasMemuat } from "@/components/keadaan";
import { KepalaLayar } from "@/components/kepala-layar";

export default function MemuatHalamanPelanggan() {
  return (
    <>
      <KepalaLayar judul="Halaman pelanggan" kembali="/pelanggan" />
      <div className="pt-5">
        <KertasMemuat baris={12} />
      </div>
    </>
  );
}
