import Link from "next/link";
import { appDb, type ContentStatus, type ContentType } from "@solutioncontent/database";
import { CONTENT_STATUS_LABEL, CONTENT_TYPE_LABEL, formatLocal, listContent } from "@solutioncontent/core";
import { Empty, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";

const TONE: Partial<Record<ContentStatus, "ok" | "warn" | "info" | "bad">> = { in_review: "warn", approved: "info", published: "ok", failed: "bad" };

export default async function ContentListPage({ searchParams }: { searchParams: Promise<{ typ?: string; status?: string }> }) {
  const { ctx, can } = await requireSession();
  const p = await searchParams;
  const type = p.typ && p.typ in CONTENT_TYPE_LABEL ? (p.typ as ContentType) : undefined;
  const status = p.status && p.status in CONTENT_STATUS_LABEL ? (p.status as ContentStatus) : undefined;
  const rows = await listContent(appDb(), ctx, { type, status });
  return (
    <>
      <PageHead eyebrow="Content Studio" title="Alle Inhalte" actions={can("content.create") && <Link href="/inhalte/neu" className="btn">+ Neuer Inhalt</Link>} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <select name="typ" defaultValue={type ?? ""} className="feld w-auto" aria-label="Typ">
          <option value="">Alle Typen</option>
          {Object.entries(CONTENT_TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status ?? ""} className="feld w-auto" aria-label="Status">
          <option value="">Alle Status (ohne Archiv)</option>
          {Object.entries(CONTENT_STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="btn btn-ghost">Filtern</button>
      </form>
      {rows.length === 0 ? (
        <Empty>Keine Inhalte gefunden.</Empty>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Titel</th>
              <th>Typ</th>
              <th>Status</th>
              <th>Verantwortlich</th>
              <th>Geändert</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/inhalte/${r.id}`}>{r.title}</Link>
                </td>
                <td>{CONTENT_TYPE_LABEL[r.type]}</td>
                <td>
                  <Pill tone={TONE[r.status]}>{CONTENT_STATUS_LABEL[r.status]}</Pill>
                </td>
                <td>{r.ownerName ?? "–"}</td>
                <td>{formatLocal(r.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
