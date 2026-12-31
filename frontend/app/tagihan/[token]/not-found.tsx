import { LembarSobekan } from "@/components/lembar-sobekan";

/** Sengaja tanpa penjelasan lain, supaya token yang salah tidak memberi petunjuk. */
export default function NotaTidakAda() {
  return (
    <div className="px-[22px] pt-16">
      <LembarSobekan>
        <h1 className="py-3 text-center text-lg font-semibold">
          Nota tidak ditemukan
        </h1>
      </LembarSobekan>
    </div>
  );
}
