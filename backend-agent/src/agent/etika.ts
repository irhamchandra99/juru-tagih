import "server-only";

export type HasilEtika = { lolos: true } | { lolos: false; alasan: string };

const POLA_CODE_FENCE_JSON = /```(?:json)\b/i;

const POLA_KATA_KASAR =
  /\b(anjing|anjir|bangsat|bajingan|brengsek|goblo[gk]|tolol|bodoh|bego|idiot|kurang\s+ajar|tai|taik|kampret|keparat|bedebah|sialan|janc[ou]k|asu|kontol|memek|ngentot|pepek|bacot|mulut\s+kotor|sampah|biadab|penipu|maling|pencuri|rampok|perampok|tidak\s+tahu\s+malu|tak\s+tahu\s+malu|ga\s+tau\s+malu|gak\s+tau\s+malu|nggak\s+tau\s+malu|muka\s+tembok|kere|miskin)\b/i;

const POLA_ANCAMAN =
  /\b(ancam|mengancam|diancam|ancaman|hajar|menghajar|pukul|memukul|gebuk|bunuh|membunuh|mati\s+kau|mampus|hancurkan|bakar|rusak\s+rumah|datangi\s+rumah|samperin\s+rumah|geruduk|labrak|melabrak|sita|menyita|disita|rampas|merampas|debt\s*collector|penagih\s+utang|preman|lapor\s+polisi|laporkan\s+ke\s+polisi|penjara|dipenjara|pidana|perdata|gugat|menggugat|somasi|hukum\s+pidana|tindak\s+hukum|bawa\s+ke\s+polisi|seret\s+ke\s+pengadilan|permalukan|mempermalukan|bikin\s+malu|malu-maluin|viralkan|memviralkan|sebarkan|menyebarkan|sebarluaskan|bocorkan|membocorkan|bongkar\s+aib|aib|harus\s+bayar\s+hari\s+ini\s+juga|wajib\s+bayar\s+sekarang\s+juga|bayar\s+sekarang\s+atau|kalau\s+tidak\s+bayar\s+akan|jika\s+tidak\s+bayar\s+akan|awas\s+ya|awas\s+saja|jangan\s+salahkan\s+saya|jangan\s+salahkan\s+kami|tanggung\s+akibatnya|lihat\s+saja\s+nanti)\b/i;

const POLA_PIHAK_KETIGA =
  /\b(keluarga|istri|isteri|suami|anak(?:-anak)?|orang\s+tua|ortu|bapaknya|ibunya|mertua|saudara|kerabat|tetangga|pak\s+rt|bu\s+rt|ketua\s+rt|rt|rw|kelurahan|lurah|kades|kepala\s+desa|warga|masyarakat|kampung|sekampung|medsos|media\s+sosial|sosmed|facebook|fb|instagram|ig|tiktok|twitter|youtube|status\s+wa|story\s+wa|grup\s+wa|group\s+wa|grup\s+whatsapp|group\s+whatsapp|grup\s+warga|papan\s+pengumuman|teman\s+kantor|rekan\s+kerja|atasan|bosnya)\b/i;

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

  if (POLA_PIHAK_KETIGA.test(bersih)) {
    return {
      lolos: false,
      alasan:
        "Pesan ditolak karena menyebut atau melibatkan pihak ketiga/media sosial. Informasi utang hanya boleh ditujukan langsung kepada pelanggan yang bersangkutan.",
    };
  }

  return { lolos: true };
}
