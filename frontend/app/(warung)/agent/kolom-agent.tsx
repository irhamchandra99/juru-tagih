import type { ReactNode } from "react";

/**
 * Di laptop: kerja agent di tengah dan izin di kanan. `data-lebar` membuat
 * layout melepas batas lebarnya. Tempat panelnya selalu ada, supaya isi
 * tengah tidak bergeser. Ukuran huruf di panel mengikuti lebarnya (`cqi`).
 */
export function KolomAgent({
  children,
  panel,
}: {
  children: ReactNode;
  panel?: ReactNode;
}) {
  return (
    <div data-lebar className="lg:flex lg:items-start">
      <div className="min-w-0 lg:flex-1">{children}</div>
      <section
        aria-label="Menunggu izinmu"
        className="@container hidden w-[360px] shrink-0 lg:block xl:w-[378px]"
      >
        {panel}
      </section>
    </div>
  );
}
