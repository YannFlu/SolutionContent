/** Einstellungen: Organisation, Brand Profile, Benutzer und Rollen. */
import { randomUUID } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import { schema, type Database, type OrgContext, type RoleKey } from "@solutioncontent/database";
import { execute, read } from "./execute";
import { DomainError } from "./permissions";
import { brandInput, inviteInput } from "./validation";

const { brandProfile, membership, membershipRole, appUser, organization } = schema;

export const ROLE_LABEL: Record<RoleKey, string> = {
  administrator: "Administrator",
  editor: "Redaktion",
  publisher: "Freigabe",
  viewer: "Lesen",
};

const list = (s: string) =>
  s
    .split(/[\n;]/)
    .map((x) => x.trim())
    .filter(Boolean);

export async function getBrand(db: Database, ctx: OrgContext) {
  return read(db, ctx, async (tx) => {
    const [b] = await tx.select().from(brandProfile).where(eq(brandProfile.organizationId, ctx.organizationId));
    const [o] = await tx.select().from(organization).where(eq(organization.id, ctx.organizationId));
    return { brand: b ?? null, organization: o ?? null };
  });
}

export async function updateBrand(db: Database, ctx: OrgContext, raw: unknown): Promise<void> {
  const i = brandInput.parse(raw);
  await execute(db, ctx, { action: "settings.edit", objectType: "brand_profile", objectId: ctx.organizationId }, async (tx) => {
    const [before] = await tx.select().from(brandProfile).where(eq(brandProfile.organizationId, ctx.organizationId));
    const values = {
      toneOfVoice: i.toneOfVoice,
      doList: list(i.doList),
      dontList: list(i.dontList),
      defaultHashtags: i.defaultHashtags
        .split(/[\s,;]+/)
        .map((h) => h.replace(/^#/, "").toLowerCase())
        .filter(Boolean),
      contact: { address: i.address, postalCode: i.postalCode, city: i.city, phone: i.phone, email: i.email, website: i.website },
      updatedAt: new Date(),
    };
    if (before) await tx.update(brandProfile).set(values).where(eq(brandProfile.organizationId, ctx.organizationId));
    else await tx.insert(brandProfile).values({ ...values, organizationId: ctx.organizationId, designPackage: "starter" });
    return { result: undefined, before, after: values };
  });
}

export async function listMembers(db: Database, ctx: OrgContext) {
  return read(db, ctx, async (tx) => {
    const rows = await tx
      .select({ membershipId: membership.id, userId: appUser.id, name: appUser.name, email: appUser.email, status: membership.status, role: membershipRole.role, lastLoginAt: appUser.lastLoginAt })
      .from(membership)
      .innerJoin(appUser, eq(appUser.id, membership.userId))
      .leftJoin(membershipRole, eq(membershipRole.membershipId, membership.id))
      .orderBy(asc(appUser.name));
    const byId = new Map<string, { membershipId: string; userId: string; name: string; email: string; status: string; roles: RoleKey[]; lastLoginAt: Date | null }>();
    for (const r of rows) {
      const m = byId.get(r.membershipId) ?? { membershipId: r.membershipId, userId: r.userId, name: r.name, email: r.email, status: r.status, roles: [], lastLoginAt: r.lastLoginAt };
      if (r.role) m.roles.push(r.role);
      byId.set(r.membershipId, m);
    }
    return [...byId.values()];
  });
}

/**
 * Lädt eine Person ein. Existiert sie bereits (andere Organisation), wird nur
 * die Mitgliedschaft angelegt. Es wird keine E-Mail verschickt; die Person
 * meldet sich mit ihrer Adresse an.
 */
export async function inviteMember(db: Database, ctx: OrgContext, raw: unknown): Promise<void> {
  const i = inviteInput.parse(raw);
  await execute(db, ctx, { action: "users.manage", objectType: "membership" }, async (tx) => {
    const existing = await tx.execute<{ id: string }>(
      // SECURITY-DEFINER-Funktion: Personen anderer Organisationen sind per RLS unsichtbar.
      sql`select id from sc_user_for_login(${i.email}, null)`,
    );
    let userId = existing[0]?.id;
    if (!userId) {
      // Ohne RETURNING: Die neue Person ist erst nach der Mitgliedschaft sichtbar (RLS).
      userId = randomUUID();
      await tx.insert(appUser).values({ id: userId, email: i.email, name: i.name });
    }
    if (!userId) throw new DomainError("Person konnte nicht angelegt werden.");
    const [already] = await tx.select({ id: membership.id }).from(membership).where(eq(membership.userId, userId));
    if (already) throw new DomainError("Diese Person ist bereits Mitglied.");
    const [m] = await tx.insert(membership).values({ organizationId: ctx.organizationId, userId, invitedBy: ctx.userId }).returning({ id: membership.id });
    if (!m) throw new DomainError("Mitgliedschaft konnte nicht angelegt werden.");
    await tx.insert(membershipRole).values(i.roles.map((role) => ({ membershipId: m.id, organizationId: ctx.organizationId, role })));
    return { result: undefined, objectId: m.id, after: { email: i.email, roles: i.roles } };
  });
}

export async function setMemberRoles(db: Database, ctx: OrgContext, membershipId: string, roles: RoleKey[]): Promise<void> {
  if (roles.length === 0) throw new DomainError("Mindestens eine Rolle ist nötig. Zum Entfernen die Person deaktivieren.");
  await execute(db, ctx, { action: "users.manage", objectType: "membership", objectId: membershipId }, async (tx) => {
    const before = await tx.select({ role: membershipRole.role }).from(membershipRole).where(eq(membershipRole.membershipId, membershipId));
    if (!roles.includes("administrator") && before.some((r) => r.role === "administrator")) await assertNotLastAdmin(tx, membershipId);
    await tx.delete(membershipRole).where(eq(membershipRole.membershipId, membershipId));
    await tx.insert(membershipRole).values(roles.map((role) => ({ membershipId, organizationId: ctx.organizationId, role })));
    return { result: undefined, before: before.map((r) => r.role), after: roles };
  });
}

export async function setMemberActive(db: Database, ctx: OrgContext, membershipId: string, active: boolean): Promise<void> {
  await execute(db, ctx, { action: "users.manage", objectType: "membership", objectId: membershipId }, async (tx) => {
    const [m] = await tx.select().from(membership).where(eq(membership.id, membershipId));
    if (!m) throw new DomainError("Mitglied nicht gefunden.");
    if (!active && m.userId === ctx.userId) throw new DomainError("Sie können sich nicht selbst deaktivieren.");
    if (!active) await assertNotLastAdmin(tx, membershipId);
    await tx.update(membership).set({ status: active ? "active" : "deactivated" }).where(eq(membership.id, membershipId));
    return { result: undefined, before: { status: m.status }, after: { status: active ? "active" : "deactivated" } };
  });
}

async function assertNotLastAdmin(tx: Parameters<Parameters<Database["transaction"]>[0]>[0], membershipId: string) {
  const admins = await tx
    .select({ id: membership.id })
    .from(membership)
    .innerJoin(membershipRole, eq(membershipRole.membershipId, membership.id))
    .where(and(eq(membership.status, "active"), eq(membershipRole.role, "administrator")));
  if (admins.length <= 1 && admins[0]?.id === membershipId) throw new DomainError("Die letzte Administratorin bzw. der letzte Administrator kann nicht entfernt werden.");
}
