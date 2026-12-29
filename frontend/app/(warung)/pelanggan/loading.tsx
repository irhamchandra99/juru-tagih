import { KertasMemuat } from "@/components/keadaan";

export default function MemuatPelanggan() {
  return (
    <>
      <h1 className="flex min-h-11 items-center px-4 text-[26px] font-semibold tracking-[-0.03em] text-white">
        Pelanggan
      </h1>
      <div className="pt-6">
        <KertasMemuat baris={9} />
      </div>
    </>
  );
}
