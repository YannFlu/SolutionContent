import { mediaKey, readStorage } from "@/lib/site";

/** Liefert veröffentlichte Medien aus (nur was ein Release öffentlich abgelegt hat). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[\w.-]+$/.test(decodeURIComponent(file))) return new Response("Nicht gefunden.", { status: 404 });
  const data = await readStorage(mediaKey(id, decodeURIComponent(file)));
  if (!data) return new Response("Nicht gefunden.", { status: 404 });
  const ext = file.split(".").pop()?.toLowerCase();
  const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "pdf" ? "application/pdf" : "image/jpeg";
  return new Response(new Uint8Array(data), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" } });
}
