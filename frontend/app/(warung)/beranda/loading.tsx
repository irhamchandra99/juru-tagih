import { KertasMemuat } from "@/components/keadaan";

import { KepalaBeranda } from "./kepala-beranda";

export default function MemuatBeranda() {
  return (
    <>
      <KepalaBeranda />
      <div className="pt-6">
        <KertasMemuat baris={9} />
      </div>
    </>
  );
}
