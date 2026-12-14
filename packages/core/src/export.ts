/**
 * Datenexport pro Organisation (Portabilität, Briefing §5): alle redaktionellen
 * Daten als JSON. Medien im Original folgen mit dem Objektspeicher.
 */
import { schema, type Database, type OrgContext } from "@solutioncontent/database";
import { execute } from "./execute";

export async function exportOrganization(db: Database, ctx: OrgContext) {
  return execute(db, ctx, { action: "settings.edit", objectType: "organization", objectId: ctx.organizationId }, async (tx) => {
    const data = {
      exportedAt: new Date().toISOString(),
      format: "solutioncontent-export/1",
      organization: await tx.select().from(schema.organization),
      brandProfile: await tx.select().from(schema.brandProfile),
      content: await tx.select().from(schema.contentItem),
      contentVersions: await tx.select().from(schema.contentVersion),
      events: await tx.select().from(schema.event),
      knowledge: await tx.select().from(schema.knowledgeEntry),
      media: await tx.select().from(schema.mediaAsset),
      approvals: await tx.select().from(schema.approval),
    };
    return { result: data, after: { export: true } };
  });
}
