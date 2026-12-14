import { currentSite } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await currentSite();
  const urls = (site?.pages ?? [])
    .filter((p) => !p.seo.noindex)
    .map((p) => `<url><loc>${site!.site.baseUrl}${p.path}</loc><lastmod>${p.updatedAt.slice(0, 10)}</lastmod></url>`)
    .join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
