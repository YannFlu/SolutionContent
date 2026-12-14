/**
 * Event Studio (Briefing §15): Veranstaltungen strukturiert erfassen,
 * Lifecycle, Agenda und Rückblicke.
 */
import { and, asc, desc, eq, gte, lt, notInArray, or, sql } from "drizzle-orm";
import { schema, type Database, type EventStatus, type OrgContext, type Transaction } from "@solutioncontent/database";
import { execute, read } from "./execute";
import { DomainError } from "./permissions";
import { localToUtc } from "./time";
import { eventInput } from "./validation";
import { nextEventStatus, type EventTransition } from "./workflow";

const { event } = schema;

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  draft: "Entwurf",
  in_progress: "In Bearbeitung",
  approved: "Freigegeben",
  scheduled: "Geplant",
  published: "Publiziert",
  sold_out: "Ausverkauft",
  cancelled: "Abgesagt",
  completed: "Durchgeführt",
  archived: "Archiviert",
};

export const EVENT_TRANSITION_LABEL: Record<EventTransition, string> = {
  start: "In Bearbeitung nehmen",
  approve: "Freigeben",
  sold_out: "Als ausverkauft markieren",
  cancel: "Absagen",
  complete: "Als durchgeführt markieren",
  archive: "Archivieren",
  reopen: "Wieder bearbeiten",
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/é|è|ê/g, "e")
    .replace(/à|â/g, "a")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function toValues(input: ReturnType<typeof eventInput.parse>) {
  const startsAt = localToUtc(input.startsLocal);
  const endsAt = input.endsLocal ? localToUtc(input.endsLocal) : null;
  if (endsAt && endsAt < startsAt) throw new DomainError("Das Ende liegt vor dem Beginn.");
  return {
    title: input.title,
    subtitle: input.subtitle || null,
    eventType: input.eventType,
    shortDescription: input.shortDescription,
    description: input.description,
    organizer: input.organizer || null,
    artists: input.artists
      .split(/[,;\n]/)
      .map((a) => a.trim())
      .filter(Boolean),
    startsAt,
    endsAt,
    venue: input.venue || null,
    priceText: input.priceText || null,
    priceAmount: input.priceAmount ? input.priceAmount.replace(",", ".") : null,
    ticketUrl: input.ticketUrl || null,
    registrationUrl: input.registrationUrl || null,
    capacity: input.capacity ? Number(input.capacity) : null,
    contactPerson: input.contactPerson || null,
  };
}

export async function createEvent(db: Database, ctx: OrgContext, raw: unknown): Promise<string> {
  const input = eventInput.parse(raw);
  const values = toValues(input);
  return execute(db, ctx, { action: "event.create", objectType: "event" }, async (tx) => {
    const slug = await uniqueSlug(tx, `${slugify(input.title)}-${input.startsLocal.slice(0, 4)}`);
    const [row] = await tx
      .insert(event)
      .values({ ...values, organizationId: ctx.organizationId, slug, createdBy: ctx.userId })
      .returning({ id: event.id });
    if (!row) throw new DomainError("Die Veranstaltung konnte nicht angelegt werden.");
    return { result: row.id, objectId: row.id, after: { ...values, slug } };
  });
}

export async function updateEvent(db: Database, ctx: OrgContext, id: string, raw: unknown): Promise<void> {
  const values = toValues(eventInput.parse(raw));
  await execute(db, ctx, { action: "event.edit", objectType: "event", objectId: id }, async (tx) => {
    const [before] = await tx.select().from(event).where(eq(event.id, id)).for("update");
    if (!before) throw new DomainError("Veranstaltung nicht gefunden.");
    if (before.status === "archived") throw new DomainError("Archivierte Veranstaltungen können nicht bearbeitet werden.");
    await tx.update(event).set({ ...values, updatedAt: new Date() }).where(eq(event.id, id));
    return { result: undefined, before, after: values };
  });
}

