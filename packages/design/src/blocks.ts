/**
 * Block-Verträge der Design Registry (Briefing §12.2, §12.3, §13).
 * Die Schemas legen fest, welche Felder die Redaktion ändern darf (Design Lock):
 * keine Farben, Schriften, Abstände oder HTML – nur Inhalte und erlaubte Varianten.
 */
import { z } from "zod";

export const BACKGROUNDS = ["none", "grey", "olive", "gold", "bordeaux", "tan", "white"] as const;
export type Background = (typeof BACKGROUNDS)[number];
export const BACKGROUND_LABEL: Record<Background, string> = {
  none: "Ohne",
  grey: "Hellgrau",
  olive: "Olivgrün",
  gold: "Gold",
  bordeaux: "Bordeaux",
  tan: "Goldbraun",
  white: "Weiss",
};

const text = (max: number) => z.string().max(max).default("");
const href = z
  .string()
  .max(2000)
  .refine((v) => v === "" || /^(https:\/\/|mailto:|tel:|\/|#)/.test(v), "Link muss mit https://, mailto:, tel:, / oder # beginnen.")
  .default("");

export const imageRef = z.object({
  mediaId: z.string().uuid().optional(),
  /** Nur für migrierte Bilder, die (noch) nicht in der Medienbibliothek sind. */
  src: z.string().max(2000).optional(),
  alt: text(300),
});
export type ImageRef = z.infer<typeof imageRef>;

const common = { anchor: z.string().regex(/^[a-z0-9-]*$/, "Nur Kleinbuchstaben, Ziffern und Bindestriche.").max(60).default(""), background: z.enum(BACKGROUNDS).default("none") };

export const BLOCKS = {
  splash: { label: "Startbild mit Claim", schema: z.object({ ...common, claim: text(200) }) },
  "hero-image": { label: "Headerbild", schema: z.object({ ...common, image: imageRef }) },
  "hero-slider": { label: "Bildband (Slider)", schema: z.object({ ...common, images: z.array(imageRef).max(20).default([]), caption: text(300) }) },
  text: { label: "Text", schema: z.object({ ...common, title: text(200), body: text(20_000) }) },
  "image-text": {
    label: "Bild und Text",
    schema: z.object({ ...common, title: text(200), body: text(20_000), image: imageRef, imagePosition: z.enum(["left", "right"]).default("left") }),
  },
  accordion: {
    label: "Aufklappliste (z. B. Räume, FAQ)",
    schema: z.object({ ...common, title: text(200), items: z.array(z.object({ title: text(200), body: text(10_000) })).max(50).default([]) }),
  },
  testimonials: {
    label: "Kundenstimmen",
    schema: z.object({ ...common, title: text(200), items: z.array(z.object({ quote: text(3000), name: text(200), role: text(200) })).max(30).default([]) }),
  },
  gallery: { label: "Galerie", schema: z.object({ ...common, title: text(200), images: z.array(imageRef).max(100).default([]) }) },
  "teaser-tiles": {
    label: "Kacheln mit Links",
    schema: z.object({ ...common, title: text(200), items: z.array(z.object({ title: text(120), text: text(500), href, image: imageRef.optional() })).max(12).default([]) }),
  },
  cta: { label: "Button", schema: z.object({ ...common, text: text(500), label: text(80), href }) },
  downloads: {
    label: "Downloads",
    schema: z.object({ ...common, title: text(200), items: z.array(z.object({ label: text(200), mediaId: z.string().uuid().optional(), href })).max(50).default([]) }),
  },
  "event-list": {
    label: "Veranstaltungen (automatisch)",
    schema: z.object({ ...common, title: text(200), mode: z.enum(["upcoming", "past"]).default("upcoming"), limit: z.number().int().min(1).max(100).default(20), emptyText: text(300) }),
  },
  video: { label: "Video (YouTube)", schema: z.object({ ...common, title: text(200), youtubeId: z.string().regex(/^[\w-]{6,20}$/).or(z.literal("")).default("") }) },
  contact: { label: "Kontaktangaben (zentral)", schema: z.object({ ...common, title: text(200) }) },
  form: {
    label: "Formular",
    schema: z.object({
      ...common,
      title: text(200),
      intro: text(2000),
      formKey: z.string().regex(/^[a-z0-9-]+$/).max(60).default("kontakt"),
      fields: z.array(z.object({ label: text(200), type: z.enum(["text", "email", "textarea", "checkbox", "select"]).default("text"), required: z.boolean().default(false), options: z.array(z.string().max(200)).max(20).default([]) })).max(30).default([]),
      submitLabel: text(60),
    }),
  },
  "newsletter-signup": { label: "Newsletter-Anmeldung", schema: z.object({ ...common, title: text(200), intro: text(2000) }) },
  divider: { label: "Trennlinie", schema: z.object({ ...common }) },
} as const;

export type BlockType = keyof typeof BLOCKS;
export type BlockContent<T extends BlockType = BlockType> = z.infer<(typeof BLOCKS)[T]["schema"]>;
export interface Block<T extends BlockType = BlockType> {
  type: T;
  content: BlockContent<T>;
}

export function isBlockType(t: string): t is BlockType {
  return t in BLOCKS;
}

/** Prüft und ergänzt Standardwerte. Wirft bei ungültigem Inhalt (Design Lock). */
export function parseBlock(type: string, content: unknown): Block {
  if (!isBlockType(type)) throw new Error(`Unbekannter Blocktyp «${type}».`);
  return { type, content: BLOCKS[type].schema.parse(content ?? {}) } as Block;
}

export function emptyBlock(type: BlockType): Block {
  return parseBlock(type, {});
}

/** Seitentemplates: welche Blöcke erlaubt sind (DESIGN_REGISTRY §2.6). */
export const TEMPLATES: Record<string, { label: string; blocks: BlockType[] }> = {
  splash: { label: "Startbild", blocks: ["splash"] },
  home: { label: "Startseite", blocks: ["hero-slider", "hero-image", "text", "image-text", "teaser-tiles", "event-list", "testimonials", "video", "cta", "divider", "gallery"] },
  "long-page": {
    label: "Lange Seite",
    blocks: ["hero-image", "hero-slider", "text", "image-text", "accordion", "testimonials", "gallery", "teaser-tiles", "cta", "downloads", "event-list", "video", "contact", "form", "divider"],
  },
  listing: { label: "Übersicht", blocks: ["hero-image", "text", "event-list", "gallery", "teaser-tiles", "cta", "divider"] },
  "form-page": { label: "Formularseite", blocks: ["hero-slider", "hero-image", "text", "form", "newsletter-signup", "contact"] },
  legal: { label: "Rechtliches", blocks: ["text", "divider"] },
  "event-detail": { label: "Veranstaltung / Beitrag", blocks: ["text", "image-text", "gallery", "downloads", "cta", "video", "divider"] },
};

export function allowedBlocks(template: string): BlockType[] {
  return TEMPLATES[template]?.blocks ?? TEMPLATES["long-page"]!.blocks;
}
