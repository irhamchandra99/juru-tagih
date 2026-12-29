import { LembarSobekan } from "@/components/lembar-sobekan";

export default function MemuatNota() {
  return (
    <div role="status" className="px-[22px] pt-16">
      <span className="sr-only">Memuat…</span>
      <LembarSobekan>
        <div aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-10 border-b-[1.5px] border-garis" />
          ))}
        </div>
      </LembarSobekan>
    </div>
  );
}
