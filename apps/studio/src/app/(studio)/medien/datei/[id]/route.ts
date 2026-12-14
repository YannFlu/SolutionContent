import { appDb } from "@solutioncontent/database";
import { getMedia } from "@solutioncontent/core";
import { requireSession } from "@/lib/session";
import { mediaStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Liefert ein Original aus – nur für Mitglieder der Organisation (RLS), mit restriktiven Headern. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Nicht gefunden.", { status: 404 });
  const { ctx } = await requireSession();
  const m = await getMedia(appDb(), ctx, id);
  if (!m) return new Response("Nicht gefunden.", { status: 404 });
  const data = await mediaStorage().get(m.storageKey);
  if (!data) return new Response("Datei fehlt im Speicher.", { status: 404 });
  return new Response(Buffer.from(data), {
    headers: {
      "Content-Type": m.mime,
      "Content-Disposition": `${m.kind === "image" ? "inline" : "attachment"}; filename="${encodeURIComponent(m.filename)}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, max-age=300",
    },
  });
}
