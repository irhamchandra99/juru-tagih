import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Id warung milik pengguna yang login, atau null. Butuh client sesi. */
export async function ambilWarungId(
  supabase: SupabaseClient,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("warung")
    .select("id")
    .maybeSingle<{ id: string }>();
  if (error) throw error;
  return data?.id ?? null;
}
