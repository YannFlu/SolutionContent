import { notFound } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { EVENT_STATUS_LABEL, EVENT_TRANSITION_LABEL, eventTransitions, formatLocal, formatLocalInput, getEvent } from "@solutioncontent/core";
import { Card, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { updateEventAction } from "../actions";
import { EventForm } from "../EventForm";
import { PackagePanel } from "./PackagePanel";
import { StatusButtons } from "./StatusButtons";

export default async function EventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ neu?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { ctx, can } = await requireSession();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const e = await getEvent(appDb(), ctx, id);
  if (!e) notFound();
  const initial: Record<string, string> = {
    title: e.title,
    subtitle: e.subtitle ?? "",
    eventType: e.eventType,
    shortDescription: e.shortDescription,
    description: e.description,
    organizer: e.organizer ?? "",
    artists: e.artists.join(", "),
    startsLocal: formatLocalInput(e.startsAt),
    endsLocal: e.endsAt ? formatLocalInput(e.endsAt) : "",
    venue: e.venue ?? "",
    priceText: e.priceText ?? "",
    priceAmount: e.priceAmount ?? "",
    ticketUrl: e.ticketUrl ?? "",
    registrationUrl: e.registrationUrl ?? "",
    capacity: e.capacity?.toString() ?? "",
    contactPerson: e.contactPerson ?? "",
  };
  const transitions = eventTransitions(e.status).filter((t) => (t === "approve" ? can("event.approve") : can("event.edit")));
  return (
    <>
      <PageHead
        eyebrow="Event Studio"
        title={e.title}
        lead={
          <>
            <Pill>{EVENT_STATUS_LABEL[e.status]}</Pill> {formatLocal(e.startsAt)}
            {e.venue ? ` · ${e.venue}` : ""}
          </>
        }
        actions={<StatusButtons id={id} transitions={transitions.map((t) => [t, EVENT_TRANSITION_LABEL[t]])} />}
      />
      {sp.neu && <p className="ok-hint mb-4">Gespeichert. Jetzt können Sie das Kommunikationspaket erstellen lassen (Schritt 3).</p>}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div>{can("event.edit") && e.status !== "archived" ? <EventForm action={updateEventAction} initial={initial} id={id} submitLabel="Speichern" /> : <Card title="Details">{e.description || e.shortDescription || "–"}</Card>}</div>
        <div>
          <Card title="3 · Kommunikation" aside={<Pill tone="info">KI-Vorschlag</Pill>}>
            <PackagePanel id={id} title={e.title} canUseAi={can("ai.use")} canCreate={can("content.create")} />
          </Card>
        </div>
      </div>
    </>
  );
}
