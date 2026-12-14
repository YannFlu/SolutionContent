import type { ReactNode } from "react";
import type { ActionState } from "@/lib/errors";

export function PageHead({ eyebrow, title, lead, actions }: { eyebrow?: string; title: ReactNode; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {lead && <p className="lead mt-1">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, aside, className = "" }: { title?: ReactNode; children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <h2 className="mb-2 flex items-center justify-between gap-2">
          <span>{title}</span>
          {aside}
        </h2>
      )}
      {children}
    </section>
  );
}

export function Pill({ children, tone }: { children: ReactNode; tone?: "ok" | "warn" | "info" | "bad" }) {
  return <span className={`pill ${tone ? `pill-${tone}` : ""}`}>{children}</span>;
}

export function Feedback({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="error-hint my-2">{state.error}</p>;
  if (state.message) return <p role="status" className="ok-hint my-2">{state.message}</p>;
  return null;
}

export function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-negativ">
          {error}
        </p>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-3 text-sm text-ink-muted">{children}</p>;
}

/** Hebt Platzhalter [[FEHLT: …]] gelb hervor (Vorschau). */
export function WithPlaceholders({ text }: { text: string }) {
  const parts = text.split(/(\[\[FEHLT:[^\]]*\]\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[[FEHLT:") ? (
          <mark key={i} className="missing">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
