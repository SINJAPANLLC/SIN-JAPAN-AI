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

// Default model used as fallback
export const DEFAULT_MODEL = "anthropic/claude-3.7-sonnet";
