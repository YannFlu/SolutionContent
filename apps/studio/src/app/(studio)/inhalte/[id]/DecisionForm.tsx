"use client";

import { useActionState } from "react";
import { Feedback } from "@/components/Ui";
import { contentStepAction } from "../actions";

export function DecisionForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(contentStepAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <label className="label mt-0" htmlFor="comment">
        Kommentar (beim Zurückweisen nötig)
      </label>
      <textarea id="comment" name="comment" className="feld min-h-16" />
      <Feedback state={state} />
      <div className="mt-3 flex justify-end gap-2">
        <button name="op" value="reject" className="btn btn-danger" disabled={pending}>
          Zurückweisen
        </button>
        <button name="op" value="approve" className="btn" disabled={pending}>
          Freigeben
        </button>
      </div>
    </form>
  );
}
