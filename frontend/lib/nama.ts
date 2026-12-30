const SAPAAN: Record<string, "perempuan" | "laki-laki"> = {
  bu: "perempuan",
  ibu: "perempuan",
  mbak: "perempuan",
  mak: "perempuan",
  pak: "laki-laki",
  bapak: "laki-laki",
  mas: "laki-laki",
  bang: "laki-laki",
};

/** Memisahkan sapaan di kata pertama. "Pak Joko" menjadi "Pak", "Joko", dan kelompok laki-laki. */
export function pisahSapaan(nama: string) {
  const [pertama = "", ...lainnya] = nama.trim().split(/\s+/);
  const kunci = pertama.toLowerCase().replace(/\.$/, "");
  const kelompok = Object.hasOwn(SAPAAN, kunci) ? SAPAAN[kunci] : null;
  const terpisah = kelompok !== null && lainnya.length > 0;
  return {
    kelompok,
    sapaan: terpisah ? pertama : "",
    panggilan: terpisah ? lainnya.join(" ") : nama.trim(),
  };
}

/** Untuk membandingkan nama: huruf besar dan spasi berlebih tidak berpengaruh. */
export function rapikanNama(nama: string) {
  return nama.trim().replace(/\s+/g, " ").toLowerCase();
}
