import Link from "next/link";
import { appDb } from "@solutioncontent/database";
import { formatLocal, listPages, listReleasesAndJobs, PAGE_STATUS_LABEL } from "@solutioncontent/core";
import { TEMPLATES } from "@solutioncontent/design";
import { Card, Empty, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { CancelJobButton, NewPageForm, PublishForm, RollbackButton } from "./Forms";

const JOB_LABEL: Record<string, string> = { pending: "geplant", running: "läuft", done: "erledigt", failed: "fehlgeschlagen", cancelled: "abgebrochen" };

export default async function WebsitePage() {
  const { ctx, can } = await requireSession();
  const [pages, { releases, jobs }] = await Promise.all([listPages(appDb(), ctx), listReleasesAndJobs(appDb(), ctx)]);
  const approved = pages.filter((p) => p.draft?.status === "approved").length;
  const websiteUrl = process.env.SC_WEBSITE_PREVIEW_URL;
  return (
    <>
      <PageHead
        eyebrow="Website Studio"
        title="Seiten"
        lead="Texte und Bilder ändern Sie hier. Schriften, Farben und Layout sind durch das Design geschützt."
        actions={
          <>
            {can("website.admin") && (
              <Link href="/website/weiterleitungen" className="btn btn-ghost">
                Weiterleitungen
              </Link>
            )}
            {websiteUrl && (
              <a href={websiteUrl} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                Website ansehen
              </a>
            )}
          </>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          {pages.length === 0 ? (
            <Empty>Noch keine Seiten. Legen Sie eine an oder starten Sie die Migration.</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Seite</th>
                  <th>Adresse</th>
                  <th>Live</th>
                  <th>In Arbeit</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/website/${p.id}`}>{p.draft?.title ?? p.published?.title ?? p.path}</Link>
                      {p.visibility === "hidden" && (
                        <>
                          {" "}
                          <Pill>verborgen</Pill>
                        </>
                      )}
                    </td>
                    <td className="text-xs text-ink-muted">{p.path}</td>
                    <td>{p.published ? <Pill tone="ok">Version {p.published.number}</Pill> : <span className="text-ink-muted">–</span>}</td>
                    <td>{p.draft ? <Pill tone={p.draft.status === "approved" ? "info" : p.draft.status === "in_review" ? "warn" : undefined}>{PAGE_STATUS_LABEL[p.draft.status]}</Pill> : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="space-y-4">
          {can("website.publish") && (
            <Card title="Veröffentlichen">
              <PublishForm approved={approved} />
            </Card>
          )}
          <Card title="Veröffentlichte Stände">
            {releases.length === 0 && <Empty>Noch nichts veröffentlicht.</Empty>}
            {releases.map((r) => (
              <div key={r.number} className="flex justify-between gap-2 border-t border-line py-2 text-sm first:border-t-0">
                <span>
                  <b>Stand {r.number}</b> {r.isCurrent && <Pill tone="ok">live</Pill>}
                  <br />
                  <span className="text-xs text-ink-muted">
                    {formatLocal(r.createdAt)} · {r.pageCount} Seiten · {r.publishedBy}
                    {r.note ? ` · ${r.note}` : ""}
                  </span>
                </span>
                {!r.isCurrent && can("website.publish") && <RollbackButton release={r.number} />}
              </div>
            ))}
          </Card>
          <Card title="Aufträge">
            {jobs.length === 0 && <Empty>Keine Aufträge.</Empty>}
            {jobs.map((j) => (
              <div key={j.id} className="border-t border-line py-2 text-sm first:border-t-0">
                {j.kind === "website.rollback" ? "Zurücksetzen" : "Veröffentlichen"} · {formatLocal(j.runAt)} · <Pill tone={j.status === "failed" ? "bad" : j.status === "done" ? "ok" : undefined}>{JOB_LABEL[j.status]}</Pill>
                {j.status === "pending" && can("website.publish") && (
                  <>
                    {" "}
                    <CancelJobButton job={j.id} />
                  </>
                )}
                {j.lastError && <p className="text-xs text-negativ">{j.lastError}</p>}
              </div>
            ))}
          </Card>
          {can("website.edit") && (
            <Card title="Neue Seite">
              <NewPageForm templates={Object.entries(TEMPLATES).filter(([k]) => k !== "splash").map(([k, t]) => [k, t.label])} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
