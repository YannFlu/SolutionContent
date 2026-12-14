import { currentSite } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await currentSite();
  return Response.json({ status: site ? "ok" : "no-release", release: site?.release ?? null }, { status: site ? 200 : 503 });
}
