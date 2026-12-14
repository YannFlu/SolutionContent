/**
 * KI-Assistent im Studio. Ruft @solutioncontent/ai auf, prüft Recht und Budget,
 * protokolliert jede Ausführung (ai_execution + Audit) und speichert keine
 * Inhalte: Das Ergebnis ist ein Vorschlag, den eine Person übernimmt.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import { AiUnavailableError, runTask, type AiProvider, type TaskKey, type TaskRun } from "@solutioncontent/ai";
import { schema, withOrganization, type Database, type OrgContext } from "@solutioncontent/database";
import { read } from "./execute";
import { knowledgeForAi } from "./knowledge";
import { can, DomainError, PermissionError } from "./permissions";
import { rolesInContext } from "./session";

const { aiExecution, brandProfile, organization, auditLog } = schema;

function monthStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function aiUsageThisMonth(db: Database, ctx: OrgContext, now = new Date()) {
  return read(db, ctx, async (tx) => {
    const [u] = await tx
      .select({ count: sql<number>`count(*)::int`, cost: sql<string>`coalesce(sum(${aiExecution.costChf}), 0)`, tokens: sql<number>`coalesce(sum(${aiExecution.inputTokens} + ${aiExecution.outputTokens}), 0)::int` })
      .from(aiExecution)
      .where(gte(aiExecution.createdAt, monthStart(now)));
    const [o] = await tx.select({ budget: organization.aiMonthlyBudgetChf }).from(organization).where(eq(organization.id, ctx.organizationId));
    return { count: u?.count ?? 0, costChf: Number(u?.cost ?? 0), tokens: u?.tokens ?? 0, budgetChf: Number(o?.budget ?? 0) };
  });
}

export async function assist<K extends TaskKey>(
  db: Database,
  ctx: OrgContext,
  provider: AiProvider | null,
  task: K,
  input: Record<string, string | undefined>,
): Promise<TaskRun<K> & { executionId: string }> {
  if (!provider) throw new AiUnavailableError();
  // 1. Recht, Budget und Kontext lesen (kurze Transaktion; der KI-Aufruf läuft ausserhalb).
  const prep = await withOrganization(db, ctx, async (tx) => {
    const roles = await rolesInContext(tx);
    if (!can(roles, "ai.use")) throw new PermissionError("ai.use");
    const [o] = await tx.select().from(organization).where(eq(organization.id, ctx.organizationId));
    const [b] = await tx.select().from(brandProfile).where(eq(brandProfile.organizationId, ctx.organizationId));
    const [u] = await tx.select({ cost: sql<string>`coalesce(sum(${aiExecution.costChf}), 0)` }).from(aiExecution).where(and(gte(aiExecution.createdAt, monthStart(new Date()))));
    const budget = Number(o?.aiMonthlyBudgetChf ?? 0);
    if (Number(u?.cost ?? 0) >= budget && provider.name !== "mock") {
      throw new DomainError("Das monatliche KI-Budget ist aufgebraucht. Eine Administratorin oder ein Administrator kann es in den Einstellungen erhöhen.", "budget");
    }
    const query = [input.keywords, input.title, input.text, input.event].filter(Boolean).join(" ");
    const knowledge = await knowledgeForAi(tx, query);
    return {
      brand: {
        organizationName: o?.name ?? "",
        toneOfVoice: b?.toneOfVoice ?? "",
        doList: b?.doList ?? [],
        dontList: b?.dontList ?? [],
        defaultHashtags: b?.defaultHashtags ?? [],
      },
      knowledge,
    };
  });

  // 2. KI-Aufruf ohne offene Datenbanktransaktion.
  let run: TaskRun<K> | undefined;
  let error: Error | undefined;
  const started = Date.now();
  try {
    run = await runTask(provider, task, input, prep);
  } catch (e) {
    error = e instanceof Error ? e : new Error(String(e));
  }

  // 3. Protokollieren (auch Fehler).
  const executionId = await withOrganization(db, ctx, async (tx) => {
    const [row] = await tx
      .insert(aiExecution)
      .values({
        organizationId: ctx.organizationId,
        userId: ctx.userId,
        task,
        promptVersion: run?.promptVersion ?? 0,
        provider: provider.name,
        model: run?.model ?? provider.model,
        inputTokens: run?.inputTokens ?? 0,
        outputTokens: run?.outputTokens ?? 0,
        costChf: String(run?.costChf ?? 0),
        durationMs: run?.durationMs ?? Date.now() - started,
        status: run ? "ok" : error?.name === "AiRefusedError" ? "rejected" : "error",
        knowledgeEntryIds: prep.knowledge.map((k) => k.id),
        output: run ? (run.output as object) : null,
        errorMessage: error?.message ?? null,
      })
      .returning({ id: aiExecution.id });
    await tx.insert(auditLog).values({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      actorType: "ai",
      action: "ai.suggest",
      objectType: "ai_execution",
      objectId: row?.id ?? null,
      after: { task, ok: Boolean(run) },
      ip: ctx.ip ?? null,
    });
    return row?.id ?? "";
  });

  if (!run) throw error ?? new AiUnavailableError();
  return { ...run, executionId };
}
