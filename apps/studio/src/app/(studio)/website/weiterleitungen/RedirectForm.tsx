"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import { addRedirectAction } from "../actions";

export function RedirectForm() {
  const [state, action, pending] = useActionState(addRedirectAction, {});
  return (
    <form action={action}>
      <Field label="Alte Adresse" name="from">
        <input id="from" name="from" className="feld" placeholder="/alte-seite/" required />
      </Field>
      <Field label="Neue Adresse" name="to">
        <input id="to" name="to" className="feld" placeholder="/neue-seite/" required />
      </Field>
      <Feedback state={state} />
      <button className="btn mt-3" disabled={pending}>
        Speichern
      </button>
    </form>
  );
}
