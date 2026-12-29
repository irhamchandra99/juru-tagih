export default function MemuatPembeli() {
  return (
    <div role="status" className="px-4">
      <h1 className="flex min-h-11 items-center text-xl font-semibold text-white">
        HP pembeli
      </h1>
      <span className="sr-only">Memuat…</span>
      <div
        aria-hidden="true"
        className="mt-[116px] h-[420px] overflow-hidden rounded-[26px] bg-layar-hp"
      >
        <div className="h-[58px] bg-kertas" />
        <div className="mx-3 mt-3.5 h-32 max-w-[292px] rounded-[18px_18px_18px_5px] bg-kertas" />
      </div>
    </div>
  );
}
