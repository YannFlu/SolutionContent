"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import { approveKnowledgeAction, createKnowledgeAction } from "./actions";

export function KnowledgeForm({ areas }: { areas: [string, string][] }) {
  const [state, action, pending] = useActionState(createKnowledgeAction, {});
  return (
    <form action={action}>
      <Field label="Bereich" name="area" error={state.fields?.area}>
        <select id="area" name="area" className="feld">
          {areas.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Titel" name="title" error={state.fields?.title}>
        <input id="title" name="title" className="feld" required />
      </Field>
      <Field label="Inhalt (Fakten)" name="body" error={state.fields?.body}>
        <textarea id="body" name="body" className="feld min-h-28" required />
      </Field>
      <Field label="Quelle" name="sourceNote" hint="z. B. Preisliste 2026, Website, Stiftungsurkunde">
        <input id="sourceNote" name="sourceNote" className="feld" />
      </Field>
      <Field label="Gültig bis (optional)" name="validUntil">
        <input id="validUntil" name="validUntil" type="date" className="feld" />
      </Field>
      <Feedback state={state} />
      <button className="btn mt-3" disabled={pending}>
        Speichern
      </button>
    </form>
  );
}

export function ApproveButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(approveKnowledgeAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-sm" disabled={pending}>
        Freigeben
      </button>
      {state.error && <span className="ml-2 text-sm text-negativ">{state.error}</span>}
    </form>
  );
}
