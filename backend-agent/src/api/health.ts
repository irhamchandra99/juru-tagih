import "server-only";
import type { Health } from "@juru-tagih/shared";

export function GET() {
  const isi: Health = {
    package: "@juru-tagih/backend-agent",
    envTerisi: Boolean(
      process.env.GOOGLE_GENERATIVE_AI_API_KEY && process.env.GEMINI_MODEL,
    ),
  };
  return Response.json(isi);
}
