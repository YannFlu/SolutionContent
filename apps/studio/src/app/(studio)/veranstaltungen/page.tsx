import Link from "next/link";
import { appDb } from "@solutioncontent/database";
import { EVENT_STATUS_LABEL, formatLocal, pastEvents, upcomingEvents } from "@solutioncontent/core";
import { Card, Empty, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";

export default async function EventsPage() {
  const { ctx, can } = await requireSession();
  const [upcoming, past] = await Promise.all([upcomingEvents(appDb(), ctx), pastEvents(appDb(), ctx)]);
  return (
    <>
      <PageHead eyebrow="Event Studio" title="Veranstaltungen" actions={can("event.create") && <Link href="/veranstaltungen/neu" className="btn">+ Veranstaltung erfassen</Link>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Kommend (Agenda)">
          {upcoming.length === 0 && <Empty>Keine kommenden Veranstaltungen.</Empty>}
          {upcoming.map((e) => (
            <EventRow key={e.id} id={e.id} title={e.title} when={formatLocal(e.startsAt)} status={EVENT_STATUS_LABEL[e.status]} />
          ))}
        </Card>
        <Card title="Rückblicke">
          {past.length === 0 && <Empty>Noch keine vergangenen Veranstaltungen.</Empty>}
          {past.map((e) => (
            <EventRow key={e.id} id={e.id} title={e.title} when={formatLocal(e.startsAt)} status={EVENT_STATUS_LABEL[e.status]} />
          ))}
        </Card>
      </div>
    </>
  );
}

function EventRow({ id, title, when, status }: { id: string; title: string; when: string; status: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-line py-2 first:border-t-0">
      <span>
        <Link href={`/veranstaltungen/${id}`}>{title}</Link>
        <br />
        <span className="text-xs text-ink-muted">{when}</span>
      </span>
      <Pill>{status}</Pill>
    </div>
  );
}
