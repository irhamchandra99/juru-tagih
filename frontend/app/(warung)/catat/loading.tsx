import { KertasMemuat } from "@/components/keadaan";
import { KepalaLayar } from "@/components/kepala-layar";

export default function MemuatCatat() {
  return (
    <>
      <KepalaLayar judul="Catat kasbon" kembali="/beranda" />
      <div className="pt-5">
        <KertasMemuat baris={13} />
      </div>
    </>
  );
}
