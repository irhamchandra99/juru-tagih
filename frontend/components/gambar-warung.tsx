import { cn } from "@/lib/utils";

/** Gambar warung dari docs/desain/pembeli.html. Hanya hiasan. */
export function GambarWarung({
  ukuran,
  className,
}: {
  ukuran: number;
  className?: string;
}) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("block shrink-0 rounded-full", className)}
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
  );
}
