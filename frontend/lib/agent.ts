import { skemaEventAgent, type EventAgent } from "@juru-tagih/shared";

import { galatDariIsi, galatSambungan } from "@/lib/api";

/** Satu blok SSE menjadi event. Null kalau rusak, terpotong, atau tidak dikenal. */
function bacaBlok(blok: string): EventAgent | null {
  let event = "";
  const data: string[] = [];
  for (const baris of blok.split(/\r?\n/)) {
    if (baris.startsWith("event:")) event = baris.slice(6).trim();
    if (baris.startsWith("data:")) data.push(baris.slice(5).trimStart());
  }
  if (!event || data.length === 0) return null;
  try {
    const hasil = skemaEventAgent.safeParse({
      event,
      data: JSON.parse(data.join("\n")),
    });
    return hasil.success ? hasil.data : null;
  } catch {
    return null;
  }
}

/**
 * Menjalankan agent dan meneruskan setiap event begitu lengkap.
 *
 * Mengembalikan true kalau stream berakhir dengan `selesai` atau `error`.
 * False berarti sambungannya putus di tengah atau dibatalkan lewat `signal`,
 * jadi keadaan akhirnya harus ditanyakan ke GET /api/agent/:id. Penolakan
 * sebelum stream dimulai dilempar sebagai GalatApi.
 */
export async function jalankanAgent(
  instruksi: string,
  onEvent: (event: EventAgent) => void,
  signal?: AbortSignal,
): Promise<boolean> {
  let respons: Response;
  try {
    respons = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instruksi }),
      signal,
    });
  } catch {
    if (signal?.aborted) return false;
    throw galatSambungan();
  }
  if (!respons.ok) throw galatDariIsi(await respons.json().catch(() => null));
  if (!respons.body) throw galatSambungan();

  const pembaca = respons.body.getReader();
  const penerjemah = new TextDecoder();
  let sisa = "";
  let tuntas = false;

  function teruskan(blok: string) {
    const event = bacaBlok(blok);
    if (!event) return;
    if (event.event === "selesai" || event.event === "error") tuntas = true;
    onEvent(event);
  }

  while (true) {
    let potongan: ReadableStreamReadResult<Uint8Array>;
    try {
      potongan = await pembaca.read();
    } catch {
      // Putus atau dibatalkan. Event yang sudah lengkap tetap dipakai.
      return tuntas;
    }
    // stream: true menahan huruf yang bytenya terbelah di dua potongan.
    sisa += penerjemah.decode(potongan.value, { stream: !potongan.done });
    const blok = sisa.split(/\r?\n\r?\n/);
    sisa = blok.pop() ?? "";
    blok.forEach(teruskan);
    if (potongan.done) {
      teruskan(sisa);
      return tuntas;
    }
  }
}
