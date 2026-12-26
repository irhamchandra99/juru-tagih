import "server-only";
import { tool } from "ai";
import { z } from "zod";

export const skemaInputUbahStatusPelanggan = z.object({
  pelanggan_id: z.uuid(),
  tindakan: z.enum(["stop_kasbon", "turunkan_batas"]),
  batas_baru: z.coerce.number().optional(),
  alasan: z.string().optional(),
});

export type InputUbahStatusPelanggan = z.infer<
  typeof skemaInputUbahStatusPelanggan
>;

export const DESKRIPSI_UBAH_STATUS_PELANGGAN =
  "Menghentikan kasbon baru atau menurunkan batas kasbon pelanggan. Tindakan ini SELALU membutuhkan persetujuan pemilik warung dan akan ditolak jika dipanggil langsung oleh agent.";

export type HasilUbahStatusPelanggan = {
  diubah: false;
  butuh_persetujuan: true;
  pelanggan_id: string;
  tindakan_diminta: InputUbahStatusPelanggan["tindakan"];
  alasan: string;
};

/**
 * Selalu menolak eksekusi langsung tanpa menyentuh database, dan mengarahkan
 * agent untuk membuat draf `tindakan_berisiko` lewat `simpanDraf`.
 */
export function eksekusiUbahStatusPelanggan(
  input: InputUbahStatusPelanggan,
): HasilUbahStatusPelanggan {
  return {
    diubah: false,
    butuh_persetujuan: true,
    pelanggan_id: input.pelanggan_id,
    tindakan_diminta: input.tindakan,
    alasan:
      "Mengubah status atau batas kasbon pelanggan adalah tindakan berisiko yang selalu memerlukan persetujuan pemilik warung dan tidak dapat dijalankan langsung oleh agent. Panggil tool simpanDraf dengan jenis 'tindakan_berisiko' agar pemilik dapat memutuskan di Kotak Persetujuan.",
  };
}

/** Tool AI SDK: gerbang penolakan perubahan status/batas pelanggan tanpa persetujuan. */
export function buatToolUbahStatusPelanggan() {
  return tool({
    description: DESKRIPSI_UBAH_STATUS_PELANGGAN,
    inputSchema: skemaInputUbahStatusPelanggan,
    execute: (input) => eksekusiUbahStatusPelanggan(input),
  });
}
