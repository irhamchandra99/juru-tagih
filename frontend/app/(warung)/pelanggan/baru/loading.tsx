import { KertasMemuat } from "@/components/keadaan";
import { KepalaLayar } from "@/components/kepala-layar";

export default function MemuatHalamanBaru() {
  return (
    <>
      <KepalaLayar judul="Halaman baru" kembali="/pelanggan" />
      <div className="pt-5">
        <KertasMemuat baris={10} />
      </div>
    </>
  );
}
