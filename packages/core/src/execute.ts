/**
 * Zentrale Ausführung schreibender Aktionen: Rechteprüfung, Aktion und
 * Audit-Eintrag in derselben Transaktion. Scheitert die Aktion, wird auch der
 * Audit-Eintrag verworfen. Verweigerte Zugriffe werden separat protokolliert.
 */
import { schema, withOrganization, type Database, type OrgContext, type Transaction } from "@solutioncontent/database";
import { can, PermissionError, type Action } from "./permissions";
import { rolesInContext } from "./session";

export interface Operation {
  action: Action;
  objectType?: string;
  objectId?: string;
}

export interface Outcome<T> {
  result: T;
  before?: unknown;
  after?: unknown;
  /** Falls die Objekt-ID erst durch die Aktion entsteht. */
  objectId?: string;
  /** Vorschlag der KI (Audit: actor_type = ai) – geschrieben wird trotzdem im Namen der Person. */
  actorType?: "user" | "ai";
}

export async function execute<T>(db: Database, ctx: OrgContext, op: Operation, fn: (tx: Transaction, roles: string[]) => Promise<Outcome<T>>): Promise<T> {
  try {
    return await withOrganization(db, ctx, async (tx) => {
      const roles = await rolesInContext(tx);
      if (!can(roles, op.action)) throw new PermissionError(op.action);
      const r = await fn(tx, roles);
      await tx.insert(schema.auditLog).values({
        organizationId: ctx.organizationId,
        userId: ctx.userId,
        actorType: "user",
        action: op.action,
        objectType: op.objectType ?? null,
        objectId: r.objectId ?? op.objectId ?? null,
        before: r.before ?? null,
        after: r.after ?? null,
        ip: ctx.ip ?? null,
      });
      return r.result;
    });
  } catch (error) {
    if (error instanceof PermissionError) await logDenied(db, ctx, op);
    throw error;
  }
}

/** Liest in der Transaktion des Kontexts (RLS) ohne Rechteprüfung über die Rolle hinaus. */
export function read<T>(db: Database, ctx: OrgContext, fn: (tx: Transaction, roles: string[]) => Promise<T>): Promise<T> {
  return withOrganization(db, ctx, async (tx) => fn(tx, await rolesInContext(tx)));
}

async function logDenied(db: Database, ctx: OrgContext, op: Operation): Promise<void> {
  try {
    await withOrganization(db, ctx, (tx) =>
      tx.insert(schema.auditLog).values({
        organizationId: ctx.organizationId,
        userId: ctx.userId,
        action: "access.denied",
        objectType: op.objectType ?? null,
        objectId: op.objectId ?? null,
        after: { action: op.action },
        ip: ctx.ip ?? null,
      }),
    );
  } catch {
    // Das Protokollieren darf die eigentliche Fehlermeldung nicht verdecken.
  }
}
