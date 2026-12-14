"use client";

import { useActionState } from "react";
import { Feedback } from "@/components/Ui";
import { quickDraftAction } from "./actions";

/** «Was möchten Sie tun?» – erstellt einen Entwurf aus Stichworten (KI) und öffnet ihn. */
export function AiQuickBox() {
  const [state, action, pending] = useActionState(quickDraftAction, {});
  return (
    <form action={action}>
      <label className="label mt-0" htmlFor="keywords">
        Stichworte für einen neuen Text
      </label>
      <textarea id="keywords" name="keywords" className="feld min-h-16" placeholder="z. B. Winterkonzert, Bläserquintett, Apéro nach dem Konzert" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select name="type" className="feld w-auto" aria-label="Art des Inhalts" defaultValue="news">
          <option value="news">News</option>
          <option value="offer">Angebot</option>
          <option value="review">Rückblick</option>
          <option value="press_release">Medienmitteilung</option>
          <option value="info">Information</option>
        </select>
        <button className="btn btn-ai" disabled={pending}>
          {pending ? "Die KI schreibt …" : "Entwurf mit KI erstellen"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
