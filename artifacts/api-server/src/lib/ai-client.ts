import OpenAI from "openai";

if (!process.env.OPENROUTER_API_KEY) {
  throw new Error("OPENROUTER_API_KEY must be set.");
}

export const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": "https://sinjapanai.com",
    "X-Title": "SIN JAPAN AI",
  },
});

export const venice = new OpenAI({
  baseURL: "https://api.venice.ai/api/v1",
  apiKey: process.env.VENICE_API_KEY || "missing",
});

// Default model used as fallback
export const DEFAULT_MODEL = "anthropic/claude-3.7-sonnet";

// venice: prefix → Venice.ai, それ以外 → OpenRouter
export function getTextClient(modelKey: string): { client: OpenAI; key: string } {
  if (modelKey.startsWith("venice:")) {
    return { client: venice, key: modelKey.slice(7) };
  }
  return { client: openrouter, key: modelKey };
}
