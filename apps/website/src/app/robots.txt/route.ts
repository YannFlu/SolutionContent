import { currentSite } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Staging und Vorschauumgebungen werden nie indexiert (SC_ENVIRONMENT ≠ production). */
export async function GET() {
  const site = await currentSite();
  const prod = process.env.SC_ENVIRONMENT === "production";
  const body = prod ? `User-agent: *\nAllow: /\n\nSitemap: ${site?.site.baseUrl ?? ""}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
