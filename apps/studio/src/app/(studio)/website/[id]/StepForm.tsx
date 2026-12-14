"use client";

import { useActionState } from "react";
import { Feedback } from "@/components/Ui";
import { pageStepAction } from "../actions";

export function StepForm({ id, steps, withComment }: { id: string; steps: [string, string, boolean?][]; withComment?: boolean }) {
  const [state, action, pending] = useActionState(pageStepAction, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      {withComment && <textarea name="comment" className="feld min-h-14" placeholder="Kommentar (beim Zurückweisen nötig)" aria-label="Kommentar" />}
      <div className="flex flex-wrap gap-2">
        {steps.map(([op, label, primary]) => (
          <button key={op} name="op" value={op} className={`btn btn-sm ${primary ? "" : "btn-ghost"}`} disabled={pending}>
            {label}
          </button>
        ))}
      </div>
      <Feedback state={state} />
    </form>
  );
}
