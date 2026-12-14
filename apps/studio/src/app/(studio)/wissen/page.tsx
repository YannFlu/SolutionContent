import { appDb } from "@solutioncontent/database";
import { formatLocal, KNOWLEDGE_AREAS, listKnowledge } from "@solutioncontent/core";
import { Card, Empty, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { ApproveButton, KnowledgeForm } from "./Forms";

export default async function KnowledgePage() {
  const { ctx, can } = await requireSession();
  const entries = await listKnowledge(appDb(), ctx);
  const now = new Date();
  return (
    <>
      <PageHead eyebrow="Wissensbasis" title="Was die KI wissen darf" lead="Nur freigegebene und gültige Einträge werden der KI mitgegeben. Preise und Konditionen mit Gültigkeitsdatum erfassen." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          {entries.length === 0 ? (
            <Empty>Noch keine Einträge.</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Bereich</th>
                  <th>Eintrag</th>
                  <th>Gültig</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const expired = e.validUntil && e.validUntil < now;
                  return (
                    <tr key={e.id}>
                      <td>{KNOWLEDGE_AREAS[e.area] ?? e.area}</td>
                      <td>
                        <b>{e.title}</b>
                        <p className="whitespace-pre-wrap text-ink-muted">{e.body}</p>
                        {e.sourceNote && <p className="text-xs text-ink-muted">Quelle: {e.sourceNote}</p>}
                      </td>
                      <td>{e.validUntil ? <Pill tone={expired ? "bad" : undefined}>{expired ? "abgelaufen " : "bis "}{formatLocal(e.validUntil).split(",").slice(0, 2).join(",")}</Pill> : "unbefristet"}</td>
                      <td>{e.status === "approved" ? <Pill tone="ok">freigegeben</Pill> : can("knowledge.approve") ? <ApproveButton id={e.id} /> : <Pill>Entwurf</Pill>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {can("knowledge.edit") && (
          <Card title="Neuer Eintrag">
            <KnowledgeForm areas={Object.entries(KNOWLEDGE_AREAS)} />
          </Card>
        )}
      </div>
    </>
  );
}
