// Satu-satunya sumber skenario demo. Dipakai npm run seed:demo dan
// POST /api/demo/reset. Ditulis sebagai JavaScript supaya bisa dijalankan
// langsung oleh Node maupun Next.js. Tipenya ada di isi-demo.d.mts.

const NAMA_WARUNG = "Warung Demo Juru Tagih";

// ---------------------------------------------------------------------------
// Skenario. Angka hari relatif dari hari ini, negatif berarti sudah lewat.
// `selesai` adalah hari lunas atau diikhlaskan. `cicilan` berisi [hari, nominal].
//
// Kasbon yang belum jatuh tempo diberi janji 45 hari lagi, supaya level tidak
// berubah sendiri kalau seed tidak diulang sampai penjurian.
// Semua nama dan nomor fiktif. Nomor 6280000000xxx bukan nomor asli.
// ---------------------------------------------------------------------------

export const SKENARIO = [
  {
    nama: "Bu Sari",
    nomor_wa: "6280000000001",
    batas_kasbon: 300_000,
    harapan: { jumlah_telat: 1, level: 1 },
    kasbon: [
      { barang: "Beras 5 kg", nominal: 75_000, dibuat: -60, janji: -46, selesai: -48 },
      { barang: "Minyak goreng 2 liter", nominal: 38_000, dibuat: -35, janji: -21, selesai: -22 },
      { barang: "Telur 1 kg dan gula 1 kg", nominal: 48_000, dibuat: -12, janji: -3 },
    ],
  },
  {
    nama: "Pak Budi",
    nomor_wa: "6280000000002",
    batas_kasbon: 500_000,
    harapan: { jumlah_telat: 3, level: 2 },
    kasbon: [
      { barang: "Rokok dan kopi", nominal: 90_000, dibuat: -90, janji: -76, selesai: -70 },
      { barang: "Gas 3 kg dan mi instan 1 dus", nominal: 140_000, dibuat: -55, janji: -41, selesai: -33 },
      {
        barang: "Beras 10 kg dan minyak goreng",
        nominal: 200_000,
        dibuat: -28,
        janji: -14,
        cicilan: [[-10, 50_000], [-4, 30_000]],
      },
    ],
  },
  {
    nama: "Pak Joko",
    nomor_wa: "6280000000003",
    batas_kasbon: 750_000,
    harapan: { jumlah_telat: 5, level: 3 },
    kasbon: [
      { barang: "Pulsa dan rokok", nominal: 110_000, dibuat: -150, janji: -136, selesai: -110 },
      { barang: "Sabun dan sampo", nominal: 45_000, dibuat: -120, janji: -106, selesai: -80, diikhlaskan: true },
      { barang: "Beras 10 kg", nominal: 150_000, dibuat: -75, janji: -61 },
      { barang: "Gas 3 kg dan telur 2 kg", nominal: 80_000, dibuat: -50, janji: -36 },
      { barang: "Rokok 1 slop", nominal: 270_000, dibuat: -30, janji: -16 },
    ],
  },
  {
    nama: "Bu Rina",
    nomor_wa: "6280000000004",
    batas_kasbon: 300_000,
    harapan: { jumlah_telat: 0, level: 0 },
    kasbon: [
      { barang: "Susu dan roti", nominal: 52_000, dibuat: -40, janji: -26, selesai: -30 },
      { barang: "Beras 5 kg", nominal: 75_000, dibuat: -20, janji: -6, selesai: -6 },
    ],
  },
  {
    nama: "Pak Dedi",
    nomor_wa: "6280000000005",
    batas_kasbon: 400_000,
    harapan: { jumlah_telat: 0, level: 0 },
    kasbon: [
      { barang: "Kopi dan gula", nominal: 40_000, dibuat: -45, janji: -31, selesai: -35 },
      { barang: "Beras 10 kg", nominal: 150_000, dibuat: -5, janji: 45 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Tanggal relatif dari hari ini di zona Asia/Jakarta
// ---------------------------------------------------------------------------

function buatTanggal(sekarang) {
  const hariIni = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(sekarang);

  return (selisihHari) => {
    const t = new Date(`${hariIni}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() + selisihHari);
    return t.toISOString().slice(0, 10);
  };
}

/** Mengubah skenario menjadi isi untuk fungsi SQL ganti_isi_warung_demo. */
function susunIsi(sekarang) {
  const tanggal = buatTanggal(sekarang);
  const waktu = (selisihHari) => `${tanggal(selisihHari)}T10:00:00+07:00`;

  return {
    pelanggan: SKENARIO.map((p) => ({
      nama: p.nama,
      nomor_wa: p.nomor_wa,
      batas_kasbon: p.batas_kasbon,
      kasbon: p.kasbon.map((k) => {
        const lunas = k.selesai !== undefined && !k.diikhlaskan;
        const bayar = lunas ? [[k.selesai, k.nominal]] : (k.cicilan ?? []);
        const terbayar = bayar.reduce((jumlah, [, nominal]) => jumlah + nominal, 0);
        return {
          barang: k.barang,
          nominal: k.nominal,
          sisa: k.nominal - terbayar,
          janji_bayar: tanggal(k.janji),
          status: lunas ? "lunas" : k.diikhlaskan ? "diikhlaskan" : "belum_lunas",
          selesai_pada: k.selesai === undefined ? null : waktu(k.selesai),
          dibuat_pada: waktu(k.dibuat),
          pembayaran: bayar.map(([hari, nominal]) => ({
            nominal,
            dibayar_pada: waktu(hari),
          })),
        };
      }),
    })),
  };
}

export async function isiWarungDemo(admin, userId) {
  const { data, error } = await admin.rpc("ganti_isi_warung_demo", {
    p_user_id: userId,
    p_nama_warung: NAMA_WARUNG,
    p_isi: susunIsi(new Date()),
  });
  if (error) throw error;
  return data;
}
