import Link from "next/link";
import { appDb } from "@solutioncontent/database";
import { listMedia, type MediaFilter } from "@solutioncontent/core";
import { Card, Empty, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { Upload } from "./Upload";

const FILTERS: [MediaFilter, string][] = [
  ["all", "Alle"],
  ["images", "Bilder"],
  ["documents", "Dokumente"],
  ["missing-alt", "Ohne Alt-Text"],
  ["rights-expiring", "Rechte laufen ab"],
];

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const { ctx, can } = await requireSession();
  const p = await searchParams;
  const filter = (FILTERS.find(([k]) => k === p.filter)?.[0] ?? "all") as MediaFilter;
  const q = (p.q ?? "").slice(0, 100);
  const items = await listMedia(appDb(), ctx, filter, q);
  return (
    <>
      <PageHead eyebrow="Media Studio" title="Medien" lead="Originale bleiben unverändert. Zuschnitte für Website und Social Media folgen mit dem Website Studio." />
      {can("media.upload") && (
        <Card className="mb-4">
          <Upload />
        </Card>
      )}
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Suchen (Name, Titel, Alt-Text, Tag)" className="feld w-72" aria-label="Suchen" />
        <select name="filter" defaultValue={filter} className="feld w-auto" aria-label="Filter">
          {FILTERS.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <button className="btn btn-ghost">Anzeigen</button>
      </form>
      {items.length === 0 ? (
        <Empty>Keine Medien gefunden.</Empty>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
          {items.map((m) => (
            <Link key={m.id} href={`/medien/${m.id}`} className="card p-0 no-underline hover:border-cyan">
              {m.kind === "image" ? (
                <img src={`/medien/datei/${m.id}`} alt={m.altText} className="h-28 w-full bg-surface-alt object-cover" />
              ) : (
                <div className="flex h-28 items-center justify-center bg-surface-alt font-display font-semibold text-navy">PDF</div>
              )}
              <div className="p-2 text-xs">
                <div className="truncate font-semibold text-ink">{m.title || m.filename}</div>
                {m.kind === "image" && !m.altText && <Pill tone="warn">Alt-Text fehlt</Pill>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
