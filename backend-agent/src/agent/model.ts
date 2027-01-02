import "server-only";
import { google } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

export type KandidatModel = {
  provider: "gemini" | "openai-compatible";
  nama: string;
  model: LanguageModel;
};

function bacaEnv(nama: string): string | undefined {
  const nilai = process.env[nama]?.trim();
  return nilai ? nilai : undefined;
}

function bacaDaftarEnv(nama: string): string[] {
  const mentah = bacaEnv(nama);
  if (!mentah) return [];
  const unik = new Set<string>();
  for (const bagian of mentah.split(",")) {
    const bersih = bagian.trim();
    if (bersih) unik.add(bersih);
  }
  return [...unik];
}

function bangunKandidatGemini(): KandidatModel[] {
  const apiKey = bacaEnv("GOOGLE_GENERATIVE_AI_API_KEY");
  const utama = bacaEnv("GEMINI_MODEL");
  if (!apiKey || !utama) return [];

  const namaDaftar = [
    utama,
    ...bacaDaftarEnv("GEMINI_FALLBACK_MODEL").filter((n) => n !== utama),
  ];

  return namaDaftar.map((nama) => ({
    provider: "gemini",
    nama,
    model: google(nama),
  }));
}

function bangunKandidatOpenAiCompatible(): KandidatModel[] {
  const baseUrl = bacaEnv("AI_BASE_URL");
  const apiKey = bacaEnv("AI_API_KEY");
  const utama = bacaEnv("AI_MODEL");
  if (!baseUrl || !apiKey || !utama) return [];

  const provider = createOpenAICompatible({
    name: "openai-compatible",
    baseURL: baseUrl,
    apiKey,
  });

  const namaDaftar = [
    utama,
    ...bacaDaftarEnv("AI_FALLBACK_MODEL").filter((n) => n !== utama),
  ];

  return namaDaftar.map((nama) => ({
    provider: "openai-compatible",
    nama,
    model: provider.chatModel(nama),
  }));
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
 * Mengembalikan daftar kandidat model berurutan (utama lalu cadangan) dari env
 * tanpa hardcode nama model atau key.
 * - Default (AI_BASE_URL kosong): `GEMINI_MODEL`, diikuti `GEMINI_FALLBACK_MODEL`
 *   (dipisah koma) bila diisi.
 * - Jika `AI_BASE_URL` diisi: `AI_MODEL` (diikuti `AI_FALLBACK_MODEL` bila diisi),
 *   dan kandidat Gemini ikut ditambahkan sebagai cadangan jika env Gemini juga lengkap.
 */
export function ambilDaftarModel(): KandidatModel[] {
  const baseUrl = bacaEnv("AI_BASE_URL");
  if (baseUrl) {
    const utama = bangunKandidatOpenAiCompatible();
    if (utama.length === 0) {
      throw new Error(
        "AI_BASE_URL diisi, tetapi AI_API_KEY atau AI_MODEL belum diisi.",
      );
    }
    return [...utama, ...bangunKandidatGemini()];
  }

  const gemini = bangunKandidatGemini();
  if (gemini.length === 0) {
    throw new Error(
      "GOOGLE_GENERATIVE_AI_API_KEY atau GEMINI_MODEL belum diisi.",
    );
  }
  return gemini;
}

/**
 * Mengembalikan LanguageModel utama aktif dari env tanpa hardcode nama model
 * atau key. Untuk dukungan fallback otomatis anti-429/503, gunakan `ambilDaftarModel()`.
 */
export function ambilModel(): LanguageModel {
  return ambilDaftarModel()[0].model;
}
