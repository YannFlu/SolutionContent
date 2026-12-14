"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import { cancelJobAction, createPageAction, publishAction, rollbackAction } from "./actions";

export function PublishForm({ approved }: { approved: number }) {
  const [state, action, pending] = useActionState(publishAction, {});
  return (
    <form action={action}>
      <p className="mb-2 text-sm">
        <b>{approved}</b> freigegebene Seite(n) warten auf die Veröffentlichung.
      </p>
      <Field label="Zeitpunkt (leer = sofort, Europe/Zurich)" name="at">
        <input id="at" name="at" type="datetime-local" className="feld" />
      </Field>
      <Field label="Notiz (optional)" name="note">
        <input id="note" name="note" className="feld" />
      </Field>
      <Feedback state={state} />
      <button className="btn mt-3 w-full" disabled={pending}>
        Website veröffentlichen
      </button>
    </form>
  );
}

export function RollbackButton({ release }: { release: number }) {
  const [state, action, pending] = useActionState(rollbackAction, {});
  return (
    <form action={action} className="inline">
      <input type="hidden" name="release" value={release} />
      <button className="cursor-pointer text-cyan-text underline" disabled={pending}>
        zurücksetzen
      </button>
      {state.error && <span className="ml-1 text-negativ">{state.error}</span>}
    </form>
  );
}

export function CancelJobButton({ job }: { job: string }) {
  const [state, action, pending] = useActionState(cancelJobAction, {});
  return (
    <form action={action} className="inline">
      <input type="hidden" name="job" value={job} />
      <button className="cursor-pointer text-cyan-text underline" disabled={pending}>
        abbrechen
      </button>
      {state.error && <span className="ml-1 text-negativ">{state.error}</span>}
    </form>
  );
}

export function NewPageForm({ templates }: { templates: [string, string][] }) {
  const [state, action, pending] = useActionState(createPageAction, {});
  return (
    <form action={action}>
      <Field label="Titel" name="title">
        <input id="title" name="title" className="feld" required />
      </Field>
      <Field label="Adresse" name="path" hint="z. B. /sommerkonzerte/">
        <input id="path" name="path" className="feld" required placeholder="/neue-seite/" />
      </Field>
      <Field label="Vorlage" name="template">
        <select id="template" name="template" className="feld" defaultValue="long-page">
          {templates.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Feedback state={state} />
      <button className="btn mt-3" disabled={pending}>
        Seite anlegen
      </button>
    </form>
  );
}
