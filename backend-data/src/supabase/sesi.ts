import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { envSesi } from "./env";

/**
 * Client untuk sesi pengguna yang sedang login. Tunduk pada Row Level Security.
 * Buat client baru di setiap request, jangan disimpan di variabel global.
 */
export async function buatClientSesi() {
  const env = envSesi();
  if (!env) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diisi.",
    );
  }

  const cookieStore = await cookies();

  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component tidak bisa menulis cookie. Penyegaran sesi
          // dikerjakan frontend/proxy.ts.
        }
      },
    },
  });
}
