"use server";

import { revalidatePath } from "next/cache";
import { appDb, type RoleKey } from "@solutioncontent/database";
import { inviteMember, setMemberActive, setMemberRoles, updateBrand } from "@solutioncontent/core";
import { toActionState, type ActionState } from "@/lib/errors";
import { requireSession } from "@/lib/session";

const BRAND = ["toneOfVoice", "doList", "dontList", "defaultHashtags", "address", "postalCode", "city", "phone", "email", "website"];

export async function updateBrandAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  try {
    await updateBrand(appDb(), ctx, Object.fromEntries(BRAND.map((k) => [k, String(form.get(k) ?? "")])));
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath("/einstellungen");
  return { ok: true, message: "Gespeichert." };
}

export async function inviteAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  try {
    await inviteMember(appDb(), ctx, { name: form.get("name"), email: form.get("email"), roles: form.getAll("roles") });
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath("/einstellungen/benutzer");
  return { ok: true, message: "Person eingeladen. Sie kann sich jetzt mit ihrer E-Mail-Adresse anmelden." };
}

export async function memberAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { ctx } = await requireSession();
  const id = String(form.get("membershipId"));
  try {
    const op = String(form.get("op"));
    if (op === "roles") await setMemberRoles(appDb(), ctx, id, form.getAll("roles").map(String) as RoleKey[]);
    else await setMemberActive(appDb(), ctx, id, op === "activate");
  } catch (e) {
    return toActionState(e);
  }
  revalidatePath("/einstellungen/benutzer");
  return { ok: true, message: "Gespeichert." };
}
