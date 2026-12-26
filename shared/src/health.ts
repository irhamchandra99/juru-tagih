import { z } from "zod";

export const skemaHealth = z.strictObject({
  package: z.string(),
  envTerisi: z.boolean(),
});

export type Health = z.infer<typeof skemaHealth>;
