"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import type { ActionState } from "@/lib/errors";

type Values = Record<string, string>;
type Action = (s: ActionState & { values?: Values }, f: FormData) => Promise<ActionState & { values?: Values }>;

const TYPES = ["Konzert", "Öffentliche Probe", "Jazz Club", "Kurs", "Ausstellung", "Lesung", "Tagung", "Fest", "Andere"];

export function EventForm({ action, initial, id, submitLabel }: { action: Action; initial: Values; id?: string; submitLabel: string }) {
  const [state, formAction, pending] = useActionState(action, { values: initial });
  const v = state.values ?? initial;
  const f = state.fields ?? {};
  const input = (name: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input id={name} name={name} defaultValue={v[name] ?? ""} className="feld" aria-invalid={Boolean(f[name])} aria-describedby={f[name] ? `${name}-error` : undefined} {...props} />
  );
  return (
    <form action={formAction} className="space-y-4" key={JSON.stringify(v)}>
      {id && <input type="hidden" name="id" value={id} />}
      <section className="card">
        <h2>1 · Das Wichtigste</h2>
        <div className="grid gap-x-4 md:grid-cols-2">
          <Field label="Titel" name="title" error={f.title}>
            {input("title", { required: true })}
          </Field>
          <Field label="Art" name="eventType" error={f.eventType}>
            <select id="eventType" name="eventType" defaultValue={v.eventType || "Konzert"} className="feld">
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Beginn (Datum und Zeit)" name="startsLocal" error={f.startsLocal ?? (state.error?.includes("Sommerzeit") ? state.error : undefined)} hint="Zeitzone Europe/Zurich">
            {input("startsLocal", { type: "datetime-local", required: true })}
          </Field>
          <Field label="Ende (optional)" name="endsLocal" error={f.endsLocal}>
            {input("endsLocal", { type: "datetime-local" })}
          </Field>
          <Field label="Ort" name="venue">
            {input("venue", { placeholder: "z. B. Aarbergerhus Ligerz, Konzertsaal" })}
          </Field>
          <Field label="Mitwirkende (durch Komma getrennt)" name="artists">
            {input("artists")}
          </Field>
          <Field label="Eintritt (Text)" name="priceText" hint="z. B. «Eintritt frei, Kollekte» – leer lassen, wenn noch offen" error={f.priceText}>
            {input("priceText")}
          </Field>
          <Field label="Eintritt (Betrag CHF)" name="priceAmount" error={f.priceAmount}>
            {input("priceAmount", { inputMode: "decimal", placeholder: "z. B. 30" })}
          </Field>
          <Field label="Ticketlink (z. B. Eventfrog)" name="ticketUrl" error={f.ticketUrl}>
            {input("ticketUrl", { type: "url", placeholder: "https://…" })}
          </Field>
          <Field label="Anmeldelink" name="registrationUrl" error={f.registrationUrl}>
            {input("registrationUrl", { type: "url", placeholder: "https://…" })}
          </Field>
        </div>
      </section>
      <section className="card">
        <h2>2 · Beschreibung</h2>
        <Field label="Untertitel" name="subtitle">
          {input("subtitle")}
        </Field>
        <Field label="Kurzbeschreibung (1–2 Sätze)" name="shortDescription" error={f.shortDescription}>
          <textarea id="shortDescription" name="shortDescription" defaultValue={v.shortDescription} className="feld min-h-16" />
        </Field>
        <Field label="Beschreibung" name="description" error={f.description}>
          <textarea id="description" name="description" defaultValue={v.description} className="feld min-h-32" />
        </Field>
        <div className="grid gap-x-4 md:grid-cols-3">
          <Field label="Veranstalter" name="organizer">
            {input("organizer")}
          </Field>
          <Field label="Kontaktperson" name="contactPerson">
            {input("contactPerson")}
          </Field>
          <Field label="Kapazität" name="capacity" error={f.capacity}>
            {input("capacity", { inputMode: "numeric" })}
          </Field>
        </div>
      </section>
      <Feedback state={state} />
      <div className="flex justify-end">
        <button className="btn" disabled={pending}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
