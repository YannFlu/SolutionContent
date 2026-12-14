/**
 * Content Studio: Inhalte anlegen, Arbeitsstand speichern (Autosave),
 * Versionen erstellen und wiederherstellen, einreichen, freigeben, zurückweisen,
 * archivieren, duplizieren. Jede Änderung über execute() (Recht + Audit).
 */
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { hasPlaceholders, findPlaceholders } from "@solutioncontent/ai";
import { schema, type ContentStatus, type ContentType, type Database, type OrgContext, type Transaction } from "@solutioncontent/database";
import { execute, read } from "./execute";
import { DomainError } from "./permissions";
import { contentCreateInput, contentSaveInput } from "./validation";
import { mayApprove, nextContentStatus, type ContentTransition } from "./workflow";

const { contentItem, contentVersion, approval, organization, notification, membership, membershipRole } = schema;

export const CONTENT_TYPE_LABEL: Record<ContentType, string> = {
  website_page: "Website-Seite",
  news: "News",
  event: "Veranstaltung",
  offer: "Angebot",
  review: "Rückblick",
  press_release: "Medienmitteilung",
  social_post: "Social-Media-Beitrag",
  newsletter_item: "Newsletter-Beitrag",
  campaign: "Kampagne",
  info: "Allgemeine Information",
  document: "Dokument",
};

export const CONTENT_STATUS_LABEL: Record<ContentStatus, string> = {
  draft: "Entwurf",
  in_review: "In Prüfung",
  approved: "Freigegeben",
  scheduled: "Geplant",
  publishing: "Wird veröffentlicht",
  published: "Veröffentlicht",
  partially_published: "Teilweise veröffentlicht",
  failed: "Fehlgeschlagen",
  archived: "Archiviert",
};

export interface ContentFilter {
  type?: ContentType;
  status?: ContentStatus;
  includeArchived?: boolean;
}

export async function listContent(db: Database, ctx: OrgContext, filter: ContentFilter = {}) {
  return read(db, ctx, (tx) => {
    const where = [
      filter.type ? eq(contentItem.type, filter.type) : undefined,
      filter.status ? eq(contentItem.status, filter.status) : undefined,
      filter.includeArchived || filter.status === "archived" ? undefined : sql`${contentItem.status} <> 'archived'`,
    ].filter(Boolean);
    return tx
      .select({
        id: contentItem.id,
        title: contentItem.title,
        type: contentItem.type,
        status: contentItem.status,
        updatedAt: contentItem.updatedAt,
        ownerName: schema.appUser.name,
      })
      .from(contentItem)
      .leftJoin(schema.appUser, eq(schema.appUser.id, contentItem.ownerId))
      .where(and(...where))
      .orderBy(desc(contentItem.updatedAt))
      .limit(200);
  });
}

export async function getContent(db: Database, ctx: OrgContext, id: string) {
  return read(db, ctx, async (tx) => {
    const [item] = await tx.select().from(contentItem).where(eq(contentItem.id, id));
    if (!item) return null;
    const versions = await tx
      .select({
        id: contentVersion.id,
        number: contentVersion.number,
        title: contentVersion.title,
        body: contentVersion.body,
        summary: contentVersion.summary,
        source: contentVersion.source,
        changeNote: contentVersion.changeNote,
        createdAt: contentVersion.createdAt,
        authorName: schema.appUser.name,
      })
      .from(contentVersion)
      .leftJoin(schema.appUser, eq(schema.appUser.id, contentVersion.createdBy))
      .where(eq(contentVersion.contentItemId, id))
      .orderBy(desc(contentVersion.number));
    const approvals = await tx
      .select({ decision: approval.decision, comment: approval.comment, decidedAt: approval.decidedAt, decidedByName: schema.appUser.name })
      .from(approval)
      .leftJoin(schema.appUser, eq(schema.appUser.id, approval.decidedBy))
      .where(and(eq(approval.subjectType, "content_item"), eq(approval.subjectId, id)))
      .orderBy(desc(approval.decidedAt));
    return { item, versions, approvals, missingFacts: findPlaceholders(`${item.title}\n${item.workingBody}`) };
  });
}

