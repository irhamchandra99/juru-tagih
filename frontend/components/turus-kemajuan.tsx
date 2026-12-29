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
      className="shrink-0 text-biru *:transition-opacity *:duration-300"
    >
      {[8, 22, 36, 50].map((x, i) => (
        <rect
          key={x}
          x={x}
          y="1"
          width="8"
          height="46"
          fill="currentColor"
          opacity={i < jumlah ? 1 : 0.16}
        />
      ))}
      <g fill="none" opacity={selesai ? 1 : 0}>
        <path d="M1 38L67 12" stroke="var(--kertas)" strokeWidth="13" />
        <path d="M1 38L67 12" stroke="currentColor" strokeWidth="7.5" />
      </g>
    </svg>
  );
}
