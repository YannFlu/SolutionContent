/**
 * Eingabefelder pro Blocktyp für den Editor. Sie spiegeln die Block-Schemas der
 * Design Registry: Nur diese Felder kann die Redaktion ändern (Design Lock).
 */
import type { BlockType } from "@solutioncontent/design";

export type FieldSpec =
  | { key: string; label: string; kind: "text" | "textarea" | "richtext" | "number" | "image" | "images"; hint?: string }
  | { key: string; label: string; kind: "select"; options: [string, string][] }
  | { key: string; label: string; kind: "items"; fields: FieldSpec[]; itemLabel: string };

const RICH = "Absatz = Leerzeile · **fett** · *kursiv* · [Text](https://…) · «- » für Listen · «### » für Zwischentitel";

export const FIELDS: Record<BlockType, FieldSpec[]> = {
  splash: [{ key: "claim", label: "Claim", kind: "text" }],
  "hero-image": [{ key: "image", label: "Bild", kind: "image" }],
  "hero-slider": [
    { key: "images", label: "Bilder", kind: "images" },
    { key: "caption", label: "Beschreibung (für Screenreader)", kind: "text" },
  ],
  text: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "body", label: "Text", kind: "richtext", hint: RICH },
  ],
  "image-text": [
    { key: "title", label: "Titel", kind: "text" },
    { key: "body", label: "Text", kind: "richtext", hint: RICH },
    { key: "image", label: "Bild", kind: "image" },
    { key: "imagePosition", label: "Bild", kind: "select", options: [["left", "links"], ["right", "rechts"]] },
  ],
  accordion: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "items", label: "Einträge", kind: "items", itemLabel: "Eintrag", fields: [{ key: "title", label: "Titel", kind: "text" }, { key: "body", label: "Text", kind: "richtext", hint: RICH }] },
  ],
  testimonials: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "items", label: "Stimmen", kind: "items", itemLabel: "Stimme", fields: [{ key: "quote", label: "Zitat", kind: "textarea" }, { key: "name", label: "Name", kind: "text" }, { key: "role", label: "Funktion", kind: "text" }] },
  ],
  gallery: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "images", label: "Bilder", kind: "images" },
  ],
  "teaser-tiles": [
    { key: "title", label: "Titel", kind: "text" },
    { key: "items", label: "Kacheln", kind: "items", itemLabel: "Kachel", fields: [{ key: "title", label: "Titel", kind: "text" }, { key: "text", label: "Text", kind: "text" }, { key: "href", label: "Link", kind: "text", hint: "/seite/ oder https://…" }, { key: "image", label: "Bild", kind: "image" }] },
  ],
  cta: [
    { key: "text", label: "Text (optional)", kind: "richtext", hint: RICH },
    { key: "label", label: "Beschriftung", kind: "text" },
    { key: "href", label: "Link", kind: "text", hint: "/seite/, https://…, mailto:…" },
  ],
  downloads: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "items", label: "Dateien", kind: "items", itemLabel: "Datei", fields: [{ key: "label", label: "Beschriftung", kind: "text" }, { key: "href", label: "Link (falls keine Datei aus der Bibliothek)", kind: "text" }] },
  ],
  "event-list": [
    { key: "title", label: "Titel", kind: "text" },
    { key: "mode", label: "Zeigen", kind: "select", options: [["upcoming", "kommende Veranstaltungen (Agenda)"], ["past", "vergangene (Rückblicke)"]] },
    { key: "limit", label: "Anzahl", kind: "number" },
    { key: "emptyText", label: "Text, wenn keine Veranstaltungen", kind: "text" },
  ],
  video: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "youtubeId", label: "YouTube-Video-ID", kind: "text", hint: "der Teil nach «v=» bzw. «/embed/»" },
  ],
  contact: [{ key: "title", label: "Titel", kind: "text" }],
  form: [
    { key: "title", label: "Titel", kind: "text" },
    { key: "intro", label: "Einleitung", kind: "richtext", hint: RICH },
    { key: "submitLabel", label: "Beschriftung des Knopfs", kind: "text" },
    { key: "items_note", label: "Felder werden von der Administration eingerichtet", kind: "text" },
  ],
  "newsletter-signup": [
    { key: "title", label: "Titel", kind: "text" },
    { key: "intro", label: "Einleitung", kind: "richtext", hint: RICH },
  ],
  divider: [],
};
