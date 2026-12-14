"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { providerFromEnv } from "@solutioncontent/ai";
import { appDb } from "@solutioncontent/database";
import { assist, changeEventStatus, createContent, createEvent, eventFacts, formatLocal, getEvent, updateEvent, type EventTransition } from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";

const FIELDS = ["title", "subtitle", "eventType", "shortDescription", "description", "organizer", "artists", "startsLocal", "endsLocal", "venue", "priceText", "priceAmount", "ticketUrl", "registrationUrl", "capacity", "contactPerson"];

function fromForm(form: FormData) {
  return Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")]));
}

export async function createEventAction(_: ActionState, form: FormData): Promise<ActionState & { values?: Record<string, string> }> {
  const { ctx } = await requireSession();
  const values = fromForm(form);
  let id: string;
  try {
    id = await createEvent(appDb(), ctx, values);
  } catch (e) {
    return { ...toActionState(e), values };
  }
  redirect(`/veranstaltungen/${id}?neu=1`);
}

export async function updateEventAction(_: ActionState, form: FormData): Promise<ActionState & { values?: Record<string, string> }> {
  const { ctx } = await requireSession();
  const id = String(form.get("id"));
  const values = fromForm(form);
  try {
    await updateEvent(appDb(), ctx, id, values);
  } catch (e) {
    return { ...toActionState(e), values };
  }
  revalidatePath(`/veranstaltungen/${id}`);
  return { ok: true, message: "Gespeichert.", values };
}

export async function eventStatusAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const id = String(form.get("id"));
  try {
    await changeEventStatus(appDb(), ctx, id, String(form.get("t")) as EventTransition);
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath(`/veranstaltungen/${id}`);
  return { ok: true, message: "Status geändert." };
}

export interface Package {
  texts: Record<string, string>;
  missingFacts: string[];
  warnings: string[];
}

/** KI-Kommunikationspaket (Briefing §15.3). Nur Vorschlag, nichts wird veröffentlicht. */
export async function eventPackageAction(id: string): Promise<{ pkg?: Package } & ActionState> {
  const { ctx } = await requireSession();
  try {
    const e = await getEvent(appDb(), ctx, id);
    if (!e) return { error: "Veranstaltung nicht gefunden." };
    const r = await assist(appDb(), ctx, providerFromEnv(), "event.package", { event: eventFacts(e, formatLocal), title: e.title });
    const { missing_facts: _m, ...texts } = r.output;
    return { pkg: { texts, missingFacts: r.missingFacts, warnings: r.warnings } };
  } catch (e) {
    return toActionState(e);
  }
}

/** Übernimmt den Website-Text als Inhalt (Typ Veranstaltung, mit dem Event verknüpft). */
export async function adoptWebsiteTextAction(id: string, title: string, body: string): Promise<ActionState> {
  const { ctx } = await requireSession();
  let contentId: string;
  try {
    contentId = await createContent(appDb(), ctx, { type: "event", title, body, eventId: id });
  } catch (e) {
    return toActionState(e);
  }
  redirect(`/inhalte/${contentId}`);
}
