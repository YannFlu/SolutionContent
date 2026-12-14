"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { providerFromEnv, type RewriteMode, type TaskKey } from "@solutioncontent/ai";
import { appDb } from "@solutioncontent/database";
import {
  archiveContent,
  assist,
  createContent,
  createVersion,
  decideContent,
  duplicateContent,
  reopenContent,
  restoreVersion,
  saveWorkingCopy,
  submitContent,
} from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";

export async function createContentAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  let id: string;
  try {
    id = await createContent(appDb(), ctx, { type: form.get("type"), title: form.get("title"), body: form.get("body") ?? "" });
  } catch (e) {
    return toActionState(e);
  }
  redirect(`/inhalte/${id}`);
}

/** Autosave aus dem Editor. */
export async function autosaveAction(id: string, data: { title: string; body: string; summary: string }): Promise<ActionState> {
  const { ctx } = await requireSession();
  try {
    await saveWorkingCopy(appDb(), ctx, id, data);
    return { ok: true, message: `Gespeichert ${new Date().toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" })}` };
  } catch (e) {
    return toActionState(e);
  }
}

export interface Suggestion {
  task: TaskKey;
  fields: Record<string, string | string[]>;
  missingFacts: string[];
  warnings: string[];
  executionId: string;
}

export async function suggestAction(input: { task: TaskKey; text?: string; title?: string; keywords?: string; mode?: RewriteMode; contentType?: string }): Promise<{ suggestion?: Suggestion } & ActionState> {
  const { ctx } = await requireSession();
  try {
    const r = await assist(appDb(), ctx, providerFromEnv(), input.task, {
      text: input.text,
      title: input.title,
      keywords: input.keywords,
      mode: input.mode,
      contentType: input.contentType,
    });
    return { suggestion: { task: r.task, fields: r.output as Record<string, string | string[]>, missingFacts: r.missingFacts, warnings: r.warnings, executionId: r.executionId } };
  } catch (e) {
    return toActionState(e);
  }
}

async function step(id: string, fn: () => Promise<unknown>, message: string): Promise<ActionState> {
  try {
    await fn();
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath(`/inhalte/${id}`);
  return { ok: true, message };
}

export async function contentStepAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const id = String(form.get("id"));
  const op = String(form.get("op"));
  const db = appDb();
  if ((op === "version" || op === "submit") && form.has("body")) {
    try {
      await saveWorkingCopy(db, ctx, id, { title: form.get("title"), body: form.get("body"), summary: form.get("summary") ?? "" });
    } catch (e) {
      return toActionState(e);
    }
  }
  switch (op) {
    case "version":
      return step(id, () => createVersion(db, ctx, id, { changeNote: String(form.get("note") ?? "") || undefined }), "Version gespeichert.");
    case "submit":
      return step(id, () => submitContent(db, ctx, id), "Zur Freigabe gesendet.");
    case "approve":
      return step(id, () => decideContent(db, ctx, id, "approve", String(form.get("comment") ?? "")), "Freigegeben.");
    case "reject":
      return step(id, () => decideContent(db, ctx, id, "reject", String(form.get("comment") ?? "")), "Zurückgewiesen.");
    case "reopen":
      return step(id, () => reopenContent(db, ctx, id), "Wieder in Bearbeitung.");
    case "archive":
      return step(id, () => archiveContent(db, ctx, id), "Archiviert.");
    case "restore":
      return step(id, () => restoreVersion(db, ctx, id, Number(form.get("version"))), "Version wiederhergestellt.");
    case "duplicate":
      return duplicate(id);
    default:
      return { error: "Unbekannte Aktion." };
  }
}

async function duplicate(id: string): Promise<ActionState> {
  const { ctx } = await requireSession();
  let copy: string;
  try {
    copy = await duplicateContent(appDb(), ctx, id);
  } catch (e) {
    return toActionState(e);
  }
  redirect(`/inhalte/${copy}`);
}
