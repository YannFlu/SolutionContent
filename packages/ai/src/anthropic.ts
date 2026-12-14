/**
 * Claude über die Anthropic API (offizielles SDK). Strukturierte Ausgaben mit
 * Zod-Schema, serverseitige Ausweichmodelle bei Ablehnung (fallbacks: "default").
 * Zugangsdaten nur aus der Umgebung (ANTHROPIC_API_KEY), nie im Code.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { AiRefusedError, AiUnavailableError, type AiProvider, type CompletionRequest, type CompletionResult } from "./provider";

export class AnthropicProvider implements AiProvider {
  readonly name = "anthropic";
  private readonly client: Anthropic;

  constructor(readonly model = "claude-opus-5-5", options: { timeoutMs?: number } = {}) {
    this.client = new Anthropic({ timeout: options.timeoutMs ?? 60_000, maxRetries: 2 });
  }

  async complete<S extends z.ZodType>(req: CompletionRequest<S>): Promise<CompletionResult<z.infer<S>>> {
    let response;
    try {
      response = await this.client.beta.messages.parse({
        model: this.model,
        max_tokens: req.maxTokens ?? 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        // Redaktionsaufgaben brauchen wenig Denkaufwand; spart Zeit und Kosten.
        output_config: { effort: "low", format: betaZodOutputFormat(req.schema) },
        system: req.system,
        messages: [{ role: "user", content: req.user }],
      });
    } catch (error) {
      if (error instanceof Anthropic.APIError) throw new AiUnavailableError();
      throw error;
    }
    if (response.stop_reason === "refusal") throw new AiRefusedError();
    if (response.parsed_output == null) throw new AiUnavailableError("Die KI hat keine gültige Antwort geliefert. Bitte erneut versuchen.");
    return {
      output: response.parsed_output as z.infer<S>,
      model: response.model,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    };
  }
}
