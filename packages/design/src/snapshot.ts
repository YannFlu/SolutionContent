/**
 * Format des veröffentlichten Website-Stands (ADR-0003). Ein Release ist
 * unveränderlich; die Website liest nur Releases, nie Entwürfe.
 */
import type { Block } from "./blocks";

export interface NavNode {
  label: string;
  href: string;
  children: NavNode[];
}

export interface SnapshotPage {
  path: string;
  title: string;
  template: string;
  seo: { title?: string; description?: string; noindex?: boolean; ogImage?: string };
  blocks: Block[];
  updatedAt: string;
}

export interface SnapshotEvent {
  slug: string;
  title: string;
  eventType: string;
  startsAt: string;
  endsAt: string | null;
  venue: string | null;
  shortDescription: string;
  priceText: string | null;
  ticketUrl: string | null;
  status: string;
  /** Pfad der zugehörigen Seite, falls vorhanden. */
  path: string | null;
  image: { src: string; alt: string } | null;
}

export interface SnapshotMedia {
  id: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  mime: string;
  filename: string;
}

export interface SiteSnapshot {
  format: "solutioncontent-site/1";
  release: number;
  createdAt: string;
  site: {
    name: string;
    baseUrl: string;
    design: string;
    contact: { address?: string; postalCode?: string; city?: string; phone?: string; email?: string; website?: string };
    nav: NavNode[];
    footerNav: NavNode[];
    timezone: string;
  };
  pages: SnapshotPage[];
  redirects: { from: string; to: string; status: number }[];
  events: SnapshotEvent[];
  media: SnapshotMedia[];
}

export interface CurrentPointer {
  release: number;
  key: string;
  publishedAt: string;
}

export const snapshotKeys = (orgId: string) => ({
  current: `sites/${orgId}/current.json`,
  release: (n: number) => `sites/${orgId}/releases/${String(n).padStart(6, "0")}/site.json`,
  media: (mediaId: string, filename: string) => `sites/${orgId}/media/${mediaId}/${filename}`,
});

/** Agenda: kommende Veranstaltungen zum Zeitpunkt der Anzeige (nicht der Veröffentlichung). */
export function selectEvents(events: SnapshotEvent[], mode: "upcoming" | "past", limit: number, now = new Date()): SnapshotEvent[] {
  const end = (e: SnapshotEvent) => new Date(e.endsAt ?? new Date(new Date(e.startsAt).getTime() + 3 * 3600_000).toISOString());
  const upcoming = (e: SnapshotEvent) => end(e) >= now && !["cancelled", "completed", "archived"].includes(e.status);
  const list = mode === "upcoming" ? events.filter(upcoming).sort((a, b) => a.startsAt.localeCompare(b.startsAt)) : events.filter((e) => !upcoming(e)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return list.slice(0, limit);
}
