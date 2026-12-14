"use client";

import { useState, useTransition } from "react";
import { BACKGROUND_LABEL, BACKGROUNDS, BLOCKS, emptyBlock, type BlockType } from "@solutioncontent/design";
import { Feedback } from "@/components/Ui";
import type { ActionState } from "@/lib/errors";
import { saveDraftAction } from "../actions";
import { FIELDS, type FieldSpec } from "./fields";

type Json = Record<string, unknown>;
type EditableBlock = { type: string; content: Json; key: string };
export interface MediaOption {
  id: string;
  label: string;
}

let counter = 0;
const withKey = (b: { type: string; content: Json }): EditableBlock => ({ ...b, key: `b${counter++}` });

export function BlockEditor({
  pageId,
  initial,
  allowed,
  media,
  editable,
}: {
  pageId: string;
  initial: { title: string; seo: { title?: string; description?: string; noindex?: boolean }; blocks: { type: string; content: Json }[] };
  allowed: BlockType[];
  media: MediaOption[];
  editable: boolean;
}) {
  const [title, setTitle] = useState(initial.title);
  const [seo, setSeo] = useState(initial.seo);
  const [blocks, setBlocks] = useState<EditableBlock[]>(initial.blocks.map(withKey));
  const [open, setOpen] = useState<string | null>(null);
  const [addType, setAddType] = useState<BlockType>(allowed[0] ?? "text");
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  const [dirty, setDirty] = useState(false);

  const update = (key: string, content: Json) => {
    setBlocks((bs) => bs.map((b) => (b.key === key ? { ...b, content } : b)));
    setDirty(true);
  };
  const move = (i: number, d: -1 | 1) => {
    setBlocks((bs) => {
      const next = [...bs];
      const [x] = next.splice(i, 1);
      next.splice(i + d, 0, x!);
      return next;
    });
    setDirty(true);
  };
  const save = () =>
    start(async () => {
      const r = await saveDraftAction(pageId, { title, seo, blocks: blocks.map(({ type, content }) => ({ type, content })) });
      setState(r);
      if (!r.error) setDirty(false);
    });

  return (
    <div className="space-y-3">
      <section className="card">
        <label className="label mt-0" htmlFor="pageTitle">
          Seitentitel
        </label>
        <input id="pageTitle" className="feld" value={title} disabled={!editable} onChange={(e) => (setTitle(e.target.value), setDirty(true))} />
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold">Suchmaschinen (SEO)</summary>
          <label className="label" htmlFor="seoTitle">
            SEO-Titel ({(seo.title ?? "").length}/60)
          </label>
          <input id="seoTitle" className="feld" value={seo.title ?? ""} disabled={!editable} onChange={(e) => (setSeo({ ...seo, title: e.target.value }), setDirty(true))} />
          <label className="label" htmlFor="seoDesc">
            Meta Description ({(seo.description ?? "").length}/155)
          </label>
          <textarea id="seoDesc" className="feld min-h-16" value={seo.description ?? ""} disabled={!editable} onChange={(e) => (setSeo({ ...seo, description: e.target.value }), setDirty(true))} />
        </details>
      </section>

      {blocks.map((b, i) => {
        const def = BLOCKS[b.type as BlockType];
        const isOpen = open === b.key;
        const summary = String(b.content.title || b.content.label || b.content.claim || "").slice(0, 60);
        return (
          <section key={b.key} className="card p-0" data-testid="block">
            <div className="flex flex-wrap items-center gap-2 px-4 py-2">
              <button type="button" className="grow cursor-pointer text-left" onClick={() => setOpen(isOpen ? null : b.key)} aria-expanded={isOpen}>
                <b>{def?.label ?? b.type}</b> {summary && <span className="text-ink-muted">– {summary}</span>}
                {b.content.background && b.content.background !== "none" ? <span className="ml-2 pill">{BACKGROUND_LABEL[b.content.background as keyof typeof BACKGROUND_LABEL]}</span> : null}
              </button>
              {editable && (
                <>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="nach oben">
                    ↑
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={i === blocks.length - 1} onClick={() => move(i, 1)} aria-label="nach unten">
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (confirm("Diesen Block entfernen?")) {
                        setBlocks((bs) => bs.filter((x) => x.key !== b.key));
                        setDirty(true);
                      }
                    }}
                  >
                    Entfernen
                  </button>
                </>
              )}
            </div>
            {isOpen && (
              <div className="border-t border-line px-4 pb-4">
                {(FIELDS[b.type as BlockType] ?? []).filter((f) => f.key !== "items_note").map((f) => (
                  <FieldInput key={f.key} spec={f} value={b.content[f.key]} media={media} disabled={!editable} onChange={(v) => update(b.key, { ...b.content, [f.key]: v })} />
                ))}
                {b.type !== "splash" && b.type !== "divider" && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <label className="label">Hintergrund (Farben aus dem Design)</label>
                      <select className="feld" value={String(b.content.background ?? "none")} disabled={!editable} onChange={(e) => update(b.key, { ...b.content, background: e.target.value })}>
                        {BACKGROUNDS.map((bg) => (
                          <option key={bg} value={bg}>
                            {BACKGROUND_LABEL[bg]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Sprungmarke (für Menü-Links, z. B. «kultur»)</label>
                      <input className="feld" value={String(b.content.anchor ?? "")} disabled={!editable} onChange={(e) => update(b.key, { ...b.content, anchor: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}

      {editable && (
        <div className="card flex flex-wrap items-end gap-2">
          <div className="grow">
            <label className="label mt-0" htmlFor="addType">
              Block hinzufügen (erlaubt in dieser Vorlage)
            </label>
            <select id="addType" className="feld" value={addType} onChange={(e) => setAddType(e.target.value as BlockType)}>
              {allowed.map((t) => (
                <option key={t} value={t}>
                  {BLOCKS[t].label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              const nb = withKey(emptyBlock(addType) as { type: string; content: Json });
              setBlocks((bs) => [...bs, nb]);
              setOpen(nb.key);
              setDirty(true);
            }}
          >
            Hinzufügen
          </button>
        </div>
      )}

      {editable && (
        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-line bg-white/95 p-3">
          <span className="text-sm text-ink-muted" aria-live="polite">
            {dirty ? "Ungespeicherte Änderungen" : ""}
          </span>
          <Feedback state={state} />
          <button type="button" className="btn" onClick={save} disabled={pending}>
            {pending ? "Speichert …" : "Entwurf speichern"}
          </button>
        </div>
      )}
    </div>
  );
}

function FieldInput({ spec, value, onChange, media, disabled }: { spec: FieldSpec; value: unknown; onChange: (v: unknown) => void; media: MediaOption[]; disabled: boolean }) {
  const id = `f-${spec.key}-${Math.random().toString(36).slice(2, 7)}`;
  switch (spec.kind) {
    case "text":
    case "number":
      return (
        <div>
          <label className="label" htmlFor={id}>
            {spec.label}
          </label>
          <input id={id} className="feld" type={spec.kind === "number" ? "number" : "text"} value={String(value ?? "")} disabled={disabled} onChange={(e) => onChange(spec.kind === "number" ? Number(e.target.value) : e.target.value)} />
          {"hint" in spec && spec.hint && <p className="mt-1 text-xs text-ink-muted">{spec.hint}</p>}
        </div>
      );
    case "textarea":
    case "richtext":
      return (
        <div>
          <label className="label" htmlFor={id}>
            {spec.label}
          </label>
          <textarea id={id} className="feld min-h-32" value={String(value ?? "")} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
          {spec.hint && <p className="mt-1 text-xs text-ink-muted">{spec.hint}</p>}
        </div>
      );
    case "select":
      return (
        <div>
          <label className="label" htmlFor={id}>
            {spec.label}
          </label>
          <select id={id} className="feld" value={String(value ?? spec.options[0]?.[0])} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
            {spec.options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      );
    case "image": {
      const ref = (value ?? {}) as { mediaId?: string; src?: string; alt?: string };
      return <ImagePicker label={spec.label} value={ref} media={media} disabled={disabled} onChange={onChange} />;
    }
    case "images": {
      const list = (Array.isArray(value) ? value : []) as { mediaId?: string; src?: string; alt?: string }[];
      return (
        <fieldset className="mt-3 border border-line p-3">
          <legend className="px-1 text-sm font-semibold">{spec.label}</legend>
          {list.map((ref, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="grow">
                <ImagePicker label={`Bild ${i + 1}`} value={ref} media={media} disabled={disabled} onChange={(v) => onChange(list.map((x, j) => (j === i ? v : x)))} />
              </div>
              {!disabled && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(list.filter((_, j) => j !== i))}>
                  entfernen
                </button>
              )}
            </div>
          ))}
          {!disabled && (
            <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => onChange([...list, { alt: "" }])}>
              + Bild
            </button>
          )}
        </fieldset>
      );
    }
    case "items": {
      const list = (Array.isArray(value) ? value : []) as Json[];
      return (
        <fieldset className="mt-3 border border-line p-3">
          <legend className="px-1 text-sm font-semibold">{spec.label}</legend>
          {list.map((item, i) => (
            <div key={i} className="mb-3 border-l-4 border-platin pl-3">
              <div className="flex items-center justify-between">
                <b className="text-sm">
                  {spec.itemLabel} {i + 1}
                </b>
                {!disabled && (
                  <button type="button" className="text-sm text-negativ underline" onClick={() => onChange(list.filter((_, j) => j !== i))}>
                    entfernen
                  </button>
                )}
              </div>
              {spec.fields.map((f) => (
                <FieldInput key={f.key} spec={f} value={item[f.key]} media={media} disabled={disabled} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
              ))}
            </div>
          ))}
          {!disabled && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...list, {}])}>
              + {spec.itemLabel}
            </button>
          )}
        </fieldset>
      );
    }
  }
}

function ImagePicker({ label, value, media, onChange, disabled }: { label: string; value: { mediaId?: string; src?: string; alt?: string }; media: MediaOption[]; onChange: (v: unknown) => void; disabled: boolean }) {
  return (
    <div className="grid gap-2 md:grid-cols-[1fr_1fr]">
      <div>
        <label className="label">{label} (aus der Medienbibliothek)</label>
        <select className="feld" value={value.mediaId ?? ""} disabled={disabled} onChange={(e) => onChange({ ...value, mediaId: e.target.value || undefined, src: e.target.value ? undefined : value.src })}>
          <option value="">{value.src ? "(übernommenes Bild)" : "– kein Bild –"}</option>
          {media.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Alt-Text</label>
        <input className="feld" value={value.alt ?? ""} disabled={disabled} onChange={(e) => onChange({ ...value, alt: e.target.value })} />
      </div>
    </div>
  );
}
