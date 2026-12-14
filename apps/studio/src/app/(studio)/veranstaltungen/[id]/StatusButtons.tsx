"use client";

import { useActionState } from "react";
import { eventStatusAction } from "../actions";

export function StatusButtons({ id, transitions }: { id: string; transitions: [string, string][] }) {
  const [state, action, pending] = useActionState(eventStatusAction, {});
  if (transitions.length === 0) return null;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {transitions.map(([t, label]) => (
        <button key={t} name="t" value={t} className={`btn ${t === "approve" ? "" : "btn-ghost"}`} disabled={pending}>
          {label}
        </button>
      ))}
      {state.error && (
        <span role="alert" className="text-sm text-negativ">
          {state.error}
        </span>
      )}
    </form>
  );
}
