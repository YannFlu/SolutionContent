import Link from "next/link";
import { notFound } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { CONTENT_STATUS_LABEL, CONTENT_TYPE_LABEL, contentTransitions, formatLocal, getContent, lineDiff } from "@solutioncontent/core";
import { Card, PageHead, Pill, WithPlaceholders } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { Editor } from "./Editor";
import { StepButton } from "./StepButton";
import { DecisionForm } from "./DecisionForm";

export default async function ContentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ vergleich?: string; ki?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { ctx, can } = await requireSession();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getContent(appDb(), ctx, id);
  if (!data) notFound();
  const { item, versions, approvals, missingFacts } = data;
  const transitions = contentTransitions(item.status);
  const editable = item.status === "draft" && can("content.edit");
  const compare = sp.vergleich ? versions.find((v) => v.number === Number(sp.vergleich)) : undefined;

  return (
    <>
      <PageHead
        eyebrow={`Content Studio · ${CONTENT_TYPE_LABEL[item.type]}`}
        title={item.title}
        lead={
          <>
            <Pill tone={item.status === "in_review" ? "warn" : item.status === "approved" ? "info" : undefined}>{CONTENT_STATUS_LABEL[item.status]}</Pill>{" "}
            {versions[0] ? `Version ${versions[0].number}` : "noch keine Version"} · zuletzt geändert {formatLocal(item.updatedAt)}
          </>
        }
        actions={
          <>
            {can("content.create") && <StepButton id={id} op="duplicate" label="Duplizieren" ghost />}
            {transitions.includes("reopen") && can("content.edit") && <StepButton id={id} op="reopen" label="Neue Bearbeitung" ghost />}
            {transitions.includes("archive") && can("content.archive") && <StepButton id={id} op="archive" label="Archivieren" ghost />}
          </>
        }
      />
      {sp.ki && <p className="ok-hint mb-4">Die KI hat einen Entwurf erstellt. Bitte prüfen und gelb markierte Angaben ergänzen.</p>}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {editable ? (
            <Editor id={id} type={item.type} initial={{ title: item.title, body: item.workingBody, summary: item.workingSummary }} canSubmit={can("content.submit")} />
          ) : (
            <Card title="Text">
              <div className="whitespace-pre-wrap">
                <WithPlaceholders text={item.workingBody || "–"} />
              </div>
              {item.workingSummary && <p className="mt-3 text-sm text-ink-muted">Zusammenfassung: {item.workingSummary}</p>}
            </Card>
          )}

          {item.status === "in_review" && (can("content.approve") || can("content.reject")) && (
            <Card title="Freigabe">
              {missingFacts.length > 0 && <p className="hint mb-2">Achtung: Es fehlen noch Angaben: {missingFacts.join(", ")}</p>}
              <DecisionForm id={id} />
            </Card>
          )}

          {compare && (
            <Card title={`Vergleich: Version ${compare.number} ↔ aktueller Stand`} aside={<Link href={`/inhalte/${id}`}>schliessen</Link>}>
              <div className="border border-line text-sm">
                {lineDiff(`${compare.title}\n\n${compare.body}`, `${item.title}\n\n${item.workingBody}`).map((l, i) => (
                  <div key={i} className={l.kind === "removed" ? "bg-negativ-soft px-2 line-through" : l.kind === "added" ? "bg-positiv-soft px-2" : "px-2"}>
                    {l.text || " "}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card title="Versionen">
            {versions.length === 0 && <p className="text-sm text-ink-muted">Eine Version entsteht beim Speichern einer Version oder beim Einreichen.</p>}
            {versions.map((v) => (
              <div key={v.id} className="border-t border-line py-2 text-sm first:border-t-0">
                <div className="flex justify-between">
                  <b>Version {v.number}</b>
                  <span className="text-xs text-ink-muted">{formatLocal(v.createdAt)}</span>
                </div>
                <div className="text-ink-muted">
                  {v.authorName} · {v.source === "ai" ? "mit KI" : "manuell"}
                  {v.changeNote ? ` · ${v.changeNote}` : ""}
                </div>
                <div className="mt-1 flex gap-2">
                  <Link href={`/inhalte/${id}?vergleich=${v.number}`}>vergleichen</Link>
                  {can("content.edit") && item.status !== "archived" && <StepButton id={id} op="restore" version={v.number} label="wiederherstellen" link />}
                </div>
              </div>
            ))}
          </Card>
          {approvals.length > 0 && (
            <Card title="Freigaben">
              {approvals.map((a, i) => (
                <div key={i} className="border-t border-line py-2 text-sm first:border-t-0">
                  <Pill tone={a.decision === "approved" ? "ok" : "bad"}>{a.decision === "approved" ? "freigegeben" : "zurückgewiesen"}</Pill> {a.decidedByName} · {formatLocal(a.decidedAt)}
                  {a.comment && <p className="mt-1 text-ink-muted">«{a.comment}»</p>}
                </div>
              ))}
            </Card>
          )}
          <Card title="Kanäle">
            <p className="text-sm text-ink-muted">Kanalvarianten (Website, Social Media, Newsletter) folgen in Phase 2–4.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
