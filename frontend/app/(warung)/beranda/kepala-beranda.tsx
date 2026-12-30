import { LembarMenu } from "@/components/lembar-menu";

export function KepalaBeranda() {
  return (
    <div className="flex h-11 items-center gap-2.5 px-4 text-white">
      <svg
        width="44"
        height="44"
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="shrink-0 rounded-full bg-white"
      >
        <path d="M12 23h24v13H12z" fill="#CFE0FB" />
        <path d="M26 27h7v9h-7z" fill="#1155D9" />
        <path d="M15 27h8v5h-8z" fill="#FFFFFF" />
        <path
          d="M12 13h6l-2 8a3 3 0 0 1-6 0zM24 13h6l2 8a3 3 0 0 1-6 0h-2z"
          fill="#FFC83D"
        />
        <path
          d="M18 13h6v8a4 4 0 0 1-8 0zM30 13h6l2 8a3 3 0 0 1-6 0z"
          fill="#1155D9"
        />
      </svg>
      {/* Nama warung belum tersedia dari backend-data. */}
      <h1 className="flex-1 text-base font-semibold">Warung kamu</h1>
      <LembarMenu
        pembuka={
          <button
            type="button"
            aria-label="Buka menu"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/18 transition duration-120 active:scale-97 focus-visible:outline-white lg:hidden"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        }
      />
    </div>
  );
}
