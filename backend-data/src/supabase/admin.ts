import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client admin khusus server. MELEWATI Row Level Security, jadi pemanggil
 * wajib memeriksa hak akses sendiri. Pakai buatClientSesi() kalau bisa.
 */
export function buatClientAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SECRET_KEY belum diisi.",
    );
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
