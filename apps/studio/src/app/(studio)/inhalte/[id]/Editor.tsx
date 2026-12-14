"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { RewriteMode, TaskKey } from "@solutioncontent/ai";
import { Feedback, WithPlaceholders } from "@/components/Ui";
import { autosaveAction, contentStepAction, suggestAction, type Suggestion } from "../actions";

type Draft = { title: string; body: string; summary: string };

const REWRITES: [RewriteMode, string][] = [
  ["improve", "Verbessern"],
  ["shorten", "Kürzen"],
  ["expand", "Erweitern"],
  ["correct", "Rechtschreibung"],
  ["warm", "Herzlicher"],
  ["formal", "Sachlicher"],
];

/**
 * Editor mit automatischem Speichern (2 s nach der letzten Eingabe) und
 * KI-Vorschlägen. Ein Vorschlag ändert nichts, bis die Person «Übernehmen» wählt.
 */
export function Editor({ id, type, initial, canSubmit }: { id: string; type: string; initial: Draft; canSubmit: boolean }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [saved, setSaved] = useState<string>("");
  const [saveError, setSaveError] = useState<string>("");
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [aiError, setAiError] = useState<string>("");
  const [aiPending, startAi] = useTransition();
  const [keywords, setKeywords] = useState("");
  const [stepState, stepAction, stepPending] = useActionState(contentStepAction, {});
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaved("Ungespeicherte Änderungen …");
    const t = setTimeout(async () => {
      const r = await autosaveAction(id, draft);
      setSaveError(r.error ?? "");
      setSaved(r.message ?? "");
    }, 2000);
    return () => clearTimeout(t);
  }, [draft, id]);

  const missing = [...new Set([...`${draft.title}\n${draft.body}`.matchAll(/\[\[FEHLT:\s*([^\]]+?)\s*\]\]/g)].map((m) => m[1]))];

  function ask(task: TaskKey, extra: { mode?: RewriteMode; keywords?: string } = {}) {
    setAiError("");
    startAi(async () => {
      const r = await suggestAction({ task, text: draft.body, title: draft.title, contentType: type, ...extra });
      if (r.error) setAiError(r.error);
      setSuggestion(r.suggestion ?? null);
    });
  }

  function apply(s: Suggestion) {
    const f = s.fields as Record<string, string>;
    if (s.task === "content.generate") setDraft({ title: f.title || draft.title, body: f.body ?? draft.body, summary: f.summary ?? draft.summary });
    if (s.task === "content.rewrite") setDraft({ ...draft, body: f.body ?? draft.body });
    if (s.task === "content.summarize") setDraft({ ...draft, summary: f.summary ?? draft.summary });
    setSuggestion(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="card">
        <div className="mb-1 flex items-center justify-between text-xs text-ink-muted" aria-live="polite">
          <span>{saveError ? <span className="text-negativ">{saveError}</span> : saved || "Änderungen werden automatisch gespeichert."}</span>
        </div>
        <label className="label mt-0" htmlFor="title">
          Titel
        </label>
        <input id="title" className="feld" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        <label className="label" htmlFor="body">
          Text
        </label>
        <textarea id="body" className="feld min-h-72 font-sans" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
        <label className="label" htmlFor="summary">
          Zusammenfassung (ein Satz)
        </label>
        <input id="summary" className="feld" value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
        {missing.length > 0 && (
          <div className="hint mt-3">
            <b>Fehlende Angaben:</b> {missing.join(", ")}. Ersetzen Sie die gelb markierten Platzhalter, bevor Sie einreichen.
            <div className="mt-2 whitespace-pre-wrap rounded-sm bg-white p-2">
              <WithPlaceholders text={draft.body} />
            </div>
          </div>
        )}
        <form action={stepAction} className="mt-4 flex flex-wrap items-end justify-end gap-2">
          <input type="hidden" name="id" value={id} />
          {/* Aktueller Stand mitsenden, damit nichts verloren geht, falls das Autosave noch läuft. */}
          <input type="hidden" name="title" value={draft.title} />
          <input type="hidden" name="body" value={draft.body} />
          <input type="hidden" name="summary" value={draft.summary} />
          <label className="sr-only" htmlFor="note">
            Notiz zur Version
          </label>
          <input id="note" name="note" className="feld w-auto grow" placeholder="Notiz zur Version (optional)" />
          <button name="op" value="version" className="btn btn-ghost" disabled={stepPending}>
            Version speichern
          </button>
          {canSubmit && (
            <button name="op" value="submit" className="btn" disabled={stepPending || missing.length > 0}>
              Zur Freigabe senden
            </button>
          )}
        </form>
        <Feedback state={stepState} />
      </section>

      <aside className="card border-cyan bg-[linear-gradient(0deg,#fff,#f4fbfd)]">
        <h2>KI-Assistent</h2>
        <p className="mb-2 text-xs text-ink-muted">Vorschläge ändern nichts, bis Sie sie übernehmen. Fehlende Fakten werden markiert, nicht erfunden.</p>
        <label className="label mt-0" htmlFor="kw">
          Text aus Stichworten
        </label>
        <textarea id="kw" className="feld min-h-16" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Stichworte …" />
        <button className="btn btn-ai btn-sm mt-2 w-full" disabled={aiPending || !keywords.trim()} onClick={() => ask("content.generate", { keywords })}>
          Text erstellen
        </button>
        <div className="mt-3 flex flex-wrap gap-1">
          {REWRITES.map(([m, l]) => (
            <button key={m} className="btn btn-ai btn-sm" disabled={aiPending || !draft.body.trim()} onClick={() => ask("content.rewrite", { mode: m })}>
              {l}
            </button>
          ))}
          <button className="btn btn-ai btn-sm" disabled={aiPending || !draft.body.trim()} onClick={() => ask("content.summarize")}>
            Zusammenfassen
          </button>
          <button className="btn btn-ai btn-sm" disabled={aiPending || !draft.body.trim()} onClick={() => ask("seo.suggest")}>
            Titel & SEO
          </button>
          <button className="btn btn-ai btn-sm" disabled={aiPending || !draft.body.trim()} onClick={() => ask("social.hashtags")}>
            Hashtags
          </button>
        </div>
        {aiPending && <p className="mt-3 text-sm" aria-live="polite">Die KI arbeitet …</p>}
        {aiError && (
          <p role="alert" className="error-hint mt-3">
            {aiError}
          </p>
        )}
        {suggestion && <SuggestionView s={suggestion} onApply={() => apply(suggestion)} onDiscard={() => setSuggestion(null)} />}
      </aside>
    </div>
  );
}

