/**
 * Content-Lifecycle (Briefing §26, DATA_MODEL §4.1) als reine Funktionen.
 * Publikationsstatus (scheduled … published) setzt ab Phase 2/3 der Worker.
 */
import type { ContentStatus, EventStatus } from "@solutioncontent/database";

export type ContentTransition = "submit" | "approve" | "reject" | "archive" | "reopen";

const CONTENT: Record<ContentTransition, { from: ContentStatus[]; to: ContentStatus }> = {
  submit: { from: ["draft"], to: "in_review" },
  approve: { from: ["in_review"], to: "approved" },
  reject: { from: ["in_review"], to: "draft" },
  archive: { from: ["draft", "approved", "published", "failed"], to: "archived" },
  // Eine neue Bearbeitung nach Freigabe oder Veröffentlichung beginnt wieder als Entwurf;
  // die veröffentlichte Version bleibt live.
  reopen: { from: ["approved", "published", "partially_published", "failed"], to: "draft" },
};

export function nextContentStatus(current: ContentStatus, t: ContentTransition): ContentStatus | null {
  const rule = CONTENT[t];
  return rule.from.includes(current) ? rule.to : null;
}

export function contentTransitions(current: ContentStatus): ContentTransition[] {
  return (Object.keys(CONTENT) as ContentTransition[]).filter((t) => CONTENT[t].from.includes(current));
}

/** Vier-Augen-Prinzip: Wer eingereicht hat, darf nicht selbst freigeben (wenn eingeschaltet). */
export function mayApprove(opts: { requireFourEyes: boolean; submittedBy: string | null; approver: string }): boolean {
  return !opts.requireFourEyes || opts.submittedBy !== opts.approver;
}

export type EventTransition = "start" | "approve" | "sold_out" | "cancel" | "complete" | "archive" | "reopen";

const EVENT: Record<EventTransition, { from: EventStatus[]; to: EventStatus }> = {
  start: { from: ["draft"], to: "in_progress" },
  approve: { from: ["draft", "in_progress"], to: "approved" },
  sold_out: { from: ["approved", "scheduled", "published"], to: "sold_out" },
  cancel: { from: ["draft", "in_progress", "approved", "scheduled", "published", "sold_out"], to: "cancelled" },
  complete: { from: ["approved", "scheduled", "published", "sold_out"], to: "completed" },
  archive: { from: ["completed", "cancelled"], to: "archived" },
  reopen: { from: ["approved", "cancelled"], to: "in_progress" },
};

export function nextEventStatus(current: EventStatus, t: EventTransition): EventStatus | null {
  const rule = EVENT[t];
  return rule.from.includes(current) ? rule.to : null;
}

export function eventTransitions(current: EventStatus): EventTransition[] {
  return (Object.keys(EVENT) as EventTransition[]).filter((t) => EVENT[t].from.includes(current));
}

/** Agenda: nur kommende Veranstaltungen, die nicht abgesagt oder archiviert sind. */
export function isUpcoming(e: { startsAt: Date; endsAt: Date | null; status: EventStatus }, now = new Date()): boolean {
  const end = e.endsAt ?? new Date(e.startsAt.getTime() + 3 * 60 * 60 * 1000);
  return end >= now && !["cancelled", "archived", "completed"].includes(e.status);
}
