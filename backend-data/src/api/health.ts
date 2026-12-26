import "server-only";
import type { Health } from "@juru-tagih/shared";

export function GET() {
  const isi: Health = {
    package: "@juru-tagih/backend-data",
    envTerisi: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
        process.env.SUPABASE_SECRET_KEY,
    ),
  };
  return Response.json(isi);
}
