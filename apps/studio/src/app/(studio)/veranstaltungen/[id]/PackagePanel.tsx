"use client";

import { useState, useTransition } from "react";
import { WithPlaceholders } from "@/components/Ui";
import { adoptWebsiteTextAction, eventPackageAction, type Package } from "../actions";

const CHANNELS: [string, string][] = [
  ["website_text", "Website"],
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["linkedin", "LinkedIn"],
  ["whatsapp", "WhatsApp"],
  ["newsletter", "Newsletter-Baustein"],
  ["reminder", "Erinnerung (Vortag)"],
];

/**
 * Kommunikationspaket: Texte pro Kanal, bearbeitbar, kopierbar.
 * Automatische Veröffentlichung folgt in Phase 2–4; bis dahin manuell (WhatsApp Stufe 1).
 */
export function PackagePanel({ id, title, canUseAi, canCreate }: { id: string; title: string; canUseAi: boolean; canCreate: boolean }) {
  const [pkg, setPkg] = useState<Package | null>(null);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [pending, start] = useTransition();

  function generate() {
    setError("");
    start(async () => {
      const r = await eventPackageAction(id);
      if (r.error) setError(r.error);
      if (r.pkg) {
        setPkg(r.pkg);
        setTexts(r.pkg.texts);
      }
    });
  }

  async function copy(key: string) {
    await navigator.clipboard?.writeText(texts[key] ?? "");
    setCopied(key);
    setTimeout(() => setCopied(""), 2500);
  }

  return (
    <div>
      <p className="mb-2 text-sm text-ink-muted">Die KI schreibt Texte für alle Kanäle – nur mit den Angaben dieser Veranstaltung. Fehlendes wird gelb markiert.</p>
      {canUseAi && (
        <button className="btn btn-ai w-full" onClick={generate} disabled={pending}>
          {pending ? "Die KI schreibt …" : pkg ? "Neu erstellen" : "Kommunikationspaket erstellen"}
        </button>
      )}
      {error && (
        <p role="alert" className="error-hint mt-3">
          {error}
        </p>
      )}
      {pkg && (
        <div className="mt-3 space-y-3" data-testid="event-package">
          {pkg.missingFacts.length > 0 && <p className="hint">Fehlende Angaben: {pkg.missingFacts.join(", ")}. Ergänzen Sie sie in der Veranstaltung und erstellen Sie das Paket neu.</p>}
          {pkg.warnings.length > 0 && <p className="error-hint">Bitte prüfen – nicht in den Angaben gefunden: {pkg.warnings.join(", ")}</p>}
          {CHANNELS.map(([k, label]) => (
            <div key={k} className="border border-line bg-white p-2">
              <div className="mb-1 flex items-center justify-between">
                <b className="text-sm">{label}</b>
                <span className="text-xs text-ink-muted">{(texts[k] ?? "").length} Zeichen</span>
              </div>
              <textarea aria-label={`Text ${label}`} className="feld min-h-24 text-sm" value={texts[k] ?? ""} onChange={(e) => setTexts({ ...texts, [k]: e.target.value })} />
              {(texts[k] ?? "").includes("[[FEHLT:") && (
                <div className="mt-1 text-xs">
                  <WithPlaceholders text={texts[k] ?? ""} />
                </div>
              )}
              <div className="mt-1 flex flex-wrap gap-2">
                <button className="btn btn-ghost btn-sm" onClick={() => copy(k)}>
                  {copied === k ? "Kopiert ✓" : "Text kopieren"}
                </button>
                {k === "whatsapp" && (
                  <a className="btn btn-ghost btn-sm" href={`https://wa.me/?text=${encodeURIComponent(texts[k] ?? "")}`} target="_blank" rel="noopener noreferrer">
                    In WhatsApp teilen
                  </a>
                )}
                {k === "website_text" && canCreate && (
                  <button className="btn btn-sm" onClick={() => start(async () => void (await adoptWebsiteTextAction(id, title, texts[k] ?? "")))}>
                    Als Inhalt übernehmen
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
