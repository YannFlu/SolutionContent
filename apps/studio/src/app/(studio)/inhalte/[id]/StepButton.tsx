"use client";

import { useActionState } from "react";
import { contentStepAction } from "../actions";

export function StepButton({ id, op, label, ghost, link, version }: { id: string; op: string; label: string; ghost?: boolean; link?: boolean; version?: number }) {
  const [state, action, pending] = useActionState(contentStepAction, {});
  return (
    <form action={action} className="inline">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      {version != null && <input type="hidden" name="version" value={version} />}
      <button className={link ? "cursor-pointer text-cyan-text underline" : `btn ${ghost ? "btn-ghost" : ""}`} disabled={pending}>
        {label}
      </button>
      {state.error && (
        <span role="alert" className="ml-2 text-sm text-negativ">
          {state.error}
        </span>
      )}
    </form>
  );
}
