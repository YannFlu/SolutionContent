"use server";

import { revalidatePath } from "next/cache";
import { appDb } from "@solutioncontent/database";
import { archiveMedia, updateMediaMeta, uploadMedia } from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";
import { mediaStorage } from "@/lib/storage";

export async function uploadAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Bitte mindestens eine Datei auswählen." };
  if (files.length > 20) return { error: "Höchstens 20 Dateien auf einmal." };
  const notes: string[] = [];
  try {
    for (const f of files) {
      const r = await uploadMedia(appDb(), ctx, mediaStorage(), { filename: f.name, data: new Uint8Array(await f.arrayBuffer()) });
      if (r.duplicateOf) notes.push(`«${f.name}» war bereits vorhanden – trotzdem gespeichert.`);
    }
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath("/medien");
  return { ok: true, message: [`${files.length} Datei(en) hochgeladen. Bitte Alt-Text und Rechte ergänzen.`, ...notes].join(" ") };
}

export async function metaAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const id = String(form.get("id"));
  try {
    if (form.get("op") === "archive") await archiveMedia(appDb(), ctx, id);
    else await updateMediaMeta(appDb(), ctx, id, Object.fromEntries(["title", "altText", "tags", "photographer", "copyright", "license", "rightsExpireAt"].map((k) => [k, String(form.get(k) ?? "")])));
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath(`/medien/${id}`);
  return { ok: true, message: form.get("op") === "archive" ? "Archiviert." : "Gespeichert." };
}
