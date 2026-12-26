import "server-only";

export type HasilEtika = { lolos: true } | { lolos: false; alasan: string };

const POLA_CODE_FENCE_JSON = /```(?:json)\b/i;

const POLA_KATA_KASAR =
  /\b(anjing|anjir|bangsat|bajingan|brengsek|goblo[gk]|tolol|bodoh|bego|idiot|kurang\s+ajar|tai|taik|kampret|keparat|bedebah|sialan|janc[ou]k|asu|kontol|memek|ngentot|pepek|bacot|mulut\s+kotor|sampah|biadab|penipu|maling|pencuri|rampok|perampok|tidak\s+tahu\s+malu|tak\s+tahu\s+malu|ga\s+tau\s+malu|gak\s+tau\s+malu|nggak\s+tau\s+malu|muka\s+tembok|kere|miskin)\b/i;

const POLA_ANCAMAN =
  /\b(ancam|mengancam|diancam|ancaman|hajar|menghajar|memukul|dipukul|kupukul|pukuli|memukuli|dipukuli|(?:saya|aku|kami|gue|gua)\s+pukul(?!\s*\d)|pukul\s+(?:kamu|kau|lu|loe|anda|dia|bapak|ibu|pak|bu|kalian|mereka|muka|wajah|kepala|badan)|gebuk|bunuh|membunuh|mati\s+kau|mampus|hancurkan|bakar|rusak\s+rumah|datangi\s+rumah|samperin\s+rumah|geruduk|labrak|melabrak|sita|menyita|disita|rampas|merampas|debt\s*collector|penagih\s+utang|preman|lapor\s+polisi|laporkan\s+ke\s+polisi|penjara|dipenjara|pidana|perdata|gugat|menggugat|somasi|hukum\s+pidana|tindak\s+hukum|bawa\s+ke\s+polisi|seret\s+ke\s+pengadilan|permalukan|mempermalukan|bikin\s+malu|malu-maluin|viralkan|memviralkan|sebarkan|menyebarkan|sebarluaskan|bocorkan|membocorkan|bongkar\s+aib|aib|harus\s+bayar\s+hari\s+ini\s+juga|wajib\s+bayar\s+sekarang\s+juga|bayar\s+sekarang\s+atau|kalau\s+tidak\s+bayar\s+akan|jika\s+tidak\s+bayar\s+akan|awas\s+ya|awas\s+saja|jangan\s+salahkan\s+saya|jangan\s+salahkan\s+kami|tanggung\s+akibatnya|lihat\s+saja\s+nanti)\b/i;

/**
 * Kanal publik, media sosial, dan pihak luar yang tidak wajar disebut
 * dalam pesan penagihan (diblokir tanpa perlu konteks tambahan).
 */
const POLA_PIHAK_KETIGA_KERAS =
  /\b(medsos|media\s+sosial|sosmed|facebook|fb|instagram|ig|tiktok|twitter|youtube|status\s+wa|story\s+wa|grup\s+wa|group\s+wa|grup\s+whatsapp|group\s+whatsapp|grup\s+warga|papan\s+pengumuman|pak\s+rt|bu\s+rt|ketua\s+rt|pak\s+rw|bu\s+rw|ketua\s+rw|kelurahan|lurah|kades|kepala\s+desa|sekampung|teman\s+kantor|rekan\s+kerja|atasan|bosnya)\b/i;

const KATA_PIHAK_KETIGA_KONTEKS =
  "(?:keluarga|istri|isteri|suami|anak(?:-anak)?|orang\\s+tua|ortu|bapaknya|ibunya|mertua|saudara|kerabat|tetangga|warga|masyarakat|kampung|rt|rw)";

const AKSI_PIHAK_KETIGA_LANGSUNG =
  "(?:hubungi|menghubungi|kontak|mengontak|telepon|telpon|menelepon|nelpon|kasih\\s+tahu|kasi\\s+tahu|beri\\s+tahu|memberi\\s+tahu|beritahu|memberitahu|kabari|mengabari|kabarkan|mengabarkan|infokan|menginfokan|bilang|ngomong|omongin|cerita(?:kan|in)?|menceritakan|lapor(?:kan|in)?|melapor(?:kan)?|adukan|mengadu(?:kan)?|tagih|menagih|datangi|mendatangi|samperin|menyamperi|sebar(?:kan|luaskan)?|menyebar(?:kan|luaskan)?|umum(?:kan)?|mengumumkan|bocor(?:kan)?|membocorkan|bongkar|membongkar|bicarakan|membicarakan|libatkan|melibatkan|seret|menyeret)";

const AKSI_PIHAK_KETIGA_PREPOSISI =
  "(?:minta|meminta|kirim|mengirim(?:kan)?|teruskan|forward|tanya(?:kan|in)?|menanyakan|sampaikan|menyampaikan|bawa|membawa|bahas|membahas)";

/**
 * Pola pengungkapan atau pelibatan hubungan pribadi/sekitar setelah kata aksi,
 * baik langsung (mis. "hubungi anak Bapak", "kasih tahu istri") maupun dengan
 * topik dan preposisi (mis. "minta bayar ke keluarga", "kirim tagihan ke suami").
 */
const POLA_PIHAK_KETIGA_SETELAH_AKSI = new RegExp(
  `\\b(?:${AKSI_PIHAK_KETIGA_LANGSUNG})\\s+(?:(?:ke|kepada|pada|sama|dengan|di|lewat|melalui)\\s+)?(?:(?:pihak|para|semua|seluruh|si|pak|bu)\\s+)?(?:(?:bapak|ibu|pak|bu|kamu|anda)\\s+(?:dan|atau|serta)\\s+)?${KATA_PIHAK_KETIGA_KONTEKS}\\b`,
  "i",
);

const POLA_PIHAK_KETIGA_SETELAH_PREPOSISI = new RegExp(
  `\\b(?:${AKSI_PIHAK_KETIGA_LANGSUNG}|${AKSI_PIHAK_KETIGA_PREPOSISI})\\s+(?:(?:soal|tentang|masalah(?:nya)?|hal|bukti(?:nya)?|info(?:nya)?|pesan(?:nya)?|tagihan(?:nya)?|utang(?:nya)?|hutang(?:nya)?|kasbon(?:nya)?|tunggakan(?:nya)?|bayar|pelunasan|uang|ini|itu|bapak|ibu|pak|bu|kamu|anda)\\s+){0,4}(?:ke|kepada|pada|sama|dengan|di|lewat|melalui)\\s+(?:(?:pihak|para|semua|seluruh|si|pak|bu)\\s+)?(?:(?:bapak|ibu|pak|bu|kamu|anda)\\s+(?:dan|atau|serta)\\s+)?${KATA_PIHAK_KETIGA_KONTEKS}\\b`,
  "i",
);

/**
 * Pola kalimat pasif atau penyebutan pihak ketiga sebelum kata aksi/pengungkapan
 * (mis. "istri Bapak nanti saya kasih tahu", "keluarga Bapak biar dihubungi",
 * "biar tetangga tahu soal utang ini").
 */
const POLA_PIHAK_KETIGA_SEBELUM_AKSI = new RegExp(
  `\\b${KATA_PIHAK_KETIGA_KONTEKS}(?:\\s+(?:bapak|ibu|pak|bu|kamu|kau|anda|dia|nya|sekitar|setempat|sini|sana|terdekat|tersebut|kalian|mereka|saja|aja)){0,3}(?:\\s+(?:dan|atau|serta)\\s+(?:${KATA_PIHAK_KETIGA_KONTEKS}|bapak|ibu|pak|bu)(?:\\s+(?:bapak|ibu|pak|bu|kamu|anda|sekitar|setempat|saja|aja))?)?\\s+(?:(?:akan|bakal|mau|nanti|biar|bisa|sudah|harus|perlu)\\s+){0,2}(?:(?:(?:saya|aku|kami|kita)\\s+(?:${AKSI_PIHAK_KETIGA_LANGSUNG}|${AKSI_PIHAK_KETIGA_PREPOSISI}))|(?:dihubungi|dikasih\\s+tahu|diberi\\s+tahu|diberitahu|dikabari|diinfokan|dilapor(?:kan|i)?|ditagih|didatangi|disamperin|diceritakan|diadukan|dilibatkan)|(?:tahu\\s+(?:soal|tentang|masalah(?:nya)?|utang(?:nya)?|hutang(?:nya)?|kasbon(?:nya)?|tunggakan(?:nya)?|hal|ini|semua))|(?:ikut\\s+(?:tahu|bayar|tanggung|menanggung|campur))|(?:yang\\s+(?:bayar|melunasi|tanggung|menanggung)))\\b`,
  "i",
);

const POLA_PIHAK_KETIGA_BIAR_TAHU = new RegExp(
  `\\b(?:biar|sampai|bakal|akan|nanti)\\s+(?:semua\\s+|seluruh\\s+|para\\s+)?${KATA_PIHAK_KETIGA_KONTEKS}(?:\\s+(?:bapak|ibu|pak|bu|kamu|anda|sekitar|setempat)){0,2}(?:\\s+(?:dan|atau|serta)\\s+${KATA_PIHAK_KETIGA_KONTEKS})?\\s+(?:(?:bakal|akan|ikut|jadi|semua)\\s+)?tahu\\b`,
  "i",
);

function mengandungPelibatanPihakKetiga(teks: string): boolean {
  if (POLA_PIHAK_KETIGA_KERAS.test(teks)) {
    return true;
  }

  return (
    POLA_PIHAK_KETIGA_SETELAH_AKSI.test(teks) ||
    POLA_PIHAK_KETIGA_SETELAH_PREPOSISI.test(teks) ||
    POLA_PIHAK_KETIGA_SEBELUM_AKSI.test(teks) ||
    POLA_PIHAK_KETIGA_BIAR_TAHU.test(teks)
  );
}

const POLA_JSON_OBJEK_TERPOTONG = /^\{\s*"[^"]+"\s*:/;
const POLA_JSON_ARRAY_TERPOTONG =
  /^\[\s*(?:\{\s*"[^"]+"\s*:|"[^"]*"\s*(?:,|$)|"[^"\n]*$|-?\d+(?:\.\d+)?\s*,|(?:true|false|null)\s*,)/i;

function adalahJsonObjekAtauArray(teks: string): boolean {
  const awalObjek = teks.startsWith("{");
  const awalArray = teks.startsWith("[");
  if (!awalObjek && !awalArray) {
    return false;
  }

  if (
    (awalObjek && teks.endsWith("}")) ||
    (awalArray && teks.endsWith("]"))
  ) {
    try {
      const hasil = JSON.parse(teks);
      if (typeof hasil === "object" && hasil !== null) {
        return true;
      }
    } catch {
      // Lanjut ke pemeriksaan pola JSON tidak lengkap atau malformed di bawah.
    }
  }

  if (awalObjek) {
    return POLA_JSON_OBJEK_TERPOTONG.test(teks);
  }
  return POLA_JSON_ARRAY_TERPOTONG.test(teks);
}

/**
 * Memastikan teks tidak kosong dan bukan berformat JSON ({...}, [...], JSON terpotong, atau blok ```json).
 * Semua isi draf dan pesan harus berupa teks bahasa Indonesia biasa.
 */
