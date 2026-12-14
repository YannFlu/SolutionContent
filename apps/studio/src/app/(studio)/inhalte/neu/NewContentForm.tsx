"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import { createContentAction } from "../actions";

export function NewContentForm({ types }: { types: [string, string][] }) {
  const [state, action, pending] = useActionState(createContentAction, {});
  return (
    <form action={action} className="card max-w-2xl">
      <Field label="Art des Inhalts" name="type" error={state.fields?.type}>
        <select id="type" name="type" className="feld" defaultValue="news">
          {types.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Titel" name="title" error={state.fields?.title}>
        <input id="title" name="title" className="feld" required aria-invalid={Boolean(state.fields?.title)} />
      </Field>
      <Field label="Text (optional)" name="body" hint="Sie können den Text auch später schreiben oder von der KI vorschlagen lassen.">
        <textarea id="body" name="body" className="feld min-h-40" />
      </Field>
      <Feedback state={state} />
      <div className="mt-4 flex justify-end">
        <button className="btn" disabled={pending}>
          Anlegen
        </button>
      </div>
    </form>
  );
}
