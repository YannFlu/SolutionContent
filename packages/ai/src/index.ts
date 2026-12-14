import { AnthropicProvider } from "./anthropic";
import { MockProvider } from "./mock";
import type { AiProvider } from "./provider";

export * from "./placeholders";
export * from "./provider";
export * from "./tasks";
export * from "./run";
export { costChf } from "./pricing";
export { MockProvider } from "./mock";
export { AnthropicProvider } from "./anthropic";

/**
 * Anbieter gemäss Konfiguration (SC_AI_PROVIDER = mock | anthropic | off).
 * Ohne Konfiguration: Mock ausserhalb von Production, sonst keine KI.
 */
export function providerFromEnv(env: Record<string, string | undefined> = process.env): AiProvider | null {
  const choice = env.SC_AI_PROVIDER ?? (env.SC_ENVIRONMENT === "production" ? "off" : "mock");
  if (choice === "anthropic") return new AnthropicProvider(env.SC_AI_MODEL || "claude-opus-5-5");
  if (choice === "mock") return new MockProvider();
  return null;
}
