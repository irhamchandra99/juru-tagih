import type { NextRequest } from "next/server";
import { segarkanSesi } from "@juru-tagih/backend-data/supabase/proxy";

export function proxy(request: NextRequest) {
  return segarkanSesi(request);
}

export const config = {
  matcher: [
    // Semua path kecuali file statis dan gambar.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
