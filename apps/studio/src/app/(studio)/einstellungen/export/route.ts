import { appDb } from "@solutioncontent/database";
import { exportOrganization } from "@solutioncontent/core";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const { ctx, ws, can } = await requireSession();
  if (!can("settings.edit")) return new Response("Keine Berechtigung.", { status: 403 });
  const data = await exportOrganization(appDb(), ctx);
  const name = `solutioncontent-${ws.organization.slug}-${new Date().toISOString().slice(0, 10)}.json`;
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