export async function createContent(db: Database, ctx: OrgContext, raw: unknown): Promise<string> {
  const input = contentCreateInput.parse(raw);
  return execute(db, ctx, { action: "content.create", objectType: "content_item" }, async (tx) => {
    const [row] = await tx
      .insert(contentItem)
      .values({ organizationId: ctx.organizationId, type: input.type, title: input.title, workingBody: input.body, eventId: input.eventId ?? null, ownerId: ctx.userId, createdBy: ctx.userId })
      .returning({ id: contentItem.id });
    if (!row) throw new DomainError("Der Inhalt konnte nicht angelegt werden.");
    return { result: row.id, objectId: row.id, after: input };
  });
}

/** Autosave: Arbeitsstand ohne neue Version. Nur für Entwürfe. */
export async function saveWorkingCopy(db: Database, ctx: OrgContext, id: string, raw: unknown): Promise<void> {
  const input = contentSaveInput.parse(raw);
  await execute(db, ctx, { action: "content.edit", objectType: "content_item", objectId: id }, async (tx) => {
    const item = await loadForUpdate(tx, id);
    if (item.status !== "draft") throw new DomainError("Nur Entwürfe können bearbeitet werden. Bitte zuerst «Neue Bearbeitung» wählen.");
    await tx
      .update(contentItem)
      .set({ title: input.title, workingBody: input.body, workingSummary: input.summary, updatedAt: new Date() })
      .where(eq(contentItem.id, id));
    // Autosave erzeugt viele Einträge; das Audit Log hält nur die Tatsache fest, nicht den Text.
    return { result: undefined, after: { autosave: true } };
  });
}

/** Erstellt eine unveränderliche Version aus dem Arbeitsstand. */
export async function createVersion(
  db: Database,
  ctx: OrgContext,
  id: string,
  opts: { changeNote?: string; source?: "manual" | "ai"; aiExecutionId?: string } = {},
): Promise<number> {
  return execute(db, ctx, { action: "content.edit", objectType: "content_item", objectId: id }, async (tx) => {
    const item = await loadForUpdate(tx, id);
    const number = await insertVersion(tx, ctx, item, opts);
    return { result: number, after: { version: number, changeNote: opts.changeNote ?? null } };
  });
}

/** Stellt eine frühere Version als neuen Arbeitsstand wieder her (Entwurf). */
export async function restoreVersion(db: Database, ctx: OrgContext, id: string, versionNumber: number): Promise<void> {
  await execute(db, ctx, { action: "content.edit", objectType: "content_item", objectId: id }, async (tx) => {
    const item = await loadForUpdate(tx, id);
    const [v] = await tx.select().from(contentVersion).where(and(eq(contentVersion.contentItemId, id), eq(contentVersion.number, versionNumber)));
    if (!v) throw new DomainError("Diese Version gibt es nicht.");
    const status: ContentStatus = item.status === "archived" ? "archived" : "draft";
    await tx.update(contentItem).set({ title: v.title, workingBody: v.body, workingSummary: v.summary, status, updatedAt: new Date() }).where(eq(contentItem.id, id));
    const number = await insertVersion(tx, ctx, { ...item, title: v.title, workingBody: v.body, workingSummary: v.summary }, { changeNote: `Wiederhergestellt aus Version ${versionNumber}` });
    return { result: undefined, before: { status: item.status }, after: { restoredFrom: versionNumber, newVersion: number } };
  });
}

