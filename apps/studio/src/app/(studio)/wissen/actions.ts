"use server";

import { revalidatePath } from "next/cache";
import { appDb } from "@solutioncontent/database";
import { approveKnowledge, createKnowledge } from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";

export async function createKnowledgeAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  try {
    await createKnowledge(appDb(), ctx, Object.fromEntries(["area", "title", "body", "sourceNote", "validUntil"].map((k) => [k, String(form.get(k) ?? "")])));
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath("/wissen");
  return { ok: true, message: "Eintrag gespeichert. Er wird von der KI erst nach Freigabe verwendet." };
}

export async function approveKnowledgeAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  try {
    await approveKnowledge(appDb(), ctx, String(form.get("id")));
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath("/wissen");
  return { ok: true, message: "Freigegeben." };
}
