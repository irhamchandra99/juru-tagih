import { cn } from "@/lib/utils";

type Props = {
  /** Kelompok kerja yang sudah selesai. */
  jumlah: number;
  /** Garis miringnya baru tergores setelah seluruh kerjanya selesai. */
  selesai: boolean;
};

/** Turus yang bertambah selama agent bekerja. SVG dari docs/desain/agent.html. */
export function TurusKemajuan({ jumlah, selesai }: Props) {
  return (
    <svg
      width="57"
      height="40"
      viewBox="0 0 68 48"
      role="img"
      aria-label={selesai ? "Kerja selesai" : `${jumlah} bagian selesai`}
      fill="none"
      stroke="currentColor"
      className="shrink-0 text-biru"
    >
      {[12, 26, 40, 54].map((x, i) => (
        <g key={x} strokeWidth="8">
          <path d={`M${x} 1V47`} opacity="0.16" />
          <path
            d={`M${x} 1V47`}
            pathLength={1}
            className={cn("gores", i >= jumlah && "belum-gores")}
          />
        </g>
      ))}
      {[
        { warna: "var(--kertas)", tebal: 13 },
        { warna: "currentColor", tebal: 7.5 },
      ].map(({ warna, tebal }) => (
        <path
          key={tebal}
          d="M1 38L67 12"
          pathLength={1}
          stroke={warna}
          strokeWidth={tebal}
          className={cn("gores", !selesai && "belum-gores")}
        />
      ))}
    </svg>
  );
}