/** Zur Freigabe senden: erstellt eine Version; verlangt, dass keine Platzhalter mehr stehen. */
export async function submitContent(db: Database, ctx: OrgContext, id: string): Promise<void> {
  await execute(db, ctx, { action: "content.submit", objectType: "content_item", objectId: id }, async (tx) => {
    const item = await loadForUpdate(tx, id);
    const to = nextContentStatus(item.status, "submit");
    if (!to) throw new DomainError("Dieser Inhalt kann in seinem aktuellen Status nicht eingereicht werden.");
    if (hasPlaceholders(`${item.title}\n${item.workingBody}\n${item.workingSummary}`)) {
      throw new DomainError("Im Text fehlen noch Angaben (gelb markiert). Bitte ergänzen, bevor Sie einreichen.", "missing_facts");
    }
    if (!item.workingBody.trim()) throw new DomainError("Bitte zuerst einen Text erfassen.");
    const number = await insertVersion(tx, ctx, item, { changeNote: "Zur Freigabe eingereicht" });
    await tx.update(contentItem).set({ status: to, submittedBy: ctx.userId, updatedAt: new Date() }).where(eq(contentItem.id, id));
    await notifyPublishers(tx, ctx, item.title, id);
    return { result: undefined, before: { status: item.status }, after: { status: to, version: number } };
  });
}

export async function decideContent(db: Database, ctx: OrgContext, id: string, decision: "approve" | "reject", comment = ""): Promise<void> {
  const action = decision === "approve" ? "content.approve" : "content.reject";
  await execute(db, ctx, { action, objectType: "content_item", objectId: id }, async (tx) => {
    const item = await loadForUpdate(tx, id);
    const to = nextContentStatus(item.status, decision as ContentTransition);
    if (!to) throw new DomainError("Dieser Inhalt wartet nicht auf eine Freigabe.");
    if (decision === "reject" && !comment.trim()) throw new DomainError("Bitte begründen Sie die Zurückweisung kurz.");
    if (decision === "approve") {
      const [org] = await tx.select({ requireFourEyes: organization.requireFourEyes }).from(organization).where(eq(organization.id, ctx.organizationId));
      if (!mayApprove({ requireFourEyes: org?.requireFourEyes ?? false, submittedBy: item.submittedBy, approver: ctx.userId })) {
        throw new DomainError("Vier-Augen-Prinzip: Eine andere Person muss diesen Inhalt freigeben.");
      }
    }
    await tx.insert(approval).values({
      organizationId: ctx.organizationId,
      subjectType: "content_item",
      subjectId: id,
      requestedBy: item.submittedBy,
      decidedBy: ctx.userId,
      decision: decision === "approve" ? "approved" : "rejected",
      comment: comment.trim() || null,
    });
    await tx.update(contentItem).set({ status: to, updatedAt: new Date() }).where(eq(contentItem.id, id));
    if (item.submittedBy && item.submittedBy !== ctx.userId) {
      await tx.insert(notification).values({
        organizationId: ctx.organizationId,
        userId: item.submittedBy,
        kind: decision === "approve" ? "content.approved" : "content.rejected",
        title: decision === "approve" ? `Freigegeben: ${item.title}` : `Zurückgewiesen: ${item.title} – ${comment.trim()}`,
        link: `/inhalte/${id}`,
      });
    }
    return { result: undefined, before: { status: item.status }, after: { status: to, comment: comment.trim() || null } };
  });
}

/** Nach Freigabe oder Veröffentlichung erneut bearbeiten: wieder Entwurf. */
export async function reopenContent(db: Database, ctx: OrgContext, id: string): Promise<void> {
  await changeStatus(db, ctx, id, "reopen", "content.edit");
}

export async function archiveContent(db: Database, ctx: OrgContext, id: string): Promise<void> {
  await changeStatus(db, ctx, id, "archive", "content.archive");
}

export async function duplicateContent(db: Database, ctx: OrgContext, id: string): Promise<string> {
  return execute(db, ctx, { action: "content.create", objectType: "content_item" }, async (tx) => {
    const [src] = await tx.select().from(contentItem).where(eq(contentItem.id, id));
    if (!src) throw new DomainError("Inhalt nicht gefunden.");
    const [row] = await tx
      .insert(contentItem)
      .values({
        organizationId: ctx.organizationId,
        type: src.type,
        title: `${src.title} (Kopie)`,
        workingBody: src.workingBody,
        workingSummary: src.workingSummary,
        tags: src.tags,
        ownerId: ctx.userId,
        createdBy: ctx.userId,
      })
      .returning({ id: contentItem.id });
    if (!row) throw new DomainError("Kopie konnte nicht angelegt werden.");
    return { result: row.id, objectId: row.id, after: { duplicatedFrom: id } };
  });
}

