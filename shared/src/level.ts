import { z } from "zod";

/** Level pelanggan dari jumlah kasbon telat. Dihitung di database. */
export const skemaLevel = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export type Level = z.infer<typeof skemaLevel>;