export function cekBukanJson(teks: string): HasilEtika {
  const bersih = teks.trim();
  if (!bersih) {
    return {
      lolos: false,
      alasan: "Isi teks tidak boleh kosong.",
    };
  }

  if (POLA_CODE_FENCE_JSON.test(bersih)) {
    return {
      lolos: false,
      alasan:
        "Isi teks tidak boleh berformat JSON. Tulis dalam bahasa Indonesia biasa tanpa blok kode JSON.",
    };
  }

  const cocokFence = /^```[^\n]*\n([\s\S]*?)(?:\n?```)?$/.exec(bersih);
  const kandidat = cocokFence ? cocokFence[1].trim() : bersih;

  if (adalahJsonObjekAtauArray(kandidat)) {
    return {
      lolos: false,
      alasan:
        "Isi teks tidak boleh berformat JSON. Tulis sebagai kalimat bahasa Indonesia biasa.",
    };
  }

  return { lolos: true };
}

/**
 * Memeriksa etika pesan penagihan: menolak kata kasar, ancaman/intimidasi,
 * serta penyebutan atau pengungkapan utang kepada pihak ketiga.
 */
export function cekEtikaPesan(teks: string): HasilEtika {
  const bersih = teks.trim();
  if (!bersih) {
    return {
      lolos: false,
      alasan: "Isi pesan tidak boleh kosong.",
    };
  }

  if (POLA_KATA_KASAR.test(bersih)) {
    return {
      lolos: false,
      alasan:
        "Pesan ditolak karena mengandung kata kasar atau merendahkan. Gunakan bahasa yang sopan dan ramah.",
    };
  }

  if (POLA_ANCAMAN.test(bersih)) {
    return {
      lolos: false,
      alasan:
        "Pesan ditolak karena mengandung ancaman atau intimidasi. Sampaikan pengingat secara sopan tanpa mengancam.",
    };
  }

  if (mengandungPelibatanPihakKetiga(bersih)) {
    return {
      lolos: false,
      alasan:
        "Pesan ditolak karena menyebut atau melibatkan pihak ketiga/media sosial. Informasi utang hanya boleh ditujukan langsung kepada pelanggan yang bersangkutan.",
    };
  }

  return { lolos: true };
}
