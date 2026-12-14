"use server";

import { redirect } from "next/navigation";
import { providerFromEnv } from "@solutioncontent/ai";
import { appDb } from "@solutioncontent/database";
import { assist, createContent, saveWorkingCopy } from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";

export async function quickDraftAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const keywords = String(form.get("keywords") ?? "").trim();
  const type = String(form.get("type") ?? "news");
  if (!keywords) return { error: "Bitte Stichworte eingeben." };
  let id: string;
  try {
    const r = await assist(appDb(), ctx, providerFromEnv(), "content.generate", { keywords, contentType: type });
    id = await createContent(appDb(), ctx, { type, title: r.output.title || "Neuer Entwurf", body: r.output.body });
    await saveWorkingCopy(appDb(), ctx, id, { title: r.output.title || "Neuer Entwurf", body: r.output.body, summary: r.output.summary });
  } catch (e) {
    return toActionState(e);
  }
  redirect(`/inhalte/${id}?ki=1`);
}