function SuggestionView({ s, onApply, onDiscard }: { s: Suggestion; onApply: () => void; onDiscard: () => void }) {
  const applicable = ["content.generate", "content.rewrite", "content.summarize"].includes(s.task);
  const labels: Record<string, string> = {
    title: "Titel",
    body: "Text",
    summary: "Zusammenfassung",
    change_note: "Änderung",
    headlines: "Überschriften",
    seo_titles: "SEO-Titel",
    meta_descriptions: "Meta Descriptions",
    hashtags: "Hashtags",
  };
  return (
    <div className="mt-3 border border-cyan bg-white p-3 text-sm" data-testid="ai-suggestion">
      <div className="eyebrow mb-1">Vorschlag</div>
      {Object.entries(s.fields)
        .filter(([k]) => k !== "missing_facts")
        .map(([k, v]) => (
          <div key={k} className="mb-2">
            <b>{labels[k] ?? k}:</b>
            {Array.isArray(v) ? (
              <ul className="ml-4 list-disc">
                {v.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            ) : (
              <div className="whitespace-pre-wrap">
                <WithPlaceholders text={v} />
              </div>
            )}
          </div>
        ))}
      {s.missingFacts.length > 0 && <p className="hint">Fehlende Angaben: {s.missingFacts.join(", ")}</p>}
      {s.warnings.length > 0 && <p className="error-hint mt-2">Bitte prüfen – nicht in den Quellen gefunden: {s.warnings.join(", ")}</p>}
      <div className="mt-2 flex justify-end gap-2">
        <button className="btn btn-ghost btn-sm" onClick={onDiscard}>
          Verwerfen
        </button>
        {applicable && (
          <button className="btn btn-sm" onClick={onApply}>
            Übernehmen
          </button>
        )}
      </div>
    </div>
  );
}
