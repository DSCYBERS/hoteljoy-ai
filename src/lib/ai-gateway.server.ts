// Server-only AI access (Google Gemini via OpenAI-compatible endpoint). The key
// never reaches the browser: every caller runs inside a createServerFn handler or API route.
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const DEFAULT_MODEL = "gemini-3.8-flash";
const GEMINI_OPENAI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

function normalizeGeminiModel(model?: string): string {
  const raw = (model || DEFAULT_MODEL).trim();
  const stripped = raw.startsWith("google/") ? raw.slice("google/".length) : raw;
  return stripped === "gemini-2.5-flash" ? DEFAULT_MODEL : stripped;
}

export const AI_MODEL = normalizeGeminiModel(process.env["AI_MODEL"]);

export function aiApiKey(): string | undefined {
  return (
    process.env["GEMINI_API_KEY"]?.trim() ||
    process.env["GOOGLE_GENERATIVE_AI_API_KEY"]?.trim() ||
    process.env["AI_API_KEY"]?.trim() ||
    undefined
  );
}

function geminiHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
  };
}

export function createAiProvider(apiKey: string) {
  return createOpenAICompatible({
    name: "gemini",
    baseURL: GEMINI_OPENAI_BASE_URL,
    headers: geminiHeaders(apiKey),
  });
}

/**
 * One-shot chat completion returning plain text. Throws on auth/quota/rate
 * failures so callers can surface a readable message to staff.
 */
export async function aiComplete(opts: {
  apiKey: string;
  system: string;
  user: string;
  model?: string;
}): Promise<string> {
  const res = await fetch(`${GEMINI_OPENAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...geminiHeaders(opts.apiKey) },
    body: JSON.stringify({
      model: normalizeGeminiModel(opts.model ?? AI_MODEL),
      temperature: 0.4,
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
    }),
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("Gemini API key rejected. Check GEMINI_API_KEY.");
  }
  if (res.status === 402) throw new Error("Gemini quota exhausted. Check billing or add a valid key.");
  if (res.status === 429) throw new Error("Gemini rate limit reached. Try again shortly.");
  if (!res.ok) throw new Error(`Gemini request failed (${res.status}).`);
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((part) => part?.text ?? "").join("");
  return "";
}