export async function changeEventStatus(db: Database, ctx: OrgContext, id: string, t: EventTransition): Promise<void> {
  const action = t === "approve" ? "event.approve" : "event.edit";
  await execute(db, ctx, { action, objectType: "event", objectId: id }, async (tx) => {
    const [e] = await tx.select().from(event).where(eq(event.id, id)).for("update");
    if (!e) throw new DomainError("Veranstaltung nicht gefunden.");
    const to = nextEventStatus(e.status, t);
    if (!to) throw new DomainError("Dieser Schritt ist im aktuellen Status nicht möglich.");
    await tx.update(event).set({ status: to, updatedAt: new Date() }).where(eq(event.id, id));
    return { result: undefined, before: { status: e.status }, after: { status: to } };
  });
}

export async function getEvent(db: Database, ctx: OrgContext, id: string) {
  return read(db, ctx, async (tx) => {
    const [e] = await tx.select().from(event).where(eq(event.id, id));
    return e ?? null;
  });
}

/** Agenda: kommende Veranstaltungen (ohne abgesagte, durchgeführte, archivierte). */
export async function upcomingEvents(db: Database, ctx: OrgContext, now = new Date(), limit = 50) {
  return read(db, ctx, (tx) =>
    tx
      .select()
      .from(event)
      .where(and(or(gte(event.endsAt, now), and(sql`${event.endsAt} is null`, gte(event.startsAt, new Date(now.getTime() - 3 * 3600_000)))), notInArray(event.status, ["cancelled", "archived", "completed"])))
      .orderBy(asc(event.startsAt))
      .limit(limit),
  );
}

/** Rückblicke: vergangene oder durchgeführte Veranstaltungen. */
export async function pastEvents(db: Database, ctx: OrgContext, now = new Date(), limit = 100) {
  return read(db, ctx, (tx) =>
    tx
      .select()
      .from(event)
      .where(and(or(lt(event.startsAt, now), eq(event.status, "completed")), notInArray(event.status, ["archived"])))
      .orderBy(desc(event.startsAt))
      .limit(limit),
  );
}

/**
 * Setzt vergangene Veranstaltungen auf «Durchgeführt» (Briefing §15.2).
 * Läuft täglich im Worker; hier im Namen einer Person mit Editor-Recht oder als Aufräumschritt.
 */
export async function completePastEvents(db: Database, ctx: OrgContext, now = new Date()): Promise<number> {
  return execute(db, ctx, { action: "event.edit", objectType: "event" }, async (tx) => {
    const done = await tx
      .update(event)
      .set({ status: "completed", updatedAt: now })
      .where(and(sql`coalesce(${event.endsAt}, ${event.startsAt} + interval '3 hours') < ${now.toISOString()}::timestamptz`, sql`${event.status} in ('approved','scheduled','published','sold_out')`))
      .returning({ id: event.id });
    return { result: done.length, after: { completed: done.map((d) => d.id) } };
  });
}

/** Text-Zusammenfassung einer Veranstaltung als Eingabe für die KI (nur vorhandene Fakten). */
export function eventFacts(e: typeof event.$inferSelect, format: (d: Date) => string): string {
  const lines = [
    `Titel: ${e.title}`,
    e.subtitle && `Untertitel: ${e.subtitle}`,
    `Art: ${e.eventType}`,
    `Datum: ${format(e.startsAt)}${e.endsAt ? ` bis ${format(e.endsAt).split(", ").pop()}` : ""}`,
    e.venue && `Ort: ${e.venue}`,
    e.artists.length ? `Mitwirkende: ${e.artists.join(", ")}` : null,
    e.organizer && `Veranstalter: ${e.organizer}`,
    e.priceText ? `Eintritt: ${e.priceText}` : e.priceAmount ? `Eintritt: ${e.currency} ${e.priceAmount}` : null,
    e.ticketUrl && `Ticketlink: ${e.ticketUrl}`,
    e.registrationUrl && `Anmeldung: ${e.registrationUrl}`,
    e.shortDescription && `Kurzbeschreibung: ${e.shortDescription}`,
    e.description && `Beschreibung: ${e.description}`,
  ];
  return lines.filter(Boolean).join("\n");
}

async function uniqueSlug(tx: Transaction, base: string): Promise<string> {
  let slug = base || "veranstaltung";
  for (let i = 2; i < 100; i++) {
    const [hit] = await tx.select({ id: event.id }).from(event).where(eq(event.slug, slug));
    if (!hit) return slug;
    slug = `${base}-${i}`;
  }
  throw new DomainError("Kein freier Name für die Veranstaltung gefunden.");
}
