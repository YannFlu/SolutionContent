/** Daten für das Dashboard (Briefing §10.2), rollenabhängig. */
import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { schema, type Database, type OrgContext } from "@solutioncontent/database";
import { read } from "./execute";
import { upcomingEvents } from "./events";

const { contentItem, notification } = schema;

export async function dashboard(db: Database, ctx: OrgContext, now = new Date()) {
  const base = await read(db, ctx, async (tx) => {
    const awaitingApproval = await tx
      .select({ id: contentItem.id, title: contentItem.title, type: contentItem.type, updatedAt: contentItem.updatedAt })
      .from(contentItem)
      .where(eq(contentItem.status, "in_review"))
      .orderBy(desc(contentItem.updatedAt))
      .limit(10);
    const drafts = await tx
      .select({ id: contentItem.id, title: contentItem.title, type: contentItem.type, updatedAt: contentItem.updatedAt })
      .from(contentItem)
      .where(eq(contentItem.status, "draft"))
      .orderBy(desc(contentItem.updatedAt))
      .limit(8);
    const recent = await tx
      .select({ id: contentItem.id, title: contentItem.title, status: contentItem.status, updatedAt: contentItem.updatedAt })
      .from(contentItem)
      .where(ne(contentItem.status, "archived"))
      .orderBy(desc(contentItem.updatedAt))
      .limit(6);
    const notifications = await tx
      .select()
      .from(notification)
      .where(and(eq(notification.userId, sql`sc_user_id()`), isNull(notification.readAt)))
      .orderBy(desc(notification.createdAt))
      .limit(10);
    return { awaitingApproval, drafts, recent, notifications };
  });
  const events = await upcomingEvents(db, ctx, now, 5);
  return { ...base, events };
}
