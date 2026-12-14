import { PageHead } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { createEventAction } from "../actions";
import { EventForm } from "../EventForm";

export default async function NewEventPage() {
  await requireSession();
  return (
    <>
      <PageHead eyebrow="Event Studio" title="Neue Veranstaltung" lead="Nach dem Speichern erstellt die KI auf Wunsch die Texte für Website, Social Media, WhatsApp und Newsletter." />
      <EventForm action={createEventAction} initial={{ eventType: "Konzert", venue: "Aarbergerhus Ligerz" }} submitLabel="Speichern und weiter" />
    </>
  );
}
