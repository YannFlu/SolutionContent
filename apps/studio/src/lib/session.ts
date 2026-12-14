import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { appDb, type OrgContext } from "@solutioncontent/database";
import { can, loadWorkspace, type Action, type Workspace } from "@solutioncontent/core";
import { auth } from "@/auth";
import { currentIp } from "@/lib/request";

export const ORG_COOKIE = "sc_org";

export interface StudioSession {
  ws: Workspace;
  ctx: OrgContext;
  can: (action: Action) => boolean;
}

/**
 * Lädt Person, aktive Organisation und Rollen – bei jedem Aufruf neu, damit
 * Deaktivierungen sofort wirken. Ohne gültige Sitzung: zur Anmeldung.
 */
export const requireSession = cache(async (): Promise<StudioSession> => {
  const s = await auth();
  if (!s?.userId) redirect("/anmelden");
  const preferred = (await cookies()).get(ORG_COOKIE)?.value ?? null;
  const ws = await loadWorkspace(appDb(), s.userId, preferred);
  if (!ws) redirect("/anmelden?fehler=inactive");
  const ctx: OrgContext = { userId: ws.userId, organizationId: ws.organization.organizationId, ip: await currentIp() };
  return { ws, ctx, can: (a) => can(ws.roles, a) };
});
