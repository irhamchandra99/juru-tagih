import "server-only";
import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/** Model Gemini. Namanya diambil dari env GEMINI_MODEL, tidak ditulis di kode. */
export function ambilModel(): LanguageModel {
  const nama = process.env.GEMINI_MODEL;
  if (!nama) {
    throw new Error("GEMINI_MODEL belum diisi.");
  }
  return google(nama);
}
