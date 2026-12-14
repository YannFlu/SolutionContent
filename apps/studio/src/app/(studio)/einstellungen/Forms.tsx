"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import { inviteAction, memberAction, updateBrandAction } from "./actions";

const ROLES: [string, string, string][] = [
  ["editor", "Redaktion", "erstellen, bearbeiten, KI nutzen"],
  ["publisher", "Freigabe", "prüfen, freigeben, veröffentlichen"],
  ["administrator", "Administrator", "Benutzer, Einstellungen, Protokoll"],
  ["viewer", "Lesen", "nur ansehen"],
];

export function BrandForm({ v, disabled }: { v: Record<string, string>; disabled: boolean }) {
  const [state, action, pending] = useActionState(updateBrandAction, {});
  const input = (name: string, label: string, hint?: string) => (
    <Field label={label} name={name} error={state.fields?.[name]} hint={hint}>
      <input id={name} name={name} defaultValue={v[name]} className="feld" disabled={disabled} />
    </Field>
  );
  return (
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      <section className="card">
        <h2>Kontaktdaten</h2>
        <p className="text-sm text-ink-muted">Zentral gepflegt: Website-Footer, Kontaktblöcke und Newsletter verwenden diese Angaben (ab Phase 2).</p>
        {input("address", "Adresse")}
        <div className="grid grid-cols-[120px_1fr] gap-3">
          {input("postalCode", "PLZ")}
          {input("city", "Ort")}
        </div>
        {input("phone", "Telefon")}
        {input("email", "E-Mail")}
        {input("website", "Website")}
      </section>
      <section className="card">
        <h2>Tonalität für die KI (Brand Profile)</h2>
        <Field label="Tonalität" name="toneOfVoice">
          <textarea id="toneOfVoice" name="toneOfVoice" defaultValue={v.toneOfVoice} className="feld min-h-20" disabled={disabled} />
        </Field>
        <Field label="Gewünscht (eine Zeile pro Punkt)" name="doList">
          <textarea id="doList" name="doList" defaultValue={v.doList} className="feld min-h-20" disabled={disabled} />
        </Field>
        <Field label="Vermeiden (eine Zeile pro Punkt)" name="dontList">
          <textarea id="dontList" name="dontList" defaultValue={v.dontList} className="feld min-h-20" disabled={disabled} />
        </Field>
        {input("defaultHashtags", "Standard-Hashtags", "durch Leerzeichen getrennt, ohne #")}
      </section>
      <div className="lg:col-span-2">
        <Feedback state={state} />
        {!disabled && (
          <button className="btn" disabled={pending}>
            Speichern
          </button>
        )}
      </div>
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteAction, {});
  return (
    <form action={action}>
      <Field label="Name" name="name" error={state.fields?.name}>
        <input id="name" name="name" className="feld" required />
      </Field>
      <Field label="E-Mail-Adresse" name="email" error={state.fields?.email}>
        <input id="email" name="email" type="email" className="feld" required />
      </Field>
      <fieldset className="mt-3">
        <legend className="label">Rollen</legend>
        {ROLES.map(([k, l, d]) => (
          <label key={k} className="flex gap-2 text-sm">
            <input type="checkbox" name="roles" value={k} defaultChecked={k === "editor"} /> <b>{l}</b> <span className="text-ink-muted">– {d}</span>
          </label>
        ))}
        {state.fields?.roles && <p className="text-sm text-negativ">{state.fields.roles}</p>}
      </fieldset>
      <Feedback state={state} />
      <button className="btn mt-3" disabled={pending}>
        Einladen
      </button>
    </form>
  );
}

export function MemberRow({ m, self }: { m: { membershipId: string; name: string; email: string; status: string; roles: string[] }; self: boolean }) {
  const [state, action, pending] = useActionState(memberAction, {});
  return (
    <tr>
      <td>
        <b>{m.name}</b>
        <br />
        <span className="text-ink-muted">{m.email}</span>
      </td>
      <td>
        <form action={action} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="membershipId" value={m.membershipId} />
          {ROLES.map(([k, l]) => (
            <label key={k} className="flex gap-1 text-sm">
              <input type="checkbox" name="roles" value={k} defaultChecked={m.roles.includes(k)} /> {l}
            </label>
          ))}
          <button name="op" value="roles" className="btn btn-ghost btn-sm" disabled={pending}>
            Rollen speichern
          </button>
          {!self && (
            <button name="op" value={m.status === "active" ? "deactivate" : "activate"} className="btn btn-ghost btn-sm" disabled={pending}>
              {m.status === "active" ? "Deaktivieren" : "Aktivieren"}
            </button>
          )}
        </form>
        {(state.error || state.message) && <p className={`mt-1 text-sm ${state.error ? "text-negativ" : "text-positiv"}`}>{state.error ?? state.message}</p>}
      </td>
      <td>{m.status === "active" ? "aktiv" : m.status === "invited" ? "eingeladen" : "deaktiviert"}</td>
    </tr>
  );
}
