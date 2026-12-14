"use client";

import { useActionState } from "react";
import { Feedback, Field } from "@/components/Ui";
import { metaAction } from "../actions";

export function MetaForm({ id, v, disabled, isImage }: { id: string; v: Record<string, string>; disabled: boolean; isImage: boolean }) {
  const [state, action, pending] = useActionState(metaAction, {});
  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <Field label={label} name={name} error={state.fields?.[name]} hint={hint}>
      <input id={name} name={name} defaultValue={v[name]} className="feld" disabled={disabled} {...props} />
    </Field>
  );
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {input("title", "Titel")}
      {isImage && (
        <Field label="Alt-Text (Bildbeschreibung)" name="altText" error={state.fields?.altText} hint="Was ist auf dem Bild zu sehen? Wichtig für Barrierefreiheit und Suchmaschinen.">
          <textarea id="altText" name="altText" defaultValue={v.altText} className="feld min-h-16" disabled={disabled} />
        </Field>
      )}
      {input("tags", "Tags", {}, "durch Komma getrennt")}
      {input("photographer", "Fotografin / Fotograf")}
      {input("copyright", "Copyright")}
      {input("license", "Nutzungsrechte")}
      {input("rightsExpireAt", "Rechte gültig bis", { type: "date" })}
      <Feedback state={state} />
      {!disabled && (
        <div className="mt-3 flex justify-between">
          <button name="op" value="archive" className="btn btn-danger btn-sm" disabled={pending}>
            Archivieren
          </button>
          <button name="op" value="save" className="btn" disabled={pending}>
            Speichern
          </button>
        </div>
      )}
    </form>
  );
}
