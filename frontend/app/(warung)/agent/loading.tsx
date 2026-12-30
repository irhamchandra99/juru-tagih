import { KertasMemuat } from "@/components/keadaan";

import { KolomAgent } from "./kolom-agent";

export default function MemuatAgent() {
  return (
    <KolomAgent>
      <div className="pt-28">
        <KertasMemuat baris={8} />
      </div>
    </KolomAgent>
  );
}