async function changeStatus(db: Database, ctx: OrgContext, id: string, t: ContentTransition, action: "content.edit" | "content.archive") {
  await execute(db, ctx, { action, objectType: "content_item", objectId: id }, async (tx) => {
    const item = await loadForUpdate(tx, id);
    const to = nextContentStatus(item.status, t);
    if (!to) throw new DomainError("Dieser Schritt ist im aktuellen Status nicht möglich.");
    await tx
      .update(contentItem)
      .set({ status: to, updatedAt: new Date(), archivedAt: to === "archived" ? new Date() : null })
      .where(eq(contentItem.id, id));
    return { result: undefined, before: { status: item.status }, after: { status: to } };
  });
}

async function loadForUpdate(tx: Transaction, id: string) {
  const [item] = await tx.select().from(contentItem).where(eq(contentItem.id, id)).for("update");
  if (!item) throw new DomainError("Inhalt nicht gefunden.");
  return item;
}

async function insertVersion(
  tx: Transaction,
  ctx: OrgContext,
  item: { id: string; title: string; workingBody: string; workingSummary: string },
  opts: { changeNote?: string; source?: "manual" | "ai"; aiExecutionId?: string },
): Promise<number> {
  const [last] = await tx.select({ n: sql<number>`coalesce(max(${contentVersion.number}), 0)` }).from(contentVersion).where(eq(contentVersion.contentItemId, item.id));
  const number = Number(last?.n ?? 0) + 1;
  const [v] = await tx
    .insert(contentVersion)
    .values({
      organizationId: ctx.organizationId,
      contentItemId: item.id,
      number,
      title: item.title,
      body: item.workingBody,
      summary: item.workingSummary,
      source: opts.source ?? "manual",
      aiExecutionId: opts.aiExecutionId ?? null,
      missingFacts: findPlaceholders(item.workingBody),
      changeNote: opts.changeNote ?? null,
      createdBy: ctx.userId,
    })
    .returning({ id: contentVersion.id });
  await tx.update(contentItem).set({ currentVersionId: v?.id ?? null }).where(eq(contentItem.id, item.id));
  return number;
}

async function notifyPublishers(tx: Transaction, ctx: OrgContext, title: string, id: string) {
  const publishers = await tx
    .selectDistinct({ userId: membership.userId })
    .from(membership)
    .innerJoin(membershipRole, eq(membershipRole.membershipId, membership.id))
    .where(and(eq(membership.status, "active"), inArray(membershipRole.role, ["publisher"])));
  const recipients = publishers.filter((p) => p.userId !== ctx.userId);
  if (recipients.length === 0) return;
  await tx.insert(notification).values(
    recipients.map((p) => ({ organizationId: ctx.organizationId, userId: p.userId, kind: "content.submitted", title: `Freigabe erbeten: ${title}`, link: `/inhalte/${id}` })),
  );
}

/** Einfacher zeilenweiser Vergleich zweier Texte (für die Versionsansicht). */
export function lineDiff(before: string, after: string): { kind: "same" | "removed" | "added"; text: string }[] {
  const a = before.split("\n");
  const b = after.split("\n");
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const out: { kind: "same" | "removed" | "added"; text: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ kind: "same", text: a[i]! });
      i++;
      j++;
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) out.push({ kind: "removed", text: a[i++]! });
    else out.push({ kind: "added", text: b[j++]! });
  }
  while (i < n) out.push({ kind: "removed", text: a[i++]! });
  while (j < m) out.push({ kind: "added", text: b[j++]! });
  return out;
}
