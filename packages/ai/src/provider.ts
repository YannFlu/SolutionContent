import type { z } from "zod";

export interface CompletionRequest<S extends z.ZodType> {
  task: string;
  system: string;
  user: string;
  schema: S;
  maxTokens?: number;
}

export interface CompletionResult<T> {
  output: T;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

/** Austauschbarer KI-Anbieter (ADR-0004). */
export interface AiProvider {
  readonly name: string;
  readonly model: string;
  complete<S extends z.ZodType>(req: CompletionRequest<S>): Promise<CompletionResult<z.infer<S>>>;
}

export class AiUnavailableError extends Error {
  constructor(message = "Der KI-Assistent ist zurzeit nicht verfügbar. Sie können ohne KI weiterarbeiten.") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export class AiRefusedError extends Error {
  constructor() {
    super("Die KI hat diese Anfrage abgelehnt. Bitte formulieren Sie sie anders oder schreiben Sie den Text selbst.");
    this.name = "AiRefusedError";
  }
}
