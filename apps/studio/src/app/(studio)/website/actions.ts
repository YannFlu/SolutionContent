"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { appDb, type PageSeo } from "@solutioncontent/database";
import { addRedirect, cancelJob, createPage, decidePage, discardDraft, requestPublish, requestRollback, saveDraft, setPageVisibility, startDraft, submitPage } from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";

async function run(fn: () => Promise<unknown>, message: string, path = "/website"): Promise<ActionState> {
  try {
    await fn();
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath(path);
  return { ok: true, message };
}

export async function createPageAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  let id: string;
  try {
    id = await createPage(appDb(), ctx, { path: String(form.get("path") ?? ""), title: String(form.get("title") ?? ""), template: String(form.get("template") ?? "long-page") });
  } catch (e) {
    return toActionState(e);
  }
  redirect(`/website/${id}`);
}

export async function saveDraftAction(pageId: string, draft: { title: string; seo: PageSeo; blocks: { type: string; content: unknown }[] }): Promise<ActionState> {
  const { ctx } = await requireSession();
  return run(() => saveDraft(appDb(), ctx, pageId, draft), "Entwurf gespeichert.", `/website/${pageId}`);
}

export async function pageStepAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const id = String(form.get("id"));
  const db = appDb();
  const path = `/website/${id}`;
  switch (String(form.get("op"))) {
    case "edit":
      return run(() => startDraft(db, ctx, id), "Neue Bearbeitung gestartet.", path);
    case "discard":
      return run(() => discardDraft(db, ctx, id), "Entwurf verworfen.", path);
    case "submit":
      return run(() => submitPage(db, ctx, id), "Zur Freigabe gesendet.", path);
    case "approve":
      return run(() => decidePage(db, ctx, id, "approve"), "Freigegeben. Veröffentlicht wird über «Website veröffentlichen».", path);
    case "reject":
      return run(() => decidePage(db, ctx, id, "reject", String(form.get("comment") ?? "")), "Zurückgewiesen.", path);
    case "hide":
      return run(() => setPageVisibility(db, ctx, id, false), "Seite wird beim nächsten Veröffentlichen ausgeblendet.", path);
    case "show":
      return run(() => setPageVisibility(db, ctx, id, true), "Seite wird beim nächsten Veröffentlichen wieder angezeigt.", path);
    default:
      return { error: "Unbekannte Aktion." };
  }
}

export async function publishAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const at = String(form.get("at") ?? "");
  return run(() => requestPublish(appDb(), ctx, { atLocal: at || undefined, note: String(form.get("note") ?? "") || undefined }), at ? "Veröffentlichung geplant." : "Veröffentlichung gestartet. Die Website ist in wenigen Sekunden aktuell.");
}

export async function rollbackAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  return run(() => requestRollback(appDb(), ctx, Number(form.get("release"))), "Zurücksetzen gestartet.");
}

export async function cancelJobAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  return run(() => cancelJob(appDb(), ctx, String(form.get("job"))), "Geplante Veröffentlichung abgebrochen.");
}

export async function addRedirectAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  return run(() => addRedirect(appDb(), ctx, String(form.get("from") ?? ""), String(form.get("to") ?? "")), "Weiterleitung gespeichert.", "/website/weiterleitungen");
}
