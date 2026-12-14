/** Wissensbasis (Briefing §22): strukturierte Einträge mit Gültigkeit und Freigabe. */
import { and, asc, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import { schema, type Database, type OrgContext, type Transaction } from "@solutioncontent/database";
import { execute, read } from "./execute";
import { DomainError } from "./permissions";
import { knowledgeInput } from "./validation";

const { knowledgeEntry } = schema;

export const KNOWLEDGE_AREAS: Record<string, string> = {
  stiftung: "Stiftung und Zweck",
  geschichte: "Geschichte",
  strategie: "Vision und Strategie",
  angebote: "Angebote",
  raeume: "Räume und Infrastruktur",
  uebernachten: "Übernachten",
  konzertsaal: "Konzertsaal",
  kulinarik: "Kulinarik",
  zielgruppen: "Zielgruppen",
  preise: "Preise und Konditionen",
  kommunikation: "Kommunikationsrichtlinien",
  programm: "Jahresprogramm",
  sonstiges: "Weitere Informationen",
};

export async function listKnowledge(db: Database, ctx: OrgContext) {
  return read(db, ctx, (tx) => tx.select().from(knowledgeEntry).orderBy(asc(knowledgeEntry.area), asc(knowledgeEntry.title)));
}

export async function createKnowledge(db: Database, ctx: OrgContext, raw: unknown): Promise<string> {
  const input = knowledgeInput.parse(raw);
  return execute(db, ctx, { action: "knowledge.edit", objectType: "knowledge_entry" }, async (tx) => {
    const [row] = await tx
      .insert(knowledgeEntry)
      .values({
        organizationId: ctx.organizationId,
        area: input.area,
        title: input.title,
        body: input.body,
        sourceNote: input.sourceNote || null,
        validUntil: input.validUntil ? new Date(`${input.validUntil}T23:59:59`) : null,
        createdBy: ctx.userId,
      })
      .returning({ id: knowledgeEntry.id });
    if (!row) throw new DomainError("Eintrag konnte nicht gespeichert werden.");
    return { result: row.id, objectId: row.id, after: input };
  });
}

export async function approveKnowledge(db: Database, ctx: OrgContext, id: string): Promise<void> {
  await execute(db, ctx, { action: "knowledge.approve", objectType: "knowledge_entry", objectId: id }, async (tx) => {
    const [row] = await tx.update(knowledgeEntry).set({ status: "approved", updatedAt: new Date() }).where(eq(knowledgeEntry.id, id)).returning({ id: knowledgeEntry.id });
    if (!row) throw new DomainError("Eintrag nicht gefunden.");
    return { result: undefined, after: { status: "approved" } };
  });
}

/**
 * Wissen für die KI: nur freigegebene, gültige Einträge, nach Volltextsuche
 * (deutsch) sortiert, begrenzt. Phase 5: semantische Suche (RAG).
 */
export async function knowledgeForAi(tx: Transaction, query: string, limit = 6, now = new Date()) {
  const valid = and(
    eq(knowledgeEntry.status, "approved"),
    or(isNull(knowledgeEntry.validFrom), lte(knowledgeEntry.validFrom, now)),
    or(isNull(knowledgeEntry.validUntil), gte(knowledgeEntry.validUntil, now)),
  );
  const q = query.slice(0, 500);
  const rank = sql<number>`ts_rank(to_tsvector('german', ${knowledgeEntry.title} || ' ' || ${knowledgeEntry.body}), plainto_tsquery('german', ${q}))`;
  return tx
    .select({ id: knowledgeEntry.id, title: knowledgeEntry.title, body: knowledgeEntry.body })
    .from(knowledgeEntry)
    .where(valid)
    .orderBy(sql`${rank} desc`, asc(knowledgeEntry.title))
    .limit(limit);
}
