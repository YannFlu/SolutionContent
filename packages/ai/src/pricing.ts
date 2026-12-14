/**
 * Listenpreise Anthropic API in USD pro 1 Mio. Tokens (Stand 03.11.2026) und
 * Umrechnung in CHF. Der Kurs ist eine Annahme und per SC_AI_USD_CHF einstellbar.
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

export function costChf(model: string, inputTokens: number, outputTokens: number, usdToChf = Number(process.env.SC_AI_USD_CHF ?? "0.9")): number {
  const key = model.replace(/^anthropic\./, "");
  const p = PRICES[key];
  if (!p) return 0;
  return ((inputTokens * p.input + outputTokens * p.output) / 1_000_000) * usdToChf;
}
