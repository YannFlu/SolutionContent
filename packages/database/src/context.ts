import { sql } from "drizzle-orm";
import type { Database, Transaction } from "./client";

export interface OrgContext {
  /** Angemeldete Person. */
  userId: string;
  /** Aktive Organisation. Alle Policies der Row Level Security lesen diesen Wert. */
  organizationId: string;
  ip?: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Führt `fn` in einer Transaktion aus, in der die Datenbank Person und
 * Organisation kennt (`set_config(..., true)` gilt nur für die Transaktion,
 * sicher mit Connection-Pooling). Die Rolle `solutioncontent_app` sieht nur
 * Zeilen der aktiven Organisation – und nur, wenn die Person dort aktives
 * Mitglied ist. Ohne Kontext ist nichts sichtbar.
 */
export async function withOrganization<T>(db: Database, ctx: OrgContext, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  if (!UUID.test(ctx.userId)) throw new Error("Ungültige Benutzer-ID im Kontext.");
  if (!UUID.test(ctx.organizationId)) throw new Error("Ungültige Organisations-ID im Kontext.");
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${ctx.userId}, true), set_config('app.organization_id', ${ctx.organizationId}, true)`);
    return fn(tx);
  });
}

export interface LoginUser {
  id: string;
  name: string;
  status: string;
}

/** Sucht die Person für die Anmeldung (SECURITY-DEFINER-Funktion, vor der Anmeldung gibt es keinen Kontext). */
export async function userForLogin(db: Database, email: string, entraOid: string | null): Promise<LoginUser | null> {
  const rows = await db.execute<{ id: string; name: string; status: string }>(
    sql`select id, name, status from sc_user_for_login(${email}, ${entraOid})`,
  );
  return rows[0] ?? null;
}

export interface MembershipInfo {
  organizationId: string;
  slug: string;
  name: string;
  roles: string[];
}

/** Aktive Mitgliedschaften einer aktiven Person (SECURITY-DEFINER-Funktion, liest app.user_id). */
export async function membershipsOf(db: Database, userId: string): Promise<MembershipInfo[]> {
  if (!UUID.test(userId)) return [];
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    const rows = await tx.execute<{ organization_id: string; slug: string; name: string; roles: string[] }>(
      sql`select organization_id, slug, name, roles from sc_my_memberships()`,
    );
    return rows.map((r) => ({ organizationId: r.organization_id, slug: r.slug, name: r.name, roles: r.roles }));
  });
}
