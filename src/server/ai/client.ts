import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;
export function claude(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 60_000, maxRetries: 1 });
  return client;
}

export const MODEL_PLAN = () => process.env.AI_MODEL_PLAN || "claude-sonnet-5-5";
export const MODEL_FAST = () => process.env.AI_MODEL_FAST || "claude-haiku-5-5";
