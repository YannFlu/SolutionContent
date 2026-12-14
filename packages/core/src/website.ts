/**
 * Website Studio (Briefing §12, §18.1): Seiten, Entwürfe, Blöcke (Design Lock),
 * Freigabe, Veröffentlichung über Publikationsaufträge (Outbox), Snapshot,
 * Rollback, Navigation und Weiterleitungen.
 */
import { and, asc, desc, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import { allowedBlocks, parseBlock, plainText, snapshotKeys, TEMPLATES, type Block, type NavNode, type SiteSnapshot, type SnapshotMedia } from "@solutioncontent/design";
import { schema, withOrganization, type Database, type OrgContext, type PageSeo, type PublicationJob, type Transaction } from "@solutioncontent/database";
import { execute, read } from "./execute";
import type { Storage } from "./media";
import { can, DomainError, PermissionError } from "./permissions";
import { rolesInContext } from "./session";
import { localToUtc } from "./time";
import { mayApprove } from "./workflow";

const { website, websitePage, pageVersion, pageBlock, navigationItem, redirect, websiteRelease, publicationJob, organization, brandProfile, approval, event, mediaAsset } = schema;

export const PAGE_STATUS_LABEL = { draft: "Entwurf", in_review: "In Prüfung", approved: "Freigegeben", published: "Veröffentlicht", superseded: "Ersetzt" } as const;

// --- Lesen ----------------------------------------------------------------------------

export async function getWebsite(db: Database, ctx: OrgContext) {
  return read(db, ctx, async (tx) => {
    const [w] = await tx.select().from(website).orderBy(asc(website.createdAt)).limit(1);
    return w ?? null;
  });
}

export async function listPages(db: Database, ctx: OrgContext) {
  return read(db, ctx, async (tx) => {
    const pages = await tx.select().from(websitePage).orderBy(asc(websitePage.sort), asc(websitePage.path));
    const ids = [...new Set(pages.flatMap((p) => [p.draftVersionId, p.publishedVersionId]).filter((x): x is string => Boolean(x)))];
    const versions = ids.length ? await tx.select({ id: pageVersion.id, title: pageVersion.title, status: pageVersion.status, number: pageVersion.number, updatedAt: pageVersion.updatedAt }).from(pageVersion).where(inArray(pageVersion.id, ids)) : [];
    const byId = new Map(versions.map((v) => [v.id, v]));
    return pages.map((p) => ({ ...p, draft: p.draftVersionId ? byId.get(p.draftVersionId) ?? null : null, published: p.publishedVersionId ? byId.get(p.publishedVersionId) ?? null : null }));
  });
}

export async function getPage(db: Database, ctx: OrgContext, pageId: string) {
  return read(db, ctx, async (tx) => {
    const [page] = await tx.select().from(websitePage).where(eq(websitePage.id, pageId));
    if (!page) return null;
    const versions = await tx.select().from(pageVersion).where(eq(pageVersion.pageId, pageId)).orderBy(desc(pageVersion.number));
    const workingId = page.draftVersionId ?? page.publishedVersionId;
    const working = versions.find((v) => v.id === workingId) ?? null;
    const blocks = working ? await loadBlocks(tx, working.id) : [];
    return { page, versions, working, blocks };
  });
}

export async function getVersionBlocks(db: Database, ctx: OrgContext, versionId: string) {
  return read(db, ctx, (tx) => loadBlocks(tx, versionId));
}

async function loadBlocks(tx: Transaction, versionId: string): Promise<Block[]> {
  const rows = await tx.select().from(pageBlock).where(eq(pageBlock.pageVersionId, versionId)).orderBy(asc(pageBlock.sort));
  return rows.map((r) => parseBlock(r.type, r.content));
}

// --- Bearbeiten -----------------------------------------------------------------------------

const PATH = /^\/([a-z0-9-]+\/)*$/;

export async function createPage(db: Database, ctx: OrgContext, input: { path: string; title: string; template: string }): Promise<string> {
  const path = input.path.trim().toLowerCase();
  if (!PATH.test(path)) throw new DomainError("Die Adresse muss mit / beginnen und enden und darf nur a–z, 0–9 und - enthalten, z. B. /kultur/.");
  if (!input.title.trim()) throw new DomainError("Bitte einen Titel angeben.");
  if (!TEMPLATES[input.template]) throw new DomainError("Unbekannte Vorlage.");
  return execute(db, ctx, { action: "website.edit", objectType: "website_page" }, async (tx) => {
    const [w] = await tx.select().from(website).limit(1);
    if (!w) throw new DomainError("Für diese Organisation ist noch keine Website eingerichtet.");
    const [exists] = await tx.select({ id: websitePage.id }).from(websitePage).where(eq(websitePage.path, path));
    if (exists) throw new DomainError("Unter dieser Adresse gibt es bereits eine Seite.");
    const [p] = await tx.insert(websitePage).values({ organizationId: ctx.organizationId, websiteId: w.id, path, template: input.template }).returning({ id: websitePage.id });
    if (!p) throw new DomainError("Seite konnte nicht angelegt werden.");
    const [v] = await tx
      .insert(pageVersion)
      .values({ organizationId: ctx.organizationId, pageId: p.id, number: 1, title: input.title.trim(), createdBy: ctx.userId })
      .returning({ id: pageVersion.id });
    await tx.update(websitePage).set({ draftVersionId: v!.id }).where(eq(websitePage.id, p.id));
    return { result: p.id, objectId: p.id, after: { path, title: input.title, template: input.template } };
  });
}

/** Startet eine neue Bearbeitung: kopiert die veröffentlichte Version in einen Entwurf. */
export async function startDraft(db: Database, ctx: OrgContext, pageId: string): Promise<string> {
  return execute(db, ctx, { action: "website.edit", objectType: "website_page", objectId: pageId }, async (tx) => {
    const page = await lockPage(tx, pageId);
    if (page.draftVersionId) return { result: page.draftVersionId };
    const sourceId = page.publishedVersionId;
    const [src] = sourceId ? await tx.select().from(pageVersion).where(eq(pageVersion.id, sourceId)) : [];
    const number = await nextNumber(tx, pageId);
    const [v] = await tx
      .insert(pageVersion)
      .values({ organizationId: ctx.organizationId, pageId, number, title: src?.title ?? "Neue Seite", seo: src?.seo ?? {}, createdBy: ctx.userId, changeNote: src ? `Bearbeitung von Version ${src.number}` : null })
      .returning({ id: pageVersion.id });
    if (src) {
      const blocks = await loadBlocks(tx, src.id);
      if (blocks.length) await tx.insert(pageBlock).values(blocks.map((b, i) => ({ organizationId: ctx.organizationId, pageVersionId: v!.id, sort: i, type: b.type, content: b.content as Record<string, unknown> })));
    }
    await tx.update(websitePage).set({ draftVersionId: v!.id, updatedAt: new Date() }).where(eq(websitePage.id, pageId));
    return { result: v!.id, after: { draft: number } };
  });
}

export interface DraftInput {
  title: string;
  seo: PageSeo;
  blocks: { type: string; content: unknown }[];
}

/** Speichert den Entwurf. Jeder Block wird gegen sein Schema und die Vorlage geprüft (Design Lock). */
export async function saveDraft(db: Database, ctx: OrgContext, pageId: string, input: DraftInput): Promise<void> {
  if (!input.title.trim()) throw new DomainError("Bitte einen Seitentitel angeben.");
  await execute(db, ctx, { action: "website.edit", objectType: "website_page", objectId: pageId }, async (tx) => {
    const page = await lockPage(tx, pageId);
    if (!page.draftVersionId) throw new DomainError("Bitte zuerst «Bearbeiten» wählen.");
    const [v] = await tx.select().from(pageVersion).where(eq(pageVersion.id, page.draftVersionId));
    if (v?.status !== "draft") throw new DomainError("Diese Version ist eingereicht und kann nicht mehr bearbeitet werden.");
    const allowed = allowedBlocks(page.template);
    const blocks = input.blocks.map((b, i) => {
      if (!allowed.includes(b.type as never)) throw new DomainError(`Der Block «${b.type}» ist in dieser Vorlage nicht erlaubt.`);
      try {
        return parseBlock(b.type, b.content);
      } catch {
        throw new DomainError(`Block ${i + 1}: Bitte die Eingaben prüfen.`);
      }
    });
    const seo: PageSeo = {
      title: (input.seo.title ?? "").slice(0, 70) || undefined,
      description: (input.seo.description ?? "").slice(0, 170) || undefined,
      noindex: Boolean(input.seo.noindex) || undefined,
    };
    await tx.update(pageVersion).set({ title: input.title.trim().slice(0, 200), seo, updatedAt: new Date() }).where(eq(pageVersion.id, v.id));
    await tx.delete(pageBlock).where(eq(pageBlock.pageVersionId, v.id));
    if (blocks.length) await tx.insert(pageBlock).values(blocks.map((b, i) => ({ organizationId: ctx.organizationId, pageVersionId: v.id, sort: i, type: b.type, content: b.content as Record<string, unknown> })));
    await tx.update(websitePage).set({ updatedAt: new Date() }).where(eq(websitePage.id, pageId));
    return { result: undefined, after: { version: v.number, blocks: blocks.length } };
  });
}

export async function discardDraft(db: Database, ctx: OrgContext, pageId: string): Promise<void> {
  await execute(db, ctx, { action: "website.edit", objectType: "website_page", objectId: pageId }, async (tx) => {
    const page = await lockPage(tx, pageId);
    if (!page.publishedVersionId) throw new DomainError("Eine noch nie veröffentlichte Seite kann nicht verworfen werden.");
    if (!page.draftVersionId) return { result: undefined };
    await tx.update(pageVersion).set({ status: "superseded", changeNote: "Entwurf verworfen" }).where(eq(pageVersion.id, page.draftVersionId));
    await tx.update(websitePage).set({ draftVersionId: null, updatedAt: new Date() }).where(eq(websitePage.id, pageId));
    return { result: undefined, after: { discarded: true } };
  });
}

export async function setPageVisibility(db: Database, ctx: OrgContext, pageId: string, visible: boolean): Promise<void> {
  await execute(db, ctx, { action: "website.publish", objectType: "website_page", objectId: pageId }, async (tx) => {
    await tx.update(websitePage).set({ visibility: visible ? "visible" : "hidden", updatedAt: new Date() }).where(eq(websitePage.id, pageId));
    return { result: undefined, after: { visibility: visible ? "visible" : "hidden" } };
  });
}

// --- Freigabe ---------------------------------------------------------------------------------

export async function submitPage(db: Database, ctx: OrgContext, pageId: string): Promise<void> {
  await execute(db, ctx, { action: "website.edit", objectType: "website_page", objectId: pageId }, async (tx) => {
    const page = await lockPage(tx, pageId);
    const [v] = page.draftVersionId ? await tx.select().from(pageVersion).where(eq(pageVersion.id, page.draftVersionId)) : [];
    if (!v || v.status !== "draft") throw new DomainError("Es gibt keinen Entwurf zum Einreichen.");
    const blocks = await loadBlocks(tx, v.id);
    if (JSON.stringify(blocks).includes("[[FEHLT:")) throw new DomainError("Im Entwurf fehlen noch Angaben (gelb markiert). Bitte ergänzen.", "missing_facts");
    await tx.update(pageVersion).set({ status: "in_review", submittedBy: ctx.userId, updatedAt: new Date() }).where(eq(pageVersion.id, v.id));
    return { result: undefined, after: { version: v.number, status: "in_review" } };
  });
}

export async function decidePage(db: Database, ctx: OrgContext, pageId: string, decision: "approve" | "reject", comment = ""): Promise<void> {
  await execute(db, ctx, { action: "website.publish", objectType: "website_page", objectId: pageId }, async (tx) => {
    const page = await lockPage(tx, pageId);
    const [v] = page.draftVersionId ? await tx.select().from(pageVersion).where(eq(pageVersion.id, page.draftVersionId)) : [];
    if (!v || v.status !== "in_review") throw new DomainError("Diese Seite wartet nicht auf eine Freigabe.");
    if (decision === "reject" && !comment.trim()) throw new DomainError("Bitte begründen Sie die Zurückweisung kurz.");
    if (decision === "approve") {
      const [org] = await tx.select({ requireFourEyes: organization.requireFourEyes }).from(organization);
      if (!mayApprove({ requireFourEyes: org?.requireFourEyes ?? false, submittedBy: v.submittedBy, approver: ctx.userId })) throw new DomainError("Vier-Augen-Prinzip: Eine andere Person muss diese Seite freigeben.");
    }
    await tx.update(pageVersion).set({ status: decision === "approve" ? "approved" : "draft", updatedAt: new Date() }).where(eq(pageVersion.id, v.id));
    await tx.insert(approval).values({ organizationId: ctx.organizationId, subjectType: "page_version", subjectId: v.id, requestedBy: v.submittedBy, decidedBy: ctx.userId, decision: decision === "approve" ? "approved" : "rejected", comment: comment.trim() || null });
    return { result: undefined, after: { version: v.number, decision } };
  });
}

// --- Veröffentlichen (Outbox) ------------------------------------------------------------------

export interface PublishRequest {
  /** Ortszeit Europe/Zurich «YYYY-MM-DDTHH:MM»; leer = sofort. */
  atLocal?: string;
  note?: string;
}

/**
 * Erteilt einen Publikationsauftrag. Veröffentlicht werden alle freigegebenen
 * Seitenversionen zum Ausführungszeitpunkt. Der Auftrag entsteht in derselben
 * Transaktion wie die Prüfung von Recht und Audit.
 */
export async function requestPublish(db: Database, ctx: OrgContext, req: PublishRequest = {}): Promise<string> {
  const runAt = req.atLocal ? localToUtc(req.atLocal) : new Date();
  if (req.atLocal && runAt.getTime() < Date.now() + 60_000) throw new DomainError("Der Zeitpunkt muss in der Zukunft liegen.");
  return execute(db, ctx, { action: "website.publish", objectType: "publication_job" }, async (tx) => {
    const approved = await tx.select({ id: pageVersion.id }).from(pageVersion).where(eq(pageVersion.status, "approved"));
    const [w] = await tx.select().from(website).limit(1);
    if (!w) throw new DomainError("Für diese Organisation ist noch keine Website eingerichtet.");
    const [job] = await tx
      .insert(publicationJob)
      .values({ organizationId: ctx.organizationId, kind: "website.publish", payload: { websiteId: w.id, note: req.note ?? null, approvedAtRequest: approved.length }, runAt, idempotencyKey: `website.publish:${w.id}:${crypto.randomUUID()}`, createdBy: ctx.userId })
      .returning({ id: publicationJob.id });
    return { result: job!.id, objectId: job!.id, after: { runAt: runAt.toISOString(), approvedPages: approved.length } };
  });
}

export async function requestRollback(db: Database, ctx: OrgContext, releaseNumber: number): Promise<string> {
  return execute(db, ctx, { action: "website.publish", objectType: "publication_job" }, async (tx) => {
    const [w] = await tx.select().from(website).limit(1);
    const [r] = w ? await tx.select().from(websiteRelease).where(and(eq(websiteRelease.websiteId, w.id), eq(websiteRelease.number, releaseNumber))) : [];
    if (!w || !r) throw new DomainError("Diesen Stand gibt es nicht.");
    const [job] = await tx
      .insert(publicationJob)
      .values({ organizationId: ctx.organizationId, kind: "website.rollback", payload: { websiteId: w.id, release: releaseNumber }, idempotencyKey: `website.rollback:${w.id}:${crypto.randomUUID()}`, createdBy: ctx.userId })
      .returning({ id: publicationJob.id });
    return { result: job!.id, objectId: job!.id, after: { release: releaseNumber } };
  });
}

export async function cancelJob(db: Database, ctx: OrgContext, jobId: string): Promise<void> {
  await execute(db, ctx, { action: "website.publish", objectType: "publication_job", objectId: jobId }, async (tx) => {
    const [j] = await tx.update(publicationJob).set({ status: "cancelled", finishedAt: new Date() }).where(and(eq(publicationJob.id, jobId), eq(publicationJob.status, "pending"))).returning({ id: publicationJob.id });
    if (!j) throw new DomainError("Dieser Auftrag läuft bereits oder ist erledigt.");
    return { result: undefined, after: { status: "cancelled" } };
  });
}

export async function listReleasesAndJobs(db: Database, ctx: OrgContext) {
  return read(db, ctx, async (tx) => {
    const releases = await tx
      .select({ number: websiteRelease.number, pageCount: websiteRelease.pageCount, isCurrent: websiteRelease.isCurrent, createdAt: websiteRelease.createdAt, note: websiteRelease.note, publishedBy: schema.appUser.name })
      .from(websiteRelease)
      .leftJoin(schema.appUser, eq(schema.appUser.id, websiteRelease.publishedBy))
      .orderBy(desc(websiteRelease.number))
      .limit(30);
    const jobs = await tx.select().from(publicationJob).orderBy(desc(publicationJob.createdAt)).limit(20);
    return { releases, jobs };
  });
}

// --- Worker: Aufträge abarbeiten ---------------------------------------------------------------

export interface WorkerDeps {
  storage: Storage;
  /** Öffentliche Basis-URL der Medien auf der Website, z. B. «/medien». */
  mediaBase?: string;
  now?: () => Date;
}

const MAX_ATTEMPTS = 5;

/**
 * Arbeitet fällige Aufträge ab. Jeder Auftrag läuft im Namen der Person, die
 * ihn erteilt hat (RLS, Rechteprüfung). Reservierung mit FOR UPDATE SKIP LOCKED,
 * damit mehrere Worker sich nicht in die Quere kommen.
 */
export async function runDueJobs(db: Database, deps: WorkerDeps, max = 10): Promise<{ done: number; failed: number }> {
  const due = await db.execute<{ id: string; organization_id: string; created_by: string }>(sql`select id, organization_id, created_by from sc_due_jobs(${max})`);
  let done = 0;
  let failed = 0;
  for (const d of due) {
    const ctx: OrgContext = { userId: d.created_by, organizationId: d.organization_id };
    try {
      const ok = await withOrganization(db, ctx, async (tx) => {
        const [job] = await tx.select().from(publicationJob).where(and(eq(publicationJob.id, d.id), eq(publicationJob.status, "pending"))).for("update", { skipLocked: true });
        if (!job) return null;
        const roles = await rolesInContext(tx);
        if (!can(roles, "website.publish")) throw new PermissionError("website.publish");
        const result = await processJob(tx, ctx, job, deps);
        await tx.update(publicationJob).set({ status: "done", attempts: job.attempts + 1, result, finishedAt: new Date(), lastError: null }).where(eq(publicationJob.id, job.id));
        await tx.insert(schema.auditLog).values({ organizationId: ctx.organizationId, userId: ctx.userId, actorType: "system", action: job.kind, objectType: "publication_job", objectId: job.id, after: result });
        return true;
      });
      if (ok) done++;
    } catch (error) {
      failed++;
      const message = error instanceof Error ? error.message : String(error);
      await withOrganization(db, ctx, async (tx) => {
        const [job] = await tx.select().from(publicationJob).where(eq(publicationJob.id, d.id));
        if (!job) return;
        const attempts = job.attempts + 1;
        const final = attempts >= MAX_ATTEMPTS || error instanceof PermissionError || error instanceof DomainError;
        await tx
          .update(publicationJob)
          .set({ attempts, lastError: message.slice(0, 1000), status: final ? "failed" : "pending", runAt: new Date(Date.now() + 2 ** attempts * 60_000), finishedAt: final ? new Date() : null })
          .where(eq(publicationJob.id, d.id));
      }).catch(() => undefined);
    }
  }
  return { done, failed };
}

async function processJob(tx: Transaction, ctx: OrgContext, job: PublicationJob, deps: WorkerDeps): Promise<Record<string, unknown>> {
  const websiteId = String(job.payload.websiteId ?? "");
  const keys = snapshotKeys(ctx.organizationId);
  if (job.kind === "website.rollback") {
    const n = Number(job.payload.release);
    const [r] = await tx.select().from(websiteRelease).where(and(eq(websiteRelease.websiteId, websiteId), eq(websiteRelease.number, n)));
    if (!r) throw new DomainError("Stand nicht gefunden.");
    if (!(await deps.storage.get(r.storagePrefix))) throw new DomainError("Der gespeicherte Stand fehlt im Speicher.");
    await writePointer(deps.storage, keys.current, n, r.storagePrefix);
    await tx.update(websiteRelease).set({ isCurrent: false }).where(eq(websiteRelease.websiteId, websiteId));
    await tx.update(websiteRelease).set({ isCurrent: true }).where(eq(websiteRelease.id, r.id));
    return { release: n, rollback: true };
  }
  if (job.kind !== "website.publish") throw new DomainError(`Unbekannter Auftrag ${job.kind}.`);

  // 1. Freigegebene Versionen werden veröffentlicht; die bisherigen sind ersetzt.
  const approved = await tx.select().from(pageVersion).where(eq(pageVersion.status, "approved"));
  for (const v of approved) {
    const [page] = await tx.select().from(websitePage).where(eq(websitePage.id, v.pageId));
    if (!page) continue;
    if (page.publishedVersionId) await tx.update(pageVersion).set({ status: "superseded" }).where(eq(pageVersion.id, page.publishedVersionId));
    await tx.update(pageVersion).set({ status: "published", updatedAt: new Date() }).where(eq(pageVersion.id, v.id));
    await tx.update(websitePage).set({ publishedVersionId: v.id, draftVersionId: page.draftVersionId === v.id ? null : page.draftVersionId, updatedAt: new Date() }).where(eq(websitePage.id, page.id));
  }

  // 2. Snapshot bauen, Medien öffentlich ablegen, Zeiger setzen.
  const snapshot = await buildSnapshot(tx, ctx, websiteId, deps);
  const [last] = await tx.select({ n: sql<number>`coalesce(max(${websiteRelease.number}), 0)` }).from(websiteRelease).where(eq(websiteRelease.websiteId, websiteId));
  const number = Number(last?.n ?? 0) + 1;
  snapshot.release = number;
  const key = keys.release(number);
  await deps.storage.put(key, new TextEncoder().encode(JSON.stringify(snapshot)), "application/json");
  await writePointer(deps.storage, keys.current, number, key);
  await tx.update(websiteRelease).set({ isCurrent: false }).where(eq(websiteRelease.websiteId, websiteId));
  await tx.insert(websiteRelease).values({ organizationId: ctx.organizationId, websiteId, number, storagePrefix: key, pageCount: snapshot.pages.length, isCurrent: true, publishedBy: job.createdBy, note: (job.payload.note as string | null) ?? null });
  return { release: number, pages: snapshot.pages.length, newlyPublished: approved.length };
}

async function writePointer(storage: Storage, key: string, release: number, releaseKey: string) {
  await storage.put(key, new TextEncoder().encode(JSON.stringify({ release, key: releaseKey, publishedAt: new Date().toISOString() })), "application/json");
}

function buildTree(items: (typeof navigationItem.$inferSelect)[], menu: "main" | "footer"): NavNode[] {
  const list = items.filter((i) => i.menu === menu && i.visible).sort((a, b) => a.sort - b.sort);
  const node = (i: (typeof list)[number]): NavNode => ({ label: i.label, href: i.href, children: list.filter((c) => c.parentId === i.id).map(node) });
  return list.filter((i) => !i.parentId).map(node);
}

/** Baut den öffentlichen Stand: nur veröffentlichte, sichtbare Seiten (nie Entwürfe). */
export async function buildSnapshot(tx: Transaction, ctx: OrgContext, websiteId: string, deps: WorkerDeps): Promise<SiteSnapshot> {
  const [w] = await tx.select().from(website).where(eq(website.id, websiteId));
  if (!w) throw new DomainError("Website nicht gefunden.");
  const [org] = await tx.select().from(organization);
  const [brand] = await tx.select().from(brandProfile);
  const pages = await tx.select().from(websitePage).where(and(eq(websitePage.websiteId, websiteId), eq(websitePage.visibility, "visible")));
  const out: SiteSnapshot["pages"] = [];
  for (const p of pages) {
    if (!p.publishedVersionId) continue;
    const [v] = await tx.select().from(pageVersion).where(eq(pageVersion.id, p.publishedVersionId));
    if (!v || v.status !== "published") continue;
    const blocks = await loadBlocks(tx, v.id);
    const firstText = blocks.find((b) => b.type === "text") as Block<"text"> | undefined;
    out.push({
      path: p.path,
      title: v.title,
      template: p.template,
      seo: { title: v.seo.title, description: v.seo.description ?? (firstText ? plainText(firstText.content.body).slice(0, 155) : undefined), noindex: v.seo.noindex },
      blocks,
      updatedAt: v.updatedAt.toISOString(),
    });
  }
  const nav = await tx.select().from(navigationItem).where(eq(navigationItem.websiteId, websiteId));
  const redirects = await tx.select().from(redirect).where(eq(redirect.websiteId, websiteId));
  const events = await tx.select().from(event).where(notInArray(event.status, ["draft", "in_progress", "archived"]));
  const pathBySlug = new Set(out.map((p) => p.path));

  // Medien: nur die verwendeten werden öffentlich abgelegt.
  const used = new Set<string>();
  JSON.stringify(out.map((p) => p.blocks)).replace(/"mediaId":"([0-9a-f-]{36})"/g, (_m, id: string) => {
    used.add(id);
    return "";
  });
  events.forEach((e) => e.mainImageId && used.add(e.mainImageId));
  const media: SnapshotMedia[] = [];
  if (used.size) {
    const rows = await tx.select().from(mediaAsset).where(and(inArray(mediaAsset.id, [...used]), isNull(mediaAsset.archivedAt)));
    const keys = snapshotKeys(ctx.organizationId);
    for (const m of rows) {
      const file = m.storageKey.split("/").pop() ?? m.filename;
      const target = keys.media(m.id, file);
      if (!(await deps.storage.get(target))) {
        const data = await deps.storage.get(m.storageKey);
        if (data) await deps.storage.put(target, data, m.mime);
      }
      media.push({ id: m.id, src: `${deps.mediaBase ?? "/medien"}/${m.id}/${encodeURIComponent(file)}`, alt: m.altText, width: m.width, height: m.height, mime: m.mime, filename: m.filename });
    }
  }
  const mediaSrc = (id: string | null) => (id ? media.find((m) => m.id === id) ?? null : null);

  return {
    format: "solutioncontent-site/1",
    release: 0,
    createdAt: (deps.now?.() ?? new Date()).toISOString(),
    site: { name: org?.name ?? w.name, baseUrl: w.baseUrl, design: w.designPackage, contact: brand?.contact ?? {}, nav: buildTree(nav, "main"), footerNav: buildTree(nav, "footer"), timezone: org?.timezone ?? "Europe/Zurich" },
    pages: out.sort((a, b) => a.path.localeCompare(b.path)),
    redirects: redirects.map((r) => ({ from: r.fromPath, to: r.toPath, status: r.statusCode })),
    events: events.map((e) => {
      const m = mediaSrc(e.mainImageId);
      return {
        slug: e.slug,
        title: e.title,
        eventType: e.eventType,
        startsAt: e.startsAt.toISOString(),
        endsAt: e.endsAt?.toISOString() ?? null,
        venue: e.venue,
        shortDescription: e.shortDescription,
        priceText: e.priceText ?? (e.priceAmount ? `${e.currency} ${e.priceAmount}` : null),
        ticketUrl: e.ticketUrl,
        status: e.status,
        path: pathBySlug.has(`/${e.slug}/`) ? `/${e.slug}/` : null,
        image: m ? { src: m.src, alt: m.alt } : null,
      };
    }),
    media,
  };
}

/** Vorschau eines Entwurfs: gleicher Aufbau wie der Snapshot, aber mit der Arbeitsversion (nie öffentlich). */
export async function previewSnapshot(db: Database, ctx: OrgContext, pageId: string, deps: WorkerDeps) {
  return read(db, ctx, async (tx) => {
    const [page] = await tx.select().from(websitePage).where(eq(websitePage.id, pageId));
    if (!page) return null;
    const vid = page.draftVersionId ?? page.publishedVersionId;
    const [v] = vid ? await tx.select().from(pageVersion).where(eq(pageVersion.id, vid)) : [];
    if (!v) return null;
    const snap = await buildSnapshot(tx, ctx, page.websiteId, { ...deps, storage: { put: async () => {}, get: async () => null, remove: async () => {} } });
    const blocks = await loadBlocks(tx, v.id);
    const ids = new Set<string>();
    JSON.stringify(blocks).replace(/"mediaId":"([0-9a-f-]{36})"/g, (_m, id: string) => (ids.add(id), ""));
    const extra = ids.size ? await tx.select().from(mediaAsset).where(inArray(mediaAsset.id, [...ids])) : [];
    const media = [...snap.media.filter((m) => !ids.has(m.id)).map((m) => ({ ...m, src: `${deps.mediaBase ?? "/medien/datei"}/${m.id}` })), ...extra.map((m) => ({ id: m.id, src: `${deps.mediaBase ?? "/medien/datei"}/${m.id}`, alt: m.altText, width: m.width, height: m.height, mime: m.mime, filename: m.filename }))];
    const events = snap.events.map((e) => ({ ...e, image: e.image ? { ...e.image, src: e.image.src.replace(/^\/medien\/([0-9a-f-]{36})\/.*$/, `${deps.mediaBase ?? "/medien/datei"}/$1`) } : null }));
    return { snapshot: { ...snap, media, events }, page: { path: page.path, title: v.title, template: page.template, seo: {}, blocks, updatedAt: v.updatedAt.toISOString() } };
  });
}

// --- Navigation und Weiterleitungen (Administration) ----------------------------------------

export async function listNavigationAndRedirects(db: Database, ctx: OrgContext) {
  return read(db, ctx, async (tx) => ({
    nav: await tx.select().from(navigationItem).orderBy(asc(navigationItem.menu), asc(navigationItem.sort)),
    redirects: await tx.select().from(redirect).orderBy(asc(redirect.fromPath)),
  }));
}

export async function addRedirect(db: Database, ctx: OrgContext, fromPath: string, toPath: string): Promise<void> {
  const from = fromPath.trim();
  const to = toPath.trim();
  if (!/^\/\S*$/.test(from) || !/^(\/\S*|https:\/\/\S+)$/.test(to)) throw new DomainError("Pfade müssen mit / beginnen (Ziel auch https://…).");
  if (from === to) throw new DomainError("Quelle und Ziel sind gleich.");
  await execute(db, ctx, { action: "website.admin", objectType: "redirect" }, async (tx) => {
    const [w] = await tx.select().from(website).limit(1);
    if (!w) throw new DomainError("Keine Website eingerichtet.");
    const [loop] = await tx.select({ id: redirect.id }).from(redirect).where(and(eq(redirect.fromPath, to), eq(redirect.toPath, from)));
    if (loop) throw new DomainError("Diese Weiterleitung würde eine Schleife erzeugen.");
    await tx.insert(redirect).values({ organizationId: ctx.organizationId, websiteId: w.id, fromPath: from, toPath: to }).onConflictDoUpdate({ target: [redirect.websiteId, redirect.fromPath], set: { toPath: to } });
    return { result: undefined, after: { from, to } };
  });
}

async function lockPage(tx: Transaction, pageId: string) {
  const [page] = await tx.select().from(websitePage).where(eq(websitePage.id, pageId)).for("update");
  if (!page) throw new DomainError("Seite nicht gefunden.");
  return page;
}

async function nextNumber(tx: Transaction, pageId: string): Promise<number> {
  const [r] = await tx.select({ n: sql<number>`coalesce(max(${pageVersion.number}), 0)` }).from(pageVersion).where(eq(pageVersion.pageId, pageId));
  return Number(r?.n ?? 0) + 1;
}
