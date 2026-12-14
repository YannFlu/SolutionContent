import { appDb, databaseReachable } from "@solutioncontent/database";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await databaseReachable(appDb());
  return Response.json({ status: db ? "ok" : "degraded", database: db }, { status: db ? 200 : 503 });
}
