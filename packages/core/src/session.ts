import { and, eq, sql } from "drizzle-orm";
import { membershipsOf, schema, userForLogin, withOrganization, type Database, type MembershipInfo, type Transaction } from "@solutioncontent/database";

/** Rollen der angemeldeten Person in der aktiven Organisation (aus dem DB-Kontext). */
export async function rolesInContext(tx: Transaction): Promise<string[]> {
  const rows = await tx
    .select({ role: schema.membershipRole.role })
    .from(schema.membershipRole)
    .innerJoin(schema.membership, eq(schema.membership.id, schema.membershipRole.membershipId))
    .where(and(eq(schema.membership.userId, sql`sc_user_id()`), eq(schema.membership.status, "active")));
  return rows.map((r) => r.role);
}

export type LoginResult = { ok: true; userId: string; name: string } | { ok: false; reason: "unknown" | "inactive" | "no-membership" };

/**
 * Prüft eine Anmeldung: Nur eingeladene, aktive Personen mit mindestens einer
 * aktiven Mitgliedschaft. Erfolgreiche Anmeldungen stehen im Audit Log.
 */
export async function checkLogin(db: Database, input: { email: string | null; entraOid: string | null; ip?: string | null }): Promise<LoginResult> {
  const email = (input.email ?? "").trim().toLowerCase();
  if (!email && !input.entraOid) return { ok: false, reason: "unknown" };
  const user = await userForLogin(db, email, input.entraOid);
  if (!user) return { ok: false, reason: "unknown" };
  if (user.status !== "active") return { ok: false, reason: "inactive" };
  const memberships = await membershipsOf(db, user.id);
  const first = memberships[0];
  if (!first) return { ok: false, reason: "no-membership" };
  await withOrganization(db, { userId: user.id, organizationId: first.organizationId }, async (tx) => {
    await tx.insert(schema.auditLog).values({ organizationId: first.organizationId, userId: user.id, action: "session.login", ip: input.ip ?? null });
    await tx.update(schema.appUser).set({ lastLoginAt: new Date() }).where(eq(schema.appUser.id, user.id));
  });
  return { ok: true, userId: user.id, name: user.name };
}

export interface Workspace {
  userId: string;
  userName: string;
  organization: MembershipInfo;
  memberships: MembershipInfo[];
  roles: string[];
}

/**
 * Lädt den Arbeitsbereich: aktive Organisation (gewünscht oder erste) und
 * Rollen. Wird bei jedem Seitenaufruf neu geprüft – Deaktivierungen wirken sofort.
 */
export async function loadWorkspace(db: Database, userId: string, preferredOrg?: string | null): Promise<Workspace | null> {
  const memberships = await membershipsOf(db, userId);
  const org = memberships.find((m) => m.organizationId === preferredOrg || m.slug === preferredOrg) ?? memberships[0];
  if (!org) return null;
  const name = await withOrganization(db, { userId, organizationId: org.organizationId }, async (tx) => {
    const [u] = await tx.select({ name: schema.appUser.name }).from(schema.appUser).where(eq(schema.appUser.id, userId));
    return u?.name ?? "";
  });
  return { userId, userName: name, organization: org, memberships, roles: org.roles };
}
