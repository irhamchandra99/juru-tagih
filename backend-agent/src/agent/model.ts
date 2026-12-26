import "server-only";
import { google } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

function bacaEnv(nama: string): string | undefined {
  const nilai = process.env[nama]?.trim();
  return nilai ? nilai : undefined;
}

/**
 * Memeriksa apakah konfigurasi provider AI sudah lengkap.
 * - Jika AI_BASE_URL diisi: mode OpenAI-compatible (wajib AI_API_KEY & AI_MODEL).
 * - Jika kosong: mode default Gemini (wajib GOOGLE_GENERATIVE_AI_API_KEY & GEMINI_MODEL).
 */
export function envAgentSiap(): boolean {
  const baseUrl = bacaEnv("AI_BASE_URL");
  if (baseUrl) {
    return Boolean(bacaEnv("AI_API_KEY") && bacaEnv("AI_MODEL"));
  }
  return Boolean(
    bacaEnv("GOOGLE_GENERATIVE_AI_API_KEY") && bacaEnv("GEMINI_MODEL"),
  );
}

/**
 * Mengembalikan LanguageModel aktif dari env tanpa hardcode nama model atau key.
 * Default memakai Gemini (@ai-sdk/google); jika AI_BASE_URL diisi, memakai
 * endpoint OpenAI-compatible (@ai-sdk/openai-compatible).
 */
export function ambilModel(): LanguageModel {
  const baseUrl = bacaEnv("AI_BASE_URL");
  if (baseUrl) {
    const apiKey = bacaEnv("AI_API_KEY");
    const namaModel = bacaEnv("AI_MODEL");
    if (!apiKey || !namaModel) {
      throw new Error(
        "AI_BASE_URL diisi, tetapi AI_API_KEY atau AI_MODEL belum diisi.",
      );
    }
    const provider = createOpenAICompatible({
      name: "openai-compatible",
      baseURL: baseUrl,
      apiKey,
    });
    return provider.chatModel(namaModel);
  }

  const apiKey = bacaEnv("GOOGLE_GENERATIVE_AI_API_KEY");
  const namaModel = bacaEnv("GEMINI_MODEL");
  if (!apiKey || !namaModel) {
    throw new Error(
      "GOOGLE_GENERATIVE_AI_API_KEY atau GEMINI_MODEL belum diisi.",
    );
  }
  return google(namaModel);
}
