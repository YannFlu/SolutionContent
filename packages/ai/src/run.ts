/**
 * Führt eine KI-Aufgabe aus: Prompt bauen, Anbieter aufrufen, Ausgabe prüfen
 * (Schema, Platzhalter, nicht belegte Preise/Daten). Speichert nichts – das
 * Ergebnis ist ein Vorschlag (packages/core protokolliert und übernimmt nur nach Bestätigung).
 */
import { findPlaceholders, unverifiedFacts } from "./placeholders";
import type { AiProvider } from "./provider";
import { systemPrompt, TASKS, userPrompt, type BrandContext, type KnowledgeContext, type TaskKey, type TaskOutput } from "./tasks";
import { costChf } from "./pricing";

export interface TaskRun<K extends TaskKey> {
  task: K;
  promptVersion: number;
  output: TaskOutput<K>;
  /** Platzhalter aus dem Text plus von der KI gemeldete Lücken. */
  missingFacts: string[];
  /** Preise, Daten, Uhrzeiten in der Ausgabe, die in den Quellen nicht vorkommen. */
  warnings: string[];
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costChf: number;
  durationMs: number;
}

export async function runTask<K extends TaskKey>(
  provider: AiProvider,
  task: K,
  input: Record<string, string | undefined>,
  ctx: { brand: BrandContext; knowledge: KnowledgeContext[] },
): Promise<TaskRun<K>> {
  const def = TASKS[task];
  const started = Date.now();
  const system = systemPrompt(ctx.brand);
  const user = userPrompt(task, input, ctx.knowledge, ctx.brand);
  const r = await provider.complete({ task, system, user, schema: def.schema });
  const output = r.output as TaskOutput<K>;
  const allText = Object.values(output as Record<string, unknown>)
    .flatMap((v) => (Array.isArray(v) ? v : [v]))
    .filter((v): v is string => typeof v === "string")
    .join("\n");
  const reported = "missing_facts" in (output as object) ? ((output as { missing_facts: string[] }).missing_facts ?? []) : [];
  const missingFacts = [...new Set([...findPlaceholders(allText), ...reported])];
  const sources = [...Object.values(input), ...ctx.knowledge.map((k) => k.body)].filter(Boolean).join("\n");
  return {
    task,
    promptVersion: def.version,
    output,
    missingFacts,
    warnings: unverifiedFacts(allText, sources),
    provider: provider.name,
    model: r.model,
    inputTokens: r.inputTokens,
    outputTokens: r.outputTokens,
    costChf: provider.name === "mock" ? 0 : costChf(r.model, r.inputTokens, r.outputTokens),
    durationMs: Date.now() - started,
  };
}
