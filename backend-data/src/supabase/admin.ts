import "server-only";
import { createClient } from "@supabase/supabase-js";
import { envAdmin } from "./env";

/**
 * Client admin khusus server. MELEWATI Row Level Security, jadi pemanggil
 * wajib memeriksa hak akses sendiri. Pakai buatClientSesi() kalau bisa.
 */
export function buatClientAdmin() {
  const env = envAdmin();
  if (!env) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SECRET_KEY belum diisi.",
    );
  }

  return createClient(env.url, env.key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
