import "server-only";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { envSesi } from "./env";

/**
 * Menyegarkan sesi Supabase dan meneruskan cookie barunya. Tidak pernah
 * mengalihkan ke halaman login, supaya halaman tagihan tetap publik.
 * Pemeriksaan login dilakukan di tiap handler atau halaman.
 */
export async function segarkanSesi(request: NextRequest) {
  let respons = NextResponse.next({ request });

  const env = envSesi();
  if (!env) return respons;

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        respons = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          respons.cookies.set(name, value, options);
        }
        for (const [nama, nilai] of Object.entries(headers)) {
          respons.headers.set(nama, nilai);
        }
      },
    },
  });

  // Jangan menaruh kode lain di antara createServerClient dan getClaims.
  try {
    await supabase.auth.getClaims();
  } catch (error) {
    // Gangguan Supabase tidak boleh mematikan halaman publik.
    console.error("Gagal menyegarkan sesi:", error);
  }

  return respons;
}
