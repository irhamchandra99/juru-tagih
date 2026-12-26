import "server-only";
import type { Health } from "@juru-tagih/shared";
import { envAgentSiap } from "../agent/model";

export function GET() {
  const isi: Health = {
    package: "@juru-tagih/backend-agent",
    envTerisi: envAgentSiap(),
  };
  return Response.json(isi);
}
