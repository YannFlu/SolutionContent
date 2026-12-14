/** Audit Log lesen (nur Administratoren; RLS erzwingt es zusätzlich). */
import { desc, eq } from "drizzle-orm";
import { schema, type Database, type OrgContext } from "@solutioncontent/database";
import { read } from "./execute";
import { can, PermissionError } from "./permissions";

export async function auditEntries(db: Database, ctx: OrgContext, limit = 200) {
  return read(db, ctx, async (tx, roles) => {
    if (!can(roles, "audit.read")) throw new PermissionError("audit.read");
    return tx
      .select({
        id: schema.auditLog.id,
        createdAt: schema.auditLog.createdAt,
        action: schema.auditLog.action,
        actorType: schema.auditLog.actorType,
        objectType: schema.auditLog.objectType,
        objectId: schema.auditLog.objectId,
        userName: schema.appUser.name,
      })
      .from(schema.auditLog)
      .leftJoin(schema.appUser, eq(schema.appUser.id, schema.auditLog.userId))
      .orderBy(desc(schema.auditLog.createdAt))
      .limit(limit);
  });
}
