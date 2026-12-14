import Link from "next/link";
import { appDb } from "@solutioncontent/database";
import { CONTENT_STATUS_LABEL, CONTENT_TYPE_LABEL, dashboard, EVENT_STATUS_LABEL, formatLocal } from "@solutioncontent/core";
import { Card, Empty, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { AiQuickBox } from "./AiQuickBox";

export default async function DashboardPage() {
  const { ws, ctx, can } = await requireSession();
  const d = await dashboard(appDb(), ctx);
  const firstName = ws.userName.split(" ")[0];
  return (
    <>
      <PageHead eyebrow={`Guten Tag, ${firstName}`} title="Was möchten Sie heute tun?" />
      {can("content.create") && (
        <div className="mb-6 grid gap-3 md:grid-cols-4">
          {[
            ["/veranstaltungen/neu", "Veranstaltung erfassen", "und Texte für alle Kanäle vorbereiten"],
            ["/inhalte/neu", "Neuer Inhalt", "News, Angebot, Information …"],
            ["/medien", "Bild hochladen", "mit Alt-Text und Rechten"],
            ["/wissen", "Wissensbasis", "Fakten für die KI pflegen"],
          ].map(([href, t, s]) => (
            <Link key={href} href={href!} className="card no-underline hover:border-cyan">
              <b className="block text-navy">{t}</b>
              <span className="text-sm text-ink-muted">{s}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        {can("ai.use") && (
          <Card title="KI-Assistent" aside={<Pill tone="info">macht nur Vorschläge</Pill>} className="lg:col-span-3">
            <AiQuickBox />
          </Card>
        )}
        <Card title="Wartet auf Freigabe" aside={<Pill tone={d.awaitingApproval.length ? "warn" : undefined}>{d.awaitingApproval.length}</Pill>}>
          {d.awaitingApproval.length === 0 && <Empty>Nichts offen.</Empty>}
          {d.awaitingApproval.map((c) => (
            <Row key={c.id} href={`/inhalte/${c.id}`} title={c.title} meta={CONTENT_TYPE_LABEL[c.type]} />
          ))}
        </Card>
        <Card title="Nächste Veranstaltungen">
          {d.events.length === 0 && <Empty>Keine kommenden Veranstaltungen.</Empty>}
          {d.events.map((e) => (
            <Row key={e.id} href={`/veranstaltungen/${e.id}`} title={e.title} meta={`${formatLocal(e.startsAt)} · ${EVENT_STATUS_LABEL[e.status]}`} />
          ))}
        </Card>
        <Card title="Benachrichtigungen">
          {d.notifications.length === 0 && <Empty>Keine neuen Benachrichtigungen.</Empty>}
          {d.notifications.map((n) => (
            <Row key={n.id} href={n.link ?? "/"} title={n.title} meta={formatLocal(n.createdAt)} />
          ))}
        </Card>
        <Card title="Entwürfe">
          {d.drafts.length === 0 && <Empty>Keine Entwürfe.</Empty>}
          {d.drafts.map((c) => (
            <Row key={c.id} href={`/inhalte/${c.id}`} title={c.title} meta={CONTENT_TYPE_LABEL[c.type]} />
          ))}
        </Card>
        <Card title="Zuletzt bearbeitet">
          {d.recent.map((c) => (
            <Row key={c.id} href={`/inhalte/${c.id}`} title={c.title} meta={CONTENT_STATUS_LABEL[c.status]} />
          ))}
        </Card>
        <Card title="Kanäle">
          <p className="text-sm">
            Website <Pill>Phase 2</Pill> · Facebook, Instagram, LinkedIn <Pill>Phase 3</Pill> · Newsletter <Pill>Phase 4</Pill>
          </p>
          <p className="mt-2 text-sm text-ink-muted">Bis dahin erstellt das Event Studio die Texte für alle Kanäle zum Kopieren.</p>
        </Card>
      </div>
    </>
  );
}

function Row({ href, title, meta }: { href: string; title: string; meta: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-line py-2 first:border-t-0">
      <Link href={href}>{title}</Link>
      <span className="shrink-0 text-xs text-ink-muted">{meta}</span>
    </div>
  );
}
