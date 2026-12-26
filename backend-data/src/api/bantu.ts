import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { envSesi } from "../supabase/env";
import { buatClientSesi } from "../supabase/sesi";
import { balasError, catatError } from "./respons";

/** Menjalankan handler hanya kalau pengguna sudah login. */
export async function denganSesi(
  label: string,
  pesanGagal: string,
  jalankan: (supabase: SupabaseClient) => Promise<Response>,
) {
  if (!envSesi()) {
    return balasError(503, "layanan_belum_siap", "Database belum disiapkan.");
  }

  try {
    const supabase = await buatClientSesi();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims) {
      return balasError(401, "belum_masuk", "Silakan masuk dulu.");
    }
    return await jalankan(supabase);
  } catch (error) {
    catatError(label, error);
    return balasError(500, "gagal_server", pesanGagal);
  }
}

/** Bagian skema Zod yang dipakai di sini. Skemanya sendiri ada di shared. */
type Skema<T> = {
  safeParse(
    isi: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: { message: string }[] } };
};

type HasilInput<T> =
  | { data: T; respons?: undefined }
  | { data?: undefined; respons: Response };

/** Membaca dan memeriksa body JSON. `respons` berisi balasan 400 kalau salah. */
export async function bacaInput<T>(
  request: Request,
  skema: Skema<T>,
): Promise<HasilInput<T>> {
  const isi: unknown = await request.json().catch(() => undefined);
  const hasil = skema.safeParse(isi);
  if (hasil.success) return { data: hasil.data };
  const pesan = hasil.error.issues[0]?.message ?? "Data tidak valid.";
  return { respons: balasError(400, "input_tidak_valid", pesan) };
}
