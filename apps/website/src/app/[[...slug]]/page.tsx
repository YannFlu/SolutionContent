import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { PageView } from "@solutioncontent/design/react";
import { currentSite, normalizePath } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug?: string[] }> };

async function resolve(slug?: string[]) {
  const site = await currentSite();
  if (!site) return { site: null, page: null, path: normalizePath(slug) };
  const path = normalizePath(slug);
  return { site, page: site.pages.find((p) => p.path === path) ?? null, path };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { site, page, path } = await resolve(slug);
  if (!site || !page) return { title: "Seite nicht gefunden" };
  const title = page.seo.title || (page.template === "splash" ? `${site.site.name} | Das klingende Haus am Bielersee` : `${page.title} | ${site.site.name}`);
  const url = `${site.site.baseUrl}${path}`;
  return {
    title,
    description: page.seo.description,
    alternates: { canonical: url },
    robots: page.seo.noindex ? { index: false } : undefined,
    openGraph: { title, description: page.seo.description, url, siteName: site.site.name, locale: "de_CH", type: "website" },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { site, page, path } = await resolve(slug);
  if (!site) return <p style={{ padding: 40 }}>Die Website wird eingerichtet.</p>;
  if (!page) {
    const raw = `/${(slug ?? []).join("/")}`;
    const r = site.redirects.find((x) => x.from === path || x.from === raw || x.from === `${raw}/`);
    if (r) (r.status === 302 ? redirect : permanentRedirect)(r.to);
    notFound();
  }
  return <PageView ctx={{ site: site.site, media: site.media, events: site.events }} page={page} />;
}
