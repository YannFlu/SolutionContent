import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/roboto-condensed/300.css";
import "@fontsource/roboto-condensed/400.css";
import "@fontsource/roboto-condensed/500.css";
import "@solutioncontent/design/aarbergerhus.css";
import { notFound } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { previewSnapshot } from "@solutioncontent/core";
import { PageView } from "@solutioncontent/design/react";
import { requireSession } from "@/lib/session";
import { mediaStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

/** Vorschau im echten Design der Website – nur für angemeldete Mitglieder, nie öffentlich. */
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx } = await requireSession();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = await previewSnapshot(appDb(), ctx, id, { storage: mediaStorage(), mediaBase: "/medien/datei" });
  if (!p) notFound();
  return <PageView ctx={{ site: p.snapshot.site, media: p.snapshot.media, events: p.snapshot.events, preview: true }} page={p.page} />;
}
